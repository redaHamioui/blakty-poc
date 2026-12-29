import fs from 'node:fs';
import path from 'node:path';

/**
 * Playwright screenshot harness for baseline & post-remediation visual review.
 * Usage:
 *   BASE_URL=http://127.0.0.1:3000 OUT_DIR=.ui-audit/screens/after node scripts/screenshot.mjs
 */
const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:3000';
const OUT_DIR = process.env.OUT_DIR || '.ui-audit/screens/after';
const PAGES = [
  { name: 'home', path: '/' },
  { name: 'discover', path: '/trouver-un-graveur' },
  { name: 'partner', path: '/graveur' },
  { name: 'onboarding', path: '/partenaires' },
  { name: 'admin', path: '/admin/settings' },
];
const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];
const LANGS = ['fr', 'ar'];

async function main() {
  const { chromium } = await import('playwright');
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const overflows = [];

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      for (const p of PAGES) {
        for (const lang of LANGS) {
          await page.goto(`${BASE_URL}${p.path}`, { waitUntil: 'networkidle' });
          if (lang === 'ar') {
            const arBtn = page.getByRole('button', { name: /التبديل إلى العربية/i });
            if (await arBtn.isVisible().catch(() => false)) {
              await arBtn.click();
              await page.waitForTimeout(150);
            }
          }
          const overflow = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }));
          if (overflow.scrollWidth > overflow.innerWidth) {
            overflows.push({ page: p.name, vp: `${vp.width}x${vp.height}`, lang, ...overflow });
          }
          const file = path.join(OUT_DIR, `${p.name}_${vp.width}x${vp.height}_${lang}.png`);
          await page.screenshot({ path: file, fullPage: true });
        }
      }
    }

    if (overflows.length > 0) {
      console.error('HORIZONTAL_OVERFLOWS:', JSON.stringify(overflows, null, 2));
      process.exitCode = 1;
    } else {
      console.log(`Captured ${PAGES.length * VIEWPORTS.length * LANGS.length} screenshots into ${OUT_DIR} — 0 horizontal overflows.`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
