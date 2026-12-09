// Dev: play both 太空任務 missions, screenshot, axe, overflow check.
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
const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:play:space')));
const stage = (f) => p.locator('main .activity-stage').screenshot({ path: `docs/screenshots/space-${f}.png` });

await p.goto('http://localhost:5174/play/space'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
let s = await state();
const need = 10 - s.have;
for (let i = 0; i < need - 1; i++) await btn('多一格').click();
await stage('fuel-working');
if (need > 1) { await btn('發射').click(); await p.waitForTimeout(300); await stage('fuel-short'); }
await btn('多一格').click(); await btn('發射').click(); await p.waitForTimeout(1500);
await stage('fuel-launched'); await axe('fuel');

await p.locator('main label:has-text("飛到星球")').click(); await p.locator('main label:has-text("任何地方")').click(); await p.waitForTimeout(300);
s = await state();
const d = s.flight.target - s.flight.start;
console.log('flight', JSON.stringify(s.flight));
const tens = Math.trunc(d / 10), ones = d % 10;
const big = p.locator('.stepper').filter({ hasText: '大引擎' });
const small = p.locator('.stepper').filter({ hasText: '小引擎' });
for (let i = 0; i < Math.abs(tens); i++) await big.getByRole('button', { name: tens > 0 ? '往上' : '往下' }).click();
await stage('flight-plan');
await btn('發射').click(); await p.waitForTimeout(1200);
await btn('提示').click();
await stage('flight-midway');
for (let i = 0; i < Math.abs(ones); i++) await small.getByRole('button', { name: ones > 0 ? '往上' : '往下' }).click();
await btn('發射').click(); await p.waitForTimeout(1200);
await stage('flight-arrived'); await axe('flight');
console.log('visited', (await state()).visited);

for (const w of [320, 390]) {
  await p.setViewportSize({ width: w, height: 900 });
  await p.reload(); await p.waitForTimeout(400);
  if (await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) console.log('OVERFLOW', w);
}
await p.screenshot({ path: 'docs/screenshots/space-390.png', fullPage: true });
console.log('errors', JSON.stringify(errs));
await b.close();
