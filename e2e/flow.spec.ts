import { expect, test } from '@playwright/test';
import { btn, fresh, pick } from './helpers';

test('home → five exploration missions → results → recommended lesson', async ({ page }) => {
  await fresh(page);
  await page.goto('/start');
  await expect(page.getByRole('heading', { level: 1, name: '學數學的一小步' })).toBeVisible();
  await page.getByRole('link', { name: '出發去探險' }).click();

  await expect(page.getByRole('heading', { level: 1, name: '一起去探險吧！' })).toBeVisible();
  await btn(page, '出發').click();

  // Demo task: select, then confirm. Not counted.
  await expect(page.getByText('練習題（不算在五個任務裡）')).toBeVisible();
  await pick(page);
  await btn(page, '確定').click();

  // Five counted tasks: pick the first option each time, confirm, and move on.
  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`第 ${i} 個任務，共 5 個`)).toBeVisible();
    // 確定 is disabled until something is selected.
    await expect(btn(page, '確定')).toBeDisabled();
    await pick(page);
    await btn(page, '確定').click();
    // A wrong first answer asks to look again — answer once more if still open.
    if (await btn(page, '確定').isVisible()) {
      await pick(page);
      await btn(page, '確定').click();
    }
    const next = i === 5 ? '看看探險結果' : '下一個任務';
    await btn(page, next).click();
  }

  await expect(page.getByRole('heading', { level: 1, name: '探險完成！' })).toBeVisible();
  await expect(page.getByText('我們找到一個適合你開始探索的地方囉！')).toBeVisible();
  // No scores anywhere on the results page.
  await expect(page.locator('main')).not.toContainText('分數');

  // Open the first recommended lesson and take one step.
  await page.locator('main .grid-cards a').first().click();
  await expect(page).toHaveURL(/\/learn\//);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('exploration can be paused and resumed', async ({ page }) => {
  await fresh(page);
  await page.goto('/explore');
  await btn(page, '出發').click();
  await pick(page);
  await btn(page, '確定').click();
  await expect(page.getByText('第 1 個任務，共 5 個')).toBeVisible();
  await page.getByRole('link', { name: '先休息一下' }).click();
  await expect(page.getByRole('link', { name: '繼續探險' })).toBeVisible();
  await page.getByRole('link', { name: '繼續探險' }).click();
  await expect(page.getByText('第 1 個任務，共 5 個')).toBeVisible();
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
  await page.goto('/settings');
  const html = page.locator('html');
  await page.getByRole('switch', { name: '更大的按鈕' }).check({ force: true });
  await expect(html).toHaveAttribute('data-large-buttons', 'true');
  await page.getByRole('radio', { name: '不要注音' }).check({ force: true });
  await expect(page.locator('.zy-col')).toHaveCount(0);
  await page.getByRole('radio', { name: '全部都有注音' }).check({ force: true });
  await expect(page.locator('main h1 .zy-col').first()).toBeVisible();

  // the records group starts closed, and clearing is behind the grown-up check
  await page.locator('summary', { hasText: '學習紀錄' }).click();
  await expect(btn(page, '清除學習紀錄')).toHaveCount(0);
  await page.locator('details', { has: page.locator('summary', { hasText: '學習紀錄' }) }).locator('button[data-speak="請大人確認"]').click();
  const words = (await page.locator('[data-gate-words]').innerText()).split('、');
  const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  for (const w of words) await page.keyboard.press(String(DIGITS.indexOf(w.trim())));
  await expect(page.getByRole('heading', { name: '學習設定' })).toBeVisible();
  await btn(page, '清除學習紀錄').click();
  await btn(page, '確定清除').click();
  await expect(page.getByText('學習紀錄已經清除了。')).toBeVisible();
});
