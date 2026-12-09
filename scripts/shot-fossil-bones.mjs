// Dev: each dinosaur's dug-up bones (site + boxes) and the assembly, as screenshots.
import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1000, height: 1100 }, deviceScaleFactor: 1.25 })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:5174/play/fossil');
const set = (st) => p.evaluate((st) => localStorage.setItem('mathshoes:v1:play:fossil', JSON.stringify({ level: 'two', bones: 20, seed: 7, dirt: 0, packed: 0, selected: null, confirmed: null, hint: false, found: 0, dino: 0, ...st })), st);
for (let dino = 0; dino < 4; dino++) {
  await set({ dino, found: dino, packed: 8 });
  await p.reload(); await p.waitForTimeout(700);
  await p.locator('main .activity-stage').screenshot({ path: `docs/screenshots/fossil-bones-${dino}.png` });
}
await set({ dino: 0, found: 1, packed: 20, selected: '20', confirmed: '20' });
await p.reload(); await p.waitForTimeout(650);
await p.locator('.fossil-reveal').screenshot({ path: 'docs/screenshots/fossil-assembling.png' });
await p.waitForTimeout(3000);
await p.locator('.fossil-reveal').screenshot({ path: 'docs/screenshots/fossil-assembled.png' });
console.log('errors', JSON.stringify(errs));
await b.close();
