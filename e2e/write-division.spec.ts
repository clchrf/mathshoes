import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';

type Task = { kind: 'share' | 'pack' | 'story' | 'think' | 'times' | 'mul' | 'bags' | 'rem'; thing: string; d: number; total: number; options: string[]; wrong?: 'swap' | 'mul' };
type State = { level: number; done: number; task: Task; steps: number; over: boolean };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['write-division'].state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const q = (t: Task) => Math.floor(t.total / t.d);
const r = (t: Task) => t.total % t.d;
const acts = (t: Task) => t.kind === 'share' || t.kind === 'pack' || t.kind === 'rem';
const stepOf = (t: Task) => (t.kind === 'share' ? '發一圈' : '裝一袋');
/** The value the child should pick. */
function answerOf(t: Task): string {
  if (t.kind === 'story') return `${t.total}÷${t.d}`;
  if (t.kind === 'rem') return `${q(t)}…${r(t)}`;
  if (t.kind === 'mul') return String(t.total);
  return String(q(t));
}
const SKILL = { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:write-division'] };
const RUNG_SKILLS = [[], ['I13'], ['I13', 'I14'], ['I13', 'I14', 'I15']];

/**
 * Start with empty storage, plus skills already answered right twice, so the
 * shell opens the rung after them: [] → 平分寫成除法, I13 → 分裝寫成除法,
 * I13+I14 → 用乘法算除法, I13–I15 → 餘數.
 */
async function start(page: Page, rung: number, settings: Record<string, unknown> = {}) {
  await page.addInitScript(
    ([ids, set, skill]) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
      const skills = Object.fromEntries((ids as string[]).map((id) => [id, skill]));
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [] }));
    },
    [RUNG_SKILLS[rung], settings, SKILL] as const,
  );
  await stubSpeech(page);
  await page.goto('/go/write-division');
  await page.locator('main .wd').waitFor();
}

/** Every name, speech text and visible text outside the options and the question. */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .wd')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, .wd__ask').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
const has = (p: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(p);
/** Some text gives the answer away (the same test as writeDivision.revealsAnswer). */
function leaks(t: Task, parts: string[]): boolean {
  if (t.kind === 'story') return false;
  return parts.some((p) => {
    if (t.kind === 'rem')
      return new RegExp(`(?<!\\d)${q(t)}\\s*(…|餘)\\s*${r(t)}(?!\\d)`).test(p) || new RegExp(`(剩下|還剩|剩|還有|餘數是|餘)\\s*${r(t)}\\s*(顆|片|個)`).test(p) || new RegExp(`(裝滿|可以裝)\\s*${q(t)}\\s*袋`).test(p);
    return has(p, t.kind === 'mul' ? t.total : q(t));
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
/** Choose by touch: tap the answer, then 確定 (重新選 first if something is chosen). */
async function answerByTouch(page: Page, value: string) {
  if (await page.locator('.wd .choice.is-selected').count()) await btn(page, '重新選').click();
  await page.locator(`.wd .choice:has(input[value="${value}"])`).click();
  await btn(page, '確定').click();
}
const noSideScroll = (page: Page, w: number) => page.evaluate((w) => document.documentElement.scrollWidth <= w, w);

test('平分寫成除法 with the keyboard: four tasks, 發一圈 with Enter, 18 ÷ 3 = ? fills in; nothing names the share before 確定; one finding', async ({ page }) => {
  await start(page, 0, { speechMode: 'all' });
  for (let i = 0; i < 4; i++) {
    const t = (await state(page)).task;
    expect(t.kind).toBe('share');
    await expect(page.locator('.pk-frog')).toHaveCount(t.d);
    await expect(page.locator('.pk-basket .pk-item')).toHaveCount(t.total);
    await expect(page.locator('.wd-eq')).toHaveAttribute('data-speak', `${t.total} ÷ ${t.d} = 幾？`);
    expect(leaks(t, await exposed(page))).toBe(false);
    if (i === 0) {
      await page.locator('.wd-pic').click();
      await expect.poll(async () => (await spoken(page)).some((x) => x.includes('平分給'))).toBe(true);
      expect((await spoken(page)).some((x) => x.includes('分到'))).toBe(false);
      for (let h = 1; h <= 4; h++) {
        await btn(page, '提示').click();
        expect(leaks(t, await exposed(page)), `hint ${h}`).toBe(false);
      }
      await expect(page.locator('.pk-group--ring')).toHaveCount(q(t));
    }
    await btn(page, '發一圈').focus();
    for (let k = 0; k < q(t); k++) await page.keyboard.press('Enter');
    await expect(page.locator('.pk-basket .pk-item')).toHaveCount(0);
    await expect(page.locator('.wd__ask')).toBeFocused();
    expect(leaks(t, await exposed(page))).toBe(false);
    const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(values).toContain(t.d);
    await answerByKeyboard(page, answerOf(t));
    await expect(page.locator('.wd-eq')).toHaveAttribute('data-speak', `${t.total} ÷ ${t.d} = ${q(t)}`);
    await expect(page.locator('.wd__found-line')).toContainText(`${q(t)} × ${t.d} = ${t.total}`);
    await expect(btn(page, i === 3 ? '完成這一小段' : '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了：18 ÷ 3 = 6');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
});

test('分裝寫成除法 by touch: bags, too many bags shows the last one empty, the story task; axe finds nothing', async ({ page }) => {
  await start(page, 1);
  for (let i = 0; i < 4; i++) {
    const t = (await state(page)).task;
    if (t.kind === 'story') {
      await expect(page.locator('.wd__ask')).toContainText('這個算式說的是哪一個故事');
      await expect(page.locator('.wd-eq')).toHaveAttribute('data-speak', `${t.total} ÷ ${t.d} = ${q(t)}`);
      await expect(page.locator('.wd__ops')).toHaveCount(0);
      // the two stories one above the other
      const boxes = await page.locator('.wd .choice').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
      expect(boxes).toHaveLength(2);
      expect(boxes[1]).toBeGreaterThan(boxes[0]);
      // each story wraps inside its own box, on a phone too
      for (const w of [390, 320]) {
        await page.setViewportSize({ width: w, height: 800 });
        expect(await noSideScroll(page, w), `${w}px`).toBe(true);
        const fits = await page.locator('.wd .choice').evaluateAll((els) => els.every((c) => (c.querySelector('.choice__label') as HTMLElement).getBoundingClientRect().right <= c.getBoundingClientRect().right + 1));
        expect(fits, `${w}px`).toBe(true);
      }
      await page.setViewportSize({ width: 1280, height: 800 });
      const wrong = t.options.find((o) => o !== answerOf(t))!;
      await answerByTouch(page, wrong);
      await expect(page.locator('.choice__mark')).toContainText('再想想');
      await expect(page.locator('.game-shell__host, main').first()).toContainText('你選的故事');
      await answerByTouch(page, answerOf(t));
    } else {
      expect(t.kind).toBe('pack');
      await btn(page, '裝一袋').click();
      await expect(page.locator('.wd-bag')).toHaveCount(1);
      if (i === 0) {
        // one more bag than fits: the board packs all and draws the extra bag, empty
        await answerByTouch(page, String(q(t) + 1));
        await expect(page.locator('.wd-bag')).toHaveCount(q(t) + 1);
        await expect(page.locator('.wd-bag--short [data-empty]')).toHaveCount(t.d);
        await expect(page.locator('.wd__status')).toContainText('最後一袋是空的');
        for (let k = 0; k < 3; k++) await btn(page, '提示').click();
        expect(leaks(t, await exposed(page))).toBe(false);
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
      }
      await answerByTouch(page, answerOf(t));
      await expect(page.locator('.wd-bag')).toHaveCount(q(t));
      await expect(page.locator('.wd__found-line')).toContainText(`${t.d} × ${q(t)} = ${t.total}`);
    }
    await btn(page, i === 3 ? '完成這一小段' : '下一個').click();
  }
  await expect(page.locator('main')).toContainText('剛剛你發現了：18 ÷ 3 = 6 也可以是');
});

test('用乘法算除法: 24 ÷ 6 beside 6 × ? = 24, the flower bed at hint 3, a multiplication story among them; keyboard and touch', async ({ page }) => {
  await start(page, 2);
  for (let i = 0; i < 4; i++) {
    const t = (await state(page)).task;
    expect(['think', 'times', 'mul', 'bags']).toContain(t.kind);
    await expect(page.locator('.pk-basket')).toHaveCount(0);
    await expect(page.locator('.wd__ops')).toHaveCount(0);
    if (t.kind === 'think' || t.kind === 'times') {
      await expect(page.locator('.wd-eq')).toHaveCount(2);
      await expect(page.locator('.wd-eq').nth(1)).toHaveAttribute('data-speak', `${t.d} × 幾 = ${t.total}？`);
    } else {
      // deciding to multiply or divide is the task: no equation yet
      await expect(page.locator('.wd-eq')).toHaveCount(0);
      await expect(page.locator('.wd-eqs__lead')).toContainText('要用乘法');
    }
    if (i === 0) {
      for (let h = 1; h <= 4; h++) {
        await btn(page, '提示').click();
        expect(leaks(t, await exposed(page)), `hint ${h}`).toBe(false);
      }
      await expect(page.locator('.tt-bed [data-row]')).toHaveCount(q(t));
    }
    if (i % 2) await answerByTouch(page, answerOf(t));
    else await answerByKeyboard(page, answerOf(t));
    await expect(page.locator('.wd__found-line')).toContainText(`${t.d} × ${q(t)} = ${t.total}`);
    await btn(page, i === 3 ? '完成這一小段' : '下一個').click();
  }
  await expect(page.locator('main')).toContainText('剛剛你發現了：24 ÷ 6 = 4');
});

test('餘數: the stage shows 還能再裝一袋嗎？ for a remainder too big, and the last bag short for one bag too many', async ({ page }) => {
  await start(page, 3);
  const t = (await state(page)).task;
  expect(t.kind).toBe('rem');
  await expect(page.locator('.wd-eqs__note')).toContainText('叫做餘數');
  await expect(page.locator('.wd-eq')).toHaveAttribute('data-speak', `${t.total} ÷ ${t.d} = 幾 餘 幾？`);
  expect(leaks(t, await exposed(page))).toBe(false);
  // one bag too few: what is left is more than a bag
  await answerByTouch(page, `${q(t) - 1}…${r(t) + t.d}`);
  await expect(page.locator('.wd-bag')).toHaveCount(q(t) - 1);
  await expect(page.locator('.pk-basket .pk-item')).toHaveCount(r(t) + t.d);
  await expect(page.locator('.wd__status')).toContainText('還能再裝一袋嗎？');
  expect(leaks(t, await exposed(page))).toBe(false);
  // one bag too many: the last bag cannot be filled
  await answerByTouch(page, `${q(t) + 1}…${t.d - r(t)}`);
  await expect(page.locator('.wd-bag')).toHaveCount(q(t) + 1);
  await expect(page.locator('.wd-bag--short .pk-item')).toHaveCount(r(t));
  await expect(page.locator('.wd-bag--short [data-empty]')).toHaveCount(t.d - r(t));
  await expect(page.locator('.pk-basket .pk-item')).toHaveCount(0);
  await expect(page.locator('.wd__status')).toContainText('最後一袋裝不滿');
  expect(leaks(t, await exposed(page))).toBe(false);
  await answerByKeyboard(page, answerOf(t));
  await expect(page.locator('.wd-bag--short')).toHaveCount(0);
  await expect(page.locator('.wd-eq')).toHaveAttribute('data-speak', `${t.total} ÷ ${t.d} = ${q(t)} … ${r(t)}`);
  await expect(page.locator('.wd__found-line')).toContainText(`${r(t)} 是餘數，比 ${t.d} 小`);
  // the other three by touch, packing first
  for (let i = 0; i < 3; i++) {
    await btn(page, '下一個').click();
    const u = (await state(page)).task;
    for (let k = 0; k < q(u); k++) await btn(page, '裝一袋').click();
    await expect(page.locator('.pk-basket .pk-item')).toHaveCount(r(u));
    await expect(page.locator('.wd__status')).toContainText('剩下的不夠裝一袋了');
    expect(leaks(u, await exposed(page))).toBe(false);
    await answerByTouch(page, answerOf(u));
    await expect(page.locator('.wd__found-line')).toContainText('餘數');
  }
  await btn(page, '完成這一小段').click();
  await expect(page.locator('main')).toContainText('剛剛你發現了：17 ÷ 5 = 3 … 2');
});

for (const rung of [0, 2, 3])
  test(`寫成除法 on a 320px phone with 150% text (rung ${rung}): no side scroll; the buttons, answers and equations fit`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await start(page, rung, { textScale: 1.5 });
    const t = (await state(page)).task;
    expect(await noSideScroll(page, 320)).toBe(true);
    if (acts(t)) {
      const ops = await page.locator('.wd__ops .btn').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((b) => ({ top: Math.round(b.top), right: b.right, h: b.height, w: b.width })));
      expect(ops).toHaveLength(2);
      expect(ops[0].top).toBe(ops[1].top);
      expect(ops.every((b) => b.right <= 320 && b.h >= 48 && b.w >= 48), JSON.stringify(ops)).toBe(true);
      for (let k = 0; k < q(t); k++) await btn(page, stepOf(t)).click();
    }
    if (rung === 2) for (let k = 0; k < 3; k++) await btn(page, '提示').click();
    const right = await page.locator('.wd-eq, .wd-bags, .pk-basket, .pk-frog, .choice, .tt-bed__svg').evaluateAll((els) => Math.max(...els.map((e) => e.getBoundingClientRect().right)));
    expect(right).toBeLessThanOrEqual(320);
    // each answer's label on one line inside its box, small → large left → right then top → bottom
    const opts = await page.locator('.wd .choice').evaluateAll((els) =>
      els.map((c) => {
        const l = c.querySelector('.choice__label') as HTMLElement;
        const b = c.getBoundingClientRect();
        return { fits: l.scrollWidth <= c.clientWidth + 1, h: b.height, w: b.width, top: Math.round(b.top), left: Math.round(b.left) };
      }),
    );
    expect(opts.every((o) => o.fits && o.h >= 48 && o.w >= 48), JSON.stringify(opts)).toBe(true);
    if (opts.length === 4) {
      expect(opts[0].top).toBe(opts[1].top);
      expect(opts[1].left).toBeGreaterThan(opts[0].left);
      expect(opts[2].top).toBeGreaterThan(opts[0].top);
    }
    await answerByTouch(page, answerOf(t));
    await expect(page.locator('.choice__mark')).toContainText('答對了');
    expect(await noSideScroll(page, 320)).toBe(true);
  });

test('寫成除法 with big buttons: every button and answer is at least 64px; no side scroll at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, 3, { largeButtons: true });
  const sizes = await page.locator('.wd button:visible, .wd .choice').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((b) => Math.min(b.width, b.height)));
  expect(sizes.length).toBeGreaterThan(6);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(64);
  expect(await noSideScroll(page, 390)).toBe(true);
  const t = (await state(page)).task;
  for (let k = 0; k < q(t); k++) await btn(page, '裝一袋').click();
  expect(await noSideScroll(page, 390)).toBe(true);
});

test('寫成除法 with one key (掃描): Space moves the light, Enter packs, picks the answer and 確定', async ({ page }) => {
  await start(page, 3, { scanMode: 'keys' });
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  await page.getByRole('radio').first().waitFor();
  const t = (await state(page)).task;
  const lit = () =>
    page.evaluate(() => {
      const a = document.activeElement as HTMLInputElement;
      return { tag: a.tagName, value: a.value ?? '', speak: a.getAttribute('data-speak') ?? '' };
    });
  const scanTo = async (match: (el: { tag: string; value: string; speak: string }) => boolean) => {
    for (let i = 0; i < 50; i++) {
      if (match(await lit())) return;
      await page.keyboard.press(' ');
    }
    throw new Error('never lit');
  };
  await scanTo((el) => el.speak === '裝一袋');
  for (let k = 0; k < q(t); k++) {
    await expect(btn(page, '裝一袋')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.pk-basket .pk-item')).toHaveCount(r(t));
  await scanTo((el) => el.tag === 'INPUT' && el.value === answerOf(t));
  await page.keyboard.press('Enter');
  await scanTo((el) => el.speak === '確定');
  await page.keyboard.press('Enter');
  await expect(page.locator('.wd__found-line')).toBeVisible();
});

test.describe('motion', () => {
  for (const rung of [0, 3])
    test(`a right answer does not move the answers; with motion off nothing animates (rung ${rung})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await start(page, rung, { motion: 'off' });
      const t = (await state(page)).task;
      await btn(page, stepOf(t)).click();
      expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && (a.effect as KeyframeEffect | null)?.target?.closest?.('.wd')).length)).toBe(0);
      await page.locator(`.wd .choice:has(input[value="${answerOf(t)}"])`).click();
      const confirm = btn(page, '確定');
      await confirm.scrollIntoViewIfNeeded();
      const top = () => page.locator('.wd .choices').evaluate((g) => g.getBoundingClientRect().top);
      const before = await top();
      await confirm.click();
      await expect(btn(page, '下一個')).toBeVisible();
      expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(2);
    });
});

test('寫成除法: the tile is on the 小鎮 page, with the 試用中 ones at the end, and opens the game', async ({ page }) => {
  await start(page, 0);
  await page.goto('/place/town');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="write-division"]');
  await expect(tile).toBeVisible();
  // 試用中: listed after the reviewed ones (切一切 comes after it)
  const order = await page.locator('li[data-activity]').evaluateAll((els) => els.map((e) => e.getAttribute('data-activity')));
  expect(order.slice(-2)).toEqual(['write-division', 'cut-fractions']);
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/write-division"]').click();
  await page.locator('main .wd').waitFor();
});
