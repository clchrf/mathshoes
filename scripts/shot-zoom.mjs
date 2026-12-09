// Dev: high-res crop of a page region (for checking zhuyin details).
import { chromium } from '@playwright/test';
const [url, out, sel, w] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +(w ?? 800), height: 900 }, deviceScaleFactor: 3 });
await p.goto(url); await p.waitForTimeout(700);
await p.locator(sel).first().screenshot({ path: out }); await b.close();
