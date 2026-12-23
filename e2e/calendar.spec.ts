import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';

type Cal = { month: number; days: number; first: number };
type Task = { kind: 'near' | 'date' | 'weekday' | 'week' | 'wrap'; ask?: 'day' | 'weekday' | 'card'; rel?: 1 | -1; day: number; wd?: number; at?: number; cal?: Cal; options?: number[] };
type State = { level: number; done: number; task: Task };

const WD = ['日', '一', '二', '三', '四', '五', '六'];
const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games.calendar.state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const weekdayOf = (c: Cal, d: number) => (c.first + d - 1) % 7;
/** The value the child should pick. */
function answerOf(t: Task): string {
  switch (t.kind) {
    case 'near':
      return String(t.ask === 'day' ? t.day + t.rel! : t.ask === 'weekday' ? t.wd! + t.rel! : t.at! + t.rel!);
    case 'date':
      return String(t.cal!.month * 100 + t.day);
    case 'weekday':
      return String(weekdayOf(t.cal!, t.day));
    case 'week':
      return String(t.cal!.month * 100 + t.day + 7);
    case 'wrap':
      return String((weekdayOf(t.cal!, t.day) + t.rel! + 7) % 7);
  }
}
const SKILL = { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:calendar'] };

/**
 * Start with empty storage, plus skills already answered right twice, so the
 * shell opens the rung after them: [] → 今天明天昨天, G14 → 幾月幾日,
 * G14+G15 → 星期幾, G14–G16 → 一個星期有 7 天.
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
  await page.goto('/go/calendar');
  await page.locator('.cal').waitFor();
}

/** Every name, speech text and visible text outside the material (options, day cards, the month's title, header and cells). */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .cal')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, .cal-strip, .cal-month th, .cal-month td, .cal-month__caption').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
const dayIn = (p: string, d: number) => new RegExp(`(?<!\\d)${d}\\s*日`).test(p);
function leaks(t: Task, parts: string[]): boolean {
  const a = Number(answerOf(t));
  if (t.kind === 'near') return parts.some((p) => (t.ask === 'weekday' ? p.includes(`星期${WD[a]}`) : dayIn(p, t.ask === 'card' ? t.day - t.at! + a : a)));
  if (t.kind === 'date' || t.kind === 'week') return parts.some((p) => dayIn(p, a % 100));
  return parts.some((p) => p.includes(`星期${WD[a]}`) || p.includes(`「${WD[a]}」`));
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
      const lines = new Set([...label.querySelectorAll('.zy-unit')].map((u) => Math.round(u.getBoundingClientRect().top))).size;
      return { fits: label.scrollWidth <= c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1, lines, top: Math.round(r.top), left: Math.round(r.left), right: r.right, w: r.width, h: r.height };
    }),
  );

test('月曆 今天明天昨天: a piece of four with the keyboard; nothing names the answer before 確定; the cards say 昨天／明天 only after', async ({ page }) => {
  await start(page, [], { speechMode: 'all' });
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('near');
    expect(leaks(s.task, await exposed(page))).toBe(false);
    for (let h = 1; h <= 4; h++) {
      await btn(page, '提示').click();
      expect(leaks(s.task, await exposed(page)), `hint ${h}`).toBe(false);
    }
    await expect(page.locator('[data-found]')).toHaveCount(0);
    expect(await page.locator('.cal-strip li, .choice').evaluateAll((els) => els.some((e) => /明天|昨天/.test(`${e.textContent}${e.getAttribute('data-speak') ?? ''}`)))).toBe(false);
    if (i === 0) {
      // tap the frog's card: it says its weekday, its day and 今天
      await page.locator('.cal-day--today').click();
      await expect.poll(async () => (await spoken(page)).some((t) => t.includes('今天') && t.startsWith('星期'))).toBe(true);
    }
    // the options run earlier → later (cards left → right)
    const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    await answerByKeyboard(page, answerOf(s.task));
    await expect(page.locator('.cal__found-line')).toBeVisible();
    await expect(btn(page, i === 3 ? '完成這一小段' : '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了：昨天在今天的左邊');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
});

test('月曆 幾月幾日: a real table a screen reader can walk; a wrong date gets an observation; axe finds nothing with hint 3 open', async ({ page }) => {
  await start(page, ['G14']);
  const s = await state(page);
  expect(s.task.kind).toBe('date');
  await expect(page.getByRole('table')).toHaveCount(1);
  await expect(page.getByRole('columnheader')).toHaveCount(7);
  expect(await page.getByRole('columnheader').evaluateAll((els) => els.map((e) => e.getAttribute('abbr')))).toEqual(WD.map((w) => `星期${w}`));
  await expect(page.locator('td[data-day]')).toHaveCount(s.task.cal!.days);
  const wrong = s.task.options!.find((v) => String(v) !== answerOf(s.task))!;
  await answerByKeyboard(page, String(wrong));
  await expect(page.locator('.choice__mark')).toContainText('再想想');
  for (let k = 0; k < 3; k++) await btn(page, '提示').click();
  await expect(page.locator('[data-mark="title"]')).toHaveCount(1);
  expect(leaks(s.task, await exposed(page))).toBe(false);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await btn(page, '重新選').click();
  await answerByKeyboard(page, answerOf(s.task));
  await expect(page.locator('.cal__found-line')).toContainText(`是 ${s.task.cal!.month} 月 ${s.task.day} 日`);
});

test('月曆 星期幾: hint 3 lights the day’s column up to its header; nothing names the weekday before 確定', async ({ page }) => {
  await start(page, ['G14', 'G15']);
  const s = await state(page);
  expect(s.task.kind).toBe('weekday');
  for (let k = 0; k < 3; k++) await btn(page, '提示').click();
  const w = weekdayOf(s.task.cal!, s.task.day);
  await expect(page.locator(`th[data-col][data-wd="${w}"]`)).toHaveCount(1);
  await expect(page.locator(`td[data-ring][data-day="${s.task.day}"]`)).toHaveCount(1);
  // the column is lit from the day all the way up: the header is above the day
  const head = await page.locator('th[data-col]').boundingBox();
  const cell = await page.locator('td[data-ring]').boundingBox();
  expect(Math.abs(head!.x - cell!.x)).toBeLessThan(2);
  expect(head!.y).toBeLessThan(cell!.y);
  await btn(page, '提示').click();
  expect(leaks(s.task, await exposed(page))).toBe(false);
  await answerByKeyboard(page, answerOf(s.task));
  await expect(page.locator('.cal__found-line')).toContainText(`是星期${WD[w]}`);
});

test('月曆 一個星期有 7 天: four tasks with the keyboard; a piece ends with one finding', async ({ page }) => {
  await start(page, ['G14', 'G15', 'G16']);
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe(i % 2 === 0 ? 'week' : 'wrap');
    await expect(page.locator('td[data-today]')).toHaveCount(1);
    expect(leaks(s.task, await exposed(page))).toBe(false);
    await answerByKeyboard(page, answerOf(s.task));
    await expect(page.locator('.cal__found-line')).toBeVisible();
    await page.keyboard.press('Enter');
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了：一個星期有 7 天');
});

test('月曆: the tile is on the 規律花園 page, next to 幾點幾分', async ({ page }) => {
  await start(page, []);
  await page.goto('/place/garden');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="calendar"]');
  await expect(tile).toBeVisible();
  const order = await page.locator('li[data-activity]').evaluateAll((els) => els.map((e) => e.getAttribute('data-activity')));
  expect(order.indexOf('calendar')).toBe(order.indexOf('clock-minutes') + 1);
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/calendar"]').click();
  await page.locator('.cal').waitFor();
});

test('月曆 on a 320px phone: seven columns at least 40px wide; the dates stack, one line each', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, ['G14']);
  await page.locator('table.cal-month').waitFor();
  const cols = await page.locator('thead th').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ w: r.width, left: r.left, right: r.right })));
  expect(cols).toHaveLength(7);
  expect(Math.min(...cols.map((c) => c.w))).toBeGreaterThanOrEqual(39.5);
  expect(cols[0].left).toBeGreaterThanOrEqual(0);
  expect(cols[6].right).toBeLessThanOrEqual(320);
  // the day numbers fit their cells
  const nums = await page.locator('td[data-day] .cal-cell__num').evaluateAll((els) => els.map((e) => ({ w: e.getBoundingClientRect().width, cell: (e.parentElement as HTMLElement).getBoundingClientRect().width, h: e.getBoundingClientRect().height })));
  expect(nums.every((n) => n.w <= n.cell && n.h >= 16)).toBe(true);
  const opts = await fit(page);
  expect(opts.every((b) => b.fits && b.lines === 1)).toBe(true);
  expect(opts[0].top).toBeLessThan(opts[1].top);
  expect(opts[1].top).toBeLessThan(opts[2].top);
  expect(Math.max(...opts.map((b) => b.right))).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const s = await state(page);
  await answerByKeyboard(page, answerOf(s.task));
  await expect(page.locator('.choice__mark')).toContainText('答對了');
  expect((await fit(page)).every((b) => b.fits && b.right <= 320)).toBe(true);
});

test('月曆 on a 320px phone: four cards in one row, left → right; weekday words two by two, every word whole', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, []);
  await page.locator('.cal-strip').waitFor();
  // slot 0 (明天是幾日？) and slot 1 (昨天是星期幾？): four options, two by two
  for (let i = 0; i < 2; i++) {
    const cards = await page.locator('.cal-strip li').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), left: r.left, right: r.right, w: r.width })));
    expect(new Set(cards.map((c) => c.top)).size).toBe(1);
    expect(cards.every((c, k) => k === 0 || c.left > cards[k - 1].left)).toBe(true);
    expect(cards[3].right).toBeLessThanOrEqual(320);
    const opts = await fit(page);
    expect(opts.every((b) => b.fits && b.lines === 1 && b.h >= 48 && b.w >= 48), JSON.stringify(opts)).toBe(true);
    expect(opts[0].top).toBe(opts[1].top);
    expect(opts[2].top).toBe(opts[3].top);
    expect(opts[0].left).toBeLessThan(opts[1].left);
    expect(opts[0].top).toBeLessThan(opts[2].top);
    const s = await state(page);
    await answerByKeyboard(page, answerOf(s.task));
    await expect(page.locator('.choice__mark')).toContainText('答對了');
    expect((await fit(page)).every((b) => b.fits && b.right <= 320)).toBe(true);
    // 昨天／明天 appear under the cards and stay inside them
    const tags = await page.locator('.cal-strip li').evaluateAll((els) =>
      els.flatMap((li) => {
        const t = li.querySelector('[data-found]');
        if (!t) return [];
        const c = li.getBoundingClientRect();
        const r = t.getBoundingClientRect();
        return [r.left >= c.left - 0.5 && r.right <= c.right + 0.5];
      }),
    );
    expect(tags).toEqual([true, true]);
    await page.keyboard.press('Enter');
  }
  // slot 2: 哪一張是……？ the cards are the options, in one row
  await expect(page.locator('.cal__card--cards')).toBeVisible();
  const opts = await fit(page);
  expect(opts).toHaveLength(4);
  expect(new Set(opts.map((b) => b.top)).size).toBe(1);
  expect(opts.every((b, k) => b.fits && b.h >= 48 && b.w >= 48 && (k === 0 || b.left > opts[k - 1].left))).toBe(true);
  expect(Math.max(...opts.map((b) => b.right))).toBeLessThanOrEqual(320);
  const words = await page.locator('.cal-day__wd .zy-word').evaluateAll((els) => els.map((w) => new Set([...w.querySelectorAll('.zy-unit')].map((u) => Math.round(u.getBoundingClientRect().top))).size));
  expect(words.every((n) => n === 1)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('月曆 with one key (掃描): Space moves the light, Enter picks the card and 確定', async ({ page }) => {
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
  // after a pick, the light moves straight to 確定
  await scanTo((el) => el.speak === '確定');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cal__found-line')).toBeVisible();
});
