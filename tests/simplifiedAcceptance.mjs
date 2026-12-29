import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';

const DIST_DIR = path.join(process.cwd(), 'dist');
const SCREENSHOT_DIR = path.join(process.cwd(), 'docs', 'quality', 'screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
};

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = (req.url || '/').split('?')[0];
      if (reqUrl === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }
      let filePath = path.join(DIST_DIR, reqUrl === '/' ? 'index.html' : reqUrl);
      if (!filePath.startsWith(DIST_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function findChromeBinary() {
  for (const bin of CHROME_CANDIDATES) {
    if (fs.existsSync(bin)) return bin;
  }
  throw new Error(`No Chromium binary found in: ${CHROME_CANDIDATES.join(', ')}`);
}

function spawnChrome(chromeBin) {
  return new Promise((resolve, reject) => {
    const args = [
      '--headless=new',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      '--remote-debugging-port=0',
      '--window-size=1280,860',
      'about:blank',
    ];
    const proc = spawn(chromeBin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        proc.kill('SIGKILL');
        reject(new Error(`Timed out waiting for Chrome DevTools URL. stderr:\n${stderr}`));
      }
    }, 15000);

    const onData = (chunk) => {
      const text = chunk.toString();
      stderr += text;
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match && !settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ proc, wsUrl: match[1] });
      }
    };
    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);
    proc.on('exit', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Chrome exited early (${code}). stderr:\n${stderr}`));
      }
    });
  });
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        const list = this.listeners.get(msg.method) || [];
        for (const fn of list) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    const list = this.listeners.get(method) || [];
    list.push(fn);
    this.listeners.set(method, list);
  }
  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function evalJs(cdp, sessionId, expression) {
  const res = await cdp.send(
    'Runtime.evaluate',
    { expression, returnByValue: true, awaitPromise: true },
    sessionId
  );
  if (res.exceptionDetails) {
    throw new Error(`JS error: ${res.exceptionDetails.text}`);
  }
  return res.result?.value;
}

async function setViewport(cdp, sessionId, width, height, mobile = false) {
  await cdp.send(
    'Emulation.setDeviceMetricsOverride',
    { width, height, deviceScaleFactor: 1, mobile },
    sessionId
  );
  await sleep(160);
}

async function capture(cdp, sessionId, filename) {
  const { data } = await cdp.send(
    'Page.captureScreenshot',
    { format: 'png' },
    sessionId
  );
  fs.writeFileSync(path.join(SCREENSHOT_DIR, filename), Buffer.from(data, 'base64'));
}

async function main() {
  const chromeBin = findChromeBinary();
  const { server, url } = await startStaticServer();
  const { proc, wsUrl } = await spawnChrome(chromeBin);
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });

  const cdp = new CdpClient(ws);
  const consoleErrors = [];
  const pageErrors = [];

  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('DOM.enable', {}, sessionId);

    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') {
        const txt = (p.args || []).map((a) => a.value || a.description || '').join(' ');
        if (!txt.includes('fonts.googleapis') && !txt.includes('ERR_NAME_NOT_RESOLVED')) {
          consoleErrors.push(txt);
        }
      }
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      pageErrors.push(p.exceptionDetails?.text || 'exception');
    });

    await setViewport(cdp, sessionId, 1440, 900, false);
    await cdp.send('Page.navigate', { url }, sessionId);
    await sleep(900);

    // 1. Simplified Homepage Desktop
    await evalJs(cdp, sessionId, 'window.scrollTo(0, 0)');
    await sleep(250);
    await capture(cdp, sessionId, 'v2_01_homepage_simplified.png');

    // Verify no duplicate Hero live preview
    const hasOldHeroPreview = await evalJs(
      cdp,
      sessionId,
      `document.body.innerText.includes('Aperçu en direct · Plaque unifiée')`
    );
    if (hasOldHeroPreview) throw new Error('Redundant Hero live preview still present');

    // 2. Stepper - Vehicle Upload (Step 1)
    await evalJs(cdp, sessionId, `document.getElementById('parcours')?.scrollIntoView({behavior:'instant'})`);
    await sleep(250);
    await capture(cdp, sessionId, 'v2_02_stepper_vehicle_upload.png');

    // Responsive check across all 10 required widths on Step 1
    const widths = [320, 360, 375, 390, 414, 480, 768, 1024, 1280, 1440];
    const overflowReport = [];
    for (const w of widths) {
      await setViewport(cdp, sessionId, w, w < 768 ? 820 : 900, w < 768);
      await sleep(140);
      const ov = await evalJs(cdp, sessionId, `document.documentElement.scrollWidth - window.innerWidth`);
      overflowReport.push({ width: w, overflow: ov });
    }
    await setViewport(cdp, sessionId, 1440, 900, false);
    await sleep(200);

    // Click specimen demo button & fill form for NOT REQUIRED case (domestic old plate)
    await evalJs(
      cdp,
      sessionId,
      `Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Tester avec un spécimen démo'))?.click()`
    );
    await sleep(550);
    await evalJs(
      cdp,
      sessionId,
      `
      window.__setSel = (id, val) => {
        const el = document.getElementById(id);
        if (!el) return;
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
        setter.call(el, val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      window.__setSel('veh-category', 'normal_car');
      `
    );
    await sleep(150);
    await evalJs(cdp, sessionId, `window.__setSel('veh-situation', 'existing_morocco')`);
    await sleep(150);
    await evalJs(cdp, sessionId, `window.__setSel('veh-operation', 'none')`);
    await sleep(150);
    await evalJs(cdp, sessionId, `window.__setSel('veh-format', 'old_domestic_arabic')`);
    await sleep(150);
    await evalJs(
      cdp,
      sessionId,
      `
      (() => {
        window.__setSel('veh-use', 'national_only');
        const cb = document.querySelector('#parcours input[type="checkbox"]');
        if (cb && !cb.checked) cb.click();
      })();
      `
    );
    await sleep(200);
    await evalJs(cdp, sessionId, `document.getElementById('parcours')?.scrollIntoView({behavior:'instant'})`);
    await sleep(200);
    // 3. Completed vehicle form
    await capture(cdp, sessionId, 'v2_03_stepper_vehicle_completed.png');

    // Submit -> Step 2 (NOT REQUIRED)
    await evalJs(
      cdp,
      sessionId,
      `Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Vérifier mon éligibilité'))?.click()`
    );
    await sleep(350);
    await evalJs(cdp, sessionId, `document.getElementById('parcours')?.scrollIntoView({behavior:'instant'})`);
    await sleep(200);
    // 4. Eligibility result: not required
    await capture(cdp, sessionId, 'v2_04_eligibility_not_required.png');

    // Switch back to Step 1 -> select international old plate -> Step 2 (REQUIRED)
    await evalJs(
      cdp,
      sessionId,
      `Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Modifier mes informations'))?.click()`
    );
    await sleep(250);
    await evalJs(
      cdp,
      sessionId,
      `
      (() => {
        window.__setSel('veh-format', 'old_international_separate_ma');
        window.__setSel('veh-use', 'international');
        const cb = document.querySelector('#parcours input[type="checkbox"]');
        if (cb && !cb.checked) cb.click();
      })();
      `
    );
    await sleep(200);
    await evalJs(
      cdp,
      sessionId,
      `Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Vérifier mon éligibilité'))?.click()`
    );
    await sleep(350);
    // 5. Eligibility result: required
    await capture(cdp, sessionId, 'v2_05_eligibility_required.png');

    // Proceed to Step 3 — Unified Map & Plate Configurator
    await evalJs(
      cdp,
      sessionId,
      `Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Configurer ma plaque'))?.click()`
    );
    await sleep(400);
    const mapCount = await evalJs(
      cdp,
      sessionId,
      `document.querySelectorAll('[data-blakty-map-root="authoritative"]').length`
    );
    if (mapCount !== 1) throw new Error(`Expected exactly 1 authoritative map, found ${mapCount}`);

    await evalJs(cdp, sessionId, `document.getElementById('parcours')?.scrollIntoView({behavior:'instant'})`);
    await sleep(250);
    // 6. Unified Map/Configurator Desktop
    await capture(cdp, sessionId, 'v2_06_unified_configurator_desktop.png');

    // Select region Casablanca-Settat + prefecture code 6
    await evalJs(
      cdp,
      sessionId,
      `document.querySelector('[data-region-callout="casablanca-settat"]')?.dispatchEvent(new MouseEvent('click', {bubbles:true}))`
    );
    await sleep(300);
    await evalJs(
      cdp,
      sessionId,
      `document.querySelector('[data-pref-code="6"]')?.click()`
    );
    await sleep(300);
    const activeCode = await evalJs(
      cdp,
      sessionId,
      `document.querySelector('[data-active-plate-code]')?.textContent?.trim()`
    );
    if (activeCode !== '6') throw new Error(`Expected active plate code 6, got ${activeCode}`);
    // 7. Prefecture selected & compact plate summary updated
    await capture(cdp, sessionId, 'v2_07_prefecture_code_selected.png');

    // Scroll right panel compact plate summary into view cleanly
    await evalJs(
      cdp,
      sessionId,
      `document.querySelector('[data-active-plate-code]')?.scrollIntoView({behavior:'instant', block:'center'})`
    );
    await sleep(200);
    await capture(cdp, sessionId, 'v2_08_compact_plate_summary.png');

    // Mobile 390px Unified Map/Configurator
    await setViewport(cdp, sessionId, 390, 844, true);
    await evalJs(cdp, sessionId, `document.getElementById('parcours')?.scrollIntoView({behavior:'instant'})`);
    await sleep(250);
    // 9. Unified Map/Configurator Mobile
    await capture(cdp, sessionId, 'v2_09_unified_configurator_mobile.png');

    // Back to desktop -> Step 4 Checkout & Payment Selection
    await setViewport(cdp, sessionId, 1440, 900, false);
    await sleep(200);
    await evalJs(
      cdp,
      sessionId,
      `Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Continuer vers la commande'))?.click()`
    );
    await sleep(350);
    await evalJs(cdp, sessionId, `document.getElementById('parcours')?.scrollIntoView({behavior:'instant'})`);
    await sleep(200);
    // 10. Checkout
    await capture(cdp, sessionId, 'v2_10_checkout_step.png');

    // Scroll to payment selection inside Step 4
    await evalJs(
      cdp,
      sessionId,
      `Array.from(document.querySelectorAll('h3')).find(h => h.textContent?.includes('Mode de paiement'))?.scrollIntoView({behavior:'instant', block:'center'})`
    );
    await sleep(200);
    // 11. Payment selection
    await capture(cdp, sessionId, 'v2_11_payment_selection.png');

    // 12. Simplified Footer Desktop
    await evalJs(cdp, sessionId, `window.scrollTo(0, document.body.scrollHeight)`);
    await sleep(250);
    await capture(cdp, sessionId, 'v2_12_footer_simplified.png');

    // Responsive check on Step 4 too
    const step4Overflows = [];
    for (const w of [320, 390, 768, 1280]) {
      await setViewport(cdp, sessionId, w, w < 768 ? 820 : 900, w < 768);
      await sleep(140);
      const ov = await evalJs(cdp, sessionId, `document.documentElement.scrollWidth - window.innerWidth`);
      step4Overflows.push({ width: w, overflow: ov });
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          mapCount,
          activeCode,
          overflowReport,
          step4Overflows,
          consoleErrors,
          pageErrors,
          screenshotsCaptured: 12,
        },
        null,
        2
      )
    );
  } finally {
    ws.close();
    proc.kill('SIGTERM');
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
