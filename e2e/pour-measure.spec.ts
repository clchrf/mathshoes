import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';
import { answerValue, namesAnswer, type PourTaskAny } from '../src/engine/math/pourMeasure';

type State = { level: number; done: number; task: PourTaskAny; work: number; zoom: boolean; hint: number };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['pour-measure'].state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const AXE = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/** Skills answered right twice open the rung after them. */
const RUNG: string[][] = [[], ['K1'], ['K1', 'K2'], ['K1', 'K2', 'K3']];
const SHOTS = process.env.POUR_SHOTS;

/** Start with empty storage plus the skills of the rungs before; optionally a saved task. */
async function start(page: Page, rung: number, settings: Record<string, unknown> = {}, saved?: Record<string, unknown>) {
  await page.addInitScript(([ids, set, g]) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
    const skills = Object.fromEntries((ids as string[]).map((id) => [id, { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:pour-measure'] }]));
    const games = g ? { 'pour-measure': { state: g, updatedAt: 1 } } : {};
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [], games, activityLog: {} }));
  }, [RUNG[rung], settings, saved ?? null] as const);
  await stubSpeech(page);
  await page.goto('/go/pour-measure');
  await page.locator('.pm').waitFor();
}
/** A saved task on `level` (slot `done`), as the game keeps it. */
const saved = (level: number, done: number, task: PourTaskAny, patch: Record<string, unknown> = {}) => ({ v: 1, level, seed: 3, done, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, work: 0, zoom: false, fresh: false, greet: false, ...patch });

/** Every name, speech text and visible text outside the options and the drawings (the scale's numbers are what is read). */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .pm')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, svg').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('p, h2, button, td, tr').forEach((e) => parts.push((e.textContent ?? '').replace(/[\u3105-\u3129ˊˇˋ˙]/g, '')));
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
const leaks = async (page: Page, t: PourTaskAny) => namesAnswer(await exposed(page), t);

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
async function solve(page: Page, t: PourTaskAny, keyboard = false) {
  if (keyboard) await answerByKeyboard(page, answerValue(t));
  else {
    await page.locator(`main input[type=radio][value="${answerValue(t)}"]`).check({ force: true });
    await btn(page, '確定').click();
  }
  await expect(page.locator('.pm__found-line')).toBeVisible();
}
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  // from the top, so the sticky header is not drawn over the stage
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
}

test('倒一倒 rung 0: 重新裝滿 on the left, 把左邊倒進右邊 on the right; nothing names the answer before 確定; touch and keyboard', async ({ page }) => {
  await start(page, 0, { speechMode: 'all' });
  let s = await state(page);
  expect(s.task.kind).toBe('pour');
  expect(await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['left', 'same', 'right']);
  expect(await leaks(page, s.task)).toBe(false);
  const refill = (await btn(page, '重新裝滿').boundingBox())!;
  const pour = (await btn(page, '把左邊倒進右邊').boundingBox())!;
  expect(refill.x).toBeLessThan(pour.x);
  await expect(btn(page, '重新裝滿')).toBeDisabled();
  // tap the picture: it says what is there
  await page.locator('.pm-board').click();
  await expect.poll(async () => (await spoken(page)).some((t) => t.startsWith('左邊是裝滿水的'))).toBe(true);
  await btn(page, '把左邊倒進右邊').click();
  await expect(page.locator('.pm__note')).toContainText('倒進');
  await expect(btn(page, '重新裝滿')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.pm-vessel').first()).toHaveAttribute('data-fill', '1');
  for (let h = 0; h < 4; h++) await btn(page, '提示').click();
  expect(await leaks(page, s.task)).toBe(false);
  await solve(page, s.task, true);
  await expect(btn(page, '下一個')).toBeFocused();
  await page.keyboard.press('Enter');
  s = await state(page);
  expect(s.task.kind).toBe('pour');
  await solve(page, s.task);
});

test('倒一倒 rung 0, a wrong answer: the stage pours, the host says what happened, never 答錯; 確定 does not move', async ({ page }) => {
  const task: PourTaskAny = { kind: 'pour', left: { shape: 'thermos', cap: 4, h: 150 }, right: { shape: 'jar', cap: 6, h: 70 }, ask: 'more', answer: 'right' };
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, 0, { speechMode: 'all', motion: 'off' }, saved(0, 0, task));
  await page.locator('main input[value="left"]').check({ force: true });
  const before = (await btn(page, '確定').boundingBox())!;
  await btn(page, '確定').click();
  await expect(page.locator('main .choice.is-retry .choice__mark')).toContainText('再想想');
  const after = (await btn(page, '確定').boundingBox())!;
  expect(Math.abs(after.y - before.y)).toBeLessThan(2);
  await expect(page.locator('.pm-vessel').nth(1)).not.toHaveAttribute('data-fill', '0');
  await expect.poll(async () => (await spoken(page)).some((t) => t.includes('你選了「左邊」') && t.includes('罐子沒有裝滿'))).toBe(true);
  expect((await spoken(page)).some((t) => t.includes('答錯') || t.includes('錯了'))).toBe(false);
  await shot(page, '390-rung0-wrong');
});

test('倒一倒 rung 1: 倒一杯 by keyboard until it is full; a wrong count pours that many; the big side measured again', async ({ page }) => {
  await start(page, 1);
  let s = await state(page);
  expect(s.task.kind).toBe('count');
  const t = s.task as Extract<PourTaskAny, { kind: 'count' }>;
  expect(await leaks(page, t)).toBe(false);
  // a smaller count pours that many; a bigger one pours until it is full (the answer may be any of the three)
  const wrong = t.options.find((n) => n < t.answer) ?? t.options.find((n) => n !== t.answer)!;
  await page.locator(`main input[value="${wrong}"]`).check({ force: true });
  await btn(page, '確定').click();
  await expect(page.locator('.pm-row').first()).toHaveAttribute('data-count', String(Math.min(wrong, t.answer)));
  await btn(page, '倒掉').click();
  await expect(page.locator('.pm-row').first()).toHaveAttribute('data-count', '0');
  await btn(page, '倒一杯').focus();
  for (let i = 0; i < t.answer; i++) await page.keyboard.press('Enter');
  await expect(page.locator('.pm-vessel')).toHaveAttribute('data-fill', '1');
  await expect(page.locator('.pm__note')).toContainText('滿了');
  await solve(page, t, true);
  await page.keyboard.press('Enter');
  // the other three come in the piece's own order, each once
  const seen: string[] = [];
  for (let i = 1; i < 4; i++) {
    s = await state(page);
    const kind = s.task.kind;
    seen.push(kind);
    for (let h = 0; h < 3; h++) await btn(page, '提示').click();
    expect(await leaks(page, s.task)).toBe(false);
    if (kind === 'mixed') {
      await page.locator('.pm__tool-buttons button').last().click();
      await expect(page.locator('.pm-row').nth(2)).not.toHaveClass(/pm-hidden/);
    }
    await solve(page, s.task, kind === 'cups');
    await btn(page, i === 3 ? '完成這一小段' : '下一個').click();
  }
  expect([...seen].sort()).toEqual(['big-cup', 'cups', 'mixed']);
  await expect(page.locator('main')).toContainText('杯子大，杯數就少');
});

test('倒一倒 rung 2: 放大看 keeps its place and moves nothing; a wrong reading fills 「你選的」; axe with hint 3', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, 2, { motion: 'off' }, saved(2, 0, { kind: 'read', cup: 1000, ml: 400, options: ['0:300', '0:350', '0:400', '0:500'] }));
  const s = await state(page);
  await expect(page.locator('.pm-board')).toHaveAttribute('aria-label', '1 公升的量杯，水面在 300 那條線再往上 2 小格。');
  const zoomAt = (await btn(page, '放大看').boundingBox())!;
  const ask = (await page.locator('.pm__ask').boundingBox())!;
  await btn(page, '放大看').click();
  await expect(page.locator('.mcup').first()).toHaveAttribute('data-zoom', 'true');
  const zoomed = (await btn(page, '縮小看').boundingBox())!;
  expect(zoomed).toEqual(zoomAt);
  expect((await page.locator('.pm__ask').boundingBox())!.y).toBeCloseTo(ask.y, 0);
  await shot(page, '390-rung2-read-zoom');
  await page.locator('main input[value="0:350"]').check({ force: true });
  await btn(page, '確定').click();
  await expect(page.locator('.pm-cupspot--chosen')).not.toHaveClass(/pm-hidden/);
  await expect(page.locator('.pm-cupspot--chosen .mcup')).toHaveAttribute('data-amount', '350');
  await shot(page, '390-rung2-read-wrong');
  await btn(page, '縮小看').click();
  for (let h = 0; h < 3; h++) await btn(page, '提示').click();
  await expect(page.locator('.mcup__mark')).toHaveAttribute('data-mark', '300');
  expect(await leaks(page, s.task)).toBe(false);
  const results = await new AxeBuilder({ page }).withTags(AXE).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await shot(page, '390-rung2-read-hint3');
  await btn(page, '提示').click();
  expect(await leaks(page, s.task)).toBe(false);
  await btn(page, '提示').click();
  await shot(page, '390-rung2-read-hint5');
  await solve(page, s.task, true);
});

test('倒一倒 rung 3: 倒在一起 regroups 1000 毫升 into a cup; a wrong sum shows in the 直式 and in cups; a piece ends with one finding', async ({ page }) => {
  await start(page, 3, { speechMode: 'all' });
  const seen: string[] = [];
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    seen.push(s.task.kind);
    expect(await leaks(page, s.task)).toBe(false);
    // the add that fills a cup to 1000 毫升 (it comes at any of the last three places)
    if (s.task.kind === 'add' && s.task.a.small + s.task.b.small >= 1000) {
      const wrong = s.task.options.find((o) => o !== answerValue(s.task))!;
      await page.locator(`main input[value="${wrong}"]`).check({ force: true });
      await btn(page, '確定').click();
      await expect(page.locator('.pm-chosen')).not.toHaveClass(/pm-hidden/);
      await expect(page.locator('.pm-column__result')).toHaveAttribute('data-result', wrong);
      await btn(page, '倒在一起').click();
      const cups = await page.locator('.pm-groups .pm-cups').first().getAttribute('data-cups');
      expect(cups!.split(',').slice(-1)[0]).toBe('1000');
      await btn(page, '重新選').click();
    }
    await solve(page, s.task, i % 2 === 0);
    await expect(page.locator('.pm__equation')).toContainText('＝');
    await btn(page, i === 3 ? '完成這一小段' : '下一個').click();
  }
  expect(seen[0]).toBe('convert');
  expect(seen.slice(1).sort()).toEqual(['add', 'add', 'sub']);
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了');
  await expect(page.locator('main')).toContainText('毫升滿 1000，就換成 1 公升');
});

test('倒一倒: the tile is on the 熊熊倉庫 page', async ({ page }) => {
  await start(page, 0);
  await page.goto('/place/warehouse');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="pour-measure"]');
  await expect(tile).toBeVisible();
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/pour-measure"]').click();
  await page.locator('.pm').waitFor();
});

test('倒一倒 with one-key scanning: 把左邊倒進右邊 and an answer can be lit and pressed', async ({ page }) => {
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
  await lightAndPress('把左邊倒進右邊');
  await expect(page.locator('.pm-vessel').first()).toHaveAttribute('data-fill', '0');
  const answer = answerValue((await state(page)).task);
  await lightAndPress(answer, true);
  await expect(page.locator(`input[type=radio][value="${answer}"]`)).toBeChecked();
  await lightAndPress('確定');
  await expect(page.locator('.pm__found-line')).toBeVisible();
});

test('倒一倒 with motion off: the water is just there (no transition)', async ({ page }) => {
  await start(page, 0, { motion: 'off' });
  await btn(page, '把左邊倒進右邊').click();
  expect(await page.locator('.pm .pm-animate, .pm .mcup--animate').count()).toBe(0);
  const dur = await page.locator('.pm-water__level').first().evaluate((e) => getComputedStyle(e).transitionDuration);
  expect(['0s', '']).toContain(dur);
});

/** Nothing scrolls sideways; every button and option sits inside the screen. */
async function fits(page: Page, width: number) {
  const r = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    out: [...document.querySelectorAll('main .pm button, main .pm .choice, main .pm svg, main .pm .pm-column')]
      .map((e) => ({ name: e.getAttribute('data-speak') ?? e.className.toString(), right: e.getBoundingClientRect().right, inside: !(e instanceof HTMLButtonElement) || e.scrollWidth <= e.clientWidth + 1 }))
      .filter((b) => b.right > innerWidth + 0.5 || !b.inside)
      .map((b) => b.name),
  }));
  expect(r.scroll).toBeLessThanOrEqual(width);
  expect(r.out).toEqual([]);
  // 再想想 hangs under its option but never over another one
  const overlaps = await page.evaluate(() => {
    const marks = [...document.querySelectorAll('main .pm .choice.is-retry > .choice__mark')].map((m) => m.getBoundingClientRect());
    const cards = [...document.querySelectorAll('main .pm .choice:not(.is-retry)')].map((c) => c.getBoundingClientRect());
    return marks.flatMap((m) => cards.filter((c) => m.bottom > c.top + 0.5 && m.top < c.bottom && m.right > c.left && m.left < c.right).map((c) => `${Math.round(m.bottom)} > ${Math.round(c.top)}`));
  });
  expect(overlaps).toEqual([]);
}

test('倒一倒 on a 320px phone at 150% text: every rung fits with hint 4 open, and after a wrong answer', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const tasks: Array<[number, PourTaskAny]> = [
    [0, { kind: 'pour', left: { shape: 'kettle', cap: 7, h: 110 }, right: { shape: 'jar', cap: 3, h: 70 }, ask: 'more', answer: 'left' }],
    [1, { kind: 'mixed', left: { shape: 'jar', cap: 8, h: 70 }, right: { shape: 'thermos', cap: 8, h: 150 }, bigSide: 'left', answer: 'same' }],
    [2, { kind: 'litre', options: ['0:100', '0:900', '0:1000'] }],
    [2, { kind: 'read', cup: 3000, ml: 2900, options: ['2:800', '2:890', '2:900', '3:0'] }],
    [3, { kind: 'sub', a: { big: 3, small: 200 }, b: { big: 1, small: 700 }, options: ['0:700', '1:500', '2:500'] }],
    // a near amount one cup more: 「你選的」 keeps room for five cups
    [3, { kind: 'convert', from: { big: 3, small: 900 }, whole: false, options: ['0:1200', '0:3900', '0:4000', '0:4900'] }],
  ];
  await start(page, 0, { textScale: 1.5 }, saved(...[tasks[0][0], 0, tasks[0][1]] as const));
  for (const [i, [rung, task]] of tasks.entries()) {
    if (i > 0) {
      await page.evaluate(([g]) => {
        const p = JSON.parse(localStorage.getItem('mathshoes:v1:progress')!);
        p.games['pour-measure'] = { state: g, updatedAt: 2 };
        localStorage.setItem('mathshoes:v1:progress', JSON.stringify(p));
      }, [saved(rung, 1, task)] as const);
      await page.reload();
      await page.locator('.pm').waitFor();
    }
    for (let h = 0; h < 4; h++) await btn(page, '提示').click();
    await fits(page, 320);
    const wrong = ('options' in task ? task.options : ['left', 'same', 'right']).find((o) => o !== answerValue(task))!;
    await page.locator(`main input[value="${wrong}"]`).check({ force: true });
    await btn(page, '確定').click();
    await fits(page, 320);
    await shot(page, `320-150-${task.kind}`);
  }
});

test('倒一倒 with large buttons: every button at least 64px, nothing scrolls sideways at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, 3, { largeButtons: true }, saved(3, 3, { kind: 'sub', a: { big: 2, small: 200 }, b: { big: 0, small: 500 }, options: ['1:700', '2:300', '2:700'] }));
  const sizes = await page.locator('main .pm button').evaluateAll((els) => els.map((b) => ({ name: b.getAttribute('data-speak'), w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height, right: b.getBoundingClientRect().right })));
  for (const b of sizes) {
    expect(b.h, b.name ?? '').toBeGreaterThanOrEqual(64);
    expect(b.w, b.name ?? '').toBeGreaterThanOrEqual(64);
    expect(b.right, b.name ?? '').toBeLessThanOrEqual(390);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await btn(page, '倒出 500 毫升').click();
  await expect(page.locator('.pm-groups__out')).not.toHaveClass(/pm-hidden/);
  await solve(page, { kind: 'sub', a: { big: 2, small: 200 }, b: { big: 0, small: 500 }, options: ['1:700', '2:300', '2:700'] });
});

// Pictures for the review (POUR_SHOTS=<folder>): each rung at 390 and 1280, the hint ladder.
for (const width of [390, 1280])
  for (const rung of [0, 1, 2, 3])
    test(`倒一倒 rung ${rung} at ${width}px${SHOTS ? '' : ' (no pictures asked)'}`, async ({ page }) => {
      test.skip(!SHOTS, 'pictures only with POUR_SHOTS');
      await page.setViewportSize({ width, height: 900 });
      await start(page, rung, { motion: 'off' });
      await shot(page, `${width}-rung${rung}`);
      for (let h = 1; h <= 5; h++) {
        await btn(page, '提示').click();
        if (width === 390 && (h === 1 || h >= 3)) await shot(page, `${width}-rung${rung}-hint${h}`);
      }
      await solve(page, (await state(page)).task);
      await shot(page, `${width}-rung${rung}-found`);
    });
