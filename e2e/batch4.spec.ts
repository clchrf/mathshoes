import { expect, test } from '@playwright/test';
import { fresh } from './helpers';

const task = (page: import('@playwright/test').Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['fact-friends'].state.task as { answer: number; known: { sum: number } });

test('算式好朋友: the known fact stays on screen; pick the answer, select then 確定, and see how the facts are friends', async ({ page }) => {
  await fresh(page);
  await page.goto('/go/fact-friends');
  await page.locator('.ff').waitFor();
  const t = await task(page);
  await expect(page.locator('.ff__fact--known')).toContainText(`＝${t.known.sum}`);
  await expect(page.locator('main button[data-speak="確定"]')).toBeDisabled();
  await page.locator(`input[type=radio][value="${t.answer}"]`).check({ force: true });
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.ff__found-line')).toContainText(String(t.answer));
  await expect(page.locator('.ff__found button')).toBeVisible();
});

test('算式好朋友: a short piece ends with the usual three choices', async ({ page }) => {
  await fresh(page);
  await page.goto('/go/fact-friends');
  await page.locator('.ff').waitFor();
  for (let i = 0; i < 4; i++) {
    const t = await task(page);
    await page.locator(`input[type=radio][value="${t.answer}"]`).check({ force: true });
    await page.locator('main button[data-speak="確定"]').click();
    await page.locator('.ff__found button').click();
  }
  await expect(page.locator('main button[data-speak="休息一下"]')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了');
  // the shell adds 剛剛你發現了 once; the finding itself does not repeat it
  expect(((await page.locator('main').textContent()) ?? '').split('剛剛你發現了').length - 1).toBe(1);
});
