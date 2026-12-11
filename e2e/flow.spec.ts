import { expect, test } from '@playwright/test';
import { btn, fresh, pick } from './helpers';
import { grownupsOk } from './world.helpers';

test('first visit: home → a walk with the frog (five stones) → 找到你今天的起點了 → home', async ({ page }) => {
  await fresh(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: '數鞋：學數學的一小步' })).toBeAttached();
  // nothing recorded yet: 出發 is the walk with the frog
  await expect(page.getByRole('link', { name: '出發' })).toHaveAttribute('href', '/explore');
  await page.getByRole('link', { name: '出發' }).click();

  await expect(page.getByRole('heading', { level: 1, name: '和小青蛙走一段步道' })).toBeVisible();
  await btn(page, '出發').click();

  // Demo: select, then confirm. Not counted.
  await expect(page.getByText('先練習一下')).toBeVisible();
  await pick(page);
  await btn(page, '確定').click();

  // Five stones: pick the first option each time, confirm, step forward.
  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`走到第 ${i} 步`)).toBeVisible();
    await expect(btn(page, '確定')).toBeDisabled();
    await pick(page);
    await btn(page, '確定').click();
    // A first answer that needs another look: answer once more if still open.
    if (await btn(page, '確定').isVisible()) {
      await pick(page);
      await btn(page, '確定').click();
    }
    await btn(page, i === 5 ? '走到終點' : '往前走').click();
  }

  await expect(page.getByRole('heading', { level: 1, name: '找到你今天的起點了！' })).toBeVisible();
  // No scores, no results to read.
  await expect(page.locator('main')).not.toContainText('分數');
  await expect(page.locator('main')).not.toContainText('答對');
  await page.getByRole('link', { name: '回到首頁' }).click();
  await expect(page).toHaveURL(/\/$/);
  // the walk is done: 出發 now goes to today's adventure
  await expect(page.getByRole('link', { name: '出發' })).toHaveAttribute('href', '/today');
});

test('the walk can be paused and resumed from home', async ({ page }) => {
  await fresh(page);
  await page.goto('/explore');
  await btn(page, '出發').click();
  await pick(page);
  await btn(page, '確定').click();
  await expect(page.getByText('走到第 1 步')).toBeVisible();
  await page.getByRole('link', { name: '先休息一下' }).click();
  await expect(page.getByText('我們的步道還沒走完，繼續走吧！')).toBeVisible();
  await page.getByRole('link', { name: '出發' }).click();
  await expect(page.getByText('走到第 1 步')).toBeVisible();
});

test('skip records "not enough data", never a wrong answer', async ({ page }) => {
  await fresh(page);
  await page.goto('/explore');
  await btn(page, '出發').click();
  await pick(page);
  await btn(page, '確定').click();
  await btn(page, '我不確定').click();
  const run = await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:explore-run') ?? '{}'));
  expect(run.answers[0].result).toBe('skipped');
});

test('comparison answers are always 左邊｜一樣多｜右邊 with 一樣多 in the middle', async ({ page }) => {
  await fresh(page);
  await page.goto('/explore');
  await page.evaluate(() =>
    localStorage.setItem(
      'mathshoes:v1:explore-run',
      JSON.stringify({ phase: 'task', level: 2, used: ['compare-8-6'], answers: [], current: 'compare-8-6', selected: null, misses: 0, hintShown: false, counted: [], settled: null }),
    ),
  );
  await page.reload();
  const radios = page.getByRole('radio');
  await expect(radios).toHaveCount(3);
  const values = await radios.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  expect(values).toEqual(['left', 'same', 'right']);
});

test('settings change the page immediately and records can be cleared', async ({ page }) => {
  await fresh(page);
  await grownupsOk(page);
  await page.goto('/grownups/settings');
  const html = page.locator('html');
  await page.getByRole('switch', { name: '更大的按鈕' }).check({ force: true });
  await expect(html).toHaveAttribute('data-large-buttons', 'true');
  await page.getByRole('radio', { name: '不要注音' }).check({ force: true });
  await expect(page.locator('.zy-col')).toHaveCount(0);
  await page.getByRole('radio', { name: '全部都有注音' }).check({ force: true });
  await expect(page.locator('main h1 .zy-col').first()).toBeVisible();

  await btn(page, '清除學習紀錄').click();
  await btn(page, '確定清除').click();
  await expect(page.getByText('學習紀錄已經清除了。')).toBeVisible();
});
