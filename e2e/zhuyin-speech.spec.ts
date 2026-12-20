import { expect, test } from '@playwright/test';
import { btn, fresh, spoken, stubSpeech } from './helpers';

test('zhuyin is visual only: accessible names are the plain Chinese text', async ({ page }) => {
  await fresh(page);
  await page.goto('/start');
  // The heading has visible zhuyin, but its accessible name must not include it.
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('學數學的一小步');
  await expect(page.locator('h1 .zy-col').first()).toBeVisible();
  // Every visual zhuyin run is hidden from assistive technology.
  const exposed = await page.evaluate(() => [...document.querySelectorAll('.zy-run')].filter((el) => !el.closest('[aria-hidden="true"]')).length);
  expect(exposed).toBe(0);
});

test('zhuyin toggle in the header turns zhuyin off and on', async ({ page }) => {
  await fresh(page);
  await page.goto('/start');
  const toggle = page.locator('header').getByRole('button', { name: /注音/ });
  await toggle.click();
  await expect(page.locator('.zy-col')).toHaveCount(0);
  await toggle.click();
  await expect(page.locator('main h1 .zy-col').first()).toBeVisible();
});

test('click-to-speak reads numbers in Chinese; hover never speaks', async ({ page }) => {
  await stubSpeech(page);
  await fresh(page, { speechMode: 'all' });
  await page.goto('/start');
  await page.locator('.hero__example .math-card').hover();
  await page.waitForTimeout(300);
  expect(await spoken(page)).toEqual([]);
  await page.locator('.hero__example .math-card [data-speak]').first().click();
  await expect.poll(async () => (await spoken(page)).map((t) => t.replace(/\s/g, ''))).toContain('七等於三加四');
});

test('manual mode only speaks from the speaker buttons', async ({ page }) => {
  await stubSpeech(page);
  await fresh(page, { speechMode: 'manual' });
  await page.goto('/explore');
  await btn(page, '出發').click();
  await page.locator('main h1').click();
  await page.waitForTimeout(200);
  expect(await spoken(page)).toEqual([]);
  await page.getByRole('button', { name: '聽題目' }).click();
  await expect.poll(async () => (await spoken(page)).length).toBe(1);
});

test('exploration never speaks or labels the total before answering', async ({ page }) => {
  await stubSpeech(page);
  await fresh(page, { speechMode: 'all' });
  await page.goto('/explore');
  await page.evaluate(() =>
    localStorage.setItem(
      'mathshoes:v1:explore-run',
      JSON.stringify({ phase: 'task', level: 1, used: ['leaves-5'], answers: [], current: 'leaves-5', selected: null, misses: 0, hintShown: false, counted: [], settled: null }),
    ),
  );
  await page.reload();
  // Click the picture area and every leaf.
  const leaves = page.locator('.explore-pond .item-btn');
  await expect(leaves).toHaveCount(5);
  for (let i = 0; i < 5; i++) await leaves.nth(i).click();
  const said = (await spoken(page)).join('｜');
  expect(said).not.toMatch(/五|5/);
  const labels = await page.locator('.explore-task__visual [aria-label]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')).join('｜'));
  expect(labels).not.toMatch(/五|5/);
});
