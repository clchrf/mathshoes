// Dev check: every route renders, no console errors, no sideways scroll.
import { chromium } from '@playwright/test';
const base = process.argv[2] ?? 'http://localhost:5174';
const widths = (process.argv[3] ?? '320,390,768,1440').split(',').map(Number);
const routes = ['/', '/explore', '/learn', '/map', '/lab', '/play', '/tools', '/print', '/settings', '/about', '/design',
  '/learn/balls-explore', '/learn/dot-cards', '/learn/compare', '/learn/conservation', '/learn/number-line-frog', '/learn/part-whole',
  '/learn/fair-share', '/learn/make-ten', '/learn/base-ten', '/learn/column-add', '/learn/column-sub', '/nope'];
const b = await chromium.launch();
let problems = 0;
for (const w of widths) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('pageerror', (e) => errs.push(String(e)));
  for (const r of routes) {
    errs.length = 0;
    await p.goto(base + r); await p.waitForTimeout(400);
    const res = await p.evaluate(() => ({ h: document.documentElement.scrollWidth > innerWidth, h1: !!document.querySelector('h1'), w: document.documentElement.scrollWidth }));
    if (res.h || !res.h1 || errs.length) { problems++; console.log(w, r, JSON.stringify(res), errs.slice(0, 2).join(' | ').slice(0, 300)); }
  }
  await ctx.close();
}
console.log('problems', problems); await b.close();
