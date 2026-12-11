import { expect, test } from '@playwright/test';
import { btn, fresh } from './helpers';
import { grownupsOk } from './world.helpers';

test('two hands: buttons raise pictured fingers; 7 is a whole hand and 2, same as the ten-frame', async ({ page }) => {
  await fresh(page);
  await grownupsOk(page);
  await page.goto('/grownups/tools/hands');
  await expect(btn(page, '放下一根')).toBeDisabled();
  await btn(page, '舉起一整隻手').click();
  await btn(page, '舉起一根').click();
  // 6: the whole left hand and the right THUMB (the right hand's leftmost finger), like the ten-frame's next cell
  const rightThumbUp = await page.evaluate(() => {
    const up = [...document.querySelectorAll('.hands [data-up="true"]')].map((e) => e.getBoundingClientRect().x);
    const rightHand = [...document.querySelectorAll('.hands > g:nth-of-type(2) .hands__finger')].map((e) => e.getBoundingClientRect().x);
    return up.length === 6 && Math.max(...up) === Math.min(...rightHand);
  });
  expect(rightThumbUp).toBe(true);
  await btn(page, '舉起一根').click();
  await expect(page.locator('.hands [data-up="true"]')).toHaveCount(7);
  await expect(page.locator('.hands-words')).toContainText('7＝5＋2');
  await expect(page.locator('.ten-frame')).toHaveAttribute('aria-label', /裝了7個/);
  await expect(btn(page, '舉起一整隻手')).toBeDisabled();
  // fold on the LEFT, raise on the RIGHT
  const fold = await btn(page, '放下一根').boundingBox();
  const raise = await btn(page, '舉起一根').boundingBox();
  expect(fold!.x).toBeLessThan(raise!.x);
  await page.reload();
  await expect(page.locator('.hands [data-up="true"]')).toHaveCount(7);
  for (let i = 0; i < 3; i++) await btn(page, '舉起一根').click();
  await expect(btn(page, '舉起一根')).toBeDisabled();
  await expect(page.locator('.hands-words')).toContainText('兩整隻手');
  // tap to hear: the picture says 兩根 (Taiwan Mandarin), not 二根
  await expect(page.locator('.hands-words')).toHaveAttribute('data-speak', '兩整隻手，10');
});

test('two hands: the "how many fingers?" question does not label or speak the total', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    const lp = { stepIndex: 6, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'dot-cards': lp }, assessment: null, recent: [] }));
  });
  await page.goto('/learn/dot-cards');
  await expect(page.locator('.hands [data-up="true"]')).toHaveCount(6);
  await expect(page.locator('.hands')).toHaveAttribute('aria-label', '兩隻手');
  await expect(page.locator('.hands')).toHaveAttribute('data-speak', '兩隻手');
  await expect(page.locator('.widget-hands button')).toHaveCount(0);
});

test('two hands in 湊十: before answering, nothing names how many are missing (the answer)', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    const lp = { stepIndex: 7, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'make-ten': lp }, assessment: null, recent: [] }));
  });
  await page.goto('/learn/make-ten');
  await expect(page.locator('.lesson__prompt-text')).toContainText('還差幾根');
  const said = await page.evaluate(() =>
    [...document.querySelectorAll('.widget-hands [aria-label], .widget-hands [data-speak]')]
      .filter((el) => !el.closest('.ten-frame__cell, [role="gridcell"]') && !(el as HTMLElement).matches('.ten-frame *'))
      .map((el) => `${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('data-speak') ?? ''}`)
      .join(' | '),
  );
  expect(said).not.toMatch(/4|四|空/);
});
