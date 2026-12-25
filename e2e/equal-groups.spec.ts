import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';

type G = { thing: 'shoe' | 'egg' | 'flower'; size: number; count: number };
type Task =
  | { kind: 'count' | 'product'; g: G; options: number[] }
  | { kind: 'write'; g: G; options: string[] }
  | { kind: 'times'; small: number; times: number; options: number[] }
  | { kind: 'turn'; rows: number; per: number }
  | { kind: 'swap'; rows: number; per: number; options: number[] };
type State = { level: number; done: number; task: Task; turned: boolean };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['equal-groups'].state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
/** The value the child should pick. */
function answerOf(t: Task): string {
  switch (t.kind) {
    case 'count':
    case 'product':
      return String(t.g.size * t.g.count);
    case 'write':
      return `x:${t.g.size}:${t.g.count}`;
    case 'times':
      return String(t.small * t.times);
    case 'turn':
      return 'same';
    case 'swap':
      return String(t.rows * t.per);
  }
}
const SKILL = { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:equal-groups'] };

/**
 * Start with empty storage, plus skills already answered right twice, so the
 * shell opens the rung after them: [] → 幾個幾個數, I1 → 寫成乘法,
 * I1+I2 → 幾倍, I1–I3 → 轉一轉，一樣多.
 */
async function start(page: Page, shown: string[], settings: Record<string, unknown> = {}) {
  await page.addInitScript(
    ([ids, set, skill]) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
      const skills = Object.fromEntries((ids as string[]).map((id) => [id, skill]));
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [] }));
    },
    [shown, settings, SKILL] as const,
  );
  await stubSpeech(page);
  await page.goto('/go/equal-groups');
  await page.locator('main .eg').waitFor();
}

/** Every name, speech text and visible text outside the options and the question. */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .eg')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, .eg__ask').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
const has = (p: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(p);
function leaks(t: Task, parts: string[]): boolean {
  return parts.some((p) => {
    switch (t.kind) {
      case 'count':
      case 'product':
        return has(p, t.g.size * t.g.count);
      case 'write':
        return p.includes(`${t.g.size} × ${t.g.count}`) || has(p, t.g.size * t.g.count);
      case 'times':
        return has(p, t.small * t.times);
      case 'turn':
        return /一樣多|沒有變/.test(p);
      case 'swap':
        return new RegExp(`${t.rows} × ${t.per}\\s*(=|是)\\s*${t.rows * t.per}`).test(p);
    }
  });
}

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

/** Each answer's label fits inside its button on one line. */
const fit = (page: Page) =>
  page.locator('.choice').evaluateAll((els) =>
    els.map((c) => {
      const label = c.querySelector('.choice__label') as HTMLElement;
      const cs = getComputedStyle(c);
      const r = c.getBoundingClientRect();
      // the visible pieces (a hanzi with its zhuyin, a digit, a sign): a new line starts below the last one's bottom
      const parts = [...label.querySelectorAll('.zy-run > *')].map((u) => u.getBoundingClientRect()).sort((a, b) => a.top - b.top);
      let lines = 0;
      let bottom = -Infinity;
      for (const q of parts) {
        if (q.top >= bottom - 2) lines++;
        bottom = Math.max(q.top >= bottom - 2 ? q.bottom : bottom, q.bottom);
      }
      return { fits: label.scrollWidth <= c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1, lines, top: Math.round(r.top), left: Math.round(r.left), right: r.right, w: r.width, h: r.height };
    }),
  );

test('一雙一雙 幾個幾個數: a piece of four with the keyboard; nothing names the total before 確定; hint 3 marks all but the last group', async ({ page }) => {
  await start(page, [], { speechMode: 'all' });
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('count');
    const t = s.task as Extract<Task, { kind: 'count' }>;
    await expect(page.locator('.eg-group')).toHaveCount(t.g.count);
    expect(leaks(t, await exposed(page))).toBe(false);
    for (let h = 1; h <= 4; h++) {
      await btn(page, '提示').click();
      expect(leaks(t, await exposed(page)), `hint ${h}`).toBe(false);
    }
    const marks = await page.locator('.eg-group__tag').allTextContents();
    expect(marks).toEqual([...Array.from({ length: t.g.count - 1 }, (_, k) => String(t.g.size * (k + 1))), '?']);
    if (i === 0) {
      // tap the picture: it says what is there, never the total
      await page.locator('.eg-pic').click();
      await expect.poll(async () => (await spoken(page)).some((x) => x.includes('每'))).toBe(true);
      expect((await spoken(page)).some((x) => x.includes('一共'))).toBe(false);
    }
    const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    await answerByKeyboard(page, answerOf(t));
    await expect(page.locator('.eg__found-line')).toBeVisible();
    await expect(btn(page, i === 3 ? '完成這一小段' : '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了：每一份一樣多，可以幾個幾個數');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
});

test('一雙一雙 寫成乘法: equations in the textbook order, never the swapped one; a wrong one gets an observation; axe finds nothing with hint 3 open', async ({ page }) => {
  await start(page, ['I1']);
  const s = await state(page);
  expect(s.task.kind).toBe('write');
  const t = s.task as Extract<Task, { kind: 'write' }>;
  const labels = await page.locator('.choice').evaluateAll((els) => els.map((e) => e.getAttribute('data-speak') ?? ''));
  expect(labels).toHaveLength(3);
  for (const l of labels.filter((x) => x.includes('×'))) expect(l.startsWith(`${t.g.size} ×`)).toBe(true);
  expect(labels).not.toContain(`${t.g.count} × ${t.g.size} = ${t.g.size * t.g.count}`);
  const wrong = t.options.find((v) => v !== answerOf(t))!;
  await answerByKeyboard(page, wrong);
  await expect(page.locator('.choice__mark')).toContainText('再想想');
  for (let k = 0; k < 3; k++) await btn(page, '提示').click();
  await expect(page.locator('.eg-group__tag')).toHaveCount(t.g.count);
  expect(leaks(t, await exposed(page))).toBe(false);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await btn(page, '重新選').click();
  await answerByKeyboard(page, answerOf(t));
  await expect(page.locator('.eg__found-line')).toContainText(`${t.g.size} × ${t.g.count} = ${t.g.size * t.g.count}`);
  // the next task asks for the product
  await page.keyboard.press('Enter');
  expect((await state(page)).task.kind).toBe('product');
});

test('一雙一雙 幾倍: the big frog waits; hint 3 draws the copies 2、4、?; after 確定 the big frog has jumped', async ({ page }) => {
  await start(page, ['I1', 'I2']);
  const s = await state(page);
  expect(s.task.kind).toBe('times');
  const t = s.task as Extract<Task, { kind: 'times' }>;
  await expect(page.locator('[data-frog="small"] [data-crossed]')).toHaveCount(t.small);
  await expect(page.locator('[data-frog="big"] [data-crossed]')).toHaveCount(0);
  for (let k = 0; k < 3; k++) await btn(page, '提示').click();
  await expect(page.locator('[data-copy]')).toHaveCount(t.times);
  expect(leaks(t, await exposed(page))).toBe(false);
  await btn(page, '提示').click();
  expect(leaks(t, await exposed(page))).toBe(false);
  await answerByKeyboard(page, answerOf(t));
  await expect(page.locator('[data-frog="big"] [data-crossed]')).toHaveCount(t.small * t.times);
  await expect(page.locator('.eg__found-line')).toContainText(`${t.small} 的 ${t.times} 倍`);
});

test('一雙一雙 轉一轉: the button turns the rows round (no motion: it simply changes); four tasks with the keyboard; one finding', async ({ page }) => {
  await start(page, ['I1', 'I2', 'I3']);
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe(i % 2 === 0 ? 'turn' : 'swap');
    const t = s.task as Extract<Task, { kind: 'turn' | 'swap' }>;
    await expect(page.locator('[data-row]')).toHaveCount(t.rows);
    await expect(page.locator('[data-ball]')).toHaveCount(t.rows * t.per);
    expect(leaks(t, await exposed(page))).toBe(false);
    await btn(page, '轉一轉').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-row]')).toHaveCount(t.per);
    await expect(page.locator('[data-ball]')).toHaveCount(t.rows * t.per);
    await expect(page.locator('.eg-array')).toHaveAttribute('data-speak', `圓球排成 ${t.per} 排，每排 ${t.rows} 顆。`);
    // reduced motion: nothing spins
    await expect(page.locator('[data-spin]')).toHaveCount(0);
    await expect(btn(page, '轉回來')).toBeFocused();
    expect(leaks(t, await exposed(page))).toBe(false);
    if (t.kind === 'turn') expect(await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['fewer', 'same', 'more']);
    await answerByKeyboard(page, answerOf(t));
    await expect(page.locator('.eg__found-line')).toBeVisible();
    await expect(btn(page, i === 3 ? '完成這一小段' : '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('4 × 3 和 3 × 4 一樣多');
});

test('一雙一雙: the tile is on the 小鎮 page, after 零錢包', async ({ page }) => {
  await start(page, []);
  await page.goto('/place/town');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="equal-groups"]');
  await expect(tile).toBeVisible();
  const order = await page.locator('li[data-activity]').evaluateAll((els) => els.map((e) => e.getAttribute('data-activity')));
  expect(order.indexOf('equal-groups')).toBe(order.indexOf('coin-purse') + 1);
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/equal-groups"]').click();
  await page.locator('main .eg').waitFor();
});

test('一雙一雙 on a 320px phone: four totals two by two, every label on one line inside its button', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, []);
  // rung 0: four totals, 2 × 2
  const opts = await fit(page);
  expect(opts).toHaveLength(4);
  expect(opts.every((b) => b.fits && b.h >= 48 && b.w >= 48), JSON.stringify(opts)).toBe(true);
  expect(opts.every((b) => b.lines === 1), JSON.stringify(opts)).toBe(true);
  expect(opts[0].top).toBe(opts[1].top);
  expect(opts[2].top).toBe(opts[3].top);
  expect(opts[0].top).toBeLessThan(opts[2].top);
  expect(opts[0].left).toBeLessThan(opts[1].left);
  expect(Math.max(...opts.map((b) => b.right))).toBeLessThanOrEqual(320);
  const groups = await page.locator('.eg-group').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
  expect(Math.max(...groups)).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const s = await state(page);
  await answerByKeyboard(page, answerOf(s.task));
  await expect(page.locator('.choice__mark')).toContainText('答對了');
  expect((await fit(page)).every((b) => b.fits && b.right <= 320)).toBe(true);
});

test('一雙一雙 on a 320px phone: the equations stack, each on one line', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, ['I1']);
  const opts = await fit(page);
  expect(opts).toHaveLength(3);
  expect(opts.every((b) => b.fits && b.h >= 48), JSON.stringify(opts)).toBe(true);
  expect(opts.every((b) => b.lines === 1), JSON.stringify(opts)).toBe(true);
  expect(opts[0].top).toBeLessThan(opts[1].top);
  expect(opts[1].top).toBeLessThan(opts[2].top);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('一雙一雙 on a 320px phone: 變少｜一樣多｜變多 stay in one row, left → right; the rows fit', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, ['I1', 'I2', 'I3']);
  await page.locator('.eg-array').waitFor();
  const opts = await fit(page);
  expect(opts).toHaveLength(3);
  expect(new Set(opts.map((b) => b.top)).size, JSON.stringify(opts)).toBe(1);
  expect(opts.every((b, k) => b.fits && b.h >= 48 && b.w >= 48 && (k === 0 || b.left > opts[k - 1].left)), JSON.stringify(opts)).toBe(true);
  expect(opts.every((b) => b.lines === 1), JSON.stringify(opts)).toBe(true);
  expect(Math.max(...opts.map((b) => b.right))).toBeLessThanOrEqual(320);
  const arr = await page.locator('.eg-array').boundingBox();
  expect(arr!.x + arr!.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await answerByKeyboard(page, 'same');
  await expect(page.locator('.choice__mark')).toContainText('答對了');
  expect((await fit(page)).every((b) => b.fits && b.right <= 320)).toBe(true);
  // wider: still one row, left → right
  await page.setViewportSize({ width: 600, height: 800 });
  const wide = await fit(page);
  expect(new Set(wide.map((b) => b.top)).size).toBe(1);
  expect(wide.every((b, k) => b.fits && b.lines === 1 && (k === 0 || b.left > wide[k - 1].left)), JSON.stringify(wide)).toBe(true);
});

test('一雙一雙 with one key (掃描): Space moves the light, Enter picks the total and 確定', async ({ page }) => {
  await start(page, [], { scanMode: 'keys' });
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  await page.getByRole('radio').first().waitFor();
  const s = await state(page);
  const lit = () =>
    page.evaluate(() => {
      const a = document.activeElement as HTMLInputElement;
      return { tag: a.tagName, value: a.value ?? '', speak: a.getAttribute('data-speak') ?? '' };
    });
  const scanTo = async (match: (el: { tag: string; value: string; speak: string }) => boolean) => {
    for (let i = 0; i < 40; i++) {
      if (match(await lit())) return;
      await page.keyboard.press(' ');
    }
    throw new Error('never lit');
  };
  await scanTo((el) => el.tag === 'INPUT' && el.value === answerOf(s.task));
  await page.keyboard.press('Enter');
  await scanTo((el) => el.speak === '確定');
  await page.keyboard.press('Enter');
  await expect(page.locator('.eg__found-line')).toBeVisible();
});
