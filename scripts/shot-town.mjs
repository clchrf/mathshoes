// Dev: walk through 數鞋小鎮 (map, breakfast shop, shoe cabinet) + axe.
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 1.25 });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const axe = async (name) => {
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  console.log('axe', name, r.violations.map((v) => `${v.id}(${v.nodes.length}): ${v.nodes[0].target}`));
};
const click = async (label) => { await p.locator(`main [data-speak="${label}"]:visible`).first().click(); await p.waitForTimeout(150); };
await p.goto('http://localhost:5174/town'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
await p.screenshot({ path: 'docs/screenshots/town-map.png', fullPage: true }); await axe('map');

// breakfast: change level, pay with the fewest coins
await p.goto('http://localhost:5174/town/breakfast'); await p.waitForTimeout(400);
await p.locator('main label:has-text("幫忙找錢")').click(); await p.waitForTimeout(300);
await click('提示');
const st = await p.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:town:breakfast')));
const MENU = [15, 18, 16, 20, 22, 25, 30, 35, 42, 45];
const target = st.order.paidWith - MENU[st.order.items[0]];
console.log('order', JSON.stringify(st.order), 'change', target);
for (let i = 0; i < Math.floor(target / 10); i++) await p.getByRole("button", { name: "放一個十元" }).click();
for (let i = 0; i < target % 10 - 1; i++) await p.getByRole("button", { name: "放一個一元" }).click();
await p.locator('main .activity-stage').screenshot({ path: 'docs/screenshots/town-breakfast-working.png' });
if (target % 10 > 0) await p.getByRole("button", { name: "放一個一元" }).click();
await p.waitForTimeout(400);
await p.locator('main .activity-stage').screenshot({ path: 'docs/screenshots/town-breakfast-done.png' }); await axe('breakfast');

// shoes: big cabinet, put everything away, answer
await p.goto('http://localhost:5174/town/shoes'); await p.waitForTimeout(400);
await p.locator('main label:has-text("大鞋櫃")').click(); await p.waitForTimeout(300);
await p.locator('main .activity-stage').screenshot({ path: 'docs/screenshots/town-shoes-start.png' });
const shoes = (await p.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:town:shoes')))).shoes;
for (let i = 0; i < Math.floor(shoes / 2); i++) await click('放進一雙');
await click('提示');
await p.locator(`main label.choice:has-text("${shoes}")`).first().click(); await click('確定'); await p.waitForTimeout(400);
await p.locator('main .activity-stage').screenshot({ path: 'docs/screenshots/town-shoes-done.png' }); await axe('shoes');

await p.goto('http://localhost:5174/town'); await p.waitForTimeout(400);
await p.locator('.town-street').screenshot({ path: 'docs/screenshots/town-map-after.png' });
for (const w of [320, 390]) {
  await p.setViewportSize({ width: w, height: 800 });
  for (const path of ['/town', '/town/breakfast', '/town/shoes']) {
    await p.goto('http://localhost:5174' + path); await p.waitForTimeout(300);
    const over = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (over) console.log('OVERFLOW', w, path);
  }
}
await p.setViewportSize({ width: 390, height: 844 }); await p.goto('http://localhost:5174/town/shoes'); await p.waitForTimeout(300);
await p.screenshot({ path: 'docs/screenshots/town-shoes-390.png', fullPage: true });
console.log('shoes', shoes, 'errors', JSON.stringify(errs));
await b.close();
