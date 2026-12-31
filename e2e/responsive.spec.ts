import { expect, test } from '@playwright/test';
import { fresh } from './helpers';

const WIDTHS = [320, 390, 430, 768, 1024, 1440];
const ROUTES = ['/', '/start', '/explore', '/learn', '/map', '/lab', '/place/town', '/go/number-match', '/go/fact-friends', '/go/story-problems', '/tools', '/print', '/settings', '/about',
  '/learn/balls-explore', '/learn/dot-cards', '/learn/compare', '/learn/conservation', '/learn/number-line-frog',
  '/learn/part-whole', '/learn/fair-share', '/learn/make-ten', '/learn/base-ten', '/learn/column-add', '/learn/column-sub',
  '/learn/hundred-chart', '/tools/hundredchart', '/tools/hands', '/tools/beats', '/town/market', '/town/bus', '/town/party', '/town/lift', '/one-page', '/go/measure', '/go/coin-purse', '/go/garden-clock', '/go/clock-minutes', '/go/calendar', '/go/equal-groups', '/go/pack-and-share', '/go/times-tables', '/go/big-bills', '/go/write-division', '/go/thousands', '/go/cut-fractions', '/go/pour-measure', '/grownups/feedback'];

for (const width of WIDTHS) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    // one test walks every route: give it room as the route list grows
    test.setTimeout(ROUTES.length * 5_000);
    await fresh(page);
    await page.setViewportSize({ width, height: 900 });
    const bad: string[] = [];
    for (const route of ROUTES) {
      await page.goto(route);
      await page.locator('h1').first().waitFor();
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      if (sw > width) bad.push(`${route} (${sw}px)`);
    }
    expect(bad).toEqual([]);
  });
}

// Screenshots for review (docs/screenshots). Mobile, tablet, desktop.
const SHOTS: Array<[string, string]> = [
  ['/', 'home'],
  ['/explore', 'explore'],
  ['/learn', 'my-learning'],
  ['/learn/balls-explore', 'lesson-balls'],
  ['/learn/column-add', 'lesson-column-add'],
  ['/settings', 'settings'],
];
for (const [w, name] of [[390, 'mobile'], [768, 'tablet'], [1440, 'desktop']] as const) {
  test(`screenshots ${name}`, async ({ page }) => {
    await fresh(page);
    await page.setViewportSize({ width: w, height: name === 'desktop' ? 900 : 1000 });
    for (const [route, id] of SHOTS) {
      await page.goto(route);
      await page.locator('h1').first().waitFor();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `docs/screenshots/${name}-${id}.png` });
    }
  });
}
