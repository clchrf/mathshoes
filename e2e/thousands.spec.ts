import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';
import { answerValue as thouAnswer, thouTask, THOU_PIECE, type ThouTask } from '../src/engine/math/thousands';

type Pieces = { th: number; h: number; t: number; o: number };
type Task = { kind: string; answer?: number | string; n?: number; options?: number[]; thousands?: number; start?: Pieces; from?: number; by?: number; dir?: number; left?: number; right?: number; words?: boolean; bills?: boolean };
type State = { level: number; done: number; task: Task; work: Pieces | null; hint: number };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['thousands'].state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const answerOf = (t: Task) => (t.kind === 'read' || t.kind === 'write' || t.kind === 'build' ? String(t.n) : String(t.answer));
const pieces = (page: Page, place: string) => page.locator(`.tw-body--${place} .tw-layer:not(.tw-layer--reserve) [data-piece="${place}"]`);
const digits = (page: Page) => page.locator('[data-digit]').evaluateAll((els) => els.slice(0, 4).map((e) => e.textContent ?? '').join('|'));
const AXE = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/** Skills answered right twice open the rung after them. */
const RUNG: string[][] = [[], ['E7'], ['E7', 'E8'], ['E7', 'E8', 'E9']];

/** Start with empty storage plus the skills of the rungs before; optionally a saved task. */
async function start(page: Page, rung: number, settings: Record<string, unknown> = {}, saved?: Record<string, unknown>) {
  await page.addInitScript(([ids, set, g]) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
    const skills = Object.fromEntries((ids as string[]).map((id) => [id, { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:thousands'] }]));
    const games = g ? { thousands: { state: g, updatedAt: 1 } } : {};
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [], games, activityLog: {} }));
  }, [RUNG[rung], settings, saved ?? null] as const);
  await stubSpeech(page);
  await page.goto('/go/thousands');
  await page.locator('.tw').waitFor();
}
/** A saved task on `level` (slot `done`), as the game keeps it. */
const saved = (level: number, done: number, task: Task, work: Pieces | null = null) => ({ v: 1, level, seed: 3, done, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, work, fresh: false, greet: false });

const D = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
/** 3005 → 三千零五, 2010 → 二千零一十 (and 兩千 below), 10000 → 一萬 */
function zh(n: number): string {
  if (n === 10000) return '一萬';
  const parts: Array<[number, string]> = [
    [Math.floor(n / 1000), '千'],
    [Math.floor(n / 100) % 10, '百'],
    [Math.floor(n / 10) % 10, '十'],
    [n % 10, ''],
  ];
  let s = '';
  let zero = false;
  for (const [d, u] of parts) {
    if (d === 0) zero = s !== '';
    else {
      if (zero) s += '零';
      zero = false;
      s += d === 1 && u === '十' && s === '' ? '十' : D[d] + u;
    }
  }
  return s;
}
/** Some text names n: as digits, or as its words (not counting piece names: 個千、一千元). */
const namesNumber = (parts: string[], n: number) => {
  const words = [zh(n), zh(n).replace(/^二(?=[千百])/, '兩')];
  const word = new RegExp(`(?<![一二三四五六七八九十百千萬兩零])(?:${words.join('|')})(?![一二三四五六七八九十百千萬零])`);
  return parts.some((p) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(p) || (p.trim().length > 1 && word.test(p.replace(/一千元|個千|個百|個十|個一/g, ' '))));
};
/** Every name, speech text and visible text in the game outside the options and the table's headings; the heard number taken out. */
const exposed = (page: Page, t: Task) =>
  page.evaluate((heard) => {
    const root = document.querySelector('main .tw')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, .tw-head').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('p, h2, li, legend, button, [data-part], .tw-cell').forEach((e) => parts.push((e.textContent ?? '').replace(/[\u3105-\u3129ˊˇˋ˙]/g, '')));
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return heard ? parts.map((p) => p.split(heard).join(' ')) : parts;
  }, t.kind === 'write' || t.kind === 'build' ? zh(t.n!).replace(/^二(?=[千百])/, '兩') : '');
const leaks = async (page: Page, t: Task) => {
  const parts = await exposed(page, t);
  return t.kind === 'compare' ? parts.some((p) => /(左邊|右邊)比較大|一樣大/.test(p)) : namesNumber(parts, Number(answerOf(t)));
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
/** Build n with the steppers: by touch, or with Enter on each 放一個… */
async function build(page: Page, n: number, keyboard = false) {
  const d = String(n).padStart(4, '0').split('').map(Number);
  const name = ['千', '百', '十', '一'];
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < d[k]; i++) {
      if (keyboard) {
        await btn(page, `放一個${name[k]}`).focus();
        await page.keyboard.press('Enter');
      } else await btn(page, `放一個${name[k]}`).click();
    }
}
async function solve(page: Page, t: Task, keyboard = false) {
  if (t.kind === 'build') {
    if (await btn(page, '全部拿走').isEnabled()) await btn(page, '全部拿走').click();
    await build(page, t.n!, keyboard);
    if (keyboard) {
      await btn(page, '確定').focus();
      await page.keyboard.press('Enter');
    } else await btn(page, '確定').click();
  } else if (keyboard) await answerByKeyboard(page, answerOf(t));
  else {
    await page.locator(`main input[type=radio][value="${answerOf(t)}"]`).check({ force: true });
    await btn(page, '確定').click();
  }
  await expect(page.locator('.tw__found-line')).toBeVisible();
}

test('千的倉庫 rung 0: 拆開 on the left, 裝一箱 on the right; nothing names the answer before 確定; touch and keyboard', async ({ page }) => {
  await start(page, 0, { speechMode: 'all' });
  let s = await state(page);
  expect(s.task.kind).toBe('unpack');
  expect(await leaks(page, s.task)).toBe(false);
  for (let h = 0; h < 4; h++) await btn(page, '提示').click();
  expect(await leaks(page, s.task)).toBe(false);
  // hint 3 drew what 拆開 gives, faintly
  await expect(page.locator('[data-ghost="h"]')).toHaveCount(10 * s.task.thousands!);
  const take = (await btn(page, '拆開一個千').boundingBox())!;
  const pack = (await btn(page, '裝一箱').boundingBox())!;
  expect(take.x).toBeLessThan(pack.x);
  await expect(btn(page, '裝一箱')).toBeDisabled();
  // tap the picture: it lists the pieces by kind
  await page.locator('.tw-board').click();
  await expect.poll(async () => (await spoken(page)).some((t) => t.startsWith('位值表裡有'))).toBe(true);
  await btn(page, '拆開一個千').click();
  await expect(pieces(page, 'h')).toHaveCount(10);
  await expect(page.locator('.tw__note')).toContainText('一個千拆開');
  await btn(page, '裝一箱').focus();
  await page.keyboard.press('Enter');
  await expect(pieces(page, 'th')).toHaveCount(s.task.thousands!);
  await answerByKeyboard(page, String(s.task.answer));
  await expect(page.locator('.tw__equation')).toContainText('100×');
  await expect(btn(page, '下一個')).toBeFocused();
  await page.keyboard.press('Enter');
  s = await state(page);
  expect(s.task.kind).toBe('pack');
  await btn(page, '裝一箱').click();
  await expect(page.locator('.tw__note')).toContainText('十個百裝成一個千');
  await solve(page, s.task);
});

test('千的倉庫 rung 1: read by keyboard, build with the steppers (拿走 on the left, 放 on the right)', async ({ page }) => {
  await start(page, 1);
  let s = await state(page);
  expect(s.task.kind).toBe('read');
  for (let h = 0; h < 3; h++) await btn(page, '提示').click();
  expect(await leaks(page, s.task)).toBe(false);
  await solve(page, s.task, true);
  await expect(page.locator('.tw__found-line')).toContainText(String(s.task.n));
  await page.keyboard.press('Enter');
  s = await state(page);
  expect(s.task.kind).toBe('build');
  const minus = (await btn(page, '拿走一個千').boundingBox())!;
  const plus = (await btn(page, '放一個千').boundingBox())!;
  expect(minus.x).toBeLessThan(plus.x);
  expect(await leaks(page, s.task)).toBe(false);
  await build(page, s.task.n!, true);
  await btn(page, '確定').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.tw__found-line')).toBeVisible();
  expect(await digits(page)).toBe(String(s.task.n).split('').join('|'));
});

test('千的倉庫: 三千零五 written 305 shows 305 in the table (3 under 百位), says what 305 is, never 答錯', async ({ page }) => {
  await start(page, 1, { speechMode: 'all' }, saved(1, 2, { kind: 'write', n: 3005, options: [305, 3005, 3050, 3500] }));
  await page.locator('main input[value="305"]').check({ force: true });
  await btn(page, '確定').click();
  await expect(page.locator('main .choice.is-retry .choice__mark')).toContainText('再想想');
  expect(await digits(page)).toBe('|3|0|5');
  await expect(page.locator('.tw-caption[data-row="chosen"]')).toContainText('你選的');
  await expect(pieces(page, 'h')).toHaveCount(3);
  await expect(pieces(page, 'th')).toHaveCount(0);
  await expect.poll(async () => (await spoken(page)).some((t) => t.includes('三百零五') && t.includes('三千零五'))).toBe(true);
  expect((await spoken(page)).some((t) => t.includes('答錯'))).toBe(false);
  const results = await new AxeBuilder({ page }).withTags(AXE).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await btn(page, '重新選').click();
  await page.locator('main input[value="3005"]').check({ force: true });
  await btn(page, '確定').click();
  expect(await digits(page)).toBe('3|0|0|5');
  await expect(pieces(page, 'th')).toHaveCount(3);
});

test('千的倉庫 rung 2: steps across a whole thousand and comparisons (左邊｜一樣大｜右邊), by keyboard; axe with hint 3', async ({ page }) => {
  await start(page, 2);
  for (let i = 0; i < 2; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe(i === 0 ? 'step' : 'compare');
    if (s.task.kind === 'compare') expect(await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['left', 'same', 'right']);
    else {
      const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
      expect(values).toEqual([...values].sort((a, b) => a - b));
    }
    for (let h = 0; h < 3; h++) await btn(page, '提示').click();
    expect(await leaks(page, s.task)).toBe(false);
    const results = await new AxeBuilder({ page }).withTags(AXE).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
    await btn(page, '提示').click();
    expect(await leaks(page, s.task)).toBe(false);
    await solve(page, s.task, true);
    await page.keyboard.press('Enter');
  }
});

test('千的倉庫 rung 3: up to 一萬 and never beyond; a piece ends with one finding', async ({ page }) => {
  await start(page, 3);
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    for (const v of s.task.options ?? []) expect(v).toBeLessThanOrEqual(10000);
    expect(await leaks(page, s.task)).toBe(false);
    await solve(page, s.task, i % 2 === 0);
    if (s.task.bills) await expect(page.locator('.tw-bills [data-money="1000"]')).toHaveCount(10);
    else if (answerOf(s.task) === '10000') {
      await expect(pieces(page, 'th')).toHaveCount(10);
      await expect(page.locator('.tw-body--th .tw-ten--full')).toHaveCount(1);
    }
    await btn(page, i === 3 ? '完成這一小段' : '下一個').click();
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了');
  await expect(page.locator('main')).toContainText('十個千是一萬');
});

test('千的倉庫: the tile is on the 熊熊倉庫 page', async ({ page }) => {
  await start(page, 0);
  await page.goto('/place/warehouse');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="thousands"]');
  await expect(tile).toBeVisible();
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/thousands"]').click();
  await page.locator('.tw').waitFor();
});

test('千的倉庫 with one-key scanning: 拆開 and an answer can be lit and pressed', async ({ page }) => {
  await start(page, 0, { scanMode: 'keys' });
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  const lightAndPress = async (speak: string, value = false) => {
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press(' ');
      const at = await page.evaluate(() => [document.activeElement?.getAttribute('data-speak'), (document.activeElement as HTMLInputElement).value ?? '']);
      if ((value ? at[1] : at[0]) === speak) break;
    }
    await expect(page.locator('[data-scan-current]')).toHaveCount(1);
    await page.keyboard.press('Enter');
  };
  await lightAndPress('拆開一個千');
  await expect(pieces(page, 'h')).toHaveCount(10);
  const answer = String((await state(page)).task.answer);
  await lightAndPress(answer, true);
  await expect(page.locator(`input[type=radio][value="${answer}"]`)).toBeChecked();
  await lightAndPress('確定');
  await expect(page.locator('.tw__found-line')).toBeVisible();
});

test('千的倉庫 with motion off: pieces appear without coming in', async ({ page }) => {
  await start(page, 0, { motion: 'off' });
  await btn(page, '拆開一個千').click();
  await expect(pieces(page, 'h')).toHaveCount(10);
  expect(await page.locator('.tw .m-arrive').count()).toBe(0);
});

/** The table's four columns and every heading fit; nothing scrolls sideways. */
async function fits(page: Page, width: number) {
  const box = await page.locator('.tw-table').evaluate((t) => {
    const r = t.getBoundingClientRect();
    const cells = [...t.querySelectorAll('.tw-cell')].map((c) => ({ inside: c.scrollWidth <= c.clientWidth + 1, what: `${c.className} ${c.scrollWidth}/${c.clientWidth}` }));
    const pieces = [...t.querySelectorAll('[data-piece]')].every((p) => {
      const b = p.getBoundingClientRect();
      const cell = p.closest('.tw-cell')!.getBoundingClientRect();
      return b.left >= cell.left - 1 && b.right <= cell.right + 1;
    });
    return { right: r.right, cells: cells.every((c) => c.inside), bad: cells.filter((c) => !c.inside).map((c) => c.what).join(', '), pieces };
  });
  expect(box.right).toBeLessThanOrEqual(width);
  expect(box.cells, box.bad).toBe(true);
  expect(box.pieces).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

test('千的倉庫 on a 320px phone at 150% text: the four columns fit at every rung (hint 4 open), the buttons too', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, 0, { textScale: 1.5 }, saved(0, 2, { kind: 'unpack', thousands: 2, answer: 20, options: [2, 20, 200] }, { th: 2, h: 0, t: 0, o: 0 }));
  await btn(page, '拆開一個千').click();
  await btn(page, '拆開一個千').click();
  await fits(page, 320);
  const buttons = await page.locator('.tw__tool-buttons .btn').evaluateAll((els) => els.map((b) => ({ inside: b.scrollWidth <= b.clientWidth + 1, right: b.getBoundingClientRect().right, h: b.getBoundingClientRect().height })));
  expect(buttons.every((b) => b.inside && b.right <= 320 && b.h >= 48)).toBe(true);
  for (const [rung, task, work] of [
    [1, { kind: 'build', n: 9999 }, { th: 9, h: 9, t: 9, o: 9 }],
    [1, { kind: 'read', n: 9909, options: [999, 9099, 9909, 9990] }, null],
    [2, { kind: 'step', from: 9990, by: 10, dir: 1, answer: 10000, options: [9000, 9991, 10000] }, null],
    [3, { kind: 'pack', start: { th: 10, h: 0, t: 0, o: 0 }, answer: 10000, options: [10, 1000, 10000] }, null],
  ] as const) {
    await page.evaluate(([g]) => {
      const p = JSON.parse(localStorage.getItem('mathshoes:v1:progress')!);
      p.games.thousands = { state: g, updatedAt: 2 };
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify(p));
    }, [saved(rung, 1, task as Task, work as Pieces | null)] as const);
    await page.reload();
    await page.locator('.tw').waitFor();
    for (let h = 0; h < 4; h++) await btn(page, '提示').click();
    await fits(page, 320);
    if (task.kind === 'build') {
      const steppers = await page.locator('.tw__steppers .btn').evaluateAll((els) => els.map((b) => b.getBoundingClientRect().right));
      expect(Math.max(...steppers)).toBeLessThanOrEqual(320);
    }
  }
});

test('千的倉庫 with large buttons: every button at least 64px, nothing scrolls sideways at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, 1, { largeButtons: true }, saved(1, 1, { kind: 'build', n: 4050 }, { th: 0, h: 0, t: 0, o: 0 }));
  const sizes = await page.locator('main .tw button').evaluateAll((els) => els.map((b) => ({ name: b.getAttribute('data-speak'), w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height, right: b.getBoundingClientRect().right })));
  for (const b of sizes) {
    expect(b.h, b.name ?? '').toBeGreaterThanOrEqual(64);
    expect(b.w, b.name ?? '').toBeGreaterThanOrEqual(64);
    expect(b.right, b.name ?? '').toBeLessThanOrEqual(390);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await solve(page, { kind: 'build', n: 4050 });
});

// 確定 stays under the finger after a wrong answer, on every kind of task and
// every rung: no layout shift, 確定 does not move, nothing scrolls sideways
// (the caption and digit rows, 再想想 by the build 確定 and the comparison
// answers keep their room from the start)
for (const [width, textScale] of [
  [390, 1],
  [320, 1.5],
] as const) {
  test(`千的倉庫 at ${width}px, ${textScale * 100}% text: a wrong 確定 moves nothing on any kind of task`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() => {
      const w = window as unknown as { __shifts: { t: number; v: number }[] };
      w.__shifts = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) w.__shifts.push({ t: e.startTime, v: (e as unknown as { value: number }).value });
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await start(page, 3, textScale === 1 ? {} : { textScale });
    const kinds = new Set<string>();
    for (let level = 0; level < 4; level++)
      for (let slot = 0; slot < THOU_PIECE; slot++) {
        const task = thouTask(level, 11, slot) as ThouTask;
        const answer = thouAnswer(task);
        const build = task.kind === 'build';
        const work = build || task.kind === 'unpack' || (task.kind === 'pack' && !task.bills) ? { th: task.kind === 'unpack' ? task.thousands : 0, h: 0, t: 0, o: 0 } : null;
        const state = task.kind === 'pack' && !task.bills ? { ...saved(level, slot, task as Task), work: { ...task.start } } : saved(level, slot, task as Task, work);
        await page.evaluate(([g]) => {
          const p = JSON.parse(localStorage.getItem('mathshoes:v1:progress')!);
          p.games.thousands = { state: g, updatedAt: 2 };
          localStorage.setItem('mathshoes:v1:progress', JSON.stringify(p));
        }, [state] as const);
        await page.reload();
        await page.locator(`.tw[data-kind="${task.kind}"]`).waitFor();
        await page.waitForTimeout(400);
        if (build) {
          // one 百 more than the number has: never right
          await btn(page, '放一個百').click();
        } else {
          const wrong = (await page.locator('main label.choice input').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).find((v) => v !== answer)!;
          await page.locator(`main label.choice:has(input[value="${wrong}"])`).click();
        }
        const conf = btn(page, '確定');
        await conf.scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        const before = (await conf.boundingBox())!;
        const t0 = await page.evaluate(() => performance.now());
        await conf.click();
        await expect(page.locator('.tw')).toHaveAttribute('data-solved', 'false');
        await expect(page.locator(build ? '.tw__mark:not(.tw__mark--off)' : 'main .choice.is-retry')).toBeVisible();
        await page.waitForTimeout(500);
        const after = (await conf.boundingBox())!;
        const what = `${task.kind} (rung ${level}, slot ${slot})`;
        const shift = await page.evaluate((t) => (window as unknown as { __shifts: { t: number; v: number }[] }).__shifts.filter((e) => e.t >= t).reduce((a, e) => a + e.v, 0), t0);
        expect(shift, `${what}: layout shift`).toBeLessThan(0.01);
        expect(Math.abs(after.y - before.y), `${what}: 確定 moved`).toBeLessThan(2);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${what}: sideways`).toBeLessThanOrEqual(width);
        kinds.add(task.kind);
      }
    expect([...kinds].sort()).toEqual(['build', 'compare', 'pack', 'read', 'step', 'unpack', 'write']);
  });
}
