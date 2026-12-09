// Dev: open a lesson's animated explanation and capture every frame.
// usage: node scripts/shot-explainer.mjs <lessonId> [stepIndex] [width]
import { chromium } from '@playwright/test';
const [lesson = 'balls-explore', stepIdx = '0', width = '960'] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +width, height: 1000 }, deviceScaleFactor: 1.5 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(`http://localhost:5174/learn/${lesson}`); await p.waitForTimeout(500);
for (let i = 0; i < +stepIdx; i++) { await p.locator('[data-speak="下一步"]').last().click(); await p.waitForTimeout(250); const skip = p.locator('[data-speak="先跳過"]'); if (await skip.count()) { await skip.click(); await p.waitForTimeout(250); } }
await p.locator('[data-speak="看動畫說明"]').click(); await p.waitForTimeout(400);
const ex = p.locator('.explainer'); const n = await ex.locator('.explainer__dots li').count();
for (let i = 0; i < n; i++) {
  await p.waitForTimeout(2600);
  await ex.screenshot({ path: `docs/screenshots/${+width < 600 ? 'm320/' : ''}ex-${lesson}-${i + 1}.png` });
  if (i < n - 1) await ex.locator('[data-speak="下一格"]').click();
}
console.log('frames', n, 'errors', JSON.stringify(errs));
await b.close();
