import { expect, test, type Page } from '@playwright/test';
import { fresh } from './helpers';

// The hardest layout a child's settings can ask for: the narrowest phone
// (320px), large buttons (64px) and the site's 150% text. Nothing may scroll
// sideways, overflow its button, or shrink under the button size; and a page
// opened directly (not after another feature loaded its stylesheet) must look
// the same as one reached by walking there.
const STRESS = { largeButtons: true, textScale: 1.5 };

const LESSONS = ['/learn/balls-explore', '/learn/dot-cards', '/learn/compare', '/learn/conservation', '/learn/number-line-frog', '/learn/part-whole', '/learn/fair-share', '/learn/make-ten', '/learn/base-ten', '/learn/column-add', '/learn/column-sub', '/learn/hundred-chart'];
const GAMES = ['/go/fact-friends', '/go/pack-and-share', '/go/shoe-path', '/go/calendar', '/go/clock-minutes', '/town/breakfast', '/town/bus', '/play/space', '/theater/ep-steps', '/grownups'];

/** Buttons whose words spill out of them (text wider than the button). */
const spills = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main .btn, main label.choice, .lesson__bar .btn, .lesson__nav .btn')]
      .filter((el) => el.offsetParent !== null && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow === 'visible')
      .map((el) => `${(el.getAttribute('data-speak') ?? el.textContent ?? '').slice(0, 10)} ${el.scrollWidth}>${el.clientWidth}`),
  );

test('320px + large buttons + 150% text: lessons never scroll sideways and their bars fit', async ({ page }) => {
  test.setTimeout(LESSONS.length * 6_000);
  await fresh(page, STRESS);
  await page.setViewportSize({ width: 320, height: 700 });
  const bad: string[] = [];
  for (const route of LESSONS) {
    await page.goto(route);
    await page.locator('main.lesson').waitFor();
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    if (sw > 320) bad.push(`${route}: scrolls (${sw}px)`);
    for (const s of await spills(page)) bad.push(`${route}: ${s}`);
    // 返回｜注音｜暫停 and 上一步｜提示｜下一步: all on screen, none on top of another
    const clash = await page.evaluate(() => {
      const out: string[] = [];
      for (const bar of ['.lesson__bar', '.lesson__nav']) {
        const rs = [...document.querySelectorAll<HTMLElement>(`${bar} .btn`)].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect());
        for (const r of rs) if (r.left < -0.5 || r.right > 320.5) out.push(`${bar} off screen`);
        for (let i = 0; i < rs.length; i++)
          for (let j = i + 1; j < rs.length; j++)
            if (Math.min(rs[i].right, rs[j].right) - Math.max(rs[i].left, rs[j].left) > 0.5 && Math.min(rs[i].bottom, rs[j].bottom) - Math.max(rs[i].top, rs[j].top) > 0.5) out.push(`${bar} buttons overlap`);
      }
      return out;
    });
    for (const c of clash) bad.push(`${route}: ${c}`);
  }
  expect(bad).toEqual([]);
});

test('320px + large buttons + 150% text: games and places never scroll sideways', async ({ page }) => {
  test.setTimeout(GAMES.length * 6_000);
  await fresh(page, STRESS);
  await page.setViewportSize({ width: 320, height: 700 });
  const bad: string[] = [];
  for (const route of GAMES) {
    await page.goto(route);
    await page.locator('h1').first().waitFor();
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    if (sw > 320) bad.push(`${route}: scrolls (${sw}px)`);
    for (const s of await spills(page)) bad.push(`${route}: ${s}`);
  }
  expect(bad).toEqual([]);
});

test('large buttons: every button, the logo and the footer links are at least 64px tall and wide enough', async ({ page }) => {
  test.setTimeout(90_000);
  await fresh(page, { largeButtons: true });
  const bad: string[] = [];
  for (const [width, route] of [[320, '/learn/compare'], [320, '/grownups'], [320, '/go/number-match'], [1024, '/about'], [320, '/play/applebox']] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(route);
    await page.locator('h1').first().waitFor();
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('main button, main a.btn, header button, .site-header__logo, .site-footer a, main [role="radio"], main label.choice, .num-card')]
        .filter((el) => el.offsetParent !== null)
        .map((el) => ({ name: (el.getAttribute('data-speak') ?? el.getAttribute('aria-label') ?? el.textContent ?? '').slice(0, 14), r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 63.5 || r.height < 63.5)
        .map(({ name, r }) => `${name} ${Math.round(r.width)}x${Math.round(r.height)}`),
    );
    for (const s of small) bad.push(`${route}@${width}: ${s}`);
  }
  expect(bad).toEqual([]);
});

test('a repeated action and its skip are far apart: 換一班公車 is in its own row, away from 提示', async ({ page }) => {
  await fresh(page);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/town/bus');
  const hint = await page.locator('main button[data-speak="提示"]').boundingBox();
  const skip = await page.locator('main button[data-speak="換一班公車"]').boundingBox();
  expect(hint && skip).toBeTruthy();
  // a different row, with at least 32px of room between them
  expect(skip!.y - (hint!.y + hint!.height)).toBeGreaterThanOrEqual(32);
});

test('公車站 opened directly: 請一位下車｜請一位上車 sit side by side with room between them', async ({ page }) => {
  await fresh(page);
  await page.setViewportSize({ width: 390, height: 900 });
  // straight to the bus stop, no other page first (so no other feature's stylesheet is loaded)
  await page.goto('/town/bus');
  const row = page.locator('.nl-controls__row').first();
  await expect(row).toBeVisible();
  expect(await row.evaluate((el) => getComputedStyle(el).display)).toBe('grid');
  const boxes = await row.locator(':scope > .btn').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
  expect(boxes.length).toBe(2);
  const [left, right] = boxes;
  expect(Math.abs(left.y - right.y)).toBeLessThan(2); // same row
  expect(right.x - (left.x + left.width)).toBeGreaterThanOrEqual(12); // a real gap (not touching)
});

test.describe('high contrast (forced colours)', () => {
  test.use({ forcedColors: 'active' });

  test('every button and answer has a visible border, and the chosen answer a thick outline', async ({ page }) => {
    await fresh(page);
    await page.setViewportSize({ width: 390, height: 900 });
    for (const route of ['/go/coin-purse', '/learn/compare', '/settings']) {
      await page.goto(route);
      await page.locator('h1').first().waitFor();
      const bare = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('main .btn, main .choice, main .segmented__box')]
          .filter((el) => el.offsetParent !== null)
          .filter((el) => {
            const cs = getComputedStyle(el);
            return cs.borderTopStyle === 'none' || parseFloat(cs.borderTopWidth) < 2;
          })
          .map((el) => (el.getAttribute('data-speak') ?? el.textContent ?? '').slice(0, 10)),
      );
      expect(bare, route).toEqual([]);
    }
    await page.goto('/go/coin-purse');
    await page.getByRole('radio').nth(1).check({ force: true });
    const outline = await page.locator('main .choice.is-selected').first().evaluate((el) => {
      const cs = getComputedStyle(el);
      return { style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
    });
    expect(outline.style).not.toBe('none');
    expect(outline.width).toBeGreaterThanOrEqual(4);
  });
});
