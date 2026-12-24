import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';

type Money = 1 | 5 | 10 | 50 | 100 | 500 | 1000;
type Task = { kind: string; answer?: number | string; options?: number[]; money?: Money[]; left?: Money[]; right?: Money[]; price?: number; paid?: number; from?: number; to?: number };
type State = { level: number; done: number; task: Task; tray: Money[]; swaps: number };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['big-bills'].state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const PUT: Record<number, string> = { 10: '放一個十元', 50: '放一個五十元', 100: '放一張一百元', 500: '放一張五百元', 1000: '放一張一千元' };
/** The fewest pieces for an amount in whole tens (1000, 500, 100, 50, 10). */
function fewest(amount: number, kinds: Money[] = [1000, 500, 100, 50, 10]): Money[] {
  const out: Money[] = [];
  for (const k of kinds) while (amount >= k) (out.push(k), (amount -= k));
  return out;
}
const AXE = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * Start with empty storage, plus skills already answered right twice, so the
 * shell opens the rung after them: [] → 數大錢, C10 → 換錢, C10+C11 → 付錢,
 * C10–C12 → 找錢.
 */
async function start(page: Page, shown: string[], settings: Record<string, unknown> = {}) {
  await page.addInitScript(([ids, set]) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
    const skills = Object.fromEntries(ids.map((id) => [id, { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:big-bills'] }]));
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [] }));
  }, [shown, settings] as const);
  await stubSpeech(page);
  await page.goto('/go/big-bills');
  await page.locator('.bb').waitFor();
}

/** Every name, speech text and visible text outside the answer options, the money's own numerals and the given price. */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .bb')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, [data-money-item] > svg, .bb__put-money, [data-bill], [data-part="tag"]').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    // words come one character per text node (with its zhuyin): also each block's words
    root.querySelectorAll('p, h2, li, legend, button, [data-part]').forEach((e) => parts.push((e.textContent ?? '').replace(/[\u3105-\u3129ˊˇˋ˙]/g, '')));
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
const ZH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
/** 380 → 三百八十; 200 → 二百 (and 兩百 below) */
function zh(n: number): string {
  if (n === 1000) return '一千';
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  let s = h ? `${ZH[h]}百` : '';
  if (t) s += h ? `${ZH[t]}十` : t === 1 ? '十' : `${ZH[t]}十`;
  else if (h && o) s += '零';
  return s + (o ? ZH[o] : '');
}
/** Some exposed text names n: as digits, or as its words (三百八十, 兩百), not counting money names (一百元). */
const namesNumber = (parts: string[], n: number) => {
  const words = [zh(n), zh(n).replace(/^二(?=[百千])/, '兩')];
  const word = new RegExp(`(?<![一二三四五六七八九十百千兩零])(?:${words.join('|')})(?![一二三四五六七八九十百千零])`);
  return parts.some((p) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(p) || (p.trim().length > 1 && word.test(p.replace(/五十元|一百元|五百元|一千元|一元|五元|十元/g, ' '))));
};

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

/** Lay money with the keyboard: Enter on 放一張… / 放一個… for each piece. */
async function layByKeyboard(page: Page, money: Money[]) {
  for (const k of money) {
    await btn(page, PUT[k]).focus();
    await page.keyboard.press('Enter');
  }
}

test('皮夾 數大錢: four numbers small → large; nothing names the total before 確定; a wrong count gets an observation', async ({ page }) => {
  await start(page, [], { speechMode: 'all' }); // 點擊朗讀 on
  for (let i = 0; i < 2; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('count');
    const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(values).toHaveLength(4);
    expect(values).toEqual([...values].sort((a, b) => a - b));
    const n = Number(s.task.answer);
    expect(namesNumber(await exposed(page), n)).toBe(false);
    for (let h = 0; h < 4; h++) await btn(page, '提示').click();
    expect(namesNumber(await exposed(page), n)).toBe(false);
    if (i === 0) {
      // hint 3 drew a hundred-square under each bill; hint 4 counts a part
      await expect(page.locator('[data-part="value-pieces"]').first()).toBeVisible();
      await expect(page.locator('[data-part="run"]').first()).toBeVisible();
      // tap the picture: it lists the money by kind
      await page.locator('.bb-board').click();
      await expect.poll(async () => (await spoken(page)).some((t) => t.startsWith('皮夾裡有'))).toBe(true);
      expect((await spoken(page)).some((t) => t.includes('一共有') && !t.includes('幾元'))).toBe(false);
      // the number of bills: an observation about that number, not 答錯了
      await answerByKeyboard(page, String(s.task.money!.length));
      await expect.poll(async () => (await spoken(page)).some((t) => t.includes('張紙鈔'))).toBe(true);
      expect((await spoken(page)).some((t) => t.includes('答錯'))).toBe(false);
      await btn(page, '重新選').click();
    }
    await answerByKeyboard(page, String(n));
    await expect(page.locator('.bb__found-line')).toContainText(`一共有 ${n} 元`);
    await expect(btn(page, '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
});

test('皮夾 換錢: two trades, then two wallets with 左邊｜一樣多｜右邊 and 換一換', async ({ page }) => {
  await start(page, ['C10']);
  for (let i = 0; i < 2; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('trade');
    const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    for (let h = 0; h < 4; h++) await btn(page, '提示').click();
    expect(namesNumber(await exposed(page), Number(s.task.answer))).toBe(false);
    await answerByKeyboard(page, String(s.task.answer));
    await expect(page.locator('[data-part="tray"] [data-money-item]')).toHaveCount(Number(s.task.answer));
    await page.keyboard.press('Enter');
  }
  const s = await state(page);
  expect(s.task.kind).toBe('purses');
  expect(await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['left', 'same', 'right']);
  const before = await page.locator('.bb-two [data-money-item]').count();
  if ((await btn(page, '換一換').count()) && (await btn(page, '換一換').isEnabled())) {
    await btn(page, '換一換').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.bb__note')).toContainText('換成一');
    expect(await page.locator('.bb-two [data-money-item]').count()).toBeLessThan(before);
  }
  const parts = await exposed(page);
  expect(parts.some((p) => /一樣多|比較多|比較少/.test(p.replace(/哪一邊的錢比較多|紙鈔比較多，錢不一定比較多/g, '')))).toBe(false);
  await answerByKeyboard(page, String(s.task.answer));
  await expect(page.locator('.bb__found-line')).toContainText('左邊');
  await expect(page.locator('.bb__found-line')).toContainText('右邊');
});

test('皮夾 付錢: lay bills and coins with buttons, the status is words; axe finds nothing with hint 3', async ({ page }) => {
  await start(page, ['C10', 'C11']);
  const s = await state(page);
  expect(s.task.kind).toBe('pay');
  const price = s.task.price!;
  await expect(btn(page, '付錢')).toBeDisabled();
  await expect(btn(page, '拿回來')).toBeDisabled();
  await expect(page.locator('.bb__status')).toHaveAttribute('data-tray', 'empty');
  // 拿回來 on the left of the money; the money small → large
  const take = await btn(page, '拿回來').boundingBox();
  const ten = await btn(page, '放一個十元').boundingBox();
  const thousand = await btn(page, '放一張一千元').boundingBox();
  expect(take!.x).toBeLessThan(ten!.x);
  expect(ten!.x).toBeLessThan(thousand!.x);
  // too much first: a 1000 元 for a smaller price
  if (price < 1000) {
    await layByKeyboard(page, [1000]);
    await expect(page.locator('.bb__status')).toHaveAttribute('data-tray', 'over');
    await expect(page.locator('.bb__status')).not.toContainText(/\d/);
    await btn(page, '拿回來').click();
  }
  // pay with hundreds (not the fewest pieces)
  const money = fewest(price, [100, 50, 10]);
  await layByKeyboard(page, money.slice(0, -1));
  await expect(page.locator('.bb__status')).toHaveAttribute('data-tray', 'short');
  await expect(page.locator('.bb__status')).toContainText('還不夠');
  await expect(page.locator('.bb__status')).not.toContainText(/\d/);
  for (let i = 0; i < 3; i++) await btn(page, '提示').click();
  await expect(page.locator('[data-part="price-picture"]')).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(AXE).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await layByKeyboard(page, money.slice(-1));
  await expect(page.locator('.bb__status')).toHaveAttribute('data-tray', 'exact');
  await btn(page, '付錢').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.bb__found-line')).toContainText(`剛好 ${price} 元`);
  await expect(btn(page, '下一個')).toBeFocused();
});

test('皮夾 找錢: hint 3 shows the steps up, hint 4 lays the first money; a piece ends with one finding', async ({ page }) => {
  await start(page, ['C10', 'C11', 'C12']);
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('change');
    const change = Number(s.task.answer);
    if (i === 0) {
      await expect(page.locator(`[data-part="paid"] [data-bill="${s.task.paid}"]`)).toHaveCount(1);
      for (let h = 0; h < 3; h++) await btn(page, '提示').click();
      await expect(page.locator('[data-part="ladder"] .num').first()).toHaveText(String(s.task.price));
      await expect(page.locator('[data-part="ladder"] .num').last()).toHaveText(String(s.task.paid));
      expect(namesNumber(await exposed(page), change)).toBe(false);
      const results = await new AxeBuilder({ page }).withTags(AXE).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
      await btn(page, '提示').click();
      expect(namesNumber(await exposed(page), change)).toBe(false);
    }
    const laid = (await state(page)).tray.reduce((a, b) => a + b, 0);
    await layByKeyboard(page, fewest(change - laid, [500, 100, 50, 10]));
    await btn(page, '找給客人').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.bb__found-line')).toContainText(`找回 ${change} 元`);
    await page.keyboard.press('Enter'); // 下一個 / 完成這一小段 has the focus
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
});

test('皮夾: the tile is on the 小鎮 page, right after 零錢包', async ({ page }) => {
  await start(page, []);
  await page.goto('/place/town');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="big-bills"]');
  await expect(tile).toBeVisible();
  await expect(tile.locator('[data-bill]')).toHaveCount(3);
  const order = await page.locator('li[data-activity]').evaluateAll((els) => els.map((e) => e.getAttribute('data-activity')));
  expect(order.indexOf('big-bills')).toBe(order.indexOf('coin-purse') + 1);
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/big-bills"]').click();
  await page.locator('.bb').waitFor();
});

test('皮夾 with one-key scanning: an answer is chosen and confirmed with Space and Enter', async ({ page }) => {
  await start(page, [], { scanMode: 'keys' });
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  const answer = String((await state(page)).task.answer);
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press(' ');
    const v = await page.evaluate(() => (document.activeElement as HTMLInputElement).value ?? '');
    if (v === answer) break;
  }
  await expect(page.locator('[data-scan-current]')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(page.locator(`input[type=radio][value="${answer}"]`)).toBeChecked();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press(' ');
    if ((await page.evaluate(() => document.activeElement?.getAttribute('data-speak'))) === '確定') break;
  }
  await page.keyboard.press('Enter');
  await expect(page.locator('.bb__found-line')).toBeVisible();
});

test('皮夾 paying with one-key scanning: the money buttons and 付錢 can be lit and pressed', async ({ page }) => {
  await start(page, ['C10', 'C11'], { scanMode: 'keys' });
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  const price = (await state(page)).task.price!;
  const lightAndPress = async (speak: string) => {
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press(' ');
      if ((await page.evaluate(() => document.activeElement?.getAttribute('data-speak'))) === speak) break;
    }
    await expect(page.locator('[data-scan-current]')).toHaveAttribute('data-speak', speak);
    await page.keyboard.press('Enter');
  };
  for (const k of fewest(price)) await lightAndPress(PUT[k]);
  await expect(page.locator('.bb__status')).toHaveAttribute('data-tray', 'exact');
  await lightAndPress('付錢');
  await expect(page.locator('.bb__found-line')).toContainText(`剛好 ${price} 元`);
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
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test('皮夾 on a 320px phone: four numbers two by two (small → large), each on one line; no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, []);
  await page.getByRole('radio').first().waitFor();
  const nums = await fit(page, '.choice', '.choice__label');
  expect(nums).toHaveLength(4);
  expect(nums.every((b) => b.fits)).toBe(true);
  expect(new Set(nums.map((b) => b.h)).size).toBe(1);
  // reading order: the first row holds the two smaller numbers
  expect(nums[0].top).toBe(nums[1].top);
  expect(nums[2].top).toBeGreaterThan(nums[0].top);
  expect(Math.max(...nums.map((b) => b.right))).toBeLessThanOrEqual(320);
  expect(await noSideScroll(page)).toBeLessThanOrEqual(320);
  for (let h = 0; h < 4; h++) await btn(page, '提示').click();
  expect(await noSideScroll(page)).toBeLessThanOrEqual(320);
});

test('皮夾 on a 320px phone: two wallets and their answers fit', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, ['C10']);
  for (let i = 0; i < 2; i++) {
    await page.getByRole('radio').first().waitFor();
    expect((await fit(page, '.choice', '.choice__label')).every((b) => b.fits)).toBe(true);
    await answerByKeyboard(page, String((await state(page)).task.answer));
    expect(await noSideScroll(page)).toBeLessThanOrEqual(320);
    await page.keyboard.press('Enter');
  }
  expect((await state(page)).task.kind).toBe('purses');
  for (let h = 0; h < 4; h++) await btn(page, '提示').click();
  const sides = await fit(page, '.choice', '.choice__label');
  expect(sides.every((b) => b.fits)).toBe(true);
  expect(new Set(sides.map((b) => b.top)).size).toBe(1);
  expect(new Set(sides.map((b) => b.h)).size).toBe(1);
  expect(Math.max(...sides.map((b) => b.right))).toBeLessThanOrEqual(320);
  expect(await noSideScroll(page)).toBeLessThanOrEqual(320);
});

for (const [name, shown, n] of [
  ['付錢', ['C10', 'C11'], 8],
  ['找錢', ['C10', 'C11', 'C12'], 7],
] as const)
  test(`皮夾 ${name} on a 320px phone: 拿回來 and the money buttons fit the screen, each label inside its button, at least 48px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await start(page, [...shown]);
    for (let h = 0; h < 3; h++) await btn(page, '提示').click();
    const buttons = await page.locator('.bb__tray-buttons .btn, .bb__hand .btn').evaluateAll((els) => els.map((b) => ({ inside: b.scrollWidth <= b.clientWidth + 1, right: b.getBoundingClientRect().right, h: b.getBoundingClientRect().height, w: b.getBoundingClientRect().width })));
    expect(buttons).toHaveLength(n);
    expect(buttons.every((b) => b.inside && b.right <= 320 && b.h >= 48 && b.w >= 48)).toBe(true);
    expect(await noSideScroll(page)).toBeLessThanOrEqual(320);
  });
