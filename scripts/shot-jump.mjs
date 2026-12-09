// Dev: play the frog-jump game and capture mid-hop and landed frames.
import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 900 }, deviceScaleFactor: 1.5 });
await p.goto('http://localhost:5174/play/frogjump'); await p.evaluate(() => localStorage.removeItem('mathshoes:v1:play:frogjump')); await p.reload(); await p.waitForTimeout(600);
const line = p.locator('.game-line');
const jump = (t) => p.locator(`main button[data-speak*="${t}"]`).first();
console.log(await p.locator('main button').evaluateAll((bs) => bs.map((b) => b.getAttribute('data-speak')).join(' | ')));
await jump('跳 5').click().catch(() => jump('跳5').click()); await p.waitForTimeout(250);
await line.screenshot({ path: 'docs/screenshots/jump-mid.png' });
await p.waitForTimeout(600);
await line.screenshot({ path: 'docs/screenshots/jump-landed.png' });
await jump('往前跳 2').click(); await p.waitForTimeout(900);
await p.locator('main').screenshot({ path: 'docs/screenshots/jump-home.png' });
await b.close();
