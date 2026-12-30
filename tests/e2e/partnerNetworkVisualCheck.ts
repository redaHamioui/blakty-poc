import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import express from 'express';
import { createBlaktyApp } from '../../server/createApp.ts';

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

function findChromeBinary() {
  for (const bin of CHROME_CANDIDATES) if (fs.existsSync(bin)) return bin;
  throw new Error('No Chromium binary found');
}

function spawnChrome(chromeBin: string) {
  return new Promise<{ proc: ReturnType<typeof spawn>; wsUrl: string }>((resolve, reject) => {
    const proc = spawn(
      chromeBin,
      ['--headless=new', '--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--remote-debugging-port=0', '--window-size=1440,900', 'about:blank'],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let buffer = '';
    const timer = setTimeout(() => { proc.kill(); reject(new Error('Chrome timeout')); }, 15000);
    const onData = (chunk: Buffer) => {
      buffer += chunk.toString();
      const match = buffer.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) { clearTimeout(timer); resolve({ proc, wsUrl: match[1] }); }
    };
    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);
  });
}

class Cdp {
  private ws: WebSocket;
  private id = 1;
  private pending = new Map<number, { resolve: (v: any) => void; reject: (e: any) => void }>();
  constructor(url: string) {
    this.ws = new WebSocket(url);
    this.ws.addEventListener('message', (e) => {
      const msg = JSON.parse(String(e.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
      }
    });
  }
  async open() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise<void>((res, rej) => {
      this.ws.addEventListener('open', () => res(), { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
  }
  send(method: string, params: Record<string, any> = {}) {
    const id = this.id++;
    return new Promise<any>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression: string) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval err');
    return r.result?.value;
  }
  async shot(name: string) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SCREENSHOT_DIR, name), Buffer.from(data, 'base64'));
  }
  close() { this.ws.close(); }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const { app } = createBlaktyApp({ allowInMemoryOnly: true });
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) { res.status(404).json({ error: 'Not found' }); return; }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
  const server = await new Promise<ReturnType<typeof app.listen>>((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;
  const { proc, wsUrl } = await spawnChrome(findChromeBinary());

  try {
    const root = new Cdp(wsUrl);
    await root.open();
    const { targetInfos } = await root.send('Target.getTargets');
    const tid = targetInfos.find((t: any) => t.type === 'page')?.targetId;
    root.close();

    const page = new Cdp(wsUrl.replace(/\/devtools\/browser\/.*/, `/devtools/page/${tid}`));
    await page.open();
    await page.send('Page.enable');
    await page.send('Runtime.enable');

    // 1. Storefront #reseau-local (1440px)
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await page.send('Page.navigate', { url: `${baseUrl}/#reseau-local` });
    await sleep(1200);
    await page.eval(`document.getElementById('reseau-local')?.scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(500);
    await page.shot('partner_01_map_3modes_1440.png');

    const blueMap = await page.eval(`(() => {
      let c = 0;
      for (const el of Array.from(document.querySelectorAll('#reseau-local *'))) {
        const cs = getComputedStyle(el);
        for (const p of ['color', 'backgroundColor', 'borderTopColor']) {
          const m = (cs[p] || '').match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/);
          if (m && +m[3] > +m[1] + 25 && +m[3] > +m[2] + 15) c++;
        }
      }
      return c;
    })()`);

    // 2. Espace Graveur (/graveur) pilot login + mobile 390px
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await page.send('Page.navigate', { url: `${baseUrl}/graveur` });
    await sleep(900);
    await page.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Al-Maghreb'));
      if (btn) btn.click();
    })()`);
    await sleep(900);
    const overflow390 = await page.eval(`Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)`);
    await page.shot('partner_02_graveur_mobile_390.png');

    console.log(JSON.stringify({ ok: true, blueMap, overflow390 }, null, 2));
    page.close();
  } finally {
    proc.kill();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
