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
  for (const bin of CHROME_CANDIDATES) {
    if (fs.existsSync(bin)) return bin;
  }
  throw new Error('No Chromium binary found');
}

function spawnChrome(chromeBin: string) {
  return new Promise<{ proc: ReturnType<typeof spawn>; wsUrl: string }>((resolve, reject) => {
    const proc = spawn(
      chromeBin,
      [
        '--headless=new',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--remote-debugging-port=0',
        '--window-size=1440,900',
        'about:blank',
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );

    let buffer = '';
    const timer = setTimeout(() => {
      proc.kill();
      reject(new Error(`Timed out waiting for Chrome DevTools URL. Output: ${buffer}`));
    }, 15000);

    const onData = (chunk: Buffer) => {
      buffer += chunk.toString();
      const match = buffer.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve({ proc, wsUrl: match[1] });
      }
    };

    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);
    proc.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

class CdpClient {
  private ws: WebSocket;
  private nextId = 1;
  private pending = new Map<number, { resolve: (v: any) => void; reject: (e: any) => void }>();
  private eventHandlers = new Map<string, Array<(p: any) => void>>();

  constructor(wsUrl: string) {
    this.ws = new WebSocket(wsUrl);
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        const handlers = this.eventHandlers.get(msg.method) || [];
        for (const fn of handlers) fn(msg.params);
      }
    });
  }

  async open() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise<void>((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve(), { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
  }

  on(method: string, handler: (p: any) => void) {
    const arr = this.eventHandlers.get(method) || [];
    arr.push(handler);
    this.eventHandlers.set(method, arr);
  }

  send(method: string, params: Record<string, any> = {}) {
    const id = this.nextId++;
    return new Promise<any>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression: string) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Evaluation failed');
    }
    return res.result?.value;
  }

  async screenshot(filename: string, fullPage = false) {
    const { data } = await this.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: fullPage,
    });
    fs.writeFileSync(path.join(SCREENSHOT_DIR, filename), Buffer.from(data, 'base64'));
  }

  close() {
    this.ws.close();
  }
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const { app } = createBlaktyApp({ allowInMemoryOnly: true });
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const baseUrl = typeof addr === 'object' && addr ? `http://127.0.0.1:${addr.port}` : '';

  const seedRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customer: {
        fullName: 'Amine Benali',
        phone: '+212612345678',
        city: 'Oujda',
        address: 'Bd Mohammed V, Oujda',
        type: 'b2c',
      },
      plate: {
        format: 'car-front',
        specialKind: 'standard',
        number: '12345',
        arabicLetter: 'أ',
        prefectureCode: 48,
        quantityMode: 'pair',
      },
      accessoryIds: ['kit-rivets-29'],
      requiresKyc: true,
    }),
  });
  const seeded = await seedRes.json();
  if (!seedRes.ok) throw new Error(`Seed order failed: ${JSON.stringify(seeded)}`);

  const chromeBin = findChromeBinary();
  const { proc, wsUrl } = await spawnChrome(chromeBin);
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  try {
    const client = new CdpClient(wsUrl);
    await client.open();
    const { targetInfos } = await client.send('Target.getTargets');
    const pageTarget = targetInfos.find((t: any) => t.type === 'page') || (await client.send('Target.createTarget', { url: 'about:blank' }));
    const targetId = pageTarget.targetId;
    const { wsUrl: _unused } = { wsUrl };
    const wsPageUrl = wsUrl.replace(/\/devtools\/browser\/.*/, `/devtools/page/${targetId}`);
    client.close();

    const page = new CdpClient(wsPageUrl);
    await page.open();
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    page.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleErrors.push(p.args.map((a: any) => a.value || a.description).join(' '));
    });
    page.on('Runtime.exceptionThrown', (p) => {
      pageErrors.push(p.exceptionDetails?.text || 'exception');
    });

    await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await page.send('Page.navigate', { url: `${baseUrl}/admin/settings` });
    await sleep(1200);

    await page.screenshot('admin_01_auth_1440.png');

    // Fill initial setup form via React-compatible native setter
    await page.eval(`(() => {
      const setVal = (el, val) => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const inputs = Array.from(document.querySelectorAll('input'));
      const emailInput = inputs.find(i => i.type === 'email');
      const pwInputs = inputs.filter(i => i.type === 'password');
      if (emailInput) setVal(emailInput, 'admin@blakty.test');
      for (const pw of pwInputs) setVal(pw, 'BlaktyTest#2026');
      const btn = document.querySelector('button[type="submit"]');
      if (btn) btn.click();
      return { foundInputs: inputs.length, pwCount: pwInputs.length, hasBtn: Boolean(btn) };
    })()`);

    await sleep(1200);
    await page.screenshot('admin_02_pricing_1440.png');

    // Switch to Commandes & KYC tab
    await page.eval(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const tab = btns.find(b => b.textContent && b.textContent.includes('Commandes & KYC'));
      if (tab) tab.click();
      return Boolean(tab);
    })()`);
    await sleep(1000);

    // Click first order row to open detail & KYC panel
    await page.eval(`(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const detail = btns.find(b => b.textContent && (b.textContent.includes('Traiter') || b.textContent.includes('Ouvrir') || b.textContent.includes('BK-')));
      if (detail) detail.click();
      return Boolean(detail);
    })()`);
    await sleep(800);
    await page.screenshot('admin_03_orders_kyc_1440.png');

    // Also capture General/RBAC tab sanity check
    const loadedTabs = await page.eval(`Array.from(document.querySelectorAll('button')).filter(b => /Tarification|Commandes & KYC|Général|Paiement|Légal|Comptes|Intégrations/.test(b.textContent || '')).map(b => b.textContent?.trim())`);

    // Check overflow across widths
    const widths = [320, 390, 768, 1280, 1440];
    const overflowReport: Array<{ width: number; overflow: number }> = [];
    for (const width of widths) {
      await page.send('Emulation.setDeviceMetricsOverride', {
        width,
        height: width < 768 ? 844 : 900,
        deviceScaleFactor: 1,
        mobile: width < 768,
      });
      await sleep(250);
      const overflow = await page.eval(`Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)`);
      overflowReport.push({ width, overflow });
      if (width === 390) {
        await page.screenshot('admin_04_orders_mobile_390.png');
      }
    }

    // Check blue hues in computed styles on visible elements
    const blueCount = await page.eval(`(() => {
      let count = 0;
      const els = Array.from(document.querySelectorAll('*'));
      for (const el of els) {
        const cs = getComputedStyle(el);
        for (const prop of ['color', 'backgroundColor', 'borderTopColor']) {
          const m = (cs[prop] || '').match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/);
          if (m) {
            const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
            if (b > r + 25 && b > g + 15) count++;
          }
        }
      }
      return count;
    })()`);

    console.log(JSON.stringify({ ok: true, loadedTabs, overflowReport, blueCount, consoleErrors, pageErrors }, null, 2));
    page.close();
  } finally {
    proc.kill();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
