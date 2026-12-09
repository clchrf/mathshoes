// Dev: open every lesson explainer at 320px and report sideways overflow or overlapping buttons.
import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 320, height: 800 } });
for (const [lesson, idx] of [['balls-explore',0],['make-ten',0],['base-ten',1],['number-line-frog',2],['column-add',3],['column-sub',3],['compare',2],['dot-cards',4],['fair-share',1]]) {
  await p.goto(`http://localhost:5174/learn/${lesson}`); await p.waitForTimeout(400);
  for (let i = 0; i < idx; i++) { await p.locator('[data-speak="下一步"]').last().click(); await p.waitForTimeout(200); const s = p.locator('[data-speak="先跳過"]'); if (await s.count()) { await s.click(); await p.waitForTimeout(200); } }
  const btn = p.locator('[data-speak="看動畫說明"]'); if (!(await btn.count())) { console.log(lesson, 'NO EXPLAINER BUTTON'); continue; }
  await btn.click(); await p.waitForTimeout(300);
  const n = await p.locator('.explainer__dots li').count(); const bad = [];
  for (let f = 0; f < n; f++) {
    await p.waitForTimeout(3500);
    const r = await p.evaluate(() => { const ex = document.querySelector('.explainer'); const er = ex.getBoundingClientRect(); const out = [...ex.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > er.right + 1 || r.left < er.left - 1); }).map((e) => e.className?.baseVal ?? e.className).slice(0, 3); const btns = [...ex.querySelectorAll('.explainer__controls .btn')].map((b) => b.getBoundingClientRect()); let overlap = false; for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) { const a = btns[i], c = btns[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) overlap = true; } return { doc: document.documentElement.scrollWidth, out, overlap }; });
    if (r.doc > 320 || r.out.length || r.overlap) bad.push({ f: f + 1, ...r });
    if (f < n - 1) await p.locator('.explainer [data-speak="下一格"]').click();
  }
  console.log(lesson, n, 'frames', bad.length ? JSON.stringify(bad) : 'OK');
}
await b.close();
