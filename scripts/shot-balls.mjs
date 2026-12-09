// Dev: capture ball/ten-frame views after the contrast change.
import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1.5 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const go = async (url, sel, name, steps = 0) => {
  await p.goto('http://localhost:5174' + url); await p.waitForTimeout(500);
  for (let i = 0; i < steps; i++) { await p.locator('.lesson__nav [data-speak="下一步"]').click(); await p.waitForTimeout(200); const s = p.locator('[data-speak="先跳過"]'); if (await s.count()) { await s.click(); await p.waitForTimeout(200); } }
  await p.locator(sel).first().screenshot({ path: `docs/screenshots/balls-${name}.png` });
};
await go('/learn/make-ten', '.lesson__stage', 'maketen');
await go('/learn/balls-explore', '.lesson__stage', 'balls', 3);
await go('/learn/conservation', '.lesson__stage', 'conservation');
console.log('errors', JSON.stringify(errs));
await b.close();
