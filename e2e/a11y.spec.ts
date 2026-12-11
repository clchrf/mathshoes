import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fresh, pick } from './helpers';
import { GROWNUP_ROUTES, KID_ROUTES, LESSON_ROUTES, TOWN_ROUTES, grownupsOk } from './world.helpers';

// Automated checks catch only part of WCAG; manual checks are listed in ACCESSIBILITY.md.
const ROUTES = [...KID_ROUTES, ...LESSON_ROUTES, ...TOWN_ROUTES, ...GROWNUP_ROUTES];

for (const route of ROUTES) {
  test(`axe: ${route}`, async ({ page }) => {
    await fresh(page);
    await grownupsOk(page);
    await page.goto(route);
    await page.locator('h1').first().waitFor();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    const summary = results.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`);
    expect(summary).toEqual([]);
  });
}

test('axe: an exploration task', async ({ page }) => {
  await fresh(page);
  await page.goto('/explore');
  await page.locator('main button[data-speak="出發"]').click();
  await pick(page);
  await page.locator('main button[data-speak="確定"]').click();
  await page.getByText('走到第 1 步').waitFor();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});

test('keyboard: skip link and tab order reach the main content', async ({ page }) => {
  await fresh(page);
  await page.goto('/');
  await page.keyboard.press('Tab');
  const first = page.locator(':focus');
  await expect(first).toHaveAttribute('href', '#main');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  const insideMain = await page.evaluate(() => !!document.activeElement?.closest('main'));
  expect(insideMain).toBe(true);
});

test('buttons are at least 48×48 CSS px', async ({ page }) => {
  await fresh(page);
  await grownupsOk(page);
  for (const route of ['/', '/today', '/explore', '/grownups/settings', '/learn/balls-explore']) {
    await page.goto(route);
    await page.locator('h1').first().waitFor();
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('main button, main a.btn, header button')]
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => ({ el: (el.getAttribute('data-speak') ?? el.textContent ?? '').slice(0, 20), r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 47.5 || r.height < 47.5)
        .map(({ el, r }) => `${el} ${Math.round(r.width)}x${Math.round(r.height)}`),
    );
    expect(small, route).toEqual([]);
  }
});
