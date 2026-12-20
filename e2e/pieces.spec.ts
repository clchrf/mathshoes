import { expect, test, type Page } from '@playwright/test';

/** settings: null = a new install (nothing saved yet); an object = what an earlier visit saved. */
function openAt(page: Page, index: number, settings: Record<string, unknown> | null = null, extra: Record<string, unknown> = {}) {
  return page.addInitScript(
    ({ index, settings, extra }) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      if (settings) localStorage.setItem('mathshoes:v1:settings', JSON.stringify(settings));
      const lp = { stepIndex: index, completed: false, doneSteps: ['zero'], widgetState: {}, hintLevels: {}, updatedAt: 1, ...extra };
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'balls-explore': lp }, assessment: null, recent: [] }));
    },
    { index, settings, extra },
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
  expect(names).toEqual(['休息一下', '動一動', '換一個']);
  // going on sits where 下一步 always is: bottom right, right of 上一步
  const more = await page.locator('.lesson__nav [data-speak="再一小段"]').boundingBox();
  const back = await page.locator('.lesson__nav [data-speak="上一步"]').boundingBox();
  expect(more!.x).toBeGreaterThan(back!.x);
  // the count shows the step just finished, not the next one
  await expect(page.locator('.lesson__count')).toContainText('3／');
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

// Settings saved before 一小段一小段學 existed have no shortPieces field: those
// learners keep their continuous lessons, even if a piece stop was saved.
const OLD_SAVE = { zhuyinMode: 'all', speechMode: 'all', textScale: 1, soundEffects: true };

test('short pieces: an older save without the setting keeps continuous lessons (and a saved stop is ignored)', async ({ page }) => {
  await openAt(page, 3, OLD_SAVE, { atPieceEnd: true });
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.chunk-end')).toHaveCount(0);
  await expect(page.locator('.chunk-start')).toHaveCount(0);
  await expect(page.locator('.lesson__count')).toContainText('4');
  await page.locator('[data-speak="下一步"]').last().click();
  const skip = page.locator('[data-speak="先跳過"]');
  if (await skip.count()) await skip.click();
  await expect(page.locator('.chunk-end')).toHaveCount(0);
  await expect(page.locator('.lesson__count')).toContainText('5');
  // the setting is now saved as off, and can be turned on in 設定
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:settings') ?? '{}'));
  expect(saved.shortPieces).toBe(false);
});

test('short pieces: an explicit choice to turn it on is kept, and a saved stop is shown again', async ({ page }) => {
  await openAt(page, 3, { ...OLD_SAVE, shortPieces: true }, { atPieceEnd: true });
  await page.goto('/learn/balls-explore');
  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeVisible();
  await page.locator('main').getByRole('button', { name: '再一小段' }).click();
  await expect(page.locator('.chunk-start')).toContainText('這一小段要做 3 件事');
});

test('a grown-up can make a piece shorter or longer: 2 things per piece', async ({ page }) => {
  await openAt(page, 0, { shortPieces: true, pieceSize: 2 });
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.chunk-start')).toContainText('這一小段要做 2 件事');
  await expect(page.locator('.chunk-start__marks li')).toHaveCount(2);
});

test('there is one progress display: with piece marks, the long step bar is not shown', async ({ page }) => {
  await openAt(page, 0);
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.chunk-start')).toBeVisible();
  await expect(page.locator('.lesson__dots')).toHaveCount(0);
  // the step count is kept for screen readers only
  await expect(page.locator('.lesson__count')).toHaveClass(/sr-only/);
});
