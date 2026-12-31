// The core interaction layer, the way a phone and a keyboard use it: the site
// header and footer stay above a game's backdrop, a double tap never leaves
// or skips, 確定 never makes the task jump, and keyboard focus never falls to
// the page. (Only simulated taps and keys — not real children or devices.)
import { expect, test, type Page } from '@playwright/test';
import { fresh, spoken, stubSpeech } from './helpers';

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

/** The saved state of a v2 game. */
const saved = (page: Page, id: string) =>
  page.evaluate((id) => JSON.parse(localStorage.getItem('mathshoes:v1:progress') ?? '{}').games?.[id]?.state as { done: number; task: { n?: number; answer?: number } }, id);

/** Records layout shifts (PerformanceObserver) from the start of the page. */
async function recordShifts(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __shifts: { t: number; v: number }[] };
    w.__shifts = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.__shifts.push({ t: e.startTime, v: (e as unknown as { value: number }).value });
    }).observe({ type: 'layout-shift', buffered: true });
  });
}
const shiftSince = (page: Page, t: number) =>
  page.evaluate((t) => (window as unknown as { __shifts: { t: number; v: number }[] }).__shifts.filter((e) => e.t >= t).reduce((a, e) => a + e.v, 0), t);
const now = (page: Page) => page.evaluate(() => performance.now());

/** A finger tap in the middle of an element. */
async function tap(page: Page, sel: string) {
  const el = page.locator(sel).first();
  await el.scrollIntoViewIfNeeded();
  const b = (await el.boundingBox())!;
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
const radio = (v: number | string) => `main label.choice:has(input[value="${v}"])`;
const CONFIRM = 'main button[data-speak="確定"]';
const NEXT = 'main .game-shell__stage button.btn--primary:not([disabled]):not([data-speak="確定"])';

/** 同一個數: answer the current task right (by touch). */
async function solveNumberMatch(page: Page) {
  const n = (await saved(page, 'number-match')).task.n!;
  await tap(page, radio(n));
  await tap(page, CONFIRM);
  await expect(page.locator(NEXT)).toBeVisible();
}

test.describe('on a phone', () => {
  test.use(PHONE);

  test('the site header and footer stay above a game’s backdrop and can be pressed', async ({ page }) => {
    await fresh(page);
    await page.goto('/go/coin-purse');
    await page.locator('.game-shell__stage').waitFor();
    for (const sel of ['.site-header__logo', '.menu-toggle']) {
      const hit = await page.evaluate((sel) => {
        const el = document.querySelector(sel)!;
        const b = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
      }, sel);
      expect(hit, sel).toBe(true);
    }
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const footer = await page.evaluate(() => {
      const a = document.querySelector('.site-footer a')!;
      const b = a.getBoundingClientRect();
      return a.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
    });
    expect(footer).toBe(true);
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('.site-header__logo').click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('a double tap on 下一個 goes on one task and stays in the game; at the end of a piece it stays on the end card', async ({ page }) => {
    await fresh(page);
    await page.goto('/go/number-match');
    await page.locator('.nm').waitFor();
    await solveNumberMatch(page);
    const before = (await saved(page, 'number-match')).done;
    // 下一個 shows up near 確定: a tap there within 0.4 s still counts as a second tap on 確定 (ignored on purpose)
    await page.waitForTimeout(450);
    const p = await tap(page, NEXT);
    await page.waitForTimeout(40);
    await page.touchscreen.tap(p.x, p.y);
    await page.waitForTimeout(300);
    expect((await saved(page, 'number-match')).done).toBe(before + 1);
    await expect(page).toHaveURL(/\/go\/number-match$/);
    // play to the end of the piece, double-tapping the last 下一個 (完成這一小段)
    for (let k = 0; k < 8 && !(await page.locator('.game-shell__end').count()); k++) {
      await page.waitForTimeout(450);
      await solveNumberMatch(page);
      await page.waitForTimeout(450);
      const q = await tap(page, NEXT);
      await page.waitForTimeout(40);
      await page.touchscreen.tap(q.x, q.y);
      await page.waitForTimeout(300);
      await expect(page).toHaveURL(/\/go\/number-match$/);
    }
    await expect(page.locator('.game-shell__end')).toBeVisible();
    await expect(page.locator('#game-end-title')).toBeFocused();
    // the end card and its host are on the screen
    const inView = await page.evaluate(() => {
      const b = document.querySelector('.game-shell__end-host')!.getBoundingClientRect();
      return b.top >= 0 && b.bottom <= innerHeight;
    });
    expect(inView).toBe(true);
  });

  test('確定 never makes the task jump: no layout shift, 確定 stays under the finger, 再想想 has no check', async ({ page }) => {
    // seven games, each until a wrong answer turns up: more than a minute on a busy machine
    test.slow();
    await recordShifts(page);
    await fresh(page);
    for (const id of ['number-match', 'fact-friends', 'times-tables', 'garden-clock', 'thousands', 'cut-fractions', 'pour-measure']) {
      await page.goto(`/go/${id}`);
      await page.locator('.game-shell__stage label.choice').first().waitFor();
      await page.waitForTimeout(500);
      let tested = false;
      // The answer is not known here: try a random option on each task, so a run of
      // first-try right answers can't hide the test (a fixed order could line up with
      // a game's own order; where answers sit is checked in each game's unit tests).
      for (let attempt = 0; attempt < 12 && !tested; attempt++) {
        const values = await page.locator('main label.choice input:not([disabled])').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
        for (const v of [values[Math.floor(Math.random() * values.length)]]) {
          if (!(await page.locator(`main input[value="${v}"]`).isEnabled())) break;
          await tap(page, radio(v));
          await page.waitForTimeout(300);
          const conf = page.locator(CONFIRM);
          await conf.scrollIntoViewIfNeeded();
          const before = (await conf.boundingBox())!;
          const t0 = await now(page);
          await tap(page, CONFIRM);
          await page.waitForTimeout(600);
          if (await page.locator('main .choice.is-retry').count()) {
            const after = (await conf.boundingBox())!;
            expect(await shiftSince(page, t0), `${id}: layout shift after 確定`).toBeLessThan(0.01);
            expect(Math.abs(after.y - before.y), `${id}: 確定 moved`).toBeLessThan(2);
            await expect(page.locator('main .choice.is-retry .choice__mark')).toContainText('再想想');
            await expect(page.locator('main .choice.is-retry .choice__mark--right')).toHaveCount(0);
            tested = true;
            break;
          }
          // right at the first try: go on to another task and try again (a new
          // visit if the piece ended here)
          if (await page.locator(NEXT).count()) await page.locator(NEXT).click();
          else await page.goto(`/go/${id}`);
          // a piece that ended stays on its finding (再一小段 starts the next one);
          // two right answers step a game up, and some steps have no answer cards
          // (千的倉庫 builds the number with 減少｜增加): start the game over then
          const choices = page.locator('.game-shell__stage label.choice').first();
          const again = page.getByRole('button', { name: '再一小段' });
          await choices.or(again).first().waitFor();
          if (await again.isVisible()) await again.click();
          try {
            await choices.waitFor({ timeout: 5000 });
          } catch {
            await page.evaluate(() => localStorage.removeItem('mathshoes:v1:progress'));
            await page.goto(`/go/${id}`);
            await choices.or(again).first().waitFor();
            if (await again.isVisible()) await again.click();
            await choices.waitFor();
          }
          await page.waitForTimeout(500);
          break;
        }
      }
      expect(tested, `${id}: a wrong answer was tried`).toBe(true);
    }
  });
});

test('focus never falls to the page after 確定 or 下一個 (keyboard)', async ({ page }) => {
  await fresh(page);
  for (const id of ['number-match', 'fact-friends', 'story-problems', 'coin-purse']) {
    await page.goto(`/go/${id}`);
    await page.locator('.game-shell__stage input[type=radio]').first().waitFor();
    const values = await page.locator('main input[type=radio]').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
    for (const v of values) {
      const r = page.locator(`main input[type=radio][value="${v}"]`);
      if (!(await r.isEnabled())) break;
      await r.focus();
      await page.keyboard.press('Space');
      await page.locator(CONFIRM).focus();
      await page.keyboard.press('Enter');
      const where = await page.evaluate(() => document.activeElement?.tagName);
      expect(where, `${id}: after 確定`).not.toBe('BODY');
    }
    await page.locator(NEXT).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    const focused = await page.evaluate(() => {
      const a = document.activeElement!;
      const b = a.getBoundingClientRect();
      return { tag: a.tagName, inView: b.top >= 0 && b.bottom <= innerHeight };
    });
    expect(focused.tag, `${id}: after 下一個`).not.toBe('BODY');
    expect(focused.inView, `${id}: the new question is on the screen`).toBe(true);
  }
});

test('點什麼都念: pressing 提示 ends on the hint itself, in a game and in a lesson', async ({ page }) => {
  await fresh(page, { speechMode: 'all' });
  await stubSpeech(page);
  await page.goto('/go/number-match');
  await page.locator('.nm').waitFor();
  await page.locator('main button[data-speak="提示"]').click();
  const hint = (await page.locator('.pond-hint__text [data-speak]').first().getAttribute('data-speak'))!;
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe(hint);
  expect(await spoken(page)).toContain('提示');

  await page.goto('/learn/compare');
  await page.locator('.lesson__nav').waitFor();
  await page.locator('.lesson__nav button[data-speak="提示"]').click();
  const lessonHint = (await page.locator('.lesson__feedback .hint-box > [data-speak]').last().getAttribute('data-speak'))!;
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe(lessonHint);
});
