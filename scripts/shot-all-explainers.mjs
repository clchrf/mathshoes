// Dev: capture every frame of every lesson explainer (animation off, so each
// frame shows its final picture). Opens each step directly via saved progress.
// usage: node scripts/shot-all-explainers.mjs [width] [lesson-filter]
import { chromium } from '@playwright/test';
const BASE = 'http://[::1]:5174';
const [width = '960', only = ''] = process.argv.slice(2);
const STEPS = [
  ['balls-explore', 0], ['make-ten', 0], ['base-ten', 1], ['number-line-frog', 2], ['number-line-frog', 3, 'subtract'],
  ['column-add', 3], ['column-sub', 3], ['compare', 2], ['conservation', 3, 'circle'], ['dot-cards', 4],
  ['fair-share', 1], ['part-whole', 4, 'pattern'],
];
const dir = +width < 600 ? 'docs/screenshots/m320' : 'docs/screenshots/explainers';
const b = await chromium.launch();
for (const [lesson, index, doneStep] of STEPS) {
  if (only && !lesson.includes(only)) continue;
  const ctx = await b.newContext({ viewport: { width: +width, height: 1000 }, deviceScaleFactor: 1.5 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(({ lesson, index, doneStep }) => {
    if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const lp = { stepIndex: index, completed: false, doneSteps: doneStep ? [doneStep] : [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { [lesson]: lp }, assessment: null, recent: [] }));
  }, { lesson, index, doneStep: doneStep ?? null });
  await p.goto(`${BASE}/learn/${lesson}`); await p.waitForTimeout(500);
  await p.locator('[data-speak="看動畫說明"]').click(); await p.waitForTimeout(200);
  const ex = p.locator('.explainer'); const n = await ex.locator('.explainer__dots li').count();
  const id = `${lesson}-${index + 1}`;
  for (let f = 0; f < n; f++) {
    await ex.screenshot({ path: `${dir}/${id}-f${f + 1}.png` });
    if (f < n - 1) { await ex.locator('[data-speak="下一格"]').click(); await p.waitForTimeout(120); }
  }
  console.log(id, n, 'frames', errs.length ? JSON.stringify(errs) : '');
  await ctx.close();
}
await b.close();
