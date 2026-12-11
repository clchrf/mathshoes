import { expect, test } from '@playwright/test';
import { fresh } from './helpers';
import { GROWNUP_ROUTES, KID_ROUTES, LESSON_ROUTES, TOWN_ROUTES, grownupsOk } from './world.helpers';

// Every visible button / link-button on every page is at least 48×48 CSS px
// (CLAUDE.md §6), at the narrowest and a desktop width.
const ROUTES = [...KID_ROUTES, ...LESSON_ROUTES, ...TOWN_ROUTES, ...GROWNUP_ROUTES];

for (const width of [320, 1024]) {
  test(`every button is at least 48×48 at ${width}px`, async ({ page }) => {
    test.setTimeout(240_000);
    await fresh(page);
    await grownupsOk(page);
    await page.setViewportSize({ width, height: 900 });
    const bad: string[] = [];
    for (const route of ROUTES) {
      await page.goto(route);
      await page.locator('h1').first().waitFor();
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('main button, main a.btn, header button, header a.btn, main [role="radio"], main label.choice')]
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
