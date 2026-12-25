import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';

type Task = { kind: 'five' | 'read' | 'set'; at?: number; options?: number[]; from?: number; to?: number };
type State = { level: number; done: number; task: Task; turns: number };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['clock-minutes'].state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const hourOf = (t: number) => Math.floor(t / 60);
const minuteOf = (t: number) => t % 60;
const timeWord = (t: number) => (minuteOf(t) ? `${hourOf(t)} 點 ${minuteOf(t)} 分` : `${hourOf(t)} 點`);
/** The value the child should pick. */
const answerOf = (t: Task) => String(t.kind === 'five' ? minuteOf(t.at!) : t.at);
const SKILL = { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:clock-minutes'] };

/**
 * Start with empty storage, plus skills already answered right twice (right
 * answers after a hint count too), so the shell opens the rung after them:
 * [] → 長針和幾分, G10 → 幾點幾分, G10+G11 → 數到 1 分, G10–G12 → 撥時鐘.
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
  await page.goto('/go/clock-minutes');
  await page.locator('.cmin').waitFor();
}

/** Every name, speech text and visible text outside the answer options and the clock's numerals (hint marks included). */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .cmin')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, [data-numeral]').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
const has = (p: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(p);
/** The minutes anywhere; for a time to read, its hour as 幾點 or where the short hand is. */
const leaks = (t: Task, parts: string[]) =>
  t.kind !== 'set' &&
  parts.some((p) => has(p, minuteOf(t.at!)) || (t.kind === 'read' && (new RegExp(`(?<!\\d)${hourOf(t.at!)}\\s*點`).test(p) || new RegExp(`短針[^。；]*(?<!\\d)${hourOf(t.at!)}(?!\\d)`).test(p))));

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

/** The fewest presses from one time to another (as the engine plans them). */
function plan(from: number, to: number): Array<{ label: string; times: number }> {
  const face = (t: number) => (hourOf(t) % 12) * 60 + minuteOf(t);
  let d = (((face(to) - face(from)) % 720) + 720) % 720;
  if (d > 360) d -= 720;
  const dir = d < 0 ? '往回' : '往前';
  const back = d < 0 ? '往前' : '往回';
  const a = Math.abs(d);
  if (a % 5 === 4) return [{ label: `${dir} 5 分`, times: Math.floor(a / 5) + 1 }, { label: `${back} 1 分`, times: 1 }];
  return [{ label: `${dir} 5 分`, times: Math.floor(a / 5) }, { label: `${dir} 1 分`, times: a % 5 }].filter((s) => s.times > 0);
}

test('幾點幾分 長針和幾分: minutes small → large; nothing names them before 確定, hint 3 writes 5, 10 … but not the answer', async ({ page }) => {
  await start(page, [], { speechMode: 'all' }); // 點擊朗讀 on
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('five');
    const m = minuteOf(s.task.at!);
    const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    // the numeral read as the minutes (3 → 3 分) is always there
    expect(values).toContain(m / 5);
    expect(leaks(s.task, await exposed(page))).toBe(false);
    for (let h = 1; h <= 4; h++) {
      await btn(page, '提示').click();
      if (h === 2) await expect(page.locator('[data-minute-label]')).toHaveCount(0);
      expect(leaks(s.task, await exposed(page)), `hint ${h}`).toBe(false);
    }
    await expect(page.locator('[data-minute-label="?"]')).toHaveCount(1);
    if (i === 0) {
      // tap the clock: it says what any clock has, not the time
      await page.locator('.cmin-board').click();
      await expect.poll(async () => (await spoken(page)).some((t) => t.startsWith('一個時鐘'))).toBe(true);
    }
    await answerByKeyboard(page, answerOf(s.task));
    await expect(page.locator('.cmin__found-line')).toContainText(`課本上寫成 ${hourOf(s.task.at!)} 時 ${m} 分`);
    await expect(btn(page, i === 3 ? '完成這一小段' : '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了：長針走一大格是 5 分');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
});

test('幾點幾分 5 分 5 分: the next hour (2:50 → 3 點 50 分) gets a kind observation; hint 3 shades the short hand’s room; axe finds nothing', async ({ page }) => {
  await start(page, ['G10']);
  for (let i = 0; i < 2; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('read');
    expect(minuteOf(s.task.at!) % 5).toBe(0);
    expect(leaks(s.task, await exposed(page))).toBe(false);
    if (i === 1) {
      // slot 1: 40 minutes or more, so the short hand is close to the next numeral
      const h = hourOf(s.task.at!);
      const next = (h + 1) * 60 + minuteOf(s.task.at!);
      expect(s.task.options).toContain(next);
      await answerByKeyboard(page, String(next));
      await expect(page.locator('.choice__mark')).toContainText('再想想');
      for (let k = 0; k < 3; k++) await btn(page, '提示').click();
      await expect(page.locator('[data-mark="sector"]')).toHaveCount(1);
      expect(leaks(s.task, await exposed(page))).toBe(false);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
      await btn(page, '重新選').click();
    }
    await answerByKeyboard(page, answerOf(s.task));
    await expect(page.locator('.cmin__found-line')).toContainText(`是 ${timeWord(s.task.at!)}`);
    await page.keyboard.press('Enter');
  }
});

test('幾點幾分 數到 1 分: hint 4 dots the small ticks; nothing names the time before 確定', async ({ page }) => {
  await start(page, ['G10', 'G11']);
  const s = await state(page);
  expect(s.task.kind).toBe('read');
  expect(minuteOf(s.task.at!) % 5).not.toBe(0);
  for (let k = 0; k < 4; k++) await btn(page, '提示').click();
  await expect(page.locator('[data-mark="tick-dot"]')).toHaveCount(minuteOf(s.task.at!) % 5);
  expect(leaks(s.task, await exposed(page))).toBe(false);
  await answerByKeyboard(page, answerOf(s.task));
  await expect(page.locator('.cmin__found-line')).toContainText(`是 ${timeWord(s.task.at!)}`);
});

test('幾點幾分 撥時鐘: 往回 on the left, 往前 on the right, 5 分 above 1 分; set four times with the keyboard; a piece ends with one finding', async ({ page }) => {
  await start(page, ['G10', 'G11', 'G12']);
  const boxes = await Promise.all(['往回 5 分', '往前 5 分', '往回 1 分', '往前 1 分'].map((l) => btn(page, l).boundingBox()));
  expect(boxes[0]!.x).toBeLessThan(boxes[1]!.x);
  expect(boxes[2]!.x).toBeLessThan(boxes[3]!.x);
  expect(boxes[0]!.y).toBeLessThan(boxes[2]!.y);
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('set');
    await expect(btn(page, '撥好了')).toBeDisabled();
    const before = Number(await page.locator('svg.clock-face').getAttribute('data-hour-angle'));
    for (const step of plan(s.task.from!, s.task.to!))
      for (let k = 0; k < step.times; k++) {
        await btn(page, step.label).focus();
        await page.keyboard.press('Enter');
      }
    // the short hand moved with the minutes
    expect(Number(await page.locator('svg.clock-face').getAttribute('data-hour-angle'))).not.toBe(before);
    await btn(page, '撥好了').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.cmin__found-line')).toContainText(`是 ${timeWord(s.task.to!)}，課本上寫成`);
    await page.keyboard.press('Enter'); // 下一個 / 完成這一小段 has the focus
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了：撥時鐘的時候');
});

test('幾點幾分: the tile is on the 規律花園 page, next to 花園時鐘', async ({ page }) => {
  await start(page, []);
  await page.goto('/place/garden');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="clock-minutes"]');
  await expect(tile).toBeVisible();
  const order = await page.locator('li[data-activity]').evaluateAll((els) => els.map((e) => e.getAttribute('data-activity')));
  expect(order.indexOf('clock-minutes')).toBe(order.indexOf('garden-clock') + 1);
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/clock-minutes"]').click();
  await page.locator('.cmin').waitFor();
});

/** Each answer's label fits inside its button; returns the buttons' boxes. */
const fit = (page: Page) =>
  page.locator('.choice').evaluateAll((els) =>
    els.map((c) => {
      const label = c.querySelector('.choice__label') as HTMLElement;
      const cs = getComputedStyle(c);
      const r = c.getBoundingClientRect();
      const lines = new Set([...label.querySelectorAll('.zy-unit, .num, span')].map((u) => Math.round(u.getBoundingClientRect().top))).size;
      return { fits: label.scrollWidth <= c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1, top: Math.round(r.top), left: Math.round(r.left), right: r.right, labelH: label.getBoundingClientRect().height, lines };
    }),
  );

test('幾點幾分 on a 320px phone: minutes fit in one row; hint labels and numerals stay readable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, []);
  await page.getByRole('radio').first().waitFor();
  const opts = await fit(page);
  expect(opts.every((b) => b.fits)).toBe(true);
  expect(new Set(opts.map((b) => b.top)).size).toBe(1);
  for (let k = 0; k < 3; k++) await btn(page, '提示').click();
  // the clock's numerals at least 16px tall, the minute labels at least 13px
  expect((await page.locator('[data-numeral="12"]').boundingBox())!.height).toBeGreaterThanOrEqual(16);
  const label = await page.locator('[data-minute-label="5"]').boundingBox();
  expect(label!.height).toBeGreaterThanOrEqual(13);
  expect(label!.x).toBeGreaterThanOrEqual(0);
  const clock = await page.locator('svg.clock-face').boundingBox();
  expect(clock!.x + clock!.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  // after 確定 the words 答對了 fit under the answer, and the row still fits the phone
  const s = await state(page);
  await answerByKeyboard(page, answerOf(s.task));
  await expect(page.locator('.choice__mark')).toContainText('答對了');
  const after = await fit(page);
  expect(after.every((b) => b.fits && b.right <= 312)).toBe(true);
  const mark = await page.locator('.choice__mark').evaluate((m) => ({ inside: m.scrollWidth <= (m.parentElement as HTMLElement).clientWidth, right: m.getBoundingClientRect().right, boxRight: (m.parentElement as HTMLElement).getBoundingClientRect().right }));
  expect(mark.inside && mark.right <= mark.boxRight).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('幾點幾分 on a 320px phone: the three times stack, small → large from top to bottom, one line each', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, ['G10']);
  await page.getByRole('radio').first().waitFor();
  const opts = await fit(page);
  expect(opts.every((b) => b.fits)).toBe(true);
  expect(opts[0].top).toBeLessThan(opts[1].top);
  expect(opts[1].top).toBeLessThan(opts[2].top);
  expect(new Set(opts.map((b) => b.left)).size).toBe(1);
  // each time on one line: the label is no taller than one line of zhuyin text
  expect(new Set(opts.map((b) => Math.round(b.labelH))).size).toBe(1);
  expect(Math.max(...opts.map((b) => b.labelH))).toBeLessThan(44);
  expect(Math.max(...opts.map((b) => b.right))).toBeLessThanOrEqual(320);
  const s = await state(page);
  await answerByKeyboard(page, answerOf(s.task));
  await expect(page.locator('.choice__mark')).toContainText('答對了');
  expect((await fit(page)).every((b) => b.fits && b.right <= 312)).toBe(true);
});

test('幾點幾分 on a 320px phone: 往回｜往前 5 分 and 1 分 fit two by two, every word whole', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, ['G10', 'G11', 'G12']);
  await page.locator('.cmin__turns').waitFor();
  const buttons = await page.locator('.cmin__turns .btn').evaluateAll((els) => els.map((b) => ({ inside: b.scrollWidth <= b.clientWidth + 1, left: Math.round(b.getBoundingClientRect().left), top: Math.round(b.getBoundingClientRect().top), right: b.getBoundingClientRect().right, h: b.getBoundingClientRect().height, w: b.getBoundingClientRect().width })));
  expect(buttons).toHaveLength(4);
  expect(buttons.every((b) => b.inside && b.right <= 320 && b.h >= 48 && b.w >= 48)).toBe(true);
  expect(buttons[0].top).toBe(buttons[1].top);
  expect(buttons[2].top).toBe(buttons[3].top);
  expect(buttons[0].left).toBe(buttons[2].left);
  expect(buttons[0].left).toBeLessThan(buttons[1].left);
  const wordLines = await page.locator('.cmin__turns .btn').evaluateAll((els) => els.map((b) => new Set([...b.querySelectorAll('.zy-unit')].map((u) => Math.round(u.getBoundingClientRect().top))).size));
  expect(wordLines).toEqual([1, 1, 1, 1]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('幾點幾分 with one key (掃描): Space moves the light, Enter presses 往前／往回 and 撥好了', async ({ page }) => {
  await start(page, ['G10', 'G11', 'G12'], { scanMode: 'keys' });
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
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
  for (const step of plan(s.task.from!, s.task.to!)) {
    await scanTo((el) => el.speak === step.label);
    // the light stays on the button: one key press per step
    for (let k = 0; k < step.times; k++) await page.keyboard.press('Enter');
  }
  await expect.poll(async () => (await state(page)).turns).not.toBe(0);
  await scanTo((el) => el.speak === '撥好了');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cmin__found-line')).toContainText(`是 ${timeWord(s.task.to!)}`);
});
