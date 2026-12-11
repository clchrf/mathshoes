import { expect, test } from '@playwright/test';
import { btn, fresh } from './helpers';
import { grownupsOk } from './world.helpers';

// Move buttons also say where the frog lands, so find them by their name.
const mv = (page: import('@playwright/test').Page, label: string) => page.locator('main').getByRole('button', { name: label, exact: true });

function openAt(page: import('@playwright/test').Page, index: number) {
  return page.addInitScript((index) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    const lp = { stepIndex: index, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'hundred-chart': lp }, assessment: null, recent: [] }));
  }, index);
}

test('hundred chart: 28＋15 is walked as ten first, then ones, and the path stays marked', async ({ page }) => {
  await openAt(page, 3);
  await page.goto('/learn/hundred-chart');
  const chart = page.locator('.hc__grid');
  await expect(chart.locator('[aria-current="location"]')).toHaveText(/28/);
  await mv(page, '往前 10').click();
  await expect(page.getByText('現在在 38')).toBeVisible();
  for (let i = 0; i < 5; i++) await mv(page, '往前 1').click();
  await expect(chart.locator('[aria-current="location"]')).toHaveText(/43/);
  await expect(page.locator('.ns-equation .equation')).toHaveText('28＋10＋5＝43');
  // start + 5 cells walked through (38…42) keep a mark; 43 is the frog
  await expect(chart.locator('.is-visited')).toHaveCount(6);
  await expect(chart.locator('.is-start')).toHaveText(/28/);
  // Clicking a move also says where the frog lands
  await expect(mv(page, '往前 1')).toHaveAttribute('data-speak', '往前 1，現在在44');
  // Passing the cell is not an answer: the child says 我走到了 (select, then confirm).
  await expect(page.locator('.lesson__feedback')).not.toContainText('28＋15＝43');
  await btn(page, '我走到了').click();
  await expect(page.locator('.lesson__feedback')).toContainText('28＋15＝43');
  // Back on the left, forward on the right
  const back = await mv(page, '往回 1').boundingBox();
  const fwd = await mv(page, '往前 1').boundingBox();
  expect(back!.x).toBeLessThan(fwd!.x);
  // The state survives a reload
  await page.reload();
  await expect(chart.locator('[aria-current="location"]')).toHaveText(/43/);
});

test('hundred chart: moves cannot leave 1–100', async ({ page }) => {
  await fresh(page);
  await grownupsOk(page);
  await page.goto('/grownups/tools/hundredchart');
  await expect(mv(page, '往回 1')).toBeDisabled();
  await expect(mv(page, '往回 10')).toBeDisabled();
  await mv(page, '往前 10').click();
  await expect(page.getByText('現在在 11')).toBeVisible();
  await btn(page, '從這裡重新開始').click();
  await expect(page.locator('.hc__grid .is-visited')).toHaveCount(0);
  await expect(btn(page, '回到起點')).toBeDisabled();
});

test('hundred chart tool: restarting near 100 keeps the right position and cannot leave the chart', async ({ page }) => {
  await fresh(page);
  await grownupsOk(page);
  await page.goto('/grownups/tools/hundredchart');
  for (let i = 0; i < 9; i++) await mv(page, '往前 10').click();
  for (let i = 0; i < 4; i++) await mv(page, '往前 1').click();
  await expect(page.getByText('現在在 95')).toBeVisible();
  await btn(page, '從這裡重新開始').click();
  await expect(page.getByText('現在在 95')).toBeVisible();
  await expect(mv(page, '往前 10')).toBeDisabled();
  await expect(mv(page, '往回 10')).toBeEnabled();
  await page.reload();
  await expect(page.getByText('現在在 95')).toBeVisible();
  await expect(page.locator('.hc__grid [aria-current="location"]')).toHaveText(/95/);
});

test('hundred chart: a wrong 我走到了 gets a gentle nudge, and moving lets the child choose again', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    const lp = { stepIndex: 3, completed: false, doneSteps: [], widgetState: {}, hintLevels: { add: 3 }, updatedAt: 1 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'hundred-chart': lp }, assessment: null, recent: [] }));
  });
  await page.goto('/learn/hundred-chart');
  // level-3 help frames only the next ten, never the answer
  await expect(page.locator('.hc__grid .is-planned')).toHaveText([/38/]);
  await mv(page, '往前 10').click();
  await btn(page, '我走到了').click();
  await expect(page.getByText('再想想')).toBeVisible();
  await mv(page, '往前 1').click();
  await expect(btn(page, '我走到了')).toBeVisible();
});
