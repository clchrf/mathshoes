import { expect, test } from '@playwright/test';
import { fresh } from './helpers';

test('breakfast shop: giving the right change lights up the shop', async ({ page }) => {
  await fresh(page);
  await page.goto('/town/breakfast');
  await page.locator('main label:has-text("幫忙找錢")').click();
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:town:breakfast')!));
  const PRICES = [15, 18, 16, 20, 22, 25, 30, 35, 42, 45];
  const change = st.order.paidWith - PRICES[st.order.items[0]];
  for (let i = 0; i < Math.floor(change / 10); i++) await page.getByRole('button', { name: '放一個十元' }).click();
  for (let i = 0; i < change % 10; i++) await page.getByRole('button', { name: '放一個一元' }).click();
  await expect(page.getByText('找錢找對了', { exact: false }).first()).toBeVisible();
  await page.goto('/town');
  await expect(page.locator('.town-place').first()).toContainText('開門了');
});

test('shoe cabinet: the total is not shown before answering', async ({ page }) => {
  await fresh(page);
  await page.goto('/town/shoes');
  const shoes = (await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:town:shoes')!))).shoes as number;
  for (let i = 0; i < Math.floor(shoes / 2); i++) await page.locator('main button[data-speak="放進一雙"]').click();
  await expect(page.locator('.shoe-slot__count')).toHaveCount(0);
  await page.locator(`main label.choice:has-text("${shoes}")`).first().click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.frog-says').last()).toContainText(`${shoes} 是${shoes % 2 ? '單' : '雙'}數`);
  await expect(page.locator('.shoe-slot__count').first()).toHaveText('2');
});

test('break reminder: reminds after 30 minutes of play and lets the child keep playing', async ({ page }) => {
  await fresh(page);
  await page.clock.install();
  await page.goto('/town/shoes');
  for (let i = 0; i < 31 * 4; i++) {
    await page.mouse.click(5, 400);
    await page.clock.runFor(15_000);
  }
  await expect(page.locator('.break-note')).toContainText('做完手上這一題');
  await page.locator('main a[href="/town"]').first().click();
  const dialog = page.locator('.break-dialog[open]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('休息一下吧');
  await dialog.getByRole('button', { name: '我還想再玩一下' }).click();
  await expect(page.locator('.break-dialog[open]')).toHaveCount(0);
});

test('space mission: exactly ten fuel launches the rocket and lights a planet', async ({ page }) => {
  await fresh(page);
  await page.goto('/play/space');
  const have = (await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:play:space')!))).have as number;
  for (let i = 0; i < 10 - have; i++) await page.getByRole('button', { name: '多一格', exact: true }).click();
  await page.getByRole('button', { name: '發射', exact: true }).click();
  await expect(page.locator('.frog-says').last()).toContainText(`${have}＋${10 - have}＝10`);
  await expect(page.locator('.space-log__item.is-on')).toHaveCount(1);
});

test('space mission: the fly-to-planet answer is not given before launching', async ({ page }) => {
  await fresh(page);
  await page.goto('/play/space');
  await page.locator('main label:has-text("飛到星球")').click();
  const { start, target } = (await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:play:space')!))).flight;
  // the prompt names both ends but never the distance between them
  // (the start and target numbers themselves are taken out first: 30 → 60 has distance 30 too)
  const said = ((await page.locator('.frog-says').last().textContent()) ?? '').split(String(start)).join('').split(String(target)).join('');
  expect(said).not.toContain(`${Math.abs(target - start)} `);
  const big = page.locator('.stepper').filter({ hasText: '大引擎' });
  const dir = target > start ? '往上' : '往下';
  for (let i = 0; i < Math.abs(target - start) / 10; i++) await big.getByRole('button', { name: dir }).click();
  await page.getByRole('button', { name: '發射', exact: true }).click();
  await expect(page.locator('.frog-says').last()).toContainText('剛好到');
});

test('header: the menu is a hamburger at every width and Esc closes it', async ({ page }) => {
  await fresh(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('#site-nav')).toBeHidden();
  await page.locator('.menu-toggle').click();
  await expect(page.locator('#site-nav')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#site-nav')).toBeHidden();
  await expect(page.locator('.menu-toggle')).toBeFocused();
});

test('supermarket: boxes of ten and loose eggs; the total is told only after 交給客人', async ({ page }) => {
  await fresh(page);
  await page.goto('/town/market');
  const want = (await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:town:market')!))).want as number;
  const boxes = Math.floor(want / 10);
  // one box too few first: nothing is judged until the child hands it over
  for (let i = 0; i < boxes - 1; i++) await page.getByRole('button', { name: '放一盒' }).click();
  for (let i = 0; i < want % 10; i++) await page.getByRole('button', { name: '放一顆' }).click();
  // nothing says the total before handing over: not the picture's label, its speech, nor the status line
  await expect(page.locator('.market-basket')).not.toHaveAttribute('aria-label', new RegExp(`(^|[^0-9])${want}([^0-9]|$)`));
  await expect(page.locator('.market-basket')).not.toHaveAttribute('data-speak', new RegExp(`(^|[^0-9])${want}([^0-9]|$)`));
  await expect(page.locator('main .widget__status')).not.toContainText(new RegExp(`(^|[^0-9])${want}([^0-9]|$)`));
  // the basket survives a reload
  await page.reload();
  await expect(page.locator('.stepper').filter({ hasText: '盒子' })).toContainText(String(boxes - 1));
  await page.locator('main button[data-speak="交給客人"]').click();
  await expect(page.locator('.frog-says').last()).toContainText(`還不到 ${want} 顆`);
  await page.getByRole('button', { name: '放一盒' }).click();
  await page.locator('main button[data-speak="交給客人"]').click();
  await expect(page.locator('.frog-says').last()).toContainText(`剛好 ${want} 顆`);
  await page.goto('/town');
  await expect(page.locator('.town-place').filter({ hasText: '超市' })).toContainText('開門了');
});

test('supermarket: which is cheaper — 左邊｜一樣｜右邊, select then confirm, tens first', async ({ page }) => {
  await fresh(page);
  await page.goto('/town/market');
  await page.locator('main label:has-text("比價錢")').click();
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:town:market')!));
  const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value).filter((v) => ['left', 'same', 'right'].includes(v)));
  expect(values).toEqual(['left', 'same', 'right']);
  const p = st.pair.left.price as number;
  const q = st.pair.right.price as number;
  const ans = p === q ? '一樣貴' : p < q ? '左邊' : '右邊';
  const wrong = ans === '左邊' ? '右邊' : '左邊';
  // a wrong choice gets a nudge (no answer), then 重新選
  await page.locator(`main label.choice:has-text("${wrong}")`).click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.frog-says').last()).toContainText('再看一次');
  await page.locator('main button[data-speak="重新選"]').click();
  await page.locator(`main label.choice:has-text("${ans}")`).click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.frog-says').last()).toContainText(p === q ? '一樣貴' : '比較便宜');
});
