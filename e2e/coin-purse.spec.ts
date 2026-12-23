import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';

type Coin = 1 | 5 | 10 | 50;
type Task = { kind: string; answer?: number | string; options?: number[]; coins?: Coin[]; left?: Coin[]; right?: Coin[]; price?: number; paid?: number };
type State = { level: number; done: number; task: Task; tray: Coin[]; swaps: number };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['coin-purse'].state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const COIN_NAME: Record<Coin, string> = { 1: '一元', 5: '五元', 10: '十元', 50: '五十元' };
/** The fewest coins for an amount (50, 10, 5, 1). */
function fewest(amount: number): Coin[] {
  const out: Coin[] = [];
  for (const k of [50, 10, 5, 1] as Coin[]) while (amount >= k) (out.push(k), (amount -= k));
  return out;
}

/**
 * Start with empty storage, plus skills already answered right twice (right
 * answers after a hint count too, owner decision 2026-12-23), so the shell
 * opens the rung after them: [] → 數錢, C7 → 換錢, C7+C8 → 付錢, C7–C9 → 找錢.
 */
async function start(page: Page, shown: string[], settings: Record<string, unknown> = {}) {
  await page.addInitScript(([ids, set]) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
    const skills = Object.fromEntries(ids.map((id) => [id, { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:coin-purse'] }]));
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [] }));
  }, [shown, settings] as const);
  await stubSpeech(page);
  await page.goto('/go/coin-purse');
  await page.locator('.cp').waitFor();
}

/** Every name, speech text and visible text outside the answer options, the coins' own numerals and the given price. */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .cp')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, [data-coin-item] > svg, .cp__put-coin, [data-bill], [data-part="tag"]').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
const namesNumber = (parts: string[], n: number) => parts.some((p) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(p));

/** Choose with the keyboard: focus the first option, arrow to the value, then 確定 with Enter. */
async function answerByKeyboard(page: Page, value: string) {
  const radios = page.getByRole('radio');
  const values = await radios.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  await radios.first().focus();
  await page.keyboard.press('Space');
  for (let i = 0; i < values.indexOf(value); i++) await page.keyboard.press('ArrowRight');
  await expect(page.locator(`input[type=radio][value="${value}"]`)).toBeChecked();
  await btn(page, '確定').focus();
  await page.keyboard.press('Enter');
}

/** Lay coins with the keyboard: Enter on 放一個… for each coin. */
async function layByKeyboard(page: Page, coins: Coin[]) {
  for (const k of coins) {
    await btn(page, `放一個${COIN_NAME[k]}`).focus();
    await page.keyboard.press('Enter');
  }
}

test('零錢包 數錢: numbers small → large; nothing names the total before 確定; the picture says the coins, not the sum', async ({ page }) => {
  await start(page, [], { speechMode: 'all' }); // 點擊朗讀 on
  for (let i = 0; i < 2; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('count');
    const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    const n = Number(s.task.answer);
    expect(namesNumber(await exposed(page), n)).toBe(false);
    for (let h = 0; h < 4; h++) await btn(page, '提示').click();
    expect(namesNumber(await exposed(page), n)).toBe(false);
    if (i === 0) {
      // tap the picture: it lists the coins by kind
      await page.locator('.cp-board').click();
      await expect.poll(async () => (await spoken(page)).some((t) => t.startsWith('錢包裡有'))).toBe(true);
      expect((await spoken(page)).some((t) => t.includes('一共有'))).toBe(false);
    }
    await answerByKeyboard(page, String(n));
    await expect(page.locator('.cp__found-line')).toContainText(`一共有 ${n} 元`);
    await expect(btn(page, '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
});

test('零錢包 換錢: two trades, then two purses with 左邊｜一樣多｜右邊 and 換一換', async ({ page }) => {
  await start(page, ['C7']);
  for (let i = 0; i < 2; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('trade');
    await answerByKeyboard(page, String(s.task.answer));
    await expect(page.locator('[data-part="tray"] [data-coin-item]')).toHaveCount(Number(s.task.answer));
    await page.keyboard.press('Enter');
  }
  const s = await state(page);
  expect(s.task.kind).toBe('purses');
  expect(await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['left', 'same', 'right']);
  const before = await page.locator('.cp-two [data-coin-item]').count();
  if ((await btn(page, '換一換').count()) && (await btn(page, '換一換').isEnabled())) {
    await btn(page, '換一換').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.cp__note')).toContainText('換成一個');
    expect(await page.locator('.cp-two [data-coin-item]').count()).toBeLessThan(before);
  }
  const parts = await exposed(page);
  expect(parts.some((p) => /一樣多|比較多|比較少/.test(p.replace('哪一邊的錢比較多', '')))).toBe(false);
  await answerByKeyboard(page, String(s.task.answer));
  // the found line names both purses' money
  await expect(page.locator('.cp__found-line')).toContainText('左邊');
  await expect(page.locator('.cp__found-line')).toContainText('右邊');
});

test('零錢包 付錢: lay coins with buttons, the status is words, a wrong tray is kindly answered; axe finds nothing with hint 3', async ({ page }) => {
  await start(page, ['C7', 'C8']);
  const s = await state(page);
  expect(s.task.kind).toBe('pay');
  const price = s.task.price!;
  await expect(btn(page, '付錢')).toBeDisabled();
  await expect(btn(page, '拿走一個')).toBeDisabled();
  await expect(page.locator('.cp__status')).toHaveAttribute('data-tray', 'empty');
  // 拿走 on the left of the coins
  const take = await btn(page, '拿走一個').boundingBox();
  const one = await btn(page, '放一個一元').boundingBox();
  expect(take!.x).toBeLessThan(one!.x);
  // one coin short of the price (all ones from the fewest coins but the last)
  const coins = fewest(price);
  await layByKeyboard(page, coins.slice(0, -1));
  await expect(page.locator('.cp__status')).toHaveAttribute('data-tray', 'short');
  await expect(page.locator('.cp__status')).toContainText('還不夠');
  await expect(page.locator('.cp__status')).not.toContainText(/\d/);
  await btn(page, '付錢').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.cp__mark')).toBeVisible();
  await expect(btn(page, '付錢')).toBeDisabled();
  for (let i = 0; i < 3; i++) await btn(page, '提示').click();
  await expect(page.locator('[data-part="price-picture"]')).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await layByKeyboard(page, coins.slice(-1));
  await expect(page.locator('.cp__status')).toHaveAttribute('data-tray', 'exact');
  await btn(page, '付錢').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.cp__found-line')).toContainText(`剛好 ${price} 元`);
  await expect(page.locator('.cp__found-line')).toContainText('也可以這樣付');
  await expect(btn(page, '下一個')).toBeFocused();
});

test('零錢包 找錢: hint 3 shows the steps up from the price, hint 4 lays the first coins; a piece ends with one finding', async ({ page }) => {
  await start(page, ['C7', 'C8', 'C9']);
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('change');
    const change = Number(s.task.answer);
    if (i === 0) {
      await expect(page.locator(s.task.paid === 100 ? '[data-part="paid"] [data-bill="100"]' : '[data-part="paid"] [data-coin-item], [data-part="paid"] svg')).not.toHaveCount(0);
      for (let h = 0; h < 3; h++) await btn(page, '提示').click();
      await expect(page.locator('[data-part="ladder"] .num').first()).toHaveText(String(s.task.price));
      expect(namesNumber(await exposed(page), change)).toBe(false);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
      await btn(page, '提示').click();
      expect(namesNumber(await exposed(page), change)).toBe(false);
    }
    const laid = (await state(page)).tray.reduce((a, b) => a + b, 0);
    await layByKeyboard(page, fewest(change - laid));
    await btn(page, '找給客人').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.cp__found-line')).toContainText(`找回 ${change} 元`);
    await page.keyboard.press('Enter'); // 下一個 / 完成這一小段 has the focus
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
});

test('零錢包: the tile is on the 小鎮 page', async ({ page }) => {
  await start(page, []);
  await page.goto('/place/town');
  await page.locator('h1').first().waitFor();
  // the first cards are the best next ones; the rest wait behind 更多
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="coin-purse"]');
  await expect(tile).toBeVisible();
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/coin-purse"]').click();
  await page.locator('.cp').waitFor();
});

/** Each answer's label fits inside its button; returns the buttons' tops. */
const fit = (page: Page, sel: string, labelSel: string) =>
  page.locator(sel).evaluateAll(
    (els, ls) =>
      els.map((c) => {
        const label = c.querySelector(ls) as HTMLElement;
        const cs = getComputedStyle(c);
        const r = c.getBoundingClientRect();
        return { fits: label.scrollWidth <= c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1, top: Math.round(r.top), right: r.right, h: Math.round(label.getBoundingClientRect().height) };
      }),
    labelSel,
  );

test('零錢包 on a 320px phone: answers fit their buttons; 左邊｜一樣多｜右邊 stay in one row, each on one line', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, ['C7']);
  for (let i = 0; i < 2; i++) {
    await page.getByRole('radio').first().waitFor();
    expect((await fit(page, '.choice', '.choice__label')).every((b) => b.fits)).toBe(true);
    await answerByKeyboard(page, String((await state(page)).task.answer));
    await page.keyboard.press('Enter');
  }
  expect((await state(page)).task.kind).toBe('purses');
  const sides = await fit(page, '.choice', '.choice__label');
  expect(sides.every((b) => b.fits)).toBe(true);
  expect(new Set(sides.map((b) => b.top)).size).toBe(1);
  // each word on one line: 一樣多 is as tall as 左邊
  expect(new Set(sides.map((b) => b.h)).size).toBe(1);
  expect(Math.max(...sides.map((b) => b.right))).toBeLessThanOrEqual(320);
});

test('零錢包 on a 320px phone: 拿走 and the coin buttons fit the screen, each label inside its button', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, ['C7', 'C8']);
  const buttons = await page.locator('.cp__tray-buttons .btn, .cp__hand .btn').evaluateAll((els) => els.map((b) => ({ inside: b.scrollWidth <= b.clientWidth + 1, right: b.getBoundingClientRect().right, h: b.getBoundingClientRect().height })));
  expect(buttons).toHaveLength(7);
  expect(buttons.every((b) => b.inside && b.right <= 320 && b.h >= 48)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
