import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fresh, pick } from './helpers';

// Automated checks catch only part of WCAG; manual checks are listed in ACCESSIBILITY.md.
const ROUTES = ['/', '/start', '/explore', '/learn', '/map', '/lab', '/place/town', '/go/number-match', '/go/fact-friends', '/go/story-problems', '/tools', '/print', '/settings', '/about', '/learn/balls-explore', '/learn/column-add', '/learn/make-ten', '/town/breakfast', '/town/shoes', '/play/space', '/play/fossil', '/learn/hundred-chart', '/tools/hundredchart', '/tools/hands', '/tools/beats', '/town/market', '/town/bus', '/town/party', '/town/lift', '/one-page', '/go/measure', '/go/coin-purse', '/go/garden-clock', '/go/clock-minutes', '/go/calendar', '/go/equal-groups', '/go/pack-and-share', '/go/times-tables', '/go/big-bills', '/go/write-division', '/go/thousands', '/go/cut-fractions', '/go/pour-measure', '/grownups/feedback'];

for (const route of ROUTES) {
  test(`axe: ${route}`, async ({ page }) => {
    await fresh(page);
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
  await page.getByText('第 1 個任務，共 5 個').waitFor();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});

test('keyboard: skip link and tab order reach the main content', async ({ page }) => {
  await fresh(page);
  await page.goto('/');
  // wait for the page to render, or the first Tab lands before the skip link exists
  await page.locator('h1').first().waitFor();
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
  for (const route of ['/', '/explore', '/settings', '/learn/balls-explore']) {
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
