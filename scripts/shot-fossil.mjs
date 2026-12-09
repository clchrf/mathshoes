// Dev: play 恐龍化石挖掘 end to end, screenshot, axe, overflow check.
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1000, height: 1100 }, deviceScaleFactor: 1.25 });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const axe = async (name) => {
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  console.log('axe', name, r.violations.map((v) => `${v.id}(${v.nodes.length}): ${v.nodes[0].target}`));
};
const btn = (name) => p.getByRole('button', { name, exact: true });
const stage = (f) => p.locator('main .activity-stage').screenshot({ path: `docs/screenshots/fossil-${f}.png` });
await p.goto('http://localhost:5174/play/fossil'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
await p.locator('main label:has-text("裝兩箱")').click(); await p.waitForTimeout(300);
await stage('dig'); await axe('dig');
await btn('刷一刷').click(); await p.waitForTimeout(500);
await stage('brushing');
await btn('刷一刷').click(); await btn('刷一刷').click(); await p.waitForTimeout(500);
const n = (await p.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:play:fossil')))).bones;
console.log('bones', n);
for (let i = 0; i < Math.floor(n / 5) - 1; i++) await btn('放進五根').click();
await stage('packing'); await axe('pack');
while (await btn('放進一根').count()) await btn('放進一根').click();
await btn('提示').click();
await stage('ask'); await axe('ask');
await p.locator(`main label.choice:has-text("${n}")`).first().click(); await btn('確定').click(); await p.waitForTimeout(800);
await stage('done'); await axe('done');
for (const w of [320, 390]) {
  await p.setViewportSize({ width: w, height: 900 });
  for (const step of ['done', 'new']) {
    if (step === 'new' && w === 320) { await btn('再挖一次').click(); await btn('刷一刷').click(); await btn('刷一刷').click(); await btn('刷一刷').click(); }
    await p.waitForTimeout(300);
    if (await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) console.log('OVERFLOW', w, step);
  }
  if (w === 390) await p.screenshot({ path: 'docs/screenshots/fossil-390.png', fullPage: true });
  await p.reload();
}
console.log('errors', JSON.stringify(errs));
await b.close();
