import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { btn, fresh } from './helpers';
import { ALL_PREFS, REALISTIC, fullRecord } from './summarySeed';

// 給老師、治療師看的一頁 (家長角落 › summary): the child's record on this
// device on one printable A4 page. No scores, no percentages; preferences
// only when the grown-up ticks the switch; nothing to print without records.

const PAGE = '/grownups/summary';

/** Fresh storage, the adult check passed, the given record, and window.print counted instead of opening a dialog. */
async function asGrownup(page: Page, progress: unknown = REALISTIC, settings?: Record<string, unknown>) {
  await fresh(page, settings);
  await page.addInitScript((p) => {
    sessionStorage.setItem('mathshoes:v1:grownups-ok', '1');
    if (p && !sessionStorage.getItem('e2e-progress')) {
      sessionStorage.setItem('e2e-progress', '1');
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify(p));
    }
    const w = window as unknown as { __printed: number };
    w.__printed = 0;
    window.print = () => {
      w.__printed += 1;
    };
  }, progress);
}

const sheet = (page: Page) => page.locator('.sum-sheet');
const sectionTitles = (page: Page) => sheet(page).locator('h3').allTextContents();
const prefSwitch = (page: Page) => page.locator('label.switch', { hasText: '列出使用的偏好' });

/** The number of pages in a PDF made by Chromium. */
const pdfPages = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

/**
 * In print, at the width of A4 inside its margins (186 mm), how far the
 * content reaches past its one sheet (0 = it fits, nothing is cut off).
 * Media goes back to null after, not 'screen': page.pdf() keeps an
 * emulated 'screen' and would print the screen layout.
 */
async function overflowInPrint(page: Page) {
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 703, height: 1000 });
  await page.emulateMedia({ media: 'print' });
  const over = await sheet(page).evaluate((el) => el.scrollHeight - el.clientHeight);
  await page.emulateMedia({ media: null });
  await page.setViewportSize(size);
  return over;
}

test('the page: reached from the grown-ups home and 孩子在學什麼, every section, preferences only when ticked', async ({ page }) => {
  await asGrownup(page);
  await page.goto('/grownups');
  await page.locator('main a.gu-card[href="/grownups/summary"]').click();
  await expect(page).toHaveURL(/\/grownups\/summary$/);
  await expect(page.getByRole('heading', { level: 1, name: '給老師、治療師看的一頁' })).toBeVisible();

  await expect(sheet(page)).toBeVisible();
  expect(await sectionTitles(page)).toEqual(['最近學會的', '正在練習的', '常用提示的地方', '玩過的活動', '老師、治療師的觀察']);
  await expect(sheet(page)).toContainText('紀錄期間：2026 年 11 月 2 日～12 月 20 日，有練習的日子：16 天');
  // newest first, with the day
  await expect(sheet(page).locator('[aria-labelledby="sum-mastered"] li').first()).toHaveText('五以內的組合12 月 10 日');
  await expect(sheet(page).locator('[aria-labelledby="sum-hints"]')).toContainText('這些地方常用提示，可以多陪一下。');
  await expect(sheet(page).locator('[aria-labelledby="sum-hints"]')).toContainText('十以內的組合');
  // activities by strand, with days; the trial one says so
  await expect(sheet(page).locator('.sum-group__title')).toHaveText(['A認識數量', 'B數量關係', 'C組成與拆解', 'D加減法概念', 'E十進位與位值', 'G規律與排序']);
  await expect(sheet(page).locator('.sum-acts li', { hasText: '走步道' })).toHaveText('走步道5 天');
  await expect(sheet(page).locator('.sum-acts li.is-trial')).toHaveText('千的倉庫（試用中）1 天');
  // blank lines to write the child's name and the date on (the site keeps no names)
  await expect(sheet(page).locator('.sum-fill__line')).toHaveText(['孩子', '日期']);
  await expect(sheet(page).locator('.sum-lines .sum-line')).toHaveCount(5);

  // never a score, a percentage, a rank or a comparison
  await expect(page.locator('main')).not.toContainText(/[%％]|\d+\s*[/／]\s*\d+|正確率|答對率|名次|排名第|分數：/);

  // preferences: off by default, listed after ticking, gone again after unticking
  await expect(page.getByRole('switch', { name: /列出使用的偏好/ })).not.toBeChecked();
  await expect(sheet(page)).not.toContainText('使用的偏好');
  await prefSwitch(page).click();
  await expect(sheet(page).locator('h3')).toHaveText(['最近學會的', '正在練習的', '常用提示的地方', '玩過的活動', '使用的偏好', '老師、治療師的觀察']);
  await expect(sheet(page).locator('.sum-prefs')).toHaveText('字旁邊有注音');
  await prefSwitch(page).click();
  await expect(sheet(page)).not.toContainText('使用的偏好');

  // and from 孩子在學什麼
  await page.goto('/grownups/learning');
  await page.locator('main a[href="/grownups/summary"]').click();
  await expect(page).toHaveURL(/\/grownups\/summary$/);
});

test('print: only the page, ONE sheet of A4, with and without preferences', async ({ page }) => {
  await asGrownup(page, REALISTIC, ALL_PREFS);
  await page.goto(PAGE);
  await expect(sheet(page)).toBeVisible();

  await btn(page, '列印這一頁').click();
  expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);

  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.gu-bar')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden();
  await expect(btn(page, '列印這一頁')).toBeHidden();
  await expect(sheet(page)).toBeVisible();
  await page.emulateMedia({ media: null });

  expect(await overflowInPrint(page)).toBeLessThanOrEqual(1);
  expect(pdfPages(await page.pdf({ format: 'A4', preferCSSPageSize: true }))).toBe(1);
  await prefSwitch(page).click();
  await expect(sheet(page).locator('.sum-prefs')).toHaveText(
    '字旁邊有注音、點一下就念出來、念得慢一點、字大一點、大按鈕、按鈕之間空大一點、用一兩個按鍵玩（選項一個一個亮起）、誤觸保護（很快按兩下只算一下）、畫面簡單一點、高對比、畫面不動（動畫關掉）、提示先看圖',
  );
  expect(await overflowInPrint(page)).toBeLessThanOrEqual(1);
  expect(pdfPages(await page.pdf({ format: 'A4', preferCSSPageSize: true }))).toBe(1);
});

test('print: every list at its limit, 還有○項 under each, and all preferences: still one sheet', async ({ page }) => {
  await asGrownup(page, fullRecord(), ALL_PREFS);
  await page.goto(PAGE);
  await prefSwitch(page).click();
  await expect(sheet(page).locator('[aria-labelledby="sum-mastered"] li')).toHaveCount(6);
  await expect(sheet(page).locator('.sum-soft', { hasText: /^還有 \d+ 項$/ })).toHaveCount(4);
  // twelve activities under every heading there is (A–I and 其他)
  await expect(sheet(page).locator('.sum-acts li')).toHaveCount(12);
  await expect(sheet(page).locator('.sum-group')).toHaveCount(10);
  expect(await overflowInPrint(page)).toBeLessThanOrEqual(1);
  expect(pdfPages(await page.pdf({ format: 'A4', preferCSSPageSize: true }))).toBe(1);
});

test('no records: says so kindly, and there is no page to print', async ({ page }) => {
  await asGrownup(page, null);
  await page.goto(PAGE);
  await expect(page.getByRole('heading', { level: 2, name: '還沒有紀錄' })).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
  await expect(btn(page, '列印這一頁')).toHaveCount(0);
  await expect(page.locator('main a[href="/grownups/together"]')).toBeVisible();
  // printed anyway (the browser's own menu): the note, never an empty sheet
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('heading', { level: 2, name: '還沒有紀錄' })).toBeVisible();
  await page.emulateMedia({ media: null });
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
});

test('axe: the page with records and with preferences listed', async ({ page }) => {
  await asGrownup(page, REALISTIC, ALL_PREFS);
  await page.goto(PAGE);
  await expect(sheet(page)).toBeVisible();
  await prefSwitch(page).click();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
});

test('keyboard only: the switch and 列印這一頁', async ({ page }) => {
  await asGrownup(page);
  await page.goto(PAGE);
  await expect(sheet(page)).toBeVisible();
  const sw = page.getByRole('switch', { name: /列出使用的偏好/ });
  // Tab from the page title to the switch (links in the nav and the intro come first)
  await page.getByRole('heading', { level: 1 }).click();
  for (let i = 0; i < 40 && !(await sw.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(sw).toBeFocused();
  await page.keyboard.press('Space');
  await expect(sw).toBeChecked();
  await expect(sheet(page)).toContainText('使用的偏好');
  await page.keyboard.press('Tab');
  await expect(btn(page, '列印這一頁')).toBeFocused();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);
});

test('320–1440px: no sideways scrolling, buttons at least 48×48, one column on a phone', async ({ page }) => {
  await asGrownup(page, fullRecord(), ALL_PREFS);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(PAGE);
    await expect(sheet(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('main button, main a.btn, header button')]
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => ({ el: (el.getAttribute('data-speak') ?? '').slice(0, 16), r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 47.5 || r.height < 47.5)
        .map(({ el, r }) => `${el} ${Math.round(r.width)}x${Math.round(r.height)}`),
    );
    expect(small, `${width}px`).toEqual([]);
    // the two lists side by side only where there is room
    const cols = await page.locator('.sum-pair').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(cols, `${width}px`).toBe(width < 768 ? 1 : 2);
  }
});
