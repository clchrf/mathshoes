import { expect, test } from '@playwright/test';
import { btn } from './helpers';
import { grownupsOk } from './world.helpers';

function withSettings(page: import('@playwright/test').Page, settings: Record<string, unknown>) {
  return page.addInitScript((settings) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify(settings));
  }, settings);
}

test('tap guard: a second press right after the first does not count; a later one does', async ({ page }) => {
  await withSettings(page, { tapGuard: true, tapGuardMs: 800 });
  await grownupsOk(page);
  await page.goto('/grownups/tools/hands');
  const raise = btn(page, '舉起一根');
  await raise.click();
  await raise.click(); // bounce: too soon
  await expect(page.locator('.hands [data-up="true"]')).toHaveCount(1);
  await page.waitForTimeout(900);
  await raise.click();
  await expect(page.locator('.hands [data-up="true"]')).toHaveCount(2);
});

test('tap guard: only the SAME button is guarded — a different button right after still counts (fast counting taps)', async ({ page }) => {
  await withSettings(page, { tapGuard: true, tapGuardMs: 1500 });
  await grownupsOk(page);
  await page.goto('/grownups/tools/hands');
  await btn(page, '舉起一整隻手').click(); // 5 up
  await btn(page, '舉起一根').click(); // a different button, right away: counts → 6
  await expect(page.locator('.hands [data-up="true"]')).toHaveCount(6);
  await btn(page, '舉起一根').click(); // the same button again, too soon: ignored
  await expect(page.locator('.hands [data-up="true"]')).toHaveCount(6);
});

test('tap guard: the 咚 button is exempt — pressing it quickly many times counts every press', async ({ page }) => {
  await withSettings(page, { tapGuard: true, tapGuardMs: 1500 });
  await grownupsOk(page);
  await page.goto('/grownups/tools/beats');
  await page.locator('label').filter({ hasText: '自己敲' }).click();
  const dong = page.locator('main button[data-tap-repeat]');
  await expect(dong).toHaveCount(1);
  for (let i = 0; i < 4; i++) await dong.click();
  await expect(page.locator('main').getByText('敲了 4 下').first()).toBeVisible();
});

test('tap guard: off by default, every press counts', async ({ page }) => {
  await withSettings(page, {});
  await grownupsOk(page);
  await page.goto('/grownups/tools/hands');
  const raise = btn(page, '舉起一根');
  await raise.click();
  await raise.click();
  await expect(page.locator('.hands [data-up="true"]')).toHaveCount(2);
});

test('tap guard: a click on an answer label still selects it (label → input is one press)', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ tapGuard: true, tapGuardMs: 800 }));
    const lp = { stepIndex: 5, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'balls-explore': lp }, assessment: null, recent: [] }));
  });
  await page.goto('/learn/balls-explore');
  await page.locator('label').filter({ has: page.getByRole('radio', { name: '7' }) }).click();
  await expect(page.getByRole('radio', { name: '7' })).toBeChecked();
});

test('tap guard never blocks the keyboard: arrow keys in an answer group keep focus and choice together', async ({ page }) => {
  await withSettings(page, { tapGuard: true, tapGuardMs: 1500 });
  await grownupsOk(page);
  await page.goto('/grownups/settings');
  const first = page.getByRole('radio', { name: '點什麼都念' });
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const focusedChecked = await page.evaluate(() => (document.activeElement as HTMLInputElement).checked);
  expect(focusedChecked).toBe(true);
});

test('tap guard keeps guarding right after its own time is changed', async ({ page }) => {
  await withSettings(page, { tapGuard: true, tapGuardMs: 800 });
  await grownupsOk(page);
  await page.goto('/grownups/settings');
  const longer = page.getByRole('button', { name: '長一點' });
  await longer.click();
  await longer.click();
  await expect(page.locator('.stepper').filter({ hasText: '多久以內不算' })).toContainText('0.9');
});
