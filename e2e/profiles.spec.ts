import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { btn, fresh } from './helpers';

// Several children on one device (each is a small animal, never a name) and
// 大人示範, which records nothing at all.

const LIST = 'mathshoes:v1:device:children';
const FOX = 'k3x9ab';

/** A device where two children already play: the rabbit (the first child, old keys) and the fox. */
function twoChildren(page: Page, settings?: { first?: object; fox?: object }) {
  return page.addInitScript(
    ([list, fox, s]) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem(list, JSON.stringify({ v: 1, children: [{ id: 'first', animal: 'rabbit' }, { id: fox, animal: 'fox' }] }));
      if (s?.first) localStorage.setItem('mathshoes:v1:settings', JSON.stringify(s.first));
      if (s?.fox) localStorage.setItem(`mathshoes:v1:c:${fox}:settings`, JSON.stringify(s.fox));
    },
    [LIST, FOX, settings ?? null] as const,
  );
}

/** Everything in localStorage, exactly. */
const localSnapshot = (page: Page) =>
  page.evaluate(() => JSON.stringify(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).sort().map((k) => [k, localStorage.getItem(k)])));

const readJSON = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key);

const whoPlays = (page: Page) => page.locator('main.who-plays');
const pickAnimal = (page: Page, animal: string) => page.locator(`button.who-plays__pick[data-child="${animal}"]`);

/** Play a little: one number card in 湊十, then 我做完了 (records that make-ten was done). */
async function playALittle(page: Page) {
  await page.goto('/play/maketen');
  await page.locator('main .num-cards button').first().click();
  await btn(page, '我做完了').click();
  await expect(page).toHaveURL(/\/place\/warehouse$/);
}

async function passGate(page: Page) {
  const words = (await page.locator('[data-gate-words]').innerText()).split('、');
  const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  for (const w of words) await page.keyboard.press(String(DIGITS.indexOf(w.trim())));
}

async function noSideScroll(page: Page) {
  const { sw, w } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
  expect(sw).toBeLessThanOrEqual(w);
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test('one child: no question, no switch, the same keys as always', async ({ page }) => {
  await fresh(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: '池塘冒險' })).toBeAttached();
  await expect(whoPlays(page)).toHaveCount(0);
  await expect(page.locator('.child-switch')).toHaveCount(0);
  await playALittle(page);
  const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mathshoes:')));
  expect(keys.filter((k) => k.includes(':c:') || k.includes(':device:'))).toEqual([]);
  expect((await readJSON(page, 'mathshoes:v1:progress')).activityLog).toHaveProperty('make-ten-cards');
});

test('a grown-up adds a second child behind 大人確認; a new tab then asks 誰要玩？', async ({ page, context }) => {
  await fresh(page);
  await playALittle(page);
  await page.goto('/grownups/children');
  await expect(page.getByRole('heading', { level: 1, name: /大人確認/ })).toBeVisible();
  await passGate(page);
  await expect(page.getByRole('heading', { level: 1, name: '幾個孩子一起用' })).toBeVisible();
  // nothing to type: no name, no age
  await btn(page, '加一個孩子').click();
  await expect(page.locator('main input:not([type="radio"]), main textarea')).toHaveCount(0);
  await expect(btn(page, '加進來')).toBeDisabled();
  const lists = page.locator('main fieldset.animal-radios');
  await lists.nth(0).locator('label[data-animal="rabbit"]').click();
  // two children never share an animal
  await expect(lists.nth(1).locator('label[data-animal="rabbit"]')).toHaveCount(0);
  await lists.nth(1).locator('label[data-animal="fox"]').click();
  await btn(page, '加進來').click();
  await expect(page.locator('main [role="status"]')).toContainText('加好了');
  const list = await readJSON(page, LIST);
  expect(list.children.map((c: { animal: string }) => c.animal)).toEqual(['rabbit', 'fox']);
  for (const c of list.children) expect(Object.keys(c).sort()).toEqual(['animal', 'id']);
  // the first child's records stayed where they were
  expect((await readJSON(page, 'mathshoes:v1:progress')).activityLog).toHaveProperty('make-ten-cards');

  // this tab keeps playing as the child already here
  await page.goto('/');
  await expect(whoPlays(page)).toHaveCount(0);
  await expect(page.locator('.child-switch')).toHaveAttribute('data-speak', '現在是小兔子。換人玩');

  // a new tab (or tomorrow) asks who is playing, on any address
  const other = await context.newPage();
  await other.goto('/play/maketen');
  await expect(whoPlays(other)).toBeVisible();
  await expect(other.getByRole('heading', { level: 1, name: '誰要玩？' })).toBeAttached();
  await expect(other.locator('button.who-plays__pick')).toHaveCount(2);
  await pickAnimal(other, 'fox').click();
  await expect(other.locator('main .num-cards button').first()).toBeVisible();
  await other.close();
});

test('records are separate: what one child did is not the other’s', async ({ page }) => {
  await twoChildren(page);
  await page.goto('/');
  await expect(whoPlays(page)).toBeVisible();
  await pickAnimal(page, 'rabbit').click();
  await expect(page.getByRole('heading', { level: 1, name: '池塘冒險' })).toBeAttached();
  await playALittle(page);
  expect((await readJSON(page, 'mathshoes:v1:progress')).activityLog).toHaveProperty('make-ten-cards');

  // the rabbit hands the tablet to the fox (no grown-up needed)
  await page.locator('.child-switch').click();
  const dialog = page.locator('dialog.who-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('button[aria-current="true"]')).toHaveAttribute('data-child', 'rabbit');
  await dialog.locator('button[data-child="fox"]').click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.child-switch')).toHaveAttribute('data-speak', '現在是小狐狸。換人玩');
  // the fox starts fresh: 我做完了 is offered only after doing something here
  await page.goto('/play/maketen');
  await expect(btn(page, '我做完了')).toBeHidden();
  const fox = await readJSON(page, `mathshoes:v1:c:${FOX}:progress`);
  expect(fox?.activityLog ?? {}).toEqual({});
  // and the rabbit's records are untouched
  expect((await readJSON(page, 'mathshoes:v1:progress')).activityLog).toHaveProperty('make-ten-cards');

  // a reload keeps the fox in this tab
  await page.reload();
  await expect(page.locator('.child-switch')).toHaveAttribute('data-speak', '現在是小狐狸。換人玩');
});

test('each child keeps their own settings', async ({ page }) => {
  await twoChildren(page, { first: { largeButtons: true } });
  await page.goto('/');
  // 誰要玩？ uses every help any child uses
  await expect(page.locator('html')).toHaveAttribute('data-large-buttons', 'true');
  await pickAnimal(page, 'fox').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-large-buttons', 'true');
  await page.locator('.child-switch').click();
  await page.locator('dialog.who-dialog button[data-child="rabbit"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-large-buttons', 'true');
});

test('大人示範 records nothing: localStorage is byte-for-byte the same after playing', async ({ page }) => {
  await fresh(page, { largeButtons: true });
  await playALittle(page);
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
  await page.goto('/grownups/children');
  await expect(page.getByRole('heading', { level: 1, name: '幾個孩子一起用' })).toBeVisible();
  const before = await localSnapshot(page);

  await btn(page, '開始大人示範').click();
  await expect(page).toHaveURL(/\/$/);
  const note = page.locator('.demo-note');
  await expect(note).toBeVisible();
  await expect(note).toContainText('大人示範中，不會記錄');
  // like a brand-new child: default settings
  await expect(page.locator('html')).not.toHaveAttribute('data-large-buttons', 'true');

  // play, walk with the frog, change a setting
  await playALittle(page);
  await expect(note).toBeVisible();
  await page.goto('/explore');
  await btn(page, '出發').click();
  await page.getByRole('link', { name: '先休息一下' }).click();
  await page.goto('/settings');
  await page.getByRole('switch', { name: '更大的按鈕' }).check({ force: true });
  await expect(page.locator('html')).toHaveAttribute('data-large-buttons', 'true');
  // 清除學習紀錄 is not offered while demonstrating
  await expect(page.locator('main button[data-speak="請大人確認"]')).toHaveCount(0);
  expect(await localSnapshot(page)).toBe(before);

  // a reload keeps demonstrating, from fresh
  await page.reload();
  await expect(note).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-large-buttons', 'true');
  expect(await localSnapshot(page)).toBe(before);

  // ending it returns to the child, with their records and settings
  await note.locator('button[data-speak="結束示範"]').click();
  await expect(note).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-large-buttons', 'true');
  expect((await readJSON(page, 'mathshoes:v1:progress')).activityLog).toHaveProperty('make-ten-cards');
});

test('removing a child asks first, says what goes, and removes only that child', async ({ page }) => {
  await twoChildren(page);
  await page.addInitScript((fox) => {
    if (sessionStorage.getItem('e2e-seeded')) return;
    sessionStorage.setItem('e2e-seeded', '1');
    sessionStorage.setItem('mathshoes:v1:grownups-ok', '1');
    sessionStorage.setItem('mathshoes:v1:child', 'first');
    localStorage.setItem(`mathshoes:v1:c:${fox}:progress`, JSON.stringify({ version: 1, skills: {}, lessons: {}, assessment: null, recent: [], games: {}, activityLog: {} }));
    localStorage.setItem(`mathshoes:v1:c:${fox}:settings`, '{}');
  }, FOX);
  await page.goto('/grownups/children');
  await btn(page, '刪除小狐狸的紀錄').click();
  const ask = page.locator('main [role="alert"]');
  await expect(ask).toContainText('不能復原');
  await btn(page, '確定刪除').click();
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':c:')));
  expect(left).toEqual([]);
  expect((await readJSON(page, LIST)).children.map((c: { animal: string }) => c.animal)).toEqual(['rabbit']);
  // back to one child: no question, no switch
  await page.goto('/');
  await expect(page.locator('.child-switch')).toHaveCount(0);
});

test('keyboard only: choose with Tab and Enter, switch with the animal button, Escape keeps the child', async ({ page }) => {
  await twoChildren(page);
  await page.goto('/');
  await expect(whoPlays(page)).toBeVisible();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement?.getAttribute('data-child') === 'rabbit')) break;
  }
  await expect(pickAnimal(page, 'rabbit')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(pickAnimal(page, 'fox')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: '池塘冒險' })).toBeAttached();

  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement?.classList.contains('child-switch'))) break;
  }
  await expect(page.locator('.child-switch')).toBeFocused();
  await page.keyboard.press('Enter');
  const dialog = page.locator('dialog.who-dialog');
  await expect(dialog).toBeVisible();
  // focus is inside the dialog
  expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('.child-switch')).toHaveAttribute('data-speak', '現在是小狐狸。換人玩');
});

test('one key scanning reaches the animals first', async ({ page }) => {
  await twoChildren(page, { fox: { scanMode: 'keys' } });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  await page.keyboard.press(' ');
  await expect(page.locator('[data-scan-current]')).toHaveAttribute('data-child', 'rabbit');
  await page.keyboard.press(' ');
  await expect(page.locator('[data-scan-current]')).toHaveAttribute('data-child', 'fox');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: '池塘冒險' })).toBeAttached();
  await expect(page.locator('.child-switch')).toHaveAttribute('data-speak', '現在是小狐狸。換人玩');
});

for (const width of [320, 390]) {
  test(`fits at ${width}px, also with 150% text and big buttons; no axe findings`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await twoChildren(page, { first: { textScale: 1.5, largeButtons: true } });
    await page.goto('/');
    await expect(whoPlays(page)).toBeVisible();
    await noSideScroll(page);
    for (const b of await page.locator('button.who-plays__pick').all()) {
      const box = (await b.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(64);
      expect(box.width).toBeGreaterThanOrEqual(64);
    }
    await axe(page);
    await pickAnimal(page, 'rabbit').click();
    await page.goto('/play/maketen');
    await expect(page.locator('.child-switch')).toBeVisible();
    await noSideScroll(page);
    const sw = (await page.locator('.child-switch').boundingBox())!;
    expect(sw.height).toBeGreaterThanOrEqual(64);
    await page.locator('.child-switch').click();
    await expect(page.locator('dialog.who-dialog')).toBeVisible();
    await noSideScroll(page);
    await axe(page);
  });
}

test('the grown-ups page and the demo note pass axe', async ({ page }) => {
  await fresh(page);
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
  await page.goto('/grownups/children');
  await btn(page, '加一個孩子').click();
  await axe(page);
  await btn(page, '取消').click();
  await btn(page, '開始大人示範').click();
  await expect(page.locator('.demo-note')).toBeVisible();
  await axe(page);
});

test('a records file carries every child to a new device; 大人示範 can neither save nor load one', async ({ page }) => {
  await twoChildren(page);
  await page.addInitScript((fox) => {
    if (sessionStorage.getItem('e2e-seeded')) return;
    sessionStorage.setItem('e2e-seeded', '1');
    sessionStorage.setItem('mathshoes:v1:grownups-ok', '1');
    sessionStorage.setItem('mathshoes:v1:child', fox);
  }, FOX);
  // the fox plays a little
  await playALittle(page);
  expect((await readJSON(page, `mathshoes:v1:c:${FOX}:progress`)).activityLog).toHaveProperty('make-ten-cards');

  await page.goto('/grownups/backup');
  await expect(page.locator('.whose-records')).toContainText('這裡看到的是小狐狸的紀錄和設定');
  const [download] = await Promise.all([page.waitForEvent('download'), btn(page, '下載紀錄檔').click()]);
  const path = `${test.info().outputDir}/records.json`;
  await download.saveAs(path);
  const saved = JSON.parse(await readFile(path, 'utf8'));
  expect(Object.keys(saved.data)).toEqual(expect.arrayContaining([`c:${FOX}:progress`, 'device:children']));
  expect(Object.keys(saved.data)).not.toContain('child');

  // a new device: nothing saved, nobody chosen
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.removeItem('mathshoes:v1:child');
  });
  await page.reload();
  await expect(page.locator('.child-switch')).toHaveCount(0);
  const chooser = page.waitForEvent('filechooser');
  await btn(page, '從檔案載入').click();
  await (await chooser).setFiles(path);
  await btn(page, '換成這個檔案的紀錄').click();
  // both children are back: the site asks who is playing, then goes on to the page
  await expect(whoPlays(page)).toBeVisible();
  await pickAnimal(page, 'fox').click();
  await expect(page.locator('main .backup__note--ok', { hasText: '紀錄已經載入了' })).toBeVisible();
  expect((await readJSON(page, LIST)).children.map((c: { animal: string }) => c.animal)).toEqual(['rabbit', 'fox']);
  expect((await readJSON(page, `mathshoes:v1:c:${FOX}:progress`)).activityLog).toHaveProperty('make-ten-cards');

  // 大人示範: nothing to save, and no file may land over a child
  await page.goto('/grownups/children');
  await btn(page, '開始大人示範').click();
  await expect(page.locator('.demo-note')).toBeVisible();
  await page.goto('/grownups/backup');
  await expect(page.locator('.whose-records')).toContainText('大人示範中');
  await expect(btn(page, '下載紀錄檔')).toHaveCount(0);
  await expect(btn(page, '從檔案載入')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('不能下載紀錄檔');
  await axe(page);
  await btn(page, '結束示範').click();
  await expect(btn(page, '下載紀錄檔')).toBeVisible();
});
