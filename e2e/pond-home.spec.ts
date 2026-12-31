import { expect, test } from '@playwright/test';
import { fresh } from './helpers';

test('the pond is home; the old town and playground addresses lead into it', async ({ page }) => {
  await fresh(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: '池塘冒險' })).toBeAttached();
  await expect(page.getByRole('link', { name: '出發' })).toBeVisible();
  await page.goto('/pond');
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/town');
  await expect(page).toHaveURL(/\/place\/town$/);
  await page.goto('/play');
  await expect(page).toHaveURL(/\/$/);
  // the grown-up-facing start page (preferences) still exists
  await page.goto('/start');
  await expect(page.getByRole('heading', { level: 1, name: '學數學的一小步' })).toBeVisible();
});

test('a paused walk with the frog is picked up from the pond home', async ({ page }) => {
  await fresh(page);
  await page.goto('/explore');
  await page.locator('main button[data-speak="出發"]').click();
  await page.getByRole('link', { name: '先休息一下' }).waitFor();
  await page.getByRole('link', { name: '先休息一下' }).click();
  await expect(page.getByRole('link', { name: '繼續探險' })).toBeVisible();
});

test('我做完了 goes back to the game’s place and records only that it was done', async ({ page }) => {
  await fresh(page);
  await page.goto('/play/maketen');
  // offered once the child has done something here (one number card is enough)
  await expect(page.locator('main button[data-speak="我做完了"]')).toBeHidden();
  await page.locator('main .num-cards button').first().click();
  await page.locator('main button[data-speak="我做完了"]').click();
  await expect(page).toHaveURL(/\/place\/warehouse$/);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress') ?? '{}'));
  expect(Object.keys(saved.activityLog)).toContain('make-ten-cards');
  expect(saved.skills).toEqual({});
});
