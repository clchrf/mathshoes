import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fresh, spoken, stubSpeech } from './helpers';

type Task = { answer: number; kind: string; options: number[] };
const task = (page: import('@playwright/test').Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['story-problems'].state.task as Task);

test('小鎮故事題: read the story, pick the answer (select then 確定), then see the equation written out', async ({ page }) => {
  await fresh(page);
  await stubSpeech(page);
  await page.goto('/go/story-problems');
  await page.locator('.stp').waitFor();
  await expect(page.locator('.stp__line').first()).toBeVisible();
  // 聽故事 reads the story and the question through the site's one speech manager
  const question = (await page.locator('.stp__ask [data-speak]').getAttribute('data-speak'))!;
  await page.getByRole('button', { name: '聽故事' }).click();
  await expect.poll(async () => (await spoken(page)).some((s) => s.endsWith(question))).toBe(true);
  // the story comes first; the equation only after the answer
  await expect(page.locator('.stp .equation')).toHaveCount(0);
  const t = await task(page);
  await expect(page.locator('main button[data-speak="確定"]')).toBeDisabled();
  const wrong = t.options.find((k) => k !== t.answer)!;
  await page.locator(`input[type=radio][value="${wrong}"]`).check({ force: true });
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.stp[data-solved="false"]')).toBeVisible();
  await page.locator('main button[data-speak="重新選"]').click();
  await page.locator(`input[type=radio][value="${t.answer}"]`).check({ force: true });
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.stp__solved .equation')).toContainText(String(t.answer));
  await expect(page.locator('.stp__found-line')).toContainText(String(t.answer));
  await expect(page.locator('.stp__found button')).toBeVisible();
});

test('小鎮故事題: hint 3 draws the story as bars with a ?, hint 4 writes the equation with a ?', async ({ page }) => {
  await fresh(page);
  await page.goto('/go/story-problems');
  await page.locator('.stp').waitFor();
  for (let i = 0; i < 3; i++) await page.locator('main button[data-speak="提示"]').click();
  await expect(page.locator('.stp-picture .stp-bar')).toHaveCount(2);
  await expect(page.locator('.stp-seg.is-unknown .stp-seg__num')).toHaveText('?');
  await page.locator('main button[data-speak="提示"]').click();
  await expect(page.locator('.stp__model .equation')).toContainText('?');
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
});

test('小鎮故事題: a short piece ends with the usual choices and a finding', async ({ page }) => {
  await fresh(page);
  await page.goto('/go/story-problems');
  await page.locator('.stp').waitFor();
  for (let i = 0; i < 4; i++) {
    const t = await task(page);
    await page.locator(`input[type=radio][value="${t.answer}"]`).check({ force: true });
    await page.locator('main button[data-speak="確定"]').click();
    await page.locator('.stp__found button').click();
  }
  await expect(page.locator('main button[data-speak="休息一下"]')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
});

test('小鎮故事題: the town has the new door', async ({ page }) => {
  await fresh(page);
  await page.goto('/place/town');
  await page.locator('h1').first().waitFor();
  const tile = page.locator('li[data-activity="story-problems"]');
  await expect(tile).toBeVisible();
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/story-problems"]').click();
  await page.locator('.stp').waitFor();
});
