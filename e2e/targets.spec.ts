import { expect, test } from '@playwright/test';
import { fresh } from './helpers';

// Every visible button / link-button on every page is at least 48×48 CSS px
// (CLAUDE.md §6), at the narrowest and a desktop width.
const ROUTES = ['/', '/start', '/explore', '/learn', '/map', '/lab', '/place/town', '/go/number-match', '/go/fact-friends', '/go/story-problems', '/tools', '/print', '/settings', '/about',
  '/learn/balls-explore', '/learn/dot-cards', '/learn/compare', '/learn/conservation', '/learn/number-line-frog',
  '/learn/part-whole', '/learn/fair-share', '/learn/make-ten', '/learn/base-ten', '/learn/column-add', '/learn/column-sub',
  '/learn/hundred-chart', '/tools/hundredchart', '/tools/hands', '/tools/beats',
  '/town/breakfast', '/town/shoes', '/town/market', '/town/bus', '/town/party', '/town/lift', '/play/space', '/play/fossil', '/one-page', '/go/measure', '/go/coin-purse', '/go/garden-clock', '/go/clock-minutes', '/go/calendar', '/go/equal-groups', '/go/pack-and-share', '/go/times-tables', '/go/big-bills', '/go/write-division', '/go/thousands', '/go/cut-fractions', '/go/pour-measure', '/grownups/feedback'];

for (const width of [320, 1024]) {
  test(`every button is at least 48×48 at ${width}px`, async ({ page }) => {
    test.setTimeout(120_000);
    await fresh(page);
    await page.setViewportSize({ width, height: 900 });
    const bad: string[] = [];
    for (const route of ROUTES) {
      await page.goto(route);
      await page.locator('h1').first().waitFor();
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('main button, main a.btn, header button, main [role="radio"], main label.choice')]
          .filter((el) => (el as HTMLElement).offsetParent !== null)
          .map((el) => ({ el: (el.getAttribute('data-speak') ?? el.textContent ?? '').slice(0, 16), r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width < 47.5 || r.height < 47.5)
          .map(({ el, r }) => `${el} ${Math.round(r.width)}x${Math.round(r.height)}`),
      );
      for (const s of small) bad.push(`${route}: ${s}`);
    }
    expect(bad).toEqual([]);
  });
}
