import { expect, test } from '@playwright/test';
import { fresh } from './helpers';

test('同一個數: pick the ten-frame that is the number, select then 確定, then all three looks', async ({ page }) => {
  await fresh(page);
  await page.goto('/go/number-match');
  await page.locator('.nm').waitFor();
  const n = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('mathshoes:v1:progress')!);
    return p.games['number-match'].state.task.n as number;
  });
  await expect(page.locator('main button[data-speak="確定"]')).toBeDisabled();
  await page.locator(`input[type=radio][value="${n}"]`).check({ force: true });
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.nm__three-item')).toHaveCount(3);
  await expect(page.locator('.nm__found-line')).toContainText('都是同一個數');
});

test('動一動 at the end of a short piece: one idea, 換一個 in order, 好了 closes it', async ({ page }) => {
  await fresh(page);
  await page.goto('/go/number-match');
  await page.locator('.nm').waitFor();
  for (let i = 0; i < 4; i++) {
    const n = await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['number-match'].state.task.n as number);
    await page.locator(`input[type=radio][value="${n}"]`).check({ force: true });
    await page.locator('main button[data-speak="確定"]').click();
    await page.locator('.nm__found button').click();
  }
  await page.locator('main button[data-speak="動一動"]').click();
  await expect(page.locator('.move-break__idea')).toContainText('深呼吸');
  await page.locator('.move-break button[data-speak="換一個"]').click();
  await expect(page.locator('.move-break__idea')).toContainText('肩膀');
  await page.locator('.move-break button[data-speak="好了"]').click();
  await expect(page.locator('.move-break')).toHaveCount(0);
});

test('broken saved records never blank the site', async ({ page }) => {
  await fresh(page);
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('mathshoes:v1:progress', '{"version":1,"skills":"x","lessons":[1],"recent":{"a":1},"games":5}');
    localStorage.setItem('mathshoes:v1:play-timer', '"nonsense"');
    localStorage.setItem('mathshoes:v1:heard-lines', '42');
  });
  for (const path of ['/', '/learn', '/map', '/today', '/start']) {
    await page.goto(path);
    await expect(page.locator('main').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: '這一頁沒有順利打開' })).toHaveCount(0);
  }
});
