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
  throw new Error('No Chromium binary found');
}

function spawnChrome(chromeBin) {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      chromeBin,
      [
        '--headless=new',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--hide-scrollbars',
        '--remote-debugging-port=0',
        '--window-size=1440,900',
        'about:blank',
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );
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
      stderr += chunk.toString();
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
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }, sessionId);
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

    // 1. Desktop 1440x900 initial viewport — check full map fits above fold
    await setViewport(cdp, sessionId, 1440, 900, false);
    await cdp.send('Page.navigate', { url }, sessionId);
    await sleep(900);

    const foldCheck1440 = await evalJs(
      cdp,
      sessionId,
      `(() => {
        const svgs = Array.from(document.querySelectorAll('[data-blakty-map-root="authoritative"] svg'));
        const svg = svgs.sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height)[0] || null;
        const rect = svg ? svg.getBoundingClientRect() : null;
        const headerRect = document.querySelector('header')?.getBoundingClientRect();
        const sectionRect = document.getElementById('configurateur')?.getBoundingClientRect();
        const bgImg = document.querySelector('#configurateur img');
        const bodyText = document.body.innerText;
        return {
          mapCount: document.querySelectorAll('[data-blakty-map-root="authoritative"]').length,
          svgHeight: rect ? Math.round(rect.height) : null,
          svgBottom: rect ? Math.round(rect.bottom) : null,
          viewportHeight: window.innerHeight,
          fitsAboveFold: rect ? rect.height > 200 && rect.bottom <= window.innerHeight : false,
          headerToHeroGapPx: headerRect && sectionRect ? Math.round(sectionRect.top - headerRect.bottom) : null,
          oldEyebrowGone: !bodyText.includes('IDENTITÉ ORIENTALE MAROCAINE'),
          hasSlogan: bodyText.includes('Chez Blakty, grave ta plaque depuis chez toi.'),
          hasMicroSlogans: bodyText.includes('Commande guidée · Vérification carte grise · Livraison suivie.'),
          heroBgLoaded: bgImg ? (bgImg.complete && bgImg.naturalWidth > 0) : false,
          hasPrimaryBtn: bodyText.includes('Télécharger ma carte grise'),
          hasDirectBtn: bodyText.includes('Commander une plaque'),
          hasAccBtn: bodyText.includes('Voir les accessoires'),
        };
      })()`
    );
    if (foldCheck1440.mapCount !== 1) throw new Error(`Expected 1 map, got ${foldCheck1440.mapCount}`);
    if (!foldCheck1440.oldEyebrowGone || !foldCheck1440.hasSlogan || !foldCheck1440.hasMicroSlogans) {
      throw new Error(`Hero copy assertion failed: ${JSON.stringify(foldCheck1440)}`);
    }
    if (!foldCheck1440.heroBgLoaded) {
      throw new Error(`Hero background plate collage image did not load: ${JSON.stringify(foldCheck1440)}`);
    }
    if (!foldCheck1440.hasPrimaryBtn || !foldCheck1440.hasDirectBtn || !foldCheck1440.hasAccBtn) {
      throw new Error(`Missing hero buttons: ${JSON.stringify(foldCheck1440)}`);
    }
    await capture(cdp, sessionId, 'v4_01_hero_above_fold_1440.png');

    // Dark-mode hero check
    await evalJs(cdp, sessionId, `document.querySelector('button[aria-label="Mode sombre"]')?.click()`);
    await sleep(220);
    await capture(cdp, sessionId, 'v4_09_hero_dark_1440.png');
    await evalJs(cdp, sessionId, `document.querySelector('button[aria-label="Mode clair"]')?.click()`);
    await sleep(220);

    // 2. Desktop 1280x860 initial viewport
    await setViewport(cdp, sessionId, 1280, 860, false);
    await evalJs(cdp, sessionId, 'window.scrollTo(0, 0)');
    await sleep(200);
    await capture(cdp, sessionId, 'v4_02_hero_above_fold_1280.png');

    // 3. Overflow check across 9 widths
    const overflowReport = [];
    for (const w of [320, 360, 375, 390, 414, 768, 1024, 1280, 1440]) {
      await setViewport(cdp, sessionId, w, w < 768 ? 844 : 900, w < 768);
      await sleep(130);
      const ov = await evalJs(cdp, sessionId, 'document.documentElement.scrollWidth - window.innerWidth');
      overflowReport.push({ width: w, overflow: ov });
    }

    // 4. Mobile 390px hero
    await setViewport(cdp, sessionId, 390, 844, true);
    await evalJs(cdp, sessionId, 'window.scrollTo(0, 0)');
    await sleep(220);
    await capture(cdp, sessionId, 'v4_03_hero_mobile_390.png');

    // 5. Geo stepper Step 1 -> click map region -> Step 2 -> click code 6 -> Step 3
    await setViewport(cdp, sessionId, 1440, 900, false);
    await evalJs(cdp, sessionId, `document.getElementById('geo-stepper')?.scrollIntoView({behavior:'instant'})`);
    await sleep(220);
    await capture(cdp, sessionId, 'v4_04_geo_stepper_step1.png');

    await evalJs(
      cdp,
      sessionId,
      `document.querySelector('[data-region-callout="casablanca-settat"]')?.dispatchEvent(new MouseEvent('click', {bubbles:true}))`
    );
    await sleep(260);
    await evalJs(cdp, sessionId, `document.getElementById('geo-stepper')?.scrollIntoView({behavior:'instant'})`);
    await sleep(200);
    await capture(cdp, sessionId, 'v4_05_geo_stepper_step2.png');

    await evalJs(cdp, sessionId, `document.querySelector('[data-pref-code="6"]')?.click()`);
    await sleep(260);
    const activeCode = await evalJs(
      cdp,
      sessionId,
      `document.querySelector('[data-active-plate-code]')?.textContent?.trim()`
    );
    if (activeCode !== '6') throw new Error(`Expected activeCode 6, got ${activeCode}`);
    await capture(cdp, sessionId, 'v4_06_geo_stepper_step3_code.png');

    // 6. Radio selection: Vérifier mon éligibilité blocks check WITHOUT carte grise
    await evalJs(cdp, sessionId, `document.getElementById('parcours')?.scrollIntoView({behavior:'instant'})`);
    await sleep(250);
    await evalJs(
      cdp,
      sessionId,
      `Array.from(document.querySelectorAll('#parcours button')).find(b => b.textContent?.includes('Vérifier mon éligibilité'))?.click()`
    );
    await sleep(250);
    const blockedMsg = await evalJs(
      cdp,
      sessionId,
      `document.querySelector('#parcours [role="alert"]')?.textContent || ''`
    );
    if (!blockedMsg.includes('carte grise')) {
      throw new Error(`Expected carte grise required alert, got: ${blockedMsg}`);
    }
    await capture(cdp, sessionId, 'v4_07_radio_eligibility_blocked.png');

    // 7. Radio selection: Commander une plaque skips upload & eligibility straight to Step 3
    await evalJs(
      cdp,
      sessionId,
      `document.querySelector('input[name="blakty-journey-mode"][value="direct_order"]')?.click()`
    );
    await sleep(300);
    const directOrderText = await evalJs(cdp, sessionId, `document.getElementById('parcours')?.innerText || ''`);
    if (!directOrderText.includes('Vérifiez votre sélection avant de commander')) {
      throw new Error('Selecting direct_order radio did not skip directly to Step 3');
    }
    await evalJs(cdp, sessionId, `document.getElementById('parcours')?.scrollIntoView({behavior:'instant'})`);
    await sleep(220);
    await capture(cdp, sessionId, 'v4_08_radio_direct_order.png');

    console.log(
      JSON.stringify(
        {
          ok: true,
          foldCheck1440,
          activeCode,
          eligibilityBlockedWithoutDoc: true,
          directOrderSkippedUpload: true,
          overflowReport,
          consoleErrors,
          pageErrors,
          screenshotsCaptured: 8,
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
