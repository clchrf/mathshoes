import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { stubSpeech } from './helpers';

type Frac = { n: number; d: number };
type Task = { kind: string; food: string; d?: number; k?: number; parts?: number[]; ask?: string; answer?: string; options?: Array<Frac | number>; top?: Frac; bottom?: Frac; pair?: string; a?: Frac; b?: Frac; fromOne?: boolean };
type State = { level: number; done: number; task: Task; hint: number; cuts: number; shaded: number };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['cut-fractions'].state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const AXE = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/** Skills answered right twice open the rung after them. */
const RUNG: string[][] = [[], ['J1'], ['J1', 'J2'], ['J1', 'J2', 'J3']];
const f = (n: number, d: number): Frac => ({ n, d });
const ZH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const words = (r: Frac) => `${ZH[r.d]}分之${ZH[r.n]}`;

/** The answer as the option value the child picks (shade: how many parts to shade). */
function answerOf(t: Task): string {
  switch (t.kind) {
    case 'even':
    case 'compare':
      return t.answer!;
    case 'name':
    case 'cut':
      return `1/${t.d}`;
    case 'read':
      return `${t.k}/${t.d}`;
    case 'shade':
    case 'units':
      return String(t.k);
    case 'add':
      return `${t.a!.n + t.b!.n}/${t.a!.d}`;
    default:
      return `${t.a!.n - t.b!.n}/${t.a!.d}`;
  }
}
/** The answer's fraction, if it is one. */
function answerFrac(t: Task): Frac | null {
  const v = answerOf(t);
  const m = /^(\d+)\/(\d+)$/.exec(v);
  return m ? f(Number(m[1]), Number(m[2])) : t.kind === 'shade' ? f(t.k!, t.d!) : null;
}

/** Start with empty storage plus the skills of the rungs before; optionally a saved task. */
async function start(page: Page, rung: number, settings: Record<string, unknown> = {}, saved?: Record<string, unknown>) {
  await page.addInitScript(([ids, set, g]) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
    const skills = Object.fromEntries((ids as string[]).map((id) => [id, { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:cut-fractions'] }]));
    const games = g ? { 'cut-fractions': { state: g, updatedAt: 1 } } : {};
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [], games, activityLog: {} }));
  }, [RUNG[rung], settings, saved ?? null] as const);
  await stubSpeech(page);
  await page.goto('/go/cut-fractions');
  await page.locator('.cf').waitFor();
}
/** A saved task on `level` (slot `done`), as the game keeps it. */
const saved = (level: number, done: number, task: Task, extra: Record<string, unknown> = {}) => ({ v: 1, level, seed: 3, done, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, cuts: 1, shaded: 0, fresh: false, greet: false, ...extra });

/** Every name, speech text and visible text in the game outside the options. */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .cf')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('p, h2, li, legend, button, [data-part]').forEach((e) => parts.push((e.textContent ?? '').replace(/[\u3105-\u3129ˊˇˋ˙]/g, '')));
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
/** Some text outside the options gives the answer away. */
async function leaks(page: Page, t: Task) {
  const parts = await exposed(page);
  if (t.kind === 'even') return parts.some((p) => /(?:一樣大|格)，是平分|不是平分。|沒有平分，所以/.test(p));
  if (t.kind === 'compare') return parts.some((p) => /(?:上面|下面)比較大|一樣大。/.test(p));
  if (t.kind === 'units') return parts.some((p) => new RegExp(`(?<![\\d/])${t.k} 個`).test(p));
  if (t.kind === 'shade') return parts.some((p) => new RegExp(`塗 ${t.k} 份`).test(p));
  const a = answerFrac(t)!;
  // counting in units (3 個五分之一) names the unit, not the answer; rung 0 asks for the unit itself
  const ps = t.kind === 'name' || t.kind === 'cut' ? parts : parts.map((p) => p.replaceAll(`個${words(f(1, a.d))}`, '個…'));
  const digits = new RegExp(`(?<![\\d/])${a.n}\\s*/\\s*${a.d}(?![\\d/])`);
  const zh = new RegExp(`(?<![一二三四五六七八九十])${words(a)}(?![一二三四五六七八九十])`);
  // a written fraction in the picture shows its digits one under the other
  return ps.some((p) => digits.test(p) || zh.test(p));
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
async function solve(page: Page, t: Task, keyboard = false) {
  if (t.kind === 'shade') {
    const s = await state(page);
    for (let i = s.shaded; i < t.k!; i++) {
      if (keyboard) {
        await btn(page, '塗一份').focus();
        await page.keyboard.press('Enter');
      } else await btn(page, '塗一份').click();
    }
    if (keyboard) {
      await btn(page, '確定').focus();
      await page.keyboard.press('Enter');
    } else await btn(page, '確定').click();
  } else if (keyboard) await answerByKeyboard(page, answerOf(t));
  else {
    await page.locator(`main input[type=radio][value="${answerOf(t)}"]`).check({ force: true });
    await btn(page, '確定').click();
  }
  await expect(page.locator('.cf__found-line')).toBeVisible();
}

test('切一切 rung 0: 是不是平分, 幾分之一, 切成幾份 (減少 on the left); nothing names the answer before 確定; touch and keyboard', async ({ page }) => {
  await start(page, 0, { speechMode: 'all' });
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(['even', 'name', 'cut']).toContain(s.task.kind);
    expect(await leaks(page, s.task)).toBe(false);
    for (let h = 0; h < 4; h++) await btn(page, '提示').click();
    expect(await leaks(page, s.task)).toBe(false);
    if (s.task.kind === 'even') {
      // hint 3 draws the tick marks under the bar (around the 蔥油餅)
      expect(await page.locator('.cf-lane--main [data-tick]').count()).toBeGreaterThan(4);
      expect(await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['yes', 'no']);
    }
    if (s.task.kind === 'cut') {
      const minus = (await btn(page, '減少切成幾份').boundingBox())!;
      const plus = (await btn(page, '增加切成幾份').boundingBox())!;
      expect(minus.x).toBeLessThan(plus.x);
      for (let c = 1; c < s.task.d!; c++) await btn(page, '增加切成幾份').click();
      await expect(page.locator('.cf__picture')).toHaveAttribute('aria-label', new RegExp(`切成 ${s.task.d} 份，塗了 1 份`));
    }
    if (s.task.kind === 'name') {
      const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value.split('/').map(Number)));
      // fraction cards small → large
      for (let k = 1; k < values.length; k++) expect(values[k - 1][0] / values[k - 1][1]).toBeLessThan(values[k][0] / values[k][1]);
    }
    await solve(page, s.task, i % 2 === 1);
    await btn(page, i === 3 ? '完成這一小段' : '下一個').click();
  }
  await expect(page.locator('main')).toContainText('剛剛你發現了');
  await expect(page.locator('main')).toContainText('一樣大的才是平分');
});

test('切一切: an unfair cut called 四分之一 — the fair cut appears under it, the host says what was chosen, never 答錯', async ({ page }) => {
  // (speech off here: when speech reads aloud, the shell's 聽 turns into 再聽一次 and the band changes height on its own)
  await start(page, 0, {}, saved(0, 3, { kind: 'even', food: 'toast', parts: [4, 2, 3, 3], ask: 'unit', answer: 'no' }));
  await expect(page.locator('.cf-lane--second')).toHaveAttribute('data-shown', 'false');
  await page.locator('main input[value="yes"]').check({ force: true });
  await btn(page, '確定').scrollIntoViewIfNeeded();
  const before = (await btn(page, '確定').boundingBox())!;
  await btn(page, '確定').click();
  await expect(page.locator('main .choice.is-retry .choice__mark')).toContainText('再想想');
  await expect(page.locator('.cf-lane--second')).toHaveAttribute('data-shown', 'true');
  await expect(page.locator('.cf-lane--second')).toContainText('平分成 4 份');
  // room was kept: 確定 did not move
  expect(Math.abs((await btn(page, '確定').boundingBox())!.y - before.y)).toBeLessThan(2);
  await expect(page.locator('.game-shell__host .host-line__text')).toContainText('你選了「是」');
  await expect(page.locator('main')).not.toContainText('答錯');
  const results = await new AxeBuilder({ page }).withTags(AXE).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await btn(page, '重新選').click();
  await page.locator('main input[value="no"]').check({ force: true });
  await btn(page, '確定').click();
  await expect(page.locator('.cf__found-line')).toContainText('沒有平分');
});

test('切一切 rung 1: read by keyboard, shade with 擦一份｜塗一份 (擦 on the left); a part-to-part answer is drawn under the bar', async ({ page }) => {
  await start(page, 1, {}, saved(1, 0, { kind: 'read', food: 'toast', d: 5, k: 3, options: [f(2, 5), f(3, 5), f(3, 2), f(5, 3)] }));
  for (let h = 0; h < 3; h++) await btn(page, '提示').click();
  expect(await leaks(page, (await state(page)).task)).toBe(false);
  await page.locator('main input[value="3/2"]').check({ force: true });
  await btn(page, '確定').click();
  await expect(page.locator('.cf-lane--second')).toContainText('你選的');
  await expect(page.locator('.cf-lane--second svg')).toHaveCount(2);
  await btn(page, '重新選').click();
  await answerByKeyboard(page, '3/5');
  await expect(page.locator('.cf__found-line')).toContainText('五分之三');
  await expect(btn(page, '下一個')).toBeFocused();
  await page.keyboard.press('Enter');
  const s = await state(page);
  expect(s.task.kind).toBe('shade');
  const erase = (await btn(page, '擦一份').boundingBox())!;
  const shade = (await btn(page, '塗一份').boundingBox())!;
  expect(erase.x).toBeLessThan(shade.x);
  expect(await leaks(page, s.task)).toBe(false);
  await solve(page, s.task, true);
});

test('切一切 rung 2: 上面｜一樣大｜下面 in one row; the bars start at the same left edge; a wrong side gets the dashed line; axe with hint 3', async ({ page }) => {
  await start(page, 2);
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('compare');
    const radios = page.getByRole('radio');
    expect(await radios.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['top', 'same', 'bottom']);
    const ys = await page.locator('main label.choice').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(ys).size).toBe(1);
    const lefts = await page.locator('.cf-lane--top svg, .cf-lane--bottom svg').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
    expect(await leaks(page, s.task)).toBe(false);
    if (i === 0) {
      const wrong = s.task.answer === 'top' ? 'bottom' : 'top';
      await page.locator(`main input[value="${wrong}"]`).check({ force: true });
      await btn(page, '確定').click();
      await expect(page.locator('[data-mark]')).toHaveCount(2);
      await btn(page, '重新選').click();
    }
    if (i === 2) {
      for (let h = 0; h < 3; h++) await btn(page, '提示').click();
      expect(await leaks(page, s.task)).toBe(false);
      const results = await new AxeBuilder({ page }).withTags(AXE).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
    }
    await solve(page, s.task, i % 2 === 1);
    await btn(page, i === 3 ? '完成這一小段' : '下一個').click();
  }
  await expect(page.locator('main')).toContainText('切成越多份，一份就越小');
});

test('切一切 rung 3: same-denominator sums and differences up to 2, written as fractions (never 帶分數)', async ({ page }) => {
  await start(page, 3);
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(['add', 'sub']).toContain(s.task.kind);
    for (const o of s.task.options as Frac[]) expect(o.n / o.d).toBeLessThanOrEqual(2);
    await expect(page.locator('[data-part="equation"] [data-blank]')).toHaveCount(1);
    expect(await leaks(page, s.task)).toBe(false);
    await solve(page, s.task, i % 2 === 0);
    await expect(page.locator('[data-part="equation"] [data-blank]')).toHaveCount(0);
    await expect(page.locator('main .cf')).not.toContainText(/帶分數|假分數|真分數|又/);
    await btn(page, i === 3 ? '完成這一小段' : '下一個').click();
  }
  await expect(page.locator('main')).toContainText('都是在數有幾個幾分之一');
});

test('切一切: the tile is on the 小鎮 page', async ({ page }) => {
  await start(page, 0);
  await page.goto('/place/town');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="cut-fractions"]');
  await expect(tile).toBeVisible();
  // 試用中: after the reviewed ones, next to 寫成除法
  const order = await page.locator('li[data-activity]').evaluateAll((els) => els.map((e) => e.getAttribute('data-activity')));
  expect(order.slice(-2)).toEqual(['write-division', 'cut-fractions']);
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/cut-fractions"]').click();
  await page.locator('.cf').waitFor();
});

test('切一切 with one-key scanning: 增加 and an answer can be lit and pressed', async ({ page }) => {
  await start(page, 0, { scanMode: 'keys' }, saved(0, 2, { kind: 'cut', food: 'cake', d: 3, options: [f(1, 3), f(1, 2), f(2, 3), f(3, 3)] }));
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
  await lightAndPress('增加切成幾份');
  await expect.poll(async () => (await state(page)).cuts).toBe(2);
  await lightAndPress('1/3', true);
  await expect(page.locator('input[type=radio][value="1/3"]')).toBeChecked();
  await lightAndPress('確定');
  await expect(page.locator('.cf__found-line')).toBeVisible();
});

test('切一切 with motion off: the chosen picture appears without coming in', async ({ page }) => {
  await start(page, 0, { motion: 'off' }, saved(0, 1, { kind: 'name', food: 'pancake', d: 4, options: [f(1, 4), f(1, 3), f(3, 4), f(4, 4)] }));
  await page.locator('main input[value="1/3"]').check({ force: true });
  await btn(page, '確定').click();
  await expect(page.locator('.cf-lane--second')).toHaveAttribute('data-shown', 'true');
  expect(await page.locator('.cf .m-arrive').count()).toBe(0);
});

test('切一切 on a phone: a wrong 確定 beside a 蔥油餅 moves nothing (the second one and its caption have their room); the two stay level', async ({ page }) => {
  // simulated touch and text sizes only, not real devices
  const ROUND: Array<[number, Task, string, Record<string, unknown>]> = [
    [0, { kind: 'even', food: 'pancake', parts: [5, 7], ask: 'unit', answer: 'no' }, 'yes', {}],
    [0, { kind: 'even', food: 'pancake', parts: [4, 2, 3, 3], ask: 'unit', answer: 'no' }, 'yes', {}],
    [0, { kind: 'name', food: 'pancake', d: 4, options: [f(1, 4), f(1, 3), f(3, 4), f(4, 4)] }, '3/4', {}],
    [1, { kind: 'units', food: 'pancake', d: 5, k: 3, options: [2, 3, 5] }, '5', {}],
    [1, { kind: 'shade', food: 'pancake', d: 5, k: 3 }, '', { shaded: 2 }],
  ];
  await page.addInitScript(() => {
    const w = window as unknown as { __shift: number };
    w.__shift = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.__shift += (e as unknown as { value: number }).value;
    }).observe({ type: 'layout-shift' });
  });
  await start(page, 1, { motion: 'on' });
  for (const [width, settings] of [
    [390, {}],
    [320, { textScale: 1.5, largeButtons: true }],
  ] as const) {
    await page.setViewportSize({ width, height: 844 });
    for (const [rung, task, wrong, extra] of ROUND) {
      await page.evaluate(
        ([g, set]) => {
          localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
          const p = JSON.parse(localStorage.getItem('mathshoes:v1:progress')!);
          p.games['cut-fractions'] = { state: g, updatedAt: 2 };
          localStorage.setItem('mathshoes:v1:progress', JSON.stringify(p));
        },
        [saved(rung, 1, task, extra), { motion: 'on', ...settings }] as const,
      );
      await page.reload();
      await page.locator('.cf').waitFor();
      expect((await state(page)).task).toEqual(task);
      if (wrong) await page.locator(`main input[value="${wrong}"]`).check({ force: true });
      const confirm = btn(page, '確定');
      await confirm.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const before = (await confirm.boundingBox())!;
      const picture = (await page.locator('.cf__picture').boundingBox())!;
      await page.evaluate(() => ((window as unknown as { __shift: number }).__shift = 0));
      await confirm.click();
      await expect(page.locator('.cf .choice.is-retry, .cf__mark[data-shown="true"]')).toHaveCount(1);
      await page.waitForTimeout(500);
      const where = `${width}px ${task.kind}`;
      expect(Math.abs((await confirm.boundingBox())!.y - before.y), `${where}: 確定 moved`).toBeLessThan(1);
      expect((await page.locator('.cf__picture').boundingBox())!.height, `${where}: the picture changed size`).toBeCloseTo(picture.height, 0);
      expect(await page.evaluate(() => (window as unknown as { __shift: number }).__shift), `${where}: layout shift`).toBeLessThan(0.005);
      if (task.kind !== 'shade') {
        await expect(page.locator('.cf-lane--second')).toHaveAttribute('data-shown', 'true');
        const tops = await page.locator('.cf-pic__svg--round').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
        expect(new Set(tops).size, `${where}: the two 蔥油餅 are level`).toBe(1);
      }
    }
  }
});

/** Nothing scrolls sideways; every button is inside the screen. */
async function fits(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const rights = await page.locator('main .cf button, main .cf label.choice, main .cf svg, main .cf .frac-eq').evaluateAll((els) => els.map((b) => b.getBoundingClientRect().right));
  expect(Math.max(...rights)).toBeLessThanOrEqual(width);
}

test('切一切 on a 320px phone at 150% text with large buttons: every rung fits (hint 4 open), buttons at least 64px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, 0, { textScale: 1.5, largeButtons: true }, saved(0, 2, { kind: 'cut', food: 'cake', d: 6, options: [f(1, 6), f(1, 5), f(5, 6), f(6, 6)] }, { cuts: 6 }));
  await fits(page, 320);
  for (const [rung, task, extra] of [
    [0, { kind: 'even', food: 'pancake', parts: [4, 2, 3, 3], ask: 'unit', answer: 'no' }, {}],
    [1, { kind: 'shade', food: 'cake', d: 10, k: 7 }, { shaded: 4 }],
    [1, { kind: 'read', food: 'toast', d: 10, k: 3, options: [f(3, 10), f(3, 7), f(7, 10), f(10, 10)] }, {}],
    [2, { kind: 'compare', food: 'toast', pair: 'same', top: f(11, 6), bottom: f(5, 6), answer: 'top' }, {}],
    [3, { kind: 'add', food: 'cake', a: f(4, 5), b: f(3, 5), options: [f(1, 5), f(7, 10), f(5, 5), f(7, 5)] }, {}],
  ] as const) {
    await page.evaluate(([g]) => {
      const p = JSON.parse(localStorage.getItem('mathshoes:v1:progress')!);
      p.games['cut-fractions'] = { state: g, updatedAt: 2 };
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify(p));
    }, [saved(rung, 1, task as Task, extra)] as const);
    await page.reload();
    await page.locator('.cf').waitFor();
    expect((await state(page)).task.kind).toBe(task.kind);
    for (let h = 0; h < 4; h++) await btn(page, '提示').click();
    await fits(page, 320);
    const sizes = await page.locator('main .cf button').evaluateAll((els) => els.map((b) => ({ name: b.getAttribute('data-speak'), w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height, inside: b.scrollWidth <= b.clientWidth + 1 })));
    for (const b of sizes) {
      expect(b.h, b.name ?? '').toBeGreaterThanOrEqual(64);
      expect(b.w, b.name ?? '').toBeGreaterThanOrEqual(64);
    }
  }
});
