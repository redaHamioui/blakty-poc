import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';

const DIST_DIR = path.join(process.cwd(), 'dist');
const SCREENSHOT_DIR = path.join(process.cwd(), 'docs', 'quality', 'screenshots');
const CHROME_CANDIDATES = [
  '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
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
      '--window-size=1280,800',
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
        resolve({ proc, wsUrl: match[1], stderr });
      }
    };
    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);
    proc.on('exit', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Chrome exited early with code ${code}. stderr:\n${stderr}`));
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
        if (msg.error) reject(new Error(`${msg.error.message} (${JSON.stringify(msg.error)})`));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }

  static async connect(browserWsUrl) {
    const portMatch = browserWsUrl.match(/127\.0\.0\.1:(\d+)/);
    const listUrl = `http://127.0.0.1:${portMatch[1]}/json/list`;
    const targets = await (await fetch(listUrl)).json();
    let pageTarget = targets.find((t) => t.type === 'page');
    if (!pageTarget) {
      pageTarget = await (
        await fetch(`http://127.0.0.1:${portMatch[1]}/json/new?about:blank`, { method: 'PUT' })
      ).json();
    }
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });
    return new CdpClient(ws);
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.text} ${res.exceptionDetails.exception?.description || ''}`);
    }
    return res.result?.value;
  }

  async setViewport(width, height, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 2,
      mobile,
    });
    await sleep(180);
  }

  async screenshot(filename, clip = undefined) {
    const params = { format: 'png' };
    if (clip) params.clip = { ...clip, scale: 1 };
    const { data } = await this.send('Page.captureScreenshot', params);
    const outPath = path.join(SCREENSHOT_DIR, filename);
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
    return outPath;
  }

  close() {
    this.ws.close();
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function scrollToSelector(cdp, selector, block = 'start') {
  return cdp.eval(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    el.scrollIntoView({ behavior: 'instant', block: ${JSON.stringify(block)} });
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  })()`);
}

async function run() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const { server, url } = await startStaticServer();
  const chromeBin = findChromeBinary();
  const { proc, wsUrl } = await spawnChrome(chromeBin);
  let cdp;

  const report = {
    chromeBin,
    url,
    consoleErrors: [],
    pageExceptions: [],
    mapChecks: {},
    interactions: {},
    viewports: [],
    screenshots: [],
  };

  try {
    cdp = await CdpClient.connect(wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('DOM.enable');

    cdp.on('Runtime.consoleAPICalled', (params) => {
      if (params.type === 'error') {
        report.consoleErrors.push(params.args.map((a) => a.value || a.description || '').join(' '));
      }
    });
    cdp.on('Runtime.exceptionThrown', (params) => {
      report.pageExceptions.push(params.exceptionDetails.text + ' ' + (params.exceptionDetails.exception?.description || ''));
    });

    await cdp.setViewport(1280, 800, false);
    const loadPromise = new Promise((resolve) => cdp.on('Page.loadEventFired', resolve));
    await cdp.send('Page.navigate', { url });
    await loadPromise;
    await sleep(600);

    // 1. Structural map & code visibility checks
    report.mapChecks = await cdp.eval(`(() => {
      const mapRoots = document.querySelectorAll('[data-blakty-map-root]');
      const polygons = document.querySelectorAll('[data-region-id]');
      const callouts = Array.from(document.querySelectorAll('[data-region-callout]'));
      const calloutSummaries = callouts.map(el => {
        const rectEl = el.querySelector('rect');
        const rectBox = rectEl ? rectEl.getBBox() : null;
        const textBoxes = Array.from(el.querySelectorAll('text')).map(t => {
          const b = t.getBBox();
          return {
            text: t.textContent?.trim(),
            overflowRight: rectBox ? Math.max(0, Math.round((b.x + b.width) - (rectBox.x + rectBox.width))) : 0,
            overflowBottom: rectBox ? Math.max(0, Math.round((b.y + b.height) - (rectBox.y + rectBox.height))) : 0,
          };
        });
        return {
          regionId: el.getAttribute('data-region-callout'),
          text: textBoxes.map(t => t.text).join(' | '),
          maxOverflowRight: Math.max(0, ...textBoxes.map(t => t.overflowRight)),
          maxOverflowBottom: Math.max(0, ...textBoxes.map(t => t.overflowBottom)),
        };
      });
      const svgsWithMapPaths = Array.from(document.querySelectorAll('svg')).filter(
        svg => svg.querySelectorAll('[data-region-id]').length > 0
      ).length;
      const anyCalloutOverflow = calloutSummaries.some(c => c.maxOverflowRight > 0 || c.maxOverflowBottom > 0);
      return {
        mapRootCount: mapRoots.length,
        svgsWithMapPaths,
        polygonCount: polygons.length,
        calloutCount: callouts.length,
        allCalloutsShowCodes: calloutSummaries.every(c => /Codes\\s*:\\s*\\d/.test(c.text)),
        anyCalloutOverflow,
        calloutSummaries,
        heroMapCount: document.querySelector('#accueil > section')?.querySelectorAll('[data-blakty-map-root]').length ?? 0,
      };
    })()`);

    // 01 Homepage desktop
    await cdp.eval('window.scrollTo(0, 0)');
    await sleep(250);
    report.screenshots.push(await cdp.screenshot('01_home_desktop.png'));

    // 03 Configurator desktop
    await scrollToSelector(cdp, '#configurateur', 'start');
    await sleep(250);
    report.screenshots.push(await cdp.screenshot('03_configurator_desktop.png'));

    // 05 Full map before selection
    await scrollToSelector(cdp, '[data-blakty-map-root="authoritative"]', 'center');
    await sleep(250);
    report.screenshots.push(await cdp.screenshot('05_map_before_selection.png'));

    // 08 Zoomed clip of SVG map showing visible registration codes (page coords)
    const svgBox = await cdp.eval(`(() => {
      const el = document.querySelector('[data-blakty-map-root="authoritative"] svg[role="group"]');
      if (!el) return null;
      el.scrollIntoView({ behavior: 'instant', block: 'center' });
      const r = el.getBoundingClientRect();
      return {
        x: Math.max(0, Math.round(r.x + window.scrollX - 10)),
        y: Math.max(0, Math.round(r.y + window.scrollY - 10)),
        width: Math.round(r.width + 20),
        height: Math.round(r.height + 20),
      };
    })()`);
    await sleep(200);
    if (svgBox) {
      report.screenshots.push(await cdp.screenshot('08_visible_registration_code.png', svgBox));
    }

    // 06 Map after selecting Casablanca-Settat via SVG callout click
    const casaClicked = await cdp.eval(`(() => {
      const el = document.querySelector('[data-region-callout="casablanca-settat"]');
      if (!el) return false;
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    })()`);
    await sleep(300);
    report.interactions.afterCasaClick = await cdp.eval(`(() => {
      const mapEl = document.querySelector('[data-blakty-map-root="authoritative"]');
      const activeSelect = document.querySelector('#region-select-embedded');
      return {
        clicked: ${casaClicked},
        regionSelectValue: activeSelect?.value ?? null,
        hasStaleWarning: document.body.innerText.includes('La région affichée sur la carte a changé') || (mapEl?.innerText.includes('Sélectionnez une préfecture') ?? false),
        codeBoxPresentBeforePref: !!document.querySelector('[data-active-plate-code]'),
      };
    })()`);
    await scrollToSelector(cdp, '[data-blakty-map-root="authoritative"]', 'center');
    await sleep(200);
    report.screenshots.push(await cdp.screenshot('06_map_after_region_click.png'));

    // 07 Select prefecture Casablanca Anfa (code 6)
    await cdp.eval(`(() => {
      const btn = document.querySelector('[data-pref-code="6"]');
      if (btn) btn.click();
    })()`);
    await sleep(300);
    report.interactions.afterPref6Click = await cdp.eval(`(() => {
      const codeBadge = document.querySelector('[data-active-plate-code]')?.textContent?.trim() ?? null;
      const prefSelect = document.querySelector('#cfg-pref')?.value ?? null;
      const mainPlateAria = Array.from(document.querySelectorAll('svg[role="img"]'))
        .map(s => s.getAttribute('aria-label') || '')
        .filter(a => a.includes('Plaque marocaine'));
      return { codeBadge, prefSelect, mainPlateAria };
    })()`);
    await scrollToSelector(cdp, '[data-blakty-map-root="authoritative"]', 'center');
    await sleep(200);
    report.screenshots.push(await cdp.screenshot('07_prefecture_selection.png'));

    // 09 Plate preview after selection (scroll to live SVG plate configurator box)
    await cdp.eval(`(() => {
      const el = document.querySelector('#cfg-pref');
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' });
    })()`);
    await sleep(250);
    report.screenshots.push(await cdp.screenshot('09_plate_preview_after_selection.png'));

    // 10 Express document-upload step (advance Checkout Step 1 -> Step 2 -> Step 3)
    await cdp.eval(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const expressBtn = btns.find(b => b.textContent?.includes('OPTION 2'));
      if (expressBtn) expressBtn.click();
    })()`);
    await sleep(250);
    await scrollToSelector(cdp, '#commande', 'start');
    await sleep(200);
    // Step 1 -> Step 2
    await cdp.eval(`(() => {
      const next = Array.from(document.querySelectorAll('#commande button')).find(b => b.textContent?.includes('Continuer'));
      if (next) next.click();
    })()`);
    await sleep(250);
    // Fill synthetic Step 2 delivery fields via React native setter
    await cdp.eval(`(() => {
      function setVal(selector, val) {
        const el = document.querySelector(selector);
        if (!el) return;
        const setter = Object.getOwnPropertyDescriptor(el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype, 'value').set;
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      setVal('#ord-name', 'Test Client QA');
      setVal('#ord-wa', '0625107400');
      setVal('#ord-addr', 'Boulevard Mohammed V, Oujda');
    })()`);
    await sleep(200);
    // Step 2 -> Step 3
    await cdp.eval(`(() => {
      const next = Array.from(document.querySelectorAll('#commande button')).find(b => b.textContent?.includes('Continuer'));
      if (next) next.click();
    })()`);
    await sleep(300);
    await scrollToSelector(cdp, '#commande', 'start');
    await sleep(200);
    report.interactions.step3Visible = await cdp.eval(`document.querySelector('#commande')?.innerText.includes('Étape 3') ?? false`);
    report.screenshots.push(await cdp.screenshot('10_express_document_upload.png'));

    // Upload a tiny valid 1x1 PNG file via CDP to test real KYC step transition -> Step 4
    const tmpPngPath = '/tmp/blakty_qa_test_cg.png';
    const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    fs.writeFileSync(tmpPngPath, Buffer.from(pngBase64, 'base64'));
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#commande input[type="file"]' });
    if (nodeId) {
      await cdp.send('DOM.setFileInputFiles', { nodeId, files: [tmpPngPath] });
      await sleep(1400);
    }
    try { fs.unlinkSync(tmpPngPath); } catch { /* ignore */ }

    // Step 3 -> Step 4 (Payment selection)
    await cdp.eval(`(() => {
      const next = Array.from(document.querySelectorAll('#commande button')).find(b => b.textContent?.includes('Continuer'));
      if (next && !next.disabled) next.click();
    })()`);
    await sleep(350);
    report.interactions.step4Visible = await cdp.eval(`document.querySelector('#commande')?.innerText.includes('Étape 4') ?? false`);
    await cdp.eval(`(() => {
      const el = document.querySelector('#commande');
      if (!el) return;
      const paymentHeading = Array.from(el.querySelectorAll('h3, h4, p, span'))
        .find(n => /Mode de paiement|Paiement sécurisé|Paiement à la livraison/i.test(n.textContent || ''));
      if (paymentHeading) paymentHeading.scrollIntoView({ behavior: 'instant', block: 'center' });
      else el.scrollIntoView({ behavior: 'instant', block: 'start' });
    })()`);
    await sleep(250);
    report.screenshots.push(await cdp.screenshot('11_payment_selection.png'));

    // 12 Add accessory & open Cart Drawer
    await cdp.eval(`(() => {
      const addBtns = Array.from(document.querySelectorAll('#accessoires button'))
        .filter(b => /Ajouter/i.test(b.textContent || ''));
      if (addBtns[0]) addBtns[0].click();
    })()`);
    await sleep(250);
    await cdp.eval(`(() => {
      const cartBtn = document.querySelector('button[aria-label="Ouvrir le panier"]');
      if (cartBtn) cartBtn.click();
    })()`);
    await sleep(350);
    report.screenshots.push(await cdp.screenshot('12_cart_drawer.png'));
    // Close cart drawer
    await cdp.eval(`(() => {
      const closeBtn = document.querySelector('button[aria-label="Fermer le panier"]');
      if (closeBtn) closeBtn.click();
    })()`);
    await sleep(200);

    // 13 Footer desktop
    await cdp.eval('window.scrollTo(0, document.documentElement.scrollHeight)');
    await sleep(250);
    report.screenshots.push(await cdp.screenshot('13_footer_desktop.png'));

    // Switch back to manual mode so mobile configurator/map screenshots show the map too
    await cdp.eval(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const opt1 = btns.find(b => b.textContent?.includes('OPTION 1'));
      if (opt1) opt1.click();
    })()`);
    await sleep(250);

    // 15 Admin Orders & 16 Admin Payments (Desktop 1280×800)
    await cdp.eval('window.scrollTo(0, 0)');
    await sleep(200);
    await cdp.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('header button')).find(b => b.textContent?.trim().startsWith('Admin'));
      if (btn) btn.click();
    })()`);
    await sleep(450);
    report.screenshots.push(await cdp.screenshot('15_admin_orders.png'));

    await cdp.eval(`(() => {
      const tabs = Array.from(document.querySelectorAll('button'));
      const payTab = tabs.find(b => /Paiements/i.test(b.textContent || ''));
      if (payTab) payTab.click();
    })()`);
    await sleep(400);
    report.screenshots.push(await cdp.screenshot('16_admin_payments.png'));

    // Return to storefront for responsive viewport sweep
    await cdp.eval(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const back = btns.find(b => /Boutique|Retour/i.test(b.textContent || ''));
      if (back) back.click();
    })()`);
    await sleep(400);

    // Test all 10 required viewports for horizontal overflow
    const viewportWidths = [320, 360, 375, 390, 414, 480, 768, 1024, 1280, 1440];
    for (const width of viewportWidths) {
      const height = width < 768 ? 844 : 800;
      const mobile = width < 768;
      await cdp.setViewport(width, height, mobile);
      const metrics = await cdp.eval(`({
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        overflowPx: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        mapRootCount: document.querySelectorAll('[data-blakty-map-root]').length,
      })`);
      report.viewports.push({ width, height, mobile, ...metrics });

      if (width === 390) {
        await cdp.eval('window.scrollTo(0, 0)');
        await sleep(250);
        report.screenshots.push(await cdp.screenshot('02_home_mobile.png'));

        await scrollToSelector(cdp, '#configurateur', 'start');
        await sleep(250);
        report.screenshots.push(await cdp.screenshot('04_configurator_mobile.png'));

        await cdp.eval('window.scrollTo(0, document.documentElement.scrollHeight)');
        await sleep(250);
        report.screenshots.push(await cdp.screenshot('14_footer_mobile.png'));
      }
    }

    console.log(JSON.stringify(report, null, 2));
  } finally {
    if (cdp) {
      try { cdp.close(); } catch { /* ignore */ }
    }
    try { proc.kill('SIGTERM'); } catch { /* ignore */ }
    server.close();
  }
}

run().catch((err) => {
  console.error('BROWSER_ACCEPTANCE_FAILED:', err.message || err);
  process.exit(1);
});
