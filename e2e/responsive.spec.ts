import { expect, test } from '@playwright/test';
import { fresh } from './helpers';
import { GROWNUP_ROUTES, KID_ROUTES, LESSON_ROUTES, TOWN_ROUTES, grownupsOk } from './world.helpers';

const WIDTHS = [320, 390, 430, 768, 1024, 1440];
const ROUTES = [...KID_ROUTES, ...LESSON_ROUTES, ...TOWN_ROUTES, ...GROWNUP_ROUTES];

for (const width of WIDTHS) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    test.setTimeout(240_000);
    await fresh(page);
    await grownupsOk(page);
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
  ['/today', 'today'],
  ['/place/night', 'place-night'],
  ['/place/warehouse', 'place-warehouse'],
  ['/go/how-think', 'game-how-think'],
  ['/learn/balls-explore', 'lesson-balls'],
  ['/learn/column-add', 'lesson-column-add'],
  ['/grownups/settings', 'settings'],
];
for (const [w, name] of [[390, 'mobile'], [768, 'tablet'], [1440, 'desktop']] as const) {
  test(`screenshots ${name}`, async ({ page }) => {
    await fresh(page);
    await grownupsOk(page);
    await page.setViewportSize({ width: w, height: name === 'desktop' ? 900 : 1000 });
    for (const [route, id] of SHOTS) {
      await page.goto(route);
      await page.locator('h1').first().waitFor();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `docs/screenshots/${name}-${id}.png` });
    }
  });
}
