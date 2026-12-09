import { expect, test, type Page } from '@playwright/test';

function openAt(page: Page, index: number, settings: Record<string, unknown> = {}) {
  return page.addInitScript(
    ({ index, settings }) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('mathshoes:v1:settings', JSON.stringify(settings));
      const lp = { stepIndex: index, completed: false, doneSteps: ['zero'], widgetState: {}, hintLevels: {}, updatedAt: 1 };
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'balls-explore': lp }, assessment: null, recent: [] }));
    },
    { index, settings },
  );
}

test('short pieces: three things, then a clear stop with what was found and three choices', async ({ page }) => {
  await openAt(page, 0);
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.chunk-start')).toContainText('這一小段要做 3 件事');
  await expect(page.locator('.chunk-start__marks li')).toHaveCount(3);
  await page.locator('[data-speak="下一步"]').last().click();
  const skip = page.locator('[data-speak="先跳過"]');
  if (await skip.count()) await skip.click();
  await expect(page.locator('.chunk-start')).toContainText('第 2 件，共 3 件');
  await page.locator('[data-speak="下一步"]').last().click();
  if (await skip.count()) await skip.click();
  await page.locator('[data-speak="下一步"]').last().click();
  if (await skip.count()) await skip.click();
  // the end of the piece: what was found (math, not a score) and three choices
  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeFocused();
  await expect(page.locator('.chunk-end__finding')).toContainText('剛剛你發現了');
  await expect(page.locator('.chunk-end')).not.toContainText('分');
  const names = await page.locator('.chunk-end__choices').locator('[data-speak]').evaluateAll((els) => els.map((e) => e.getAttribute('data-speak')));
  expect(names).toEqual(['休息一下', '換一個', '再一小段']);
  for (const name of ['再一小段', '換一個', '休息一下']) await expect(page.locator('main').getByRole('button', { name }).or(page.locator('main').getByRole('link', { name }))).toBeVisible();
  // the stop is saved: a reload shows it again
  await page.reload();
  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeVisible();
  // 上一步 stays at the bottom left
  await expect(page.locator('main [data-speak="上一步"]')).toBeVisible();
  // 休息一下 opens the calm pause; the piece end is still there afterwards
  await page.locator('main').getByRole('button', { name: '休息一下' }).click();
  await expect(page.getByRole('heading', { name: '休息一下' })).toBeVisible();
  await page.getByRole('button', { name: '繼續學習' }).click();
  await page.locator('main').getByRole('button', { name: '再一小段' }).click();
  await expect(page.locator('.chunk-start')).toContainText('這一小段要做 3 件事');
  await expect(page.locator('.lesson__count')).toContainText('4');
});

test('short pieces can be turned off: 下一步 goes straight on', async ({ page }) => {
  await openAt(page, 2, { shortPieces: false });
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.chunk-start')).toHaveCount(0);
  await page.locator('[data-speak="下一步"]').last().click();
  const skip = page.locator('[data-speak="先跳過"]');
  if (await skip.count()) await skip.click();
  await expect(page.locator('.chunk-end')).toHaveCount(0);
  await expect(page.locator('.lesson__count')).toContainText('4');
});

test('short pieces: after skipping everything, it does not claim the child found something', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    const lp = { stepIndex: 3, atPieceEnd: true, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'balls-explore': lp }, assessment: null, recent: [] }));
  });
  await page.goto('/learn/balls-explore');
  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeVisible();
  await expect(page.locator('.chunk-end__finding')).toHaveCount(0);
});
