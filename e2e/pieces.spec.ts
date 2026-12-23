import { expect, test, type Page } from '@playwright/test';

/** settings: null = a new install (nothing saved yet); an object = what an earlier visit saved. */
function openAt(page: Page, index: number, settings: Record<string, unknown> | null = null, extra: Record<string, unknown> = {}) {
  return page.addInitScript(
    ({ index, settings, extra }) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      if (settings) localStorage.setItem('mathshoes:v1:settings', JSON.stringify(settings));
      const lp = { stepIndex: index, completed: false, doneSteps: ['zero'], widgetState: {}, hintLevels: {}, updatedAt: 1, ...extra };
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'balls-explore': lp }, assessment: null, recent: [] }));
    },
    { index, settings, extra },
  );
}

test('short pieces: three things, then a clear stop with what was found and three choices', async ({ page }) => {
  await openAt(page, 0);
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.chunk-start')).toContainText('這一小段要做 3 件事');
  await expect(page.locator('.chunk-start__marks li')).toHaveCount(3);
  await page.locator('[data-speak="下一步"]').last().click();
  const skip = page.locator('[data-speak="先跳過"]');
  if (await skip.count()) await skip.click();
  await expect(page.locator('.chunk-start')).toContainText('第 2 件，共 3 件');
  await page.locator('[data-speak="下一步"]').last().click();
  if (await skip.count()) await skip.click();
  await page.locator('[data-speak="下一步"]').last().click();
  if (await skip.count()) await skip.click();
  // the end of the piece: what was found (math, not a score) and three choices
  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeFocused();
  await expect(page.locator('.chunk-end__finding')).toContainText('剛剛你發現了');
  await expect(page.locator('.chunk-end')).not.toContainText('分');
  const names = await page.locator('.chunk-end__choices').locator('[data-speak]').evaluateAll((els) => els.map((e) => e.getAttribute('data-speak')));
  expect(names).toEqual(['休息一下', '動一動', '換一個']);
  // going on sits where 下一步 always is: bottom right, right of 上一步
  const more = await page.locator('.lesson__nav [data-speak="再一小段"]').boundingBox();
  const back = await page.locator('.lesson__nav [data-speak="上一步"]').boundingBox();
  expect(more!.x).toBeGreaterThan(back!.x);
  // the count shows the step just finished, not the next one
  await expect(page.locator('.lesson__count')).toContainText('3／');
  for (const name of ['再一小段', '換一個', '休息一下']) await expect(page.locator('main').getByRole('button', { name }).or(page.locator('main').getByRole('link', { name }))).toBeVisible();
  // the stop is saved: a reload shows it again
  await page.reload();
  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeVisible();
  // 上一步 stays at the bottom left
  await expect(page.locator('main [data-speak="上一步"]')).toBeVisible();
  // 休息一下 opens the calm pause; the piece end is still there afterwards
  await page.locator('main').getByRole('button', { name: '休息一下' }).click();
  await expect(page.getByRole('heading', { name: '休息一下' })).toBeVisible();
  await page.getByRole('button', { name: '繼續學習' }).click();
  await page.locator('main').getByRole('button', { name: '再一小段' }).click();
  await expect(page.locator('.chunk-start')).toContainText('這一小段要做 3 件事');
  await expect(page.locator('.lesson__count')).toContainText('4');
});

test('short pieces can be turned off: 下一步 goes straight on', async ({ page }) => {
  await openAt(page, 2, { shortPieces: false });
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.chunk-start')).toHaveCount(0);
  await page.locator('[data-speak="下一步"]').last().click();
  const skip = page.locator('[data-speak="先跳過"]');
  if (await skip.count()) await skip.click();
  await expect(page.locator('.chunk-end')).toHaveCount(0);
  await expect(page.locator('.lesson__count')).toContainText('4');
});

test('short pieces: after skipping everything, it does not claim the child found something', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    const lp = { stepIndex: 3, atPieceEnd: true, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'balls-explore': lp }, assessment: null, recent: [] }));
  });
  await page.goto('/learn/balls-explore');
  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeVisible();
  await expect(page.locator('.chunk-end__finding')).toHaveCount(0);
});

// Settings saved before 一小段一小段學 existed have no shortPieces field: those
// learners keep their continuous lessons, even if a piece stop was saved.
const OLD_SAVE = { zhuyinMode: 'all', speechMode: 'all', textScale: 1, soundEffects: true };

test('short pieces: an older save without the setting keeps continuous lessons (and a saved stop is ignored)', async ({ page }) => {
  await openAt(page, 3, OLD_SAVE, { atPieceEnd: true });
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.chunk-end')).toHaveCount(0);
  await expect(page.locator('.chunk-start')).toHaveCount(0);
  await expect(page.locator('.lesson__count')).toContainText('4');
  await page.locator('[data-speak="下一步"]').last().click();
  const skip = page.locator('[data-speak="先跳過"]');
  if (await skip.count()) await skip.click();
  await expect(page.locator('.chunk-end')).toHaveCount(0);
  await expect(page.locator('.lesson__count')).toContainText('5');
  // the setting is now saved as off, and can be turned on in 設定
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:settings') ?? '{}'));
  expect(saved.shortPieces).toBe(false);
});

test('short pieces: an explicit choice to turn it on is kept, and a saved stop is shown again', async ({ page }) => {
  await openAt(page, 3, { ...OLD_SAVE, shortPieces: true }, { atPieceEnd: true });
  await page.goto('/learn/balls-explore');
  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeVisible();
  await page.locator('main').getByRole('button', { name: '再一小段' }).click();
  await expect(page.locator('.chunk-start')).toContainText('這一小段要做 3 件事');
});

test('a grown-up can make a piece shorter or longer: 2 things per piece', async ({ page }) => {
  await openAt(page, 0, { shortPieces: true, pieceSize: 2 });
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.chunk-start')).toContainText('這一小段要做 2 件事');
  await expect(page.locator('.chunk-start__marks li')).toHaveCount(2);
});

test('there is one progress display: with piece marks, the long step bar is not shown', async ({ page }) => {
  await openAt(page, 0);
  await page.goto('/learn/balls-explore');
  await expect(page.locator('.chunk-start')).toBeVisible();
  await expect(page.locator('.lesson__dots')).toHaveCount(0);
  // the step count is kept for screen readers only
  await expect(page.locator('.lesson__count')).toHaveClass(/sr-only/);
});

// ── 一小段 in the town places and the older playground games ───────────────
// They used to run round after round with no end; now, after a few finished
// rounds (the same piece size as lessons), the same end as lessons appears.

function townAt(page: Page, store: Record<string, unknown>, settings: Record<string, unknown> | null = null) {
  return page.addInitScript(
    ({ store, settings }) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      if (settings) localStorage.setItem('mathshoes:v1:settings', JSON.stringify(settings));
      for (const [k, v] of Object.entries(store)) localStorage.setItem(`mathshoes:v1:${k}`, JSON.stringify(v));
    },
    { store, settings },
  );
}
const saved = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(`mathshoes:v1:${k}`) ?? 'null'), key);
const BUS_THINK = { level: 'think', trip: { start: 8, change: 'on', amount: 5 }, moved: 0, selected: null, confirmed: null, done: false, options: [3, 13, 14], hint: 0 };

/** 先想再看: pick the right number of riders and confirm. */
async function answerBus(page: Page) {
  await expect.poll(async () => (await saved(page, 'town:bus')).done).toBe(false);
  const { trip } = await saved(page, 'town:bus');
  const answer = trip.start + (trip.change === 'on' ? trip.amount : -trip.amount);
  await page.locator('main label.choice').filter({ has: page.locator(`input[value="${answer}"]`) }).click();
  await page.locator('main button[data-speak="確定"]').click();
  await expect(page.locator('.frog-says').last()).toContainText(`現在車上有 ${answer} 位`);
}

test('town: three buses make a short piece; its end says what was found; 再一小段 goes on and counts again', async ({ page }) => {
  await townAt(page, { 'town:bus': BUS_THINK });
  await page.goto('/town/bus');
  await answerBus(page);
  await page.locator('main button[data-speak="下一班公車"]').click();
  await answerBus(page);
  await page.locator('main button[data-speak="下一班公車"]').click();
  await answerBus(page);
  // the third bus finishes the piece
  await expect(page.locator('main button[data-speak="下一班公車"]')).toHaveCount(0);
  await page.locator('main button[data-speak="完成這一小段"]').click();

  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeFocused();
  await expect(page.locator('.chunk-end__finding')).toContainText('剛剛你發現了：有人上車');
  await expect(page.locator('.town-bus')).toHaveCount(0);
  const names = await page.locator('.chunk-end__choices').locator('[data-speak]').evaluateAll((els) => els.map((e) => e.getAttribute('data-speak')));
  expect(names).toEqual(['休息一下', '動一動', '換一個']);
  await expect(page.locator('.chunk-end__choices a[data-speak="換一個"]')).toHaveAttribute('href', '/place/town');
  // 再一小段 is where forward always is: the bottom right; 我做完了 steps aside
  const more = (await page.locator('.lesson__nav [data-speak="再一小段"]').boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(more.x + more.width).toBeGreaterThan(viewport.width * 0.75);
  expect(more.y + more.height).toBeGreaterThan(viewport.height - 120);
  await expect(page.locator('main button[data-speak="我做完了"]')).toBeHidden();
  // today's route counts the place as done
  expect(Object.keys((await saved(page, 'progress')).activityLog)).toContain('town-bus');

  // the stop is saved
  await page.reload();
  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeVisible();

  await page.locator('main button[data-speak="再一小段"]').click();
  await expect(page.locator('.town-bus')).toBeVisible();
  await expect(page.locator('main .activity-stage')).toBeFocused();
  await expect(page.locator('.chunk-end')).toHaveCount(0);
  await expect(page.locator('main button[data-speak="我做完了"]')).toBeVisible();
  // a new bus is waiting, and the count starts again
  await answerBus(page);
  await expect(page.locator('main button[data-speak="下一班公車"]')).toBeVisible();
  expect(await saved(page, 'town:bus:piece')).toEqual({ done: 0, ended: false });
});

test('playground: three things bought make a short piece; a skipped one does not count; 再一小段 goes on', async ({ page }) => {
  await townAt(page, { 'play:shop': { item: 0, tens: 0, ones: 0, hint: 0 } });
  await page.goto('/play/shop');
  const buy = async () => {
    const price = Number((await page.locator('.shop-item__price .num').textContent())!.trim());
    for (let i = 0; i < Math.floor(price / 10); i++) await page.locator('main button[data-speak^="放一個十元"]').click();
    for (let i = 0; i < price % 10; i++) await page.locator('main button[data-speak^="放一個一元"]').click();
    await expect(page.locator('.frog-says').last()).toContainText(`剛好 ${price} 元`);
  };
  await buy();
  await page.locator('main button[data-speak="換一樣東西"]').click();
  // skipping a thing without paying is not a finished round
  await page.locator('main button[data-speak="換一樣東西"]').click();
  await buy();
  await page.locator('main button[data-speak="換一樣東西"]').click();
  await buy();
  await page.locator('main button[data-speak="完成這一小段"]').click();

  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeFocused();
  await expect(page.locator('.chunk-end__finding')).toContainText('十元');
  await expect(page.locator('.chunk-end__choices a[data-speak="換一個"]')).toHaveAttribute('href', '/place/town');
  await expect(page.locator('.shop-item')).toHaveCount(0);
  const item = (await saved(page, 'play:shop')).item;
  await page.locator('main button[data-speak="再一小段"]').click();
  // the next thing to buy is ready, nothing paid yet
  await expect(page.locator('.shop-item')).toBeVisible();
  expect((await saved(page, 'play:shop')).item).toBe(item);
  await expect(page.locator('.coin--10, .coin--1').locator('visible=true')).toHaveCount(0);
  await expect(page.locator('main button[data-speak="換一樣東西"]')).toBeVisible();
});

test('one key: the end of a town piece is reached by scanning, and 再一小段 is chosen with Enter', async ({ page }) => {
  await townAt(page, { 'town:bus': { ...BUS_THINK, selected: '13', confirmed: '13', done: true }, 'town:bus:piece': { done: 2, ended: false } }, { scanMode: 'keys', shortPieces: true });
  await page.goto('/town/bus');
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  await page.locator('main button[data-speak="完成這一小段"]').waitFor(); // the place's own file has loaded
  const lit = () => page.evaluate(() => document.querySelector('[data-scan-current]')?.getAttribute('data-speak') ?? '');
  const scanTo = async (name: string) => {
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press(' ');
      if ((await lit()) === name) return;
    }
    throw new Error(`${name} never lit`);
  };
  await scanTo('完成這一小段');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeVisible();
  // every choice is a normal button the light visits, 再一小段 before the tools and the site header
  const seen: string[] = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press(' ');
    seen.push(await lit());
    if (seen.at(-1) === '再一小段') break;
  }
  expect(seen).toEqual(['休息一下', '動一動', '換一個', '再一小段']);
  await page.keyboard.press('Enter');
  await expect(page.locator('.town-bus')).toBeVisible();
  await expect(page.locator('.chunk-end')).toHaveCount(0);
});

test('with 一小段一小段學 off, a town place goes round after round as before', async ({ page }) => {
  await townAt(page, { 'town:bus': { ...BUS_THINK, selected: '13', confirmed: '13', done: true }, 'town:bus:piece': { done: 5, ended: true } }, { shortPieces: false });
  await page.goto('/town/bus');
  // a stop saved while it was on is not shown
  await expect(page.locator('.chunk-end')).toHaveCount(0);
  await expect(page.locator('main button[data-speak="完成這一小段"]')).toHaveCount(0);
  for (let i = 0; i < 3; i++) {
    await page.locator('main button[data-speak="下一班公車"]').click();
    await answerBus(page);
  }
  await expect(page.locator('main button[data-speak="下一班公車"]')).toBeVisible();
  await expect(page.locator('.chunk-end')).toHaveCount(0);
});
