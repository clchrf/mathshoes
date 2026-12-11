import { expect, test } from '@playwright/test';
import { fresh } from './helpers';
import { returning } from './world.helpers';

// The child's world (v2): home → a place → an activity → back; today's
// route; the daily cap. First visit (the walk with the frog) is in flow.spec.

test('home → choose a place (select, then 進去) → an activity door → back to the place → home', async ({ page }) => {
  await fresh(page);
  await returning(page);
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto('/');
  // returning child: 出發 goes to today's adventure
  await expect(page.getByRole('link', { name: '出發' })).toHaveAttribute('href', '/today');

  // first press only chooses the place (and shows its host's greeting)
  const warehouse = page.locator('.home-map__spot[data-place="warehouse"]');
  await warehouse.click();
  await expect(warehouse).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.home-chosen')).toContainText('熊熊倉庫');
  await page.locator('.home-chosen').getByRole('link', { name: '進去' }).click();
  await expect(page).toHaveURL(/\/place\/warehouse$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('熊熊倉庫');

  // an activity tile: first press chooses (reads its invitation), 進去 enters
  const tile = page.locator('.activity-tile__pick').first();
  await tile.click();
  await expect(tile).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.activity-tile').getByRole('link', { name: '進去' }).first().click();
  await expect(page).not.toHaveURL(/\/place\//);
  await expect(page.locator('h1').first()).toBeAttached();

  // the way back names the place
  await page.getByRole('link', { name: '回到熊熊倉庫' }).first().click();
  await expect(page).toHaveURL(/\/place\/warehouse$/);
  await page.locator('.kid-bar').getByRole('link', { name: '首頁' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('home: the places can be chosen and entered with the keyboard alone', async ({ page }) => {
  await fresh(page);
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto('/');
  const night = page.locator('.home-map__spot[data-place="night"]');
  await night.focus();
  await page.keyboard.press('Enter');
  await expect(night).toHaveAttribute('aria-pressed', 'true');
  // the same place again enters it
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/place\/night$/);
});

test('phones: the places are a list of badges, and the shop is there too', async ({ page }) => {
  await fresh(page);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  await expect(page.locator('.home-map')).toBeHidden();
  const items = page.locator('.home-places__pick');
  await expect(items).toHaveCount(6);
  await page.locator('.home-places__pick[data-place="shop"]').click();
  await page.locator('.home-places__go').getByRole('link', { name: '進去' }).click();
  await expect(page).toHaveURL(/\/place\/shop$/);
});

test('every place opens, has a host line, and at least one door', async ({ page }) => {
  await fresh(page);
  for (const id of ['path', 'night', 'warehouse', 'garden', 'town', 'shop']) {
    await page.goto(`/place/${id}`);
    await expect(page.locator('main .host-line__text').first()).toBeVisible();
    expect(await page.locator('.activity-tile').count(), id).toBeGreaterThan(0);
    // never more than six at first; the rest wait behind 更多
    expect(await page.locator('.activity-tile').count(), id).toBeLessThanOrEqual(6);
  }
});

test('today: four stops, the frog on the first; 出發 opens the activity and coming back ticks the stop', async ({ page }) => {
  await fresh(page);
  await returning(page);
  await page.goto('/today');
  await expect(page.getByRole('heading', { level: 1, name: '今天的冒險' })).toBeVisible();
  const stones = page.locator('.today-stone__btn');
  await expect(stones).toHaveCount(4);
  await expect(stones.first()).toHaveAccessibleName(/^第1站：\s*先暖身.*小青蛙在這裡/);
  // no score, timer or ranking anywhere on the route
  await expect(page.locator('main')).not.toContainText('分數');

  const go = page.locator('.today-card').getByRole('link', { name: '出發' });
  const href = await go.getAttribute('href');
  expect(href).toContain('from=today');
  // log the warm-up as played (as the activity itself would), then come back
  const plan = await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:journey') ?? 'null'));
  const warm = plan?.plan?.stops?.[0]?.activityIds?.[0] as string | undefined;
  expect(warm).toBeTruthy();
  await page.evaluate((id) => {
    const p = JSON.parse(localStorage.getItem('mathshoes:v1:progress') ?? '{}');
    p.activityLog = { ...(p.activityLog ?? {}), [id!]: { pieces: 1, lastAt: Date.now() } };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify(p));
  }, warm);
  await page.reload();
  await expect(stones.first()).toHaveAccessibleName(/完成了/);
  await expect(stones.nth(1)).toHaveAccessibleName(/小青蛙在這裡/);
});

test('today: at the daily cap the frog says 今天先到這裡，明天見; a grown-up can let the child go on', async ({ page }) => {
  await fresh(page);
  await returning(page);
  await page.addInitScript(() => {
    const d = new Date();
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    localStorage.setItem('mathshoes:v1:play-timer', JSON.stringify({ day, activeMs: 16 * 60_000, lastTick: Date.now() }));
  });
  await page.goto('/today');
  await expect(page.locator('main')).toContainText('今天先到這裡，明天見');
  await expect(page.locator('main')).not.toContainText('倒數');
  await page.getByRole('button', { name: '大人：再玩一下' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '今天的冒險' })).toBeVisible();
});

test('old addresses still work: they move to the world or to the grown-ups area', async ({ page }) => {
  await fresh(page);
  const moves: Array<[string, RegExp]> = [
    ['/settings', /\/grownups\/settings$/],
    ['/tools', /\/grownups\/tools$/],
    ['/tools/hands', /\/grownups\/tools\/hands$/],
    ['/print', /\/grownups\/print$/],
    ['/print/abc', /\/grownups\/print\/abc$/],
    ['/map', /\/grownups\/learning$/],
    ['/about', /\/grownups\/about$/],
    ['/learn', /\/$/],
    ['/lab', /\/$/],
    ['/play', /\/$/],
    ['/town', /\/place\/town$/],
  ];
  for (const [from, to] of moves) {
    await page.goto(from);
    await expect(page, from).toHaveURL(to);
  }
});
