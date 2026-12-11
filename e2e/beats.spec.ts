import { expect, test, type Page } from '@playwright/test';
import { btn } from './helpers';
import { grownupsOk } from './world.helpers';

function openAt(page: Page, index: number) {
  return page.addInitScript((index) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    const lp = { stepIndex: index, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'balls-explore': lp }, assessment: null, recent: [] }));
  }, index);
}

test('listening: beats play only when asked, each adds a dot, the total is never written', async ({ page }) => {
  await openAt(page, 6);
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.beats-dot')).toHaveCount(0);
  await page.locator('main').getByRole('button', { name: '聽一聽' }).click();
  // the dots appear one per beat while it plays …
  await expect(page.locator('.beats-dot')).toHaveCount(4, { timeout: 6000 });
  await expect(page.locator('.widget-beats')).not.toContainText('4');
  await expect(page.locator('.beats-dots')).toHaveAttribute('aria-label', '聽到的聲音');
  // … and go away afterwards, so it stays a listening question
  await expect(page.locator('.beats-dot')).toHaveCount(0, { timeout: 3000 });
  await expect(page.getByText('聽完了')).toBeAttached();
  await expect(page.locator('main').getByRole('button', { name: '再聽一次' })).toBeVisible();
});

test('tapping: 咚 makes beats; the child says 我敲好了 — going past 6 does not finish by itself', async ({ page }) => {
  await openAt(page, 7);
  await page.goto('/learn/balls-explore');
  const dong = page.locator('main').getByRole('button', { name: '咚', exact: true });
  for (let i = 0; i < 6; i++) await dong.click();
  await expect(page.locator('.lesson__feedback')).not.toContainText('6 下！');
  await dong.click();
  await expect(page.getByText('敲了 7 下')).toBeVisible();
  await btn(page, '我敲好了').click();
  await expect(page.locator('.lesson__feedback')).not.toContainText('6 下！');
  await btn(page, '少一下').click();
  await expect(page.locator('.ten-frame')).toHaveAttribute('aria-label', /裝了6個/);
  await btn(page, '我敲好了').click();
  await expect(page.locator('.lesson__feedback')).toContainText('6 下！');
  const less = await btn(page, '少一下').boundingBox();
  const more = await dong.boundingBox();
  expect(less!.x).toBeLessThan(more!.x);
});

test('beats stop when the step changes, and the play button keeps keyboard focus', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __osc: number };
    w.__osc = 0;
    const orig = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (this: AudioContext) {
      w.__osc++;
      return orig.call(this);
    };
  });
  await openAt(page, 6);
  await page.goto('/learn/balls-explore');
  const play = page.locator('main').getByRole('button', { name: '聽一聽' });
  await play.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BUTTON');
  await expect.poll(() => page.evaluate(() => (window as unknown as { __osc: number }).__osc), { timeout: 3000 }).toBeGreaterThan(0);
  // leave the step while it is still playing
  await page.locator('[data-speak="下一步"]').last().click();
  const skip = page.locator('[data-speak="先跳過"]');
  if (await skip.count()) await skip.click();
  const before = await page.evaluate(() => (window as unknown as { __osc: number }).__osc);
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => (window as unknown as { __osc: number }).__osc)).toBe(before);
});

test('with sound effects off the beats can still be counted by sight', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ soundEffects: false }));
  });
  await grownupsOk(page);
  await page.goto('/grownups/tools/beats');
  await expect(page.getByText('音效關掉了')).toBeVisible();
  await expect(page.locator('.widget-beats .switch')).toHaveCount(0);
  await page.locator('main').getByRole('button', { name: '聽一聽' }).click();
  await expect(page.locator('.beats-dot')).toHaveCount(3, { timeout: 6000 });
});
