// Usage: node scripts/shot.mjs <url> <out.png> [selector] [width] [height]
import { chromium } from '@playwright/test';
const [url, out, selector, w = '1100', h = '900'] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
// dev only: hide Vite's error overlay caused by unrelated modules
await page.addStyleTag({ content: 'vite-error-overlay{display:none!important}' });
await page.waitForTimeout(300);
if (selector) await page.locator(selector).first().screenshot({ path: out });
else await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log('saved', out);
