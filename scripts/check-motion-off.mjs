// Dev: with 動畫 set to 關, every animated thing must already be in its final
// state right after a change (no running animations, nothing half-faded).
import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 900 } });
await p.goto('http://localhost:5174/');
await p.evaluate(() => { const k = 'mathshoes:v1:settings'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.motion = 'off'; localStorage.setItem(k, JSON.stringify(s)); localStorage.removeItem('mathshoes:v1:play:frogjump'); });
const running = () => p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && (a.effect?.getTiming?.().duration ?? 0) > 0).map((a) => a.animationName ?? a.transitionProperty ?? 'anim'));
const faded = () => p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => { const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && +cs.opacity < 0.99 && !e.closest('[disabled]') && !e.matches(':disabled'); }).length);
const report = [];
await p.goto('http://localhost:5174/play/frogjump'); await p.waitForTimeout(200);
await p.locator('main button[data-speak*="往前跳 5"]').click(); await p.waitForTimeout(30);
report.push(['frog jump', await running(), await faded()]);
for (const [lesson, idx] of [['balls-explore', 0], ['make-ten', 0], ['base-ten', 1], ['number-line-frog', 2], ['column-sub', 3], ['compare', 2], ['dot-cards', 4], ['fair-share', 1]]) {
  await p.goto(`http://localhost:5174/learn/${lesson}`); await p.waitForTimeout(200);
  for (let i = 0; i < idx; i++) { await p.locator('[data-speak="下一步"]').last().click(); await p.waitForTimeout(100); const s = p.locator('[data-speak="先跳過"]'); if (await s.count()) await s.click(); }
  await p.locator('[data-speak="看動畫說明"]').click(); await p.waitForTimeout(30);
  const n = await p.locator('.explainer__dots li').count();
  for (let f = 0; f < n; f++) {
    report.push([`${lesson} frame ${f + 1}`, await running(), await faded()]);
    if (f < n - 1) { await p.locator('.explainer [data-speak="下一格"]').click(); await p.waitForTimeout(30); }
  }
}
await p.locator('.explainer').screenshot({ path: 'docs/screenshots/motion-off-explainer.png' });
const bad = report.filter(([, r, f]) => r.length || f);
console.log(report.length, 'states checked;', bad.length ? JSON.stringify(bad) : 'all final at once');
await b.close();
