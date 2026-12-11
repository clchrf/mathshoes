import { expect, test } from '@playwright/test';

test('蘋果裝箱: after packing, "how many boxes" is not written on screen; hints go level by level', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:play:applebox', JSON.stringify({ total: 34, boxes: 0, loose: 34, ansBoxes: 0, ansLoose: 0, result: null, hint: 0 }));
  });
  await page.goto('/play/applebox');
  const pack = page.locator('main button[data-speak="裝一箱（10 顆）"]');
  await pack.click();
  // while packing, the count is the child's own action and is shown
  await expect(page.locator('.pack-area__title').first()).toContainText('1');
  await pack.click();
  await pack.click();
  await expect(pack).toBeDisabled();
  // now "幾箱" is the question: not written in the heading or the picture name
  await expect(page.locator('.pack-area__side').first()).not.toContainText('3');
  await expect(page.locator('.pack-boxes')).not.toHaveAttribute('aria-label', /3/);
  // nor are the loose apples named with their number (it was 「這裡有4顆蘋果」 before)
  const looseNames = await page.locator('.pack-loose').evaluate((el) => [...el.querySelectorAll('[aria-label],[data-speak]')].map((e) => `${e.getAttribute('aria-label')}${e.getAttribute('data-speak')}`).join('|'));
  expect(looseNames).not.toMatch(/4|四/);
  const hint = page.locator('main button[data-speak="提示"]');
  for (let i = 0; i < 3; i++) await hint.click();
  await expect(page.locator('.pack-box__ten')).toHaveText(['10', '20']); // counts along, never under the last box
  await hint.click(); // level 4: the frog fills in the boxes only
  await expect(page.locator('.game-hint')).toContainText('換你填');
  const moreLoose = page.locator('main button[data-speak^="多一顆"]');
  for (let i = 0; i < 4; i++) await moreLoose.click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.frog-says').last()).toContainText('34 是 3 個十和 4 個一');
  await expect(page.locator('.pack-area__title').first()).toContainText('3');
});

test('青蛙跳格子: hints go level by level; level 4 makes one jump, then it is the child’s turn', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:play:frogjump', JSON.stringify({ start: 3, target: 10, jumps: [] }));
  });
  await page.goto('/play/frogjump');
  const hint = page.locator('main button[data-speak="提示"]');
  await hint.click();
  await expect(page.locator('.game-hint')).toContainText('小青蛙在哪裡');
  for (let i = 0; i < 3; i++) await hint.click();
  await expect(page.locator('.math-card')).toContainText('3＋5＝8'); // one demonstrated jump
  await page.locator('main button[data-speak="往前跳 2 格"]').click();
  await expect(page.locator('.frog-says').last()).toContainText('剛好跳到 10');
  await expect(hint).toHaveCount(0);
});

test('小小商店: level 4 puts in the ten-元 coins only; the one-元 coins are the child’s', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:play:shop', JSON.stringify({ item: 2, tens: 0, ones: 0 }));
  });
  await page.goto('/play/shop');
  const hint = page.locator('main button[data-speak="提示"]');
  for (let i = 0; i < 4; i++) await hint.click();
  await expect(page.locator('.coin--10')).toHaveCount(2);
  await expect(page.locator('.coin--1')).toHaveCount(0);
  await expect(page.locator('.game-hint')).toContainText('換你');
  const one = page.locator('main button[data-speak^="放一個一元"]');
  for (let i = 0; i < 7; i++) await one.click();
  await expect(page.locator('.frog-says').last()).toContainText('剛好 27 元');
  await expect(hint).toHaveCount(0);
});
