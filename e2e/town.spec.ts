import { expect, test, type Page } from '@playwright/test';
import { fresh } from './helpers';

/** The 小鎮 place shows its first cards; 更多 shows the rest. */
async function showAllTiles(page: Page) {
  await page.locator('.world-tile').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.isVisible()) await more.click();
}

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
  await expect(page).toHaveURL(/\/place\/town$/);
  await showAllTiles(page);
  await expect(page.locator('[data-activity="town-breakfast"]')).toContainText('開門了');
});

test('shoe cabinet: the total is not shown before answering', async ({ page }) => {
  await fresh(page);
  await page.goto('/town/shoes');
  await page.locator('main button[data-speak="放進一雙"]').waitFor(); // the place's own file has loaded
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
  await page.locator('main a[href="/place/town"]').first().click();
  const dialog = page.locator('.break-dialog[open]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('休息一下吧');
  await dialog.getByRole('button', { name: '我還想再玩一下' }).click();
  await expect(page.locator('.break-dialog[open]')).toHaveCount(0);
});

test('space mission: exactly ten fuel launches the rocket and lights a planet', async ({ page }) => {
  await fresh(page);
  await page.goto('/play/space');
  await page.getByRole('button', { name: '多一格', exact: true }).waitFor(); // the game's own file has loaded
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
  await page.getByRole('button', { name: '放一盒' }).waitFor(); // the place's own file has loaded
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
  await page.goto('/place/town');
  await showAllTiles(page);
  await expect(page.locator('[data-activity="town-market"]')).toContainText('開門了');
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

function busAt(page: import('@playwright/test').Page, state: Record<string, unknown>) {
  return page.addInitScript((state) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:town:bus', JSON.stringify(state));
  }, state);
}
const BUS = { moved: 0, selected: null, confirmed: null, done: false, hint: 0 };

test('bus stop (getting on): move the riders, then answer; new riders are hollow; the seats never label the total before answering', async ({ page }) => {
  await busAt(page, { ...BUS, level: 'watch', trip: { start: 8, change: 'on', amount: 5 }, options: [3, 13, 14] });
  await page.goto('/town/bus');
  await expect(page.getByRole('radio')).toHaveCount(2); // only 看著數／先想再看: the question comes after moving
  for (let i = 0; i < 6; i++) await page.locator('main button[data-speak="上車一位"]').click({ force: true }).catch(() => {});
  await expect(page.locator('main button[data-speak="上車一位"]')).toBeDisabled(); // stops at 5
  for (const frame of await page.locator('.bus-seats .ten-frame').all()) expect(await frame.getAttribute('aria-label')).not.toMatch(/\d/);
  // a near miss: no guess about direction
  await page.locator('main label.choice:has-text("14")').click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.frog-says').last()).toContainText('再數一次：從 8 開始，往上數 5 個');
  await page.locator('main button[data-speak="重新選"]').click();
  await page.locator('main label.choice:has-text("13")').click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.frog-says').last()).toContainText('現在車上有 13 位');
  await expect(page.locator('.bus-seats .ten-frame').first()).toHaveAttribute('aria-label', '前面坐了 10 位');
  await page.reload();
  await expect(page.locator('.frog-says').last()).toContainText('現在車上有 13 位');
  await page.goto('/place/town');
  await showAllTiles(page);
  await expect(page.locator('[data-activity="town-bus"]')).toContainText('開門了');
});

test('bus stop (getting off): the other-way answer gets a question about direction', async ({ page }) => {
  await busAt(page, { ...BUS, level: 'watch', trip: { start: 12, change: 'off', amount: 4 }, options: [8, 9, 16] });
  await page.goto('/town/bus');
  for (let i = 0; i < 4; i++) await page.locator('main button[data-speak="下車一位"]').click();
  await page.locator('main label.choice:has-text("16")').click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.frog-says').last()).toContainText('變多還是變少');
});

test('bus stop: 先想再看 keeps the windows closed after a wrong answer; level-3 help opens them; 看著數 keeps the same bus', async ({ page }) => {
  await busAt(page, { ...BUS, level: 'think', trip: { start: 8, change: 'on', amount: 5 }, options: [3, 13, 14] });
  await page.goto('/town/bus');
  await expect(page.locator('.bus-seats')).toHaveCount(0);
  await expect(page.locator('.bus-window')).toHaveCount(4);
  await page.locator('main label.choice:has-text("3")').first().click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.bus-seats')).toHaveCount(0);
  for (let i = 0; i < 3; i++) await page.locator('main button[data-speak="提示"]').click();
  await expect(page.locator('.bus-seats')).toBeVisible();
  await page.locator('main label:has-text("看著數")').click();
  await expect(page.locator('.town-bubble')).toContainText('車上有 8 位，這一站上來 5 位');
});

function partyAt(page: import('@playwright/test').Page, state: Record<string, unknown>) {
  return page.addInitScript((state) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:town:party', JSON.stringify(state));
  }, state);
}
const PARTY = { options: null, rounds: 0, selected: null, confirmed: null, done: false, hint: 0, balloons: { friends: 4, per: 2 }, share: { friends: 3, candies: 14 } };

test('party: deal one round at a time until a round cannot go all the way round; then answer', async ({ page }) => {
  await partyAt(page, { ...PARTY, level: 'share' });
  await page.goto('/town/party');
  await expect(page.getByRole('radio')).toHaveCount(2); // only the 分糖果／發氣球 choice while dealing
  const deal = page.locator('main button[data-speak="發一圈（每人一顆）"]');
  for (let i = 0; i < 4; i++) await deal.click();
  await expect(deal).toBeDisabled();
  await expect(page.getByText('不夠再發一圈了')).toBeVisible();
  await page.locator('main label.choice:has-text("4")').click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.frog-says').last()).toContainText('還剩下 2 顆');
  await page.goto('/place/town');
  await showAllTiles(page);
  await expect(page.locator('[data-activity="town-party"]')).toContainText('開門了');
});

test('party: balloons by twos; level-3 help counts along but leaves the last number to the child', async ({ page }) => {
  await partyAt(page, { ...PARTY, level: 'balloons' });
  await page.goto('/town/party');
  const hint = page.locator('main button[data-speak="提示"]');
  for (let i = 0; i < 3; i++) await hint.click();
  await expect(page.locator('.party-count')).toHaveText(['2', '4']);
  await hint.click();
  await expect(page.locator('.party-count')).toHaveText(['2', '4', '6']); // never the last friend's 8
  await page.locator('main label.choice:has-text("8")').click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.frog-says').last()).toContainText('一共 8 個氣球');
});

function liftAt(page: import('@playwright/test').Page, state: Record<string, unknown>) {
  return page.addInitScript((state) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:town:lift', JSON.stringify(state));
  }, state);
}
const LIFT = { ride: { from: 7, by: 5 }, at: 7, selected: null, confirmed: null, done: false, hint: 0, options: [2, 12, 13] };

test('elevator: drive floor by floor, the expression grows; stopping the wrong way asks about up/down', async ({ page }) => {
  await liftAt(page, { ...LIFT, level: 'drive' });
  await page.goto('/town/lift');
  await expect(page.locator('.town-bubble')).toContainText('你在 7 樓，要往上 5 層');
  await expect(page.locator('.town-bubble')).not.toContainText('12');
  const upBtn = page.locator('main button[data-speak="往上一層"]');
  const downBtn = page.locator('main button[data-speak="往下一層"]');
  // decrease on the left, increase on the right
  const [d, u] = [await downBtn.boundingBox(), await upBtn.boundingBox()];
  expect(d!.x).toBeLessThan(u!.x);
  for (let i = 0; i < 5; i++) await downBtn.click();
  await page.locator('main button[data-speak="停在這裡"]').click();
  await expect(page.locator('.frog-says').last()).toContainText('變大還是變小');
  await page.locator('main button[data-speak="從頭再開"]').click();
  for (let i = 0; i < 3; i++) await upBtn.click();
  await expect(page.locator('.lift-sofar')).toContainText('7＋3＝10');
  for (let i = 0; i < 2; i++) await upBtn.click();
  await page.locator('main button[data-speak="停在這裡"]').click();
  await expect(page.locator('.frog-says').last()).toContainText('7＋5＝12');
  await page.goto('/place/town');
  await showAllTiles(page);
  await expect(page.locator('[data-activity="town-elevator"]')).toContainText('開門了');
});

test('elevator: think first — the stop is not shown before answering; level-3 marks the way but not the stop', async ({ page }) => {
  await liftAt(page, { ...LIFT, level: 'think' });
  await page.goto('/town/lift');
  await expect(page.locator('.lift-floor.is-here .lift-floor__num')).toHaveText('7');
  const hint = page.locator('main button[data-speak="提示"]');
  for (let i = 0; i < 3; i++) await hint.click();
  const marked = page.locator('.lift-floor:has(.lift-dot) .lift-floor__num');
  await expect(marked).toHaveText(['11', '10', '9', '8']);
  await page.locator('main label.choice:has-text("12")').click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.lift-floor.is-here .lift-floor__num')).toHaveText('12');
  await expect(page.locator('.frog-says').last()).toContainText('往上是加');
});
