import { chromium } from '@playwright/test';
const BASE = 'http://localhost:5174';
const b = await chromium.launch();
const shots = 'C:/Users/User/AppData/Local/Temp/claude/s/762776828438/scratchpad/';
// text spacing, excluding visually-hidden text
const p = await b.newPage({ viewport: { width: 390, height: 800 } });
const res = [];
for (const r of ['/', '/explore', '/learn', '/learn/make-ten', '/learn/column-add', '/map', '/lab', '/play/frogjump', '/tools/numberline', '/settings']) {
  await p.goto(BASE + r); await p.waitForTimeout(400);
  await p.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important}p{margin-bottom:2em!important}' });
  await p.waitForTimeout(200);
  res.push(...(await p.evaluate((route) => [...document.querySelectorAll('main *')].filter((e) => {
    if (e.closest('.sr-only, [aria-hidden="true"] .sr-only') || e.classList.contains('sr-only')) return false;
    const cs = getComputedStyle(e); if (!e.offsetParent || !/hidden|clip/.test(cs.overflow + cs.overflowX + cs.overflowY)) return false;
    return e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2;
  }).slice(0, 4).map((e) => `${route}: .${String(e.className).split(' ')[0]} (${e.scrollWidth}×${e.scrollHeight} in ${e.clientWidth}×${e.clientHeight})`), r)));
  const hs = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  if (hs) res.push(`${r}: horizontal scroll with text spacing`);
}
console.log('SPACING', res.length, JSON.stringify(res, null, 1));
// skip link visibility when focused on /explore
await p.goto(BASE + '/explore'); await p.waitForTimeout(400); await p.keyboard.press('Tab');
console.log('SKIP', await p.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return `${a.textContent.trim()} at ${Math.round(r.top)},${Math.round(r.left)} ${Math.round(r.width)}x${Math.round(r.height)} topmost=${top === a || a.contains(top)} z=${getComputedStyle(a).zIndex}`; }));
await p.screenshot({ path: shots + 'skip.png' });
// forced colors (Windows high contrast)
const ctx = await b.newContext({ viewport: { width: 1024, height: 800 }, forcedColors: 'active', colorScheme: 'dark' });
const q = await ctx.newPage();
for (const [r, name] of [['/learn/make-ten', 'hc-lesson'], ['/play/frogjump', 'hc-frog'], ['/explore', 'hc-explore'], ['/settings', 'hc-settings']]) {
  await q.goto(BASE + r); await q.waitForTimeout(600);
  if (name === 'hc-explore') { await q.locator('[data-speak="出發"]').click(); await q.waitForTimeout(400); }
  await q.screenshot({ path: shots + name + '.png' });
}
await b.close();
