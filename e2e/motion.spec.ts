import { expect, test, type Page } from '@playwright/test';
import { fresh, stubSpeech } from './helpers';

// Motion quality (DESIGN_SYSTEM 動態): what the child is looking at stays put,
// the frog idles only where it is seen, and with motion off nothing moves.

/** Open a lesson at a step (motion off: every frame is its final state). */
async function openStep(page: Page, lesson: string, index: number) {
  await page.addInitScript(
    ({ lesson, index }) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
      const lp = { stepIndex: index, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { [lesson]: lp }, assessment: null, recent: [] }));
    },
    { lesson, index },
  );
  await page.goto(`/learn/${lesson}`);
}

// The explainers whose pictures and captions differ most from frame to frame.
for (const [lesson, index] of [
  ['base-ten', 1],
  ['column-add', 3],
  ['column-sub', 3],
  ['compare', 2],
] as const) {
  test(`explainer ${lesson}: 上一格／下一格 stay under the finger on every frame`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await openStep(page, lesson, index);
    await page.locator('[data-speak="看動畫說明"]').click();
    const next = page.locator('.explainer [data-speak="下一格"]');
    await next.waitFor();
    const frames = await page.locator('.explainer__dots li').count();
    const place = () =>
      page.evaluate(() => {
        const ex = document.querySelector('.explainer')!.getBoundingClientRect();
        const b = document.querySelector('.explainer [data-speak="下一格"]')!.getBoundingClientRect();
        return Math.round(b.top - ex.top);
      });
    const first = await place();
    for (let f = 1; f < frames; f++) {
      await next.click();
      await expect(page.locator('.explainer__dots li').nth(f)).toHaveClass(/is-current/);
      expect(Math.abs((await place()) - first), `frame ${f + 1}`).toBeLessThanOrEqual(1);
    }
  });
}

// The frogs that travel along a line ride a point moved by transform: they keep
// their size and stand exactly on their number.
test('lily-pad: the frog keeps its size and stands on its number after a move', async ({ page }) => {
  await fresh(page, { motion: 'off' });
  await stubSpeech(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/go/lily-pad');
  const right = page.locator('main button[data-speak^="往右"]:not([disabled])').first();
  await right.waitFor();
  await right.click();
  const r = await page.evaluate(() => {
    const max = Number(/右邊是 (\d+)/.exec(document.querySelector('.lp-line')!.getAttribute('aria-label')!)![1]);
    const frog = document.querySelector('.lp-frog')!;
    const at = Number(frog.getAttribute('data-at'));
    const bar = document.querySelector('.lp-line__bar')!.getBoundingClientRect();
    const f = frog.querySelector('svg')!.getBoundingClientRect();
    return { width: Math.round(f.width), off: Math.abs(f.left + f.width / 2 - (bar.left + (at / max) * bar.width)) };
  });
  expect(r.width).toBeGreaterThan(40);
  expect(r.off).toBeLessThanOrEqual(3);
});

const NEXT = ['下一個', '完成這一小段'];

// A right answer: the found text and the answer's own marks appear in room kept
// for them, so the answers the child just pressed do not jump away.
for (const game of ['big-bills', 'coin-purse', 'times-tables', 'equal-groups', 'number-match', 'write-division', 'thousands', 'cut-fractions', 'pour-measure']) {
  test(`${game}: a right answer does not move the answers`, async ({ page }) => {
    await fresh(page, { motion: 'off' });
    await stubSpeech(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/go/${game}`);
    const radios = page.locator('main .game-shell__stage input[type="radio"]:not([disabled])');
    await radios.first().waitFor({ state: 'attached' });
    const n = await radios.count();
    const top = () =>
      page.evaluate(() => {
        const g = document.querySelector('main .game-shell__stage input[type="radio"]')!.closest('fieldset, [role="radiogroup"], .choices')!;
        return g.getBoundingClientRect().top;
      });
    let solved = false;
    for (let i = 0; i < n && !solved; i++) {
      await radios.nth(i).check({ force: true });
      const confirm = page.locator('main .game-shell__stage button[data-speak="確定"]:not([disabled])').first();
      await confirm.scrollIntoViewIfNeeded();
      const before = await top();
      await confirm.click();
      const forward = page.locator(NEXT.map((t) => `main .game-shell__stage button[data-speak="${t}"]`).join(', '));
      solved = await forward
        .first()
        .waitFor({ timeout: 800 })
        .then(() => true)
        .catch(() => false);
      if (solved) expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(2);
      else await page.locator('main .game-shell__stage button[data-speak="重新選"]').first().click();
    }
    expect(solved).toBe(true);
  });
}

test.describe('the frog', () => {
  test.use({ reducedMotion: 'no-preference' });

  const frogAnimations = (page: Page) =>
    page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && (a.effect as KeyframeEffect | null)?.target?.closest?.('.frog')).length);

  test('only one frog idles, and only while it is on screen', async ({ page }) => {
    await fresh(page);
    await stubSpeech(page);
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto('/');
    const lead = page.locator('svg.frog[data-idle="on"]');
    await expect(lead).toHaveCount(1);
    await expect.poll(() => frogAnimations(page)).toBeGreaterThan(0);
    // scrolled away (room added below the page so every frog can leave the screen): no frog moves
    await page.evaluate(() => {
      document.body.style.paddingBottom = '4000px';
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    // (the header logo stays on screen, but it never idles)
    expect(await page.evaluate(() => [...document.querySelectorAll('main svg.frog')].every((f) => f.getBoundingClientRect().bottom < 0))).toBe(true);
    await expect(page.locator('svg.frog[data-idle]')).toHaveCount(0);
    await expect.poll(() => frogAnimations(page)).toBe(0);
    // back on screen: it idles again
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('svg.frog[data-idle="on"]')).toHaveCount(1);
  });

  test('今天的冒險: the small heads stay still', async ({ page }) => {
    await fresh(page);
    await stubSpeech(page);
    await page.goto('/today');
    await expect(page.locator('svg.frog[data-idle="on"]')).toHaveCount(1);
    const idling = await page.locator('svg.frog[data-idle="on"]').evaluate((f) => f.getBoundingClientRect().width);
    expect(idling).toBeGreaterThanOrEqual(40);
  });

  test('motion off: no frog idles', async ({ page }) => {
    await fresh(page, { motion: 'off' });
    await stubSpeech(page);
    await page.goto('/');
    await expect(page.locator('svg.frog').first()).toBeVisible();
    await page.waitForTimeout(2500);
    await expect(page.locator('svg.frog[data-idle]')).toHaveCount(0);
    expect(await frogAnimations(page)).toBe(0);
  });
});

test.describe('motion off', () => {
  test.use({ reducedMotion: 'no-preference' });
  const running = (page: Page) =>
    page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && Number(a.effect?.getTiming().duration ?? 0) > 0).map((a) => (a as CSSAnimation).animationName ?? 'transition'));

  for (const [path, press] of [
    ['/play/shop', '放一個十元'],
    ['/town/breakfast', '放一個十元'],
    ['/go/lily-pad', ''],
  ] as const) {
    test(`${path}: a press shows the result at once`, async ({ page }) => {
      await fresh(page, { motion: 'off' });
      await stubSpeech(page);
      await page.goto(path);
      const button = press ? page.locator(`main button[data-speak="${press}"]`) : page.locator('main .game-shell__stage button:not([disabled])').first();
      await button.waitFor();
      await button.click();
      expect(await running(page)).toEqual([]);
    });
  }
});
