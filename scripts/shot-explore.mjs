import { chromium } from '@playwright/test';
const [url, out, w, h, run] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
await p.goto(url); await p.evaluate((r) => localStorage.setItem('mathshoes:v1:explore-run', r), run); await p.reload(); await p.waitForTimeout(800);
await p.addStyleTag({ content: 'vite-error-overlay{display:none!important}' });
console.log('hscroll', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
await p.screenshot({ path: out, fullPage: true }); await b.close();
