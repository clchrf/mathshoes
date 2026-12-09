// Dev: deeper accessibility audit than the e2e suite.
//  1. axe on EVERY step of every lesson (+ hints, explainers, pause dialog, finish screen)
//  2. focus not obscured by the sticky header / fixed lesson nav (WCAG 2.4.11)
//  3. target size (2.5.8: at least 24×24, or enough spacing)
//  4. text spacing override (1.4.12): clipped text
//  5. page titles (2.4.2)
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const BASE = 'http://localhost:5174';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1024, height: 800 }, reducedMotion: 'reduce' });
const p = await ctx.newPage();
const out = { axe: {}, obscured: [], small: [], spacing: [], titles: {} };
const axe = async (key) => {
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  for (const v of r.violations) (out.axe[v.id] ??= { impact: v.impact, help: v.help, where: [] }).where.push(`${key}: ${v.nodes[0].target.join(' ')}`);
};
await p.goto(BASE); await p.evaluate(() => localStorage.clear());
const lessons = await p.evaluate(async () => (await import('/src/curriculum/lessons/index.ts')).LESSONS.map((l) => ({ id: l.id, steps: l.instructionSteps.length })));
for (const l of lessons) {
  await p.goto(`${BASE}/learn/${l.id}`); await p.waitForTimeout(300);
  for (let i = 0; i < l.steps + 2; i++) {
    if (await p.locator('.lesson-complete').count()) { await axe(`${l.id}/complete`); break; }
    await axe(`${l.id}/${i}`);
    const hint = p.locator('main [data-speak="看提示"]').first();
    if (await hint.count()) { await hint.click(); await p.waitForTimeout(100); await axe(`${l.id}/${i}+hint`); }
    const ex = p.locator('[data-speak="看動畫說明"]');
    if (await ex.count()) { await ex.click(); await p.waitForTimeout(100); await axe(`${l.id}/${i}+explainer`); }
    if (i === 0) {
      const pause = p.locator('[data-speak="先休息一下"]').first();
      if (await pause.count()) { await pause.click(); await p.waitForTimeout(150); await axe(`${l.id}/pause`); await p.keyboard.press('Escape'); await p.waitForTimeout(100); }
    }
    const nextBtn = p.locator('.lesson__nav [data-speak="下一步"], .lesson__nav [data-speak="完成"]').last();
    if (!(await nextBtn.count())) { out.axe['(audit)'] ??= { impact: '-', help: 'no next button', where: [] }; out.axe['(audit)'].where.push(`${l.id}/${i}`); break; }
    await nextBtn.click(); await p.waitForTimeout(150);
    const skip = p.locator('[data-speak="先跳過"]');
    if (await skip.count()) { await skip.click(); await p.waitForTimeout(150); }
  }
}
// routes: titles, focus obscured, target size, text spacing
const routes = ['/', '/explore', '/learn', '/learn/make-ten', '/map', '/lab', '/play', '/play/frogjump', '/tools', '/tools/numberline', '/print', '/settings', '/about'];
for (const r of routes) {
  await p.goto(BASE + r); await p.waitForTimeout(400);
  out.titles[r] = await p.title();
  // tab through everything; record focused elements hidden behind the sticky header or fixed nav
  const n = await p.evaluate(() => document.querySelectorAll('a[href],button:not([disabled]),input:not([type=hidden]),select,textarea,[tabindex="0"]').length);
  for (let i = 0; i < Math.min(n + 2, 80); i++) {
    await p.keyboard.press('Tab');
    const hit = await p.evaluate(() => {
      const el = document.activeElement; if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      const covers = [...document.querySelectorAll('.site-header, .lesson__nav')].filter((c) => getComputedStyle(c).position.match(/sticky|fixed/));
      for (const c of covers) {
        if (c.contains(el)) continue;
        const cr = c.getBoundingClientRect();
        const ov = Math.max(0, Math.min(r.bottom, cr.bottom) - Math.max(r.top, cr.top)) * Math.max(0, Math.min(r.right, cr.right) - Math.max(r.left, cr.left));
        if (ov >= r.width * r.height * 0.99 && r.width * r.height > 0) return `${el.tagName.toLowerCase()} "${(el.getAttribute('data-speak') || el.textContent || '').trim().slice(0, 20)}" fully hidden by ${c.className.split(' ')[0]}`;
      }
      return null;
    });
    if (hit) out.obscured.push(`${r}: ${hit}`);
  }
  out.small.push(...(await p.evaluate((route) => [...document.querySelectorAll('main a[href], main button, main input[type=radio] + *, main [role=button]')]
    .filter((e) => e.offsetParent && !e.closest('p, li > p'))
    .map((e) => ({ e, r: e.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && (r.width < 24 || r.height < 24))
    .map(({ e, r }) => `${route}: ${e.tagName.toLowerCase()} "${(e.getAttribute('data-speak') || e.textContent || '').trim().slice(0, 16)}" ${Math.round(r.width)}×${Math.round(r.height)}`), r)));
  // 1.4.12 text spacing
  await p.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important}p{margin-bottom:2em!important}' });
  await p.waitForTimeout(150);
  out.spacing.push(...(await p.evaluate((route) => [...document.querySelectorAll('main *')].filter((e) => {
    const cs = getComputedStyle(e); if (!e.offsetParent || !/hidden|clip/.test(cs.overflow + cs.overflowX + cs.overflowY)) return false;
    return e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2;
  }).slice(0, 5).map((e) => `${route}: ${e.className || e.tagName} clipped (${e.scrollWidth}×${e.scrollHeight} in ${e.clientWidth}×${e.clientHeight})`), r)));
}
console.log(JSON.stringify(out, null, 1));
await b.close();
