import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { btn, fresh } from './helpers';

// 指定今天的冒險 (大人指定練習): a grown-up passes 大人確認, chooses up to three
// activities, and the child's 今天的冒險 starts with them (called 練一練) every
// day until 清除指定. 試用中 activities cannot be chosen yet.

const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Type the three number words of 大人確認 on the keyboard. */
async function passGate(page: Page) {
  const words = (await page.locator('[data-gate-words]').innerText()).split('、');
  for (const w of words) await page.keyboard.press(String(DIGITS.indexOf(w.trim())));
}

const card = (page: Page, id: string) => page.locator(`main [data-activity="${id}"]`);
const box = (page: Page, id: string) => card(page, id).locator('input[type="checkbox"]');
const group = (page: Page, place: string) => page.locator(`#assign-${place}`);
const openGroup = (page: Page, place: string) => group(page, place).locator('summary').click();
/** The stones of 今天的冒險: kind and what each says. */
async function route(page: Page) {
  await page.locator('.today-stone').first().waitFor();
  return page.locator('.today-stone').evaluateAll((els) => els.map((el) => `${(el as HTMLElement).dataset.kind}|${el.querySelector('button')?.getAttribute('data-speak')}`));
}
const saved = (page: Page) => page.evaluate(() => localStorage.getItem('mathshoes:v1:today-assigned'));

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return results.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`);
}

test('through 大人確認: choose two, 今天的冒險 starts with them; 試用中 waits; 清除指定 restores the usual plan', async ({ page }) => {
  await fresh(page);
  await page.goto('/grownups/assign');
  await expect(page.getByRole('heading', { name: '大人確認' })).toBeVisible();
  await expect(card(page, 'calendar')).toHaveCount(0);
  await passGate(page);
  await expect(page.getByRole('heading', { level: 1, name: '指定今天的冒險' })).toBeVisible();

  // 試用中: listed, disabled, with the reason
  await openGroup(page, 'warehouse');
  await expect(box(page, 'thousands')).toBeDisabled();
  await expect(card(page, 'thousands')).toContainText('試用中');
  await expect(card(page, 'thousands').locator('.as-pick__why .sr-only')).toHaveText('還沒有人審過數學和注音，審好以後才能指定。');

  // choose two, in this order
  await openGroup(page, 'garden');
  await card(page, 'calendar').click();
  await openGroup(page, 'path');
  await card(page, 'measure').click();
  await expect(box(page, 'calendar')).toBeChecked();
  await expect(box(page, 'measure')).toBeChecked();
  await expect(card(page, 'measure').locator('.as-pick__tag--order .sr-only')).toHaveText('排第 2 個');
  expect(JSON.parse((await saved(page))!)).toEqual({ ids: ['calendar', 'measure'] });
  await expect(page.locator('.as-now__name .sr-only')).toHaveText(['月曆', '量一量']);

  // the pond home's 今天的冒險 lists them first
  await page.locator('a[data-speak="回到池塘冒險"]').click();
  await page.locator('main a[data-speak="出發"]').click();
  await expect(page).toHaveURL(/\/today$/);
  expect(await route(page)).toEqual([
    'assigned|第1站：練一練，月曆，小青蛙在這裡',
    'assigned|第2站：練一練，量一量',
    expect.stringMatching(/^choice\|第3站：你來選，/),
    'ending|第4站：今天的發現',
  ]);
  await expect(page.locator('.today-card a[href="/go/calendar?from=today"]')).toBeVisible();
  // the child's screen does not say a grown-up chose them
  await expect(page.locator('main')).not.toContainText('指定');
  expect(await axe(page)).toEqual([]);

  // a reload keeps the route
  await page.reload();
  expect((await route(page))[0]).toBe('assigned|第1站：練一練，月曆，小青蛙在這裡');

  // 清除指定 restores the usual plan
  await page.goto('/grownups/assign');
  await btn(page, '清除指定').click();
  await expect(page.getByRole('status')).toContainText('已經清除指定');
  expect(await saved(page)).toBeNull();
  await page.goto('/today');
  const usual = await route(page);
  expect(usual.map((s) => s.split('|')[0])).toEqual(['warmup', 'main', 'choice', 'ending']);
  expect(usual.join()).not.toContain('練一練');
});

test('keyboard only: open a place, choose with Space, three at most, take one off', async ({ page }) => {
  await fresh(page);
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
  await page.goto('/grownups/assign');
  await page.getByRole('heading', { level: 1, name: '指定今天的冒險' }).waitFor();

  // Tab to 規律花園, open it with Enter, Tab into its cards, Space chooses
  const summary = group(page, 'garden').locator('summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(group(page, 'garden')).toHaveAttribute('open', '');
  const garden = await group(page, 'garden').locator('[data-activity]').evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.activity!));
  await page.keyboard.press('Tab');
  await expect(box(page, garden[0])).toBeFocused();
  await page.keyboard.press('Space');
  await expect(box(page, garden[0])).toBeChecked();
  // the focused card shows a frame (not colour alone: the box gets a check, the card says 排第 1 個)
  const outline = await card(page, garden[0]).evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe('solid');
  await expect(card(page, garden[0]).locator('.as-pick__tag--order .sr-only')).toHaveText('排第 1 個');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  expect(JSON.parse((await saved(page))!).ids).toEqual(garden.slice(0, 3));
  // full: the others cannot be chosen, so Tab skips them and leaves the group
  await expect(box(page, garden[3])).toBeDisabled();
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).not.toHaveAttribute('type', 'checkbox');
  // take the second one off with the keyboard
  await box(page, garden[1]).focus();
  await page.keyboard.press('Space');
  expect(JSON.parse((await saved(page))!).ids).toEqual([garden[0], garden[2]]);
  await expect(box(page, garden[3])).toBeEnabled();
});

test('the picker and the route: axe, no sideways scroll at 320px, targets ≥ 48px', async ({ page }) => {
  await fresh(page);
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
  await page.addInitScript(() => {
    if (!localStorage.getItem('mathshoes:v1:today-assigned')) localStorage.setItem('mathshoes:v1:today-assigned', JSON.stringify({ ids: ['calendar', 'coin-purse', 'measure'] }));
  });
  for (const width of [320, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/grownups/assign');
    await page.getByRole('heading', { level: 1, name: '指定今天的冒險' }).waitFor();
    // open every place, so every card is checked
    const closed = page.locator('details.as-place:not([open]) > summary');
    while ((await closed.count()) > 0) await closed.first().click();
    expect(await axe(page), `${width}px`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('main button, main a.btn, main summary, main label.as-pick')]
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => ({ el: (el.getAttribute('data-speak') ?? el.textContent ?? '').slice(0, 16), r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 47.5 || r.height < 47.5)
        .map(({ el, r }) => `${el} ${Math.round(r.width)}x${Math.round(r.height)}`),
    );
    expect(small, `${width}px`).toEqual([]);
  }
  // 今天的冒險 with three picks at 320px
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/today');
  expect((await route(page)).map((s) => s.split('|')[0])).toEqual(['assigned', 'assigned', 'assigned', 'ending']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await axe(page)).toEqual([]);
});

test('large buttons: every card is at least 64px tall', async ({ page }) => {
  await fresh(page, { largeButtons: true });
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/grownups/assign');
  await page.getByRole('heading', { level: 1, name: '指定今天的冒險' }).waitFor();
  await openGroup(page, 'night');
  const heights = await group(page, 'night').locator('label.as-pick').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(0);
  for (const h of heights) expect(h).toBeGreaterThanOrEqual(63.5);
});

test('一個按鍵也能玩: each place is one stop; go in, light a card, choose it', async ({ page }) => {
  await fresh(page, { scanMode: 'keys' });
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
  await page.goto('/grownups/assign');
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  // the corner is its own chunk: wait until the page is there before the first press
  await page.getByRole('heading', { level: 1, name: '指定今天的冒險' }).waitFor();
  const lit = () =>
    page.evaluate(() => {
      const el = document.querySelector('[data-scan-current]');
      return el?.getAttribute('data-scan-block') ?? el?.getAttribute('data-activity') ?? el?.getAttribute('data-speak') ?? '';
    });
  const seen: string[] = [];
  for (let i = 0; i < 20 && seen.at(-1) !== '規律花園'; i++) {
    await page.keyboard.press(' ');
    seen.push(await lit());
  }
  // the places come one stop each (the cards inside are not lit one by one)
  expect(seen.slice(-4)).toEqual(['數鞋步道', '螢火蟲夜空', '熊熊倉庫', '規律花園']);
  await page.keyboard.press('Enter');
  await expect(group(page, 'garden')).toHaveAttribute('open', '');
  for (let i = 0; i < 12 && (await lit()) !== 'calendar'; i++) await page.keyboard.press(' ');
  expect(await lit()).toBe('calendar');
  await page.keyboard.press('Enter');
  await expect(box(page, 'calendar')).toBeChecked();
  expect(JSON.parse((await saved(page))!).ids).toEqual(['calendar']);
});
