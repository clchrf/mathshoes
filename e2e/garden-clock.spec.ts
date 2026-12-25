import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';

type Task = { kind: string; part?: string; parts?: string[]; gap?: number; at?: number; options?: number[]; from?: number; to?: number; answer?: number };
type State = { level: number; done: number; task: Task; turns: number };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['garden-clock'].state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const WORD: Record<string, string> = { morning: '上午', noon: '中午', afternoon: '下午', night: '晚上' };
const hourOf = (at: number) => Math.floor(at / 2);
const timeWord = (at: number) => `${hourOf(at)} 點${at % 2 ? '半' : ''}`;
/** The value the child should pick. */
const answerOf = (t: Task) => (t.kind === 'sky' ? t.part! : t.kind === 'strip' ? t.parts![t.gap!] : t.kind === 'read' ? String(t.at) : String(t.answer));

/**
 * Start with empty storage, plus skills already answered right twice (right
 * answers after a hint count too, owner decision 2026-12-23), so the shell
 * opens the rung after them: [] → 時段, G6 → 整點, G6+G7 → 半點, G6–G8 → 過了幾個小時.
 */
async function start(page: Page, shown: string[], settings: Record<string, unknown> = {}) {
  await page.addInitScript(([ids, set]) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
    const skills = Object.fromEntries(ids.map((id) => [id, { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:garden-clock'] }]));
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [] }));
  }, [shown, settings] as const);
  await stubSpeech(page);
  await page.goto('/go/garden-clock');
  await page.locator('.gc').waitFor();
}

/** Every name, speech text and visible text outside the answer options, the clock's numerals and the strip's own words. */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .gc')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, [data-numeral], .gc-card__word').forEach((e) => e.remove());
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

/** Press a turn button with the keyboard `n` times. */
async function turnByKeyboard(page: Page, label: '往前一小時' | '往回一小時', n: number) {
  for (let i = 0; i < n; i++) {
    await btn(page, label).focus();
    await page.keyboard.press('Enter');
  }
}

test('花園時鐘 一天的時段: 上午｜中午｜下午｜晚上 in order; nothing names the part of the day before 確定', async ({ page }) => {
  await start(page, [], { speechMode: 'all' }); // 點擊朗讀 on
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(['sky', 'strip']).toContain(s.task.kind);
    const word = WORD[answerOf(s.task)];
    expect(await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['morning', 'noon', 'afternoon', 'night']);
    const clean = (parts: string[]) => parts.filter((p) => !p.startsWith('5 張圖')); // a row of five shows the answer's word on its first card
    expect(clean(await exposed(page)).some((p) => p.includes(word))).toBe(false);
    for (let h = 0; h < 4; h++) await btn(page, '提示').click();
    expect(clean(await exposed(page)).some((p) => p.includes(word))).toBe(false);
    if (i === 0) {
      // tap the picture: it says what the sky looks like, not the part of the day
      await page.locator('.gc-board').click();
      await expect.poll(async () => (await spoken(page)).some((t) => t.startsWith('天空'))).toBe(true);
      expect((await spoken(page)).some((t) => /上午|中午|下午|晚上/.test(t) && t.startsWith('天空'))).toBe(false);
    }
    await answerByKeyboard(page, answerOf(s.task));
    await expect(page.locator('.gc__found-line')).toContainText(word);
    await expect(btn(page, i === 3 ? '完成這一小段' : '下一個'), `task ${i} ${s.task.kind}`).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
});

test('花園時鐘 整點: read three whole hours (never named before 確定), then set the clock with 往回｜往前', async ({ page }) => {
  await start(page, ['G6'], { speechMode: 'all' });
  for (let i = 0; i < 3; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('read');
    const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    const h = hourOf(s.task.at!);
    expect(namesNumber(await exposed(page), h)).toBe(false);
    for (let k = 0; k < 4; k++) await btn(page, '提示').click();
    expect(namesNumber(await exposed(page), h)).toBe(false);
    if (i === 0) {
      await page.locator('.gc-board').click();
      await expect.poll(async () => (await spoken(page)).some((t) => t.startsWith('一個時鐘'))).toBe(true);
    }
    await answerByKeyboard(page, String(s.task.at));
    await expect(page.locator('.gc__found-line')).toContainText(`是 ${timeWord(s.task.at!)}`);
    await page.keyboard.press('Enter');
  }
  const s = await state(page);
  expect(s.task.kind).toBe('set');
  // back on the left, forward on the right
  const back = await btn(page, '往回一小時').boundingBox();
  const fwd = await btn(page, '往前一小時').boundingBox();
  expect(back!.x).toBeLessThan(fwd!.x);
  await expect(btn(page, '撥好了')).toBeDisabled();
  const f = s.task.from!;
  const t = s.task.to!;
  const ahead = (((t - f) % 12) + 12) % 12;
  if (ahead <= 6) await turnByKeyboard(page, '往前一小時', ahead);
  else await turnByKeyboard(page, '往回一小時', 12 - ahead);
  await btn(page, '撥好了').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.gc__found-line')).toContainText(`${t} 點`);
  await expect(btn(page, '完成這一小段')).toBeFocused();
});

test('花園時鐘 半點: (H + 1) 點半 gets a kind observation; hint 3 shades the short hand’s room; axe finds nothing', async ({ page }) => {
  await start(page, ['G6', 'G7']);
  const s = await state(page);
  expect(s.task.kind).toBe('read');
  expect(s.task.at! % 2).toBe(1);
  const h = hourOf(s.task.at!);
  await answerByKeyboard(page, String(s.task.at! + 2)); // (H + 1) 點半
  await expect(page.locator('.choice__mark')).toContainText('再想想');
  for (let k = 0; k < 3; k++) await btn(page, '提示').click();
  await expect(page.locator('[data-mark="sector"]')).toHaveCount(1);
  expect(namesNumber(await exposed(page), h)).toBe(false);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await btn(page, '重新選').click();
  await answerByKeyboard(page, String(s.task.at));
  await expect(page.locator('.gc__found-line')).toContainText(`${h} 點半`);
});

test('花園時鐘 過了幾個小時: move the clock with the keyboard, the status is words, the count is the jumps; a piece ends with one finding', async ({ page }) => {
  await start(page, ['G6', 'G7', 'G8']);
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('hours');
    const n = s.task.answer!;
    await expect(btn(page, '往回一小時')).toBeDisabled();
    await turnByKeyboard(page, '往前一小時', n);
    await expect(page.locator('.gc__status')).toHaveAttribute('data-at', 'at');
    await expect(page.locator('.gc__status')).toContainText(`到 ${s.task.to} 點了`);
    await expect(page.locator('[data-mark="jump"]')).toHaveCount(n);
    expect((await exposed(page)).some((p) => new RegExp(`(?<!\\d)${n}\\s*(個小時|次)`).test(p))).toBe(false);
    if (i === 0) {
      // the count of numbers (n + 1) is an option, and it gets an observation, not 錯了
      await answerByKeyboard(page, String(n + 1));
      await expect(page.locator('.choice__mark')).toContainText('再想想');
      await btn(page, '重新選').click();
    }
    await answerByKeyboard(page, String(n));
    await expect(page.locator('.gc__found-line')).toContainText(`過了 ${n} 個小時`);
    await expect(page.locator('[data-part="jump-label"]')).toHaveCount(n);
    await page.keyboard.press('Enter'); // 下一個 / 完成這一小段 has the focus
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了：過了幾個小時');
});

test('花園時鐘: the tile is on the 規律花園 page', async ({ page }) => {
  await start(page, []);
  await page.goto('/place/garden');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="garden-clock"]');
  await expect(tile).toBeVisible();
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/garden-clock"]').click();
  await page.locator('.gc').waitFor();
});

/** Each answer's label fits inside its button; returns the buttons' boxes. */
const fit = (page: Page, sel: string, labelSel: string) =>
  page.locator(sel).evaluateAll(
    (els, ls) =>
      els.map((c) => {
        const label = c.querySelector(ls) as HTMLElement;
        const cs = getComputedStyle(c);
        const r = c.getBoundingClientRect();
        return { fits: label.scrollWidth <= c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1, top: Math.round(r.top), left: Math.round(r.left), right: r.right, h: Math.round(label.getBoundingClientRect().height) };
      }),
    labelSel,
  );

test('花園時鐘 on a 320px phone: 上午｜中午｜下午｜晚上 fit as two rows of two in time order; times fit three across on one line', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, []);
  await page.getByRole('radio').first().waitFor();
  const parts = await fit(page, '.choice', '.choice__label');
  expect(parts.every((b) => b.fits)).toBe(true);
  // 上午 中午 / 下午 晚上: left → right, then the next row
  expect(parts[0].top).toBe(parts[1].top);
  expect(parts[0].left).toBeLessThan(parts[1].left);
  expect(parts[2].top).toBeGreaterThan(parts[0].top);
  expect(parts[2].top).toBe(parts[3].top);
  expect(parts[2].left).toBeLessThan(parts[3].left);
  expect(new Set(parts.map((b) => b.h)).size).toBe(1);
  expect(Math.max(...parts.map((b) => b.right))).toBeLessThanOrEqual(320);
});

test('花園時鐘 on a 320px phone: 3 點半 options stay in one row, one line each; 往回｜往前 fit side by side', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, ['G6', 'G7']);
  await page.getByRole('radio').first().waitFor();
  const times = await fit(page, '.choice', '.choice__label');
  expect(times.every((b) => b.fits)).toBe(true);
  expect(new Set(times.map((b) => b.top)).size).toBe(1);
  expect(new Set(times.map((b) => b.h)).size).toBe(1);
  // the clock's numerals stay readable: at least 16px tall on screen
  const numeral = await page.locator('[data-numeral="12"]').boundingBox();
  expect(numeral!.height).toBeGreaterThanOrEqual(16);
  await page.goto('/go/garden-clock'); // same state: now on the hours rung below
  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('mathshoes:v1:progress')!);
    p.skills.G8 = { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:garden-clock'] };
    delete p.games['garden-clock'];
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify(p));
  });
  await page.reload();
  await page.locator('.gc__turns').waitFor();
  const buttons = await page.locator('.gc__turns .btn').evaluateAll((els) => els.map((b) => ({ inside: b.scrollWidth <= b.clientWidth + 1, left: b.getBoundingClientRect().left, top: Math.round(b.getBoundingClientRect().top), right: b.getBoundingClientRect().right, h: b.getBoundingClientRect().height })));
  expect(buttons).toHaveLength(2);
  expect(buttons.every((b) => b.inside && b.right <= 320 && b.h >= 48)).toBe(true);
  expect(buttons[0].top).toBe(buttons[1].top);
  expect(buttons[0].left).toBeLessThan(buttons[1].left);
  // 往回 一小時: two lines at most, no word broken inside
  const wordLines = await page.locator('.gc__turns .zy-word').evaluateAll((els) => els.map((w) => new Set([...w.querySelectorAll('.zy-unit')].map((u) => Math.round(u.getBoundingClientRect().top))).size));
  expect(wordLines).toEqual([1, 1, 1, 1]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('花園時鐘 with one key (掃描): Space moves the light, Enter presses 往前一小時, picks the count and confirms', async ({ page }) => {
  await start(page, ['G6', 'G7', 'G8'], { scanMode: 'keys' });
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  const s = await state(page);
  const lit = () => page.evaluate(() => {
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
  for (let k = 0; k < s.task.answer!; k++) {
    await scanTo((el) => el.speak === '往前一小時');
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.gc__status')).toHaveAttribute('data-at', 'at');
  await scanTo((el) => el.tag === 'INPUT' && el.value === String(s.task.answer));
  await page.keyboard.press('Enter');
  await scanTo((el) => el.speak === '確定');
  await page.keyboard.press('Enter');
  await expect(page.locator('.gc__found-line')).toContainText(`過了 ${s.task.answer} 個小時`);
});
