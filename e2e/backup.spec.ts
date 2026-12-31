import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { btn, fresh } from './helpers';

// 紀錄備份和搬家 (/grownups/backup): download this device's records as a file,
// clear the browser, load the file back. A broken file changes nothing.
// Simulated input only (Chromium); not tried with real users or devices.

const P = 'mathshoes:v1:';
const SHOTS = '/tmp/claude-0/s/785985889647/scratchpad/b14/backup';
const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** Fresh storage, the adult check already passed in this session. */
async function asGrownup(page: Page) {
  await fresh(page);
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
}

/** This site's saved records (parsed), without this device's own keys (the break timer). */
const records = (page: Page) =>
  page.evaluate((P) => {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(localStorage).sort()) if (k.startsWith(P) && k !== P + 'play-timer') out[k] = JSON.parse(localStorage.getItem(k)!);
    return out;
  }, P);

const progress = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress') ?? 'null') as { skills: Record<string, unknown>; games: Record<string, unknown> } | null);

/** 同一個數: answer one task right, the way a child would (click the answer, then 確定). */
async function playALittle(page: Page) {
  await page.goto('/go/number-match');
  await page.locator('.nm').waitFor();
  let n: number | undefined;
  await expect
    .poll(async () => {
      n = await page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress') ?? '{}').games?.['number-match']?.state?.task?.n);
      return typeof n;
    })
    .toBe('number');
  await page.locator(`main label.choice:has(input[value="${n}"])`).click();
  await btn(page, '確定').click();
  await expect(page.locator('main .game-shell__stage button.btn--primary:not([disabled]):not([data-speak="確定"])')).toBeVisible();
  await expect.poll(async () => Object.keys((await progress(page))?.skills ?? {}).length).toBeGreaterThan(0);
}

/** 從檔案載入, then pick `file` in the file dialog. */
async function loadFile(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  const chooser = page.waitForEvent('filechooser');
  await btn(page, '從檔案載入').click();
  await (await chooser).setFiles(file);
}

const axe = async (page: Page) => {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return results.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`);
};

test('the adult check comes first', async ({ page }) => {
  await fresh(page);
  await page.goto('/grownups/backup');
  await expect(page.getByRole('heading', { level: 1, name: '大人確認' })).toBeVisible();
  await expect(btn(page, '下載紀錄檔')).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  const words = (await page.locator('[data-gate-words]').innerText()).split('、');
  for (const w of words) await page.keyboard.press(String(DIGITS.indexOf(w.trim())));
  await expect(page.getByRole('heading', { level: 1, name: '紀錄備份和搬家' })).toBeVisible();
  // the corner's hub and nav lead here
  await page.goto('/grownups');
  await page.locator('a.gu-card[href="/grownups/backup"]').click();
  await expect(page.getByRole('heading', { level: 1, name: '紀錄備份和搬家' })).toBeVisible();
});

test('play a little, download the records, clear the browser, load the file: the records are back', async ({ page }) => {
  await asGrownup(page);
  await playALittle(page);
  await page.goto('/grownups/backup');
  await expect(page.getByRole('heading', { level: 1, name: '紀錄備份和搬家' })).toBeVisible();
  const before = await records(page);
  expect(Object.keys(before)).toContain(P + 'progress');

  // download: one JSON file, an ASCII name with the date (see backupFileName)
  const [download] = await Promise.all([page.waitForEvent('download'), btn(page, '下載紀錄檔').click()]);
  expect(download.suggestedFilename()).toMatch(/^mathshoes-records-\d{4}-\d{2}-\d{2}\.json$/);
  const path = `${test.info().outputDir}/records.json`;
  await download.saveAs(path);
  const saved = JSON.parse(await readFile(path, 'utf8'));
  expect(saved).toMatchObject({ app: 'mathshoes', kind: 'records', version: 1 });
  expect(Date.parse(saved.exportedAt)).toBeGreaterThan(0);
  expect(Object.keys(saved.data)).toContain('progress');
  expect(Object.keys(saved.data)).not.toContain('play-timer');
  expect(Object.keys(saved.data.progress.skills).length).toBeGreaterThan(0);
  await expect(page.locator('.backup__note--ok')).toContainText(download.suggestedFilename());

  // a new device: nothing saved
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: '紀錄備份和搬家' })).toBeVisible();
  expect(Object.keys((await progress(page))?.skills ?? {})).toEqual([]);

  // load: what the file holds first, and nothing changes until 換成這個檔案的紀錄
  await loadFile(page, path);
  const title = page.getByRole('heading', { level: 3, name: '這個紀錄檔裡有' });
  await expect(title).toBeFocused();
  await expect(page.locator('.backup__summary')).toContainText('有紀錄的能力');
  await expect(page.locator('.backup__summary')).toContainText('學習設定');
  await expect(page.locator('.backup__warn')).toContainText('這台裝置上現在的學習紀錄會被換掉');
  expect(Object.keys((await progress(page))?.skills ?? {})).toEqual([]);
  await btn(page, '換成這個檔案的紀錄').click();

  // the page starts again with the records, and says so once
  const note = page.locator('.backup__note--ok', { hasText: '紀錄已經載入了' });
  await expect(note).toBeVisible();
  await expect(note).toBeFocused();
  expect(await records(page)).toEqual(before);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: '紀錄備份和搬家' })).toBeVisible();
  await expect(note).toHaveCount(0);
  // the game remembers the child
  expect(Object.keys((await progress(page))?.games ?? {})).toContain('number-match');
});

test('a broken, foreign or newer file gets a kind message and changes nothing', async ({ page }) => {
  await asGrownup(page);
  await page.addInitScript(() => {
    if (localStorage.getItem('mathshoes:v1:tool:beats')) return;
    localStorage.setItem('mathshoes:v1:tool:beats', JSON.stringify({ count: 4 }));
  });
  await page.goto('/grownups/backup');
  await expect(page.getByRole('heading', { level: 1, name: '紀錄備份和搬家' })).toBeVisible();
  const before = await records(page);
  const problem = page.locator('.backup__note--problem');

  await loadFile(page, { name: 'records.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"mathshoes","kind":"rec') });
  await expect(problem).toContainText('這個檔案打不開');
  await expect(problem).toContainText('這台裝置的紀錄沒有改變');
  await expect(page.locator('.backup__confirm')).toHaveCount(0);

  await loadFile(page, { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) });
  await expect(problem).toContainText('這個檔案打不開');

  await loadFile(page, { name: 'other.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'someone-else', data: {} })) });
  await expect(problem).toContainText('不是數鞋的紀錄檔');

  const newer = { app: 'mathshoes', kind: 'records', version: 2, exportedAt: new Date().toISOString(), data: { progress: {} } };
  await loadFile(page, { name: 'newer.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(newer)) });
  await expect(problem).toContainText('比較新版的數鞋');

  // a hostile file: markup in values is never shown, a __proto__ never reaches a prototype
  const hostile = `{"app":"mathshoes","kind":"records","version":1,"exportedAt":"<img src=x onerror=alert(1)>","data":{"__proto__":{"polluted":1},"tool:x<script>":1,"tool:beats":{"count":"<b>9</b>","__proto__":{"polluted":1}}}}`;
  await loadFile(page, { name: 'hostile.json', mimeType: 'application/json', buffer: Buffer.from(hostile) });
  await expect(page.locator('.backup__summary')).toContainText('存檔時間：檔案裡沒有寫。');
  await expect(page.locator('.backup__summary')).toContainText('另外有 2 項');
  await expect(page.locator('main img, main script, main b')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('<b>');
  await btn(page, '不要換').click();
  await expect(btn(page, '從檔案載入')).toBeFocused();
  expect(await page.evaluate(() => ({}) as Record<string, unknown>)).not.toHaveProperty('polluted');

  expect(await records(page)).toEqual(before);
  await page.screenshot({ path: `${SHOTS}/backup-cancelled-1280.png` });
});

test('keyboard only: download, open the file dialog, read the summary, say no', async ({ page }) => {
  // many steps, a download and a file dialog: on a busy machine this takes longer than one usual test
  test.slow();
  await asGrownup(page);
  await page.addInitScript(() => {
    if (localStorage.getItem('mathshoes:v1:tool:beats')) return;
    localStorage.setItem('mathshoes:v1:tool:beats', JSON.stringify({ count: 4 }));
  });
  await page.goto('/grownups/backup');
  await expect(page.getByRole('heading', { level: 1, name: '紀錄備份和搬家' })).toBeVisible();
  const before = await records(page);
  await btn(page, '下載紀錄檔').focus();
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  const path = `${test.info().outputDir}/records.json`;
  await download.saveAs(path);
  // the next Tab stop is 從檔案載入; Enter opens the file dialog
  // (listen first: Playwright needs a moment before it can catch the dialog)
  const chooser = page.waitForEvent('filechooser');
  await page.keyboard.press('Tab');
  await expect(btn(page, '從檔案載入')).toBeFocused();
  await page.keyboard.press('Enter');
  await (await chooser).setFiles(path);
  await expect(page.getByRole('heading', { level: 3, name: '這個紀錄檔裡有' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(btn(page, '不要換')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(btn(page, '換成這個檔案的紀錄')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('.backup__confirm')).toHaveCount(0);
  await expect(btn(page, '從檔案載入')).toBeFocused();
  expect(await records(page)).toEqual(before);
});

test('axe, 320px and 48px targets, in every state; screenshots', async ({ page }) => {
  test.setTimeout(90_000);
  await asGrownup(page);
  await page.addInitScript(() => {
    if (localStorage.getItem('mathshoes:v1:progress')) return;
    const at = Date.now() - 86_400_000;
    localStorage.setItem(
      'mathshoes:v1:progress',
      JSON.stringify({
        version: 1,
        skills: { A1: { independent: 2, supported: 1, incorrect: 0, skipped: 0, lastAt: at, indDays: [] } },
        lessons: { 'make-ten': { stepIndex: 2, completed: false, doneSteps: ['a'], widgetState: {}, hintLevels: {}, updatedAt: at } },
        assessment: null,
        recent: [],
        games: { 'number-match': { state: {}, updatedAt: at } },
        activityLog: { 'number-match': { pieces: 1, lastAt: at } },
      }),
    );
  });
  const smallOrWide = () =>
    page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth > innerWidth,
      small: [...document.querySelectorAll('main button, main a.btn')]
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => ({ n: el.getAttribute('data-speak'), r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 47.5 || r.height < 47.5)
        .map(({ n, r }) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`),
    }));

  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/grownups/backup');
    await expect(page.getByRole('heading', { level: 1, name: '紀錄備份和搬家' })).toBeVisible();
    expect(await smallOrWide(), `${width} start`).toEqual({ scroll: false, small: [] });
    if (width !== 320) {
      await page.screenshot({ path: `${SHOTS}/backup-${width}.png`, fullPage: true });
    }
    if (width === 1280) expect(await axe(page)).toEqual([]);

    const [download] = await Promise.all([page.waitForEvent('download'), btn(page, '下載紀錄檔').click()]);
    const path = `${test.info().outputDir}/records-${width}.json`;
    await download.saveAs(path);
    await loadFile(page, path);
    await expect(page.locator('.backup__confirm')).toBeVisible();
    expect(await smallOrWide(), `${width} summary`).toEqual({ scroll: false, small: [] });
    if (width !== 320) await page.locator('.backup__confirm').screenshot({ path: `${SHOTS}/backup-summary-${width}.png` });
    if (width === 390) await page.screenshot({ path: `${SHOTS}/backup-summary-page-${width}.png`, fullPage: true });
    if (width === 1280) expect(await axe(page)).toEqual([]);

    await loadFile(page, { name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{"app":') });
    await expect(page.locator('.backup__note--problem')).toBeVisible();
    expect(await smallOrWide(), `${width} problem`).toEqual({ scroll: false, small: [] });
    if (width !== 320) await page.locator('section', { has: page.locator('.backup__note--problem') }).screenshot({ path: `${SHOTS}/backup-broken-${width}.png` });
    if (width === 1280) expect(await axe(page)).toEqual([]);
  }

  // after loading: the calm note
  await page.setViewportSize({ width: 390, height: 900 });
  await loadFile(page, `${test.info().outputDir}/records-390.json`);
  await btn(page, '換成這個檔案的紀錄').click();
  await expect(page.locator('.backup__note--ok', { hasText: '紀錄已經載入了' })).toBeFocused();
  expect(await axe(page)).toEqual([]);
  await page.screenshot({ path: `${SHOTS}/backup-loaded-390.png` });
});

test('large buttons and 150% text at 320px: nothing spills or scrolls sideways', async ({ page }) => {
  await fresh(page, { largeButtons: true, textScale: 1.5 });
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/grownups/backup');
  await expect(page.getByRole('heading', { level: 1, name: '紀錄備份和搬家' })).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), btn(page, '下載紀錄檔').click()]);
  const path = `${test.info().outputDir}/records.json`;
  await download.saveAs(path);
  await loadFile(page, path);
  await expect(page.locator('.backup__confirm')).toBeVisible();
  const bad = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth > innerWidth,
    small: [...document.querySelectorAll('main button, main a.btn')]
      .filter((el) => (el as HTMLElement).offsetParent !== null)
      .map((el) => ({ n: el.getAttribute('data-speak'), r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width < 63.5 || r.height < 63.5)
      .map(({ n }) => n),
    spill: [...document.querySelectorAll<HTMLElement>('main .btn')].filter((el) => el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow === 'visible').map((el) => el.getAttribute('data-speak')),
  }));
  expect(bad).toEqual({ scroll: false, small: [], spill: [] });
  await page.screenshot({ path: `${SHOTS}/backup-summary-320-large.png`, fullPage: true });
});
