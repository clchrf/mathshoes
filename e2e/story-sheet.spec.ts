import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { btn, fresh } from './helpers';

// 故事題學習單 (家長角落 › 列印): 小鎮故事題 on paper. The set comes from a
// seed (the preview is what prints; a reload shows the same set); 換一批
// takes the next one. A4, black lines, each problem whole on one page, and a
// last page 給大人：答案 that can be turned off.

const SHEET = '/grownups/print/story-problems';
const KEY = 'mathshoes:v1:print:story';

/** Fresh storage, the adult check already passed, and optionally the sheet's saved choices. */
async function asGrownup(page: Page, choices?: Record<string, unknown>, settings?: Record<string, unknown>) {
  await fresh(page, settings);
  await page.addInitScript(
    ([key, c]) => {
      sessionStorage.setItem('mathshoes:v1:grownups-ok', '1');
      if (c && !sessionStorage.getItem('e2e-choices')) {
        sessionStorage.setItem('e2e-choices', '1');
        localStorage.setItem(key as string, JSON.stringify(c));
      }
    },
    [KEY, choices ?? null] as const,
  );
}

/** The problem pages (not the answers). */
const problemPages = (page: Page) => page.locator('section.ss:not(.ss-key)');
const answers = (page: Page) => page.locator('section.ss-key');
/** Each problem's story and question as plain text (the zhuyin layout is aria-hidden; this is the sr-only original). */
const stories = (page: Page) =>
  page.locator('.ss-item').evaluateAll((els) => els.map((el) => [...el.querySelectorAll('.ss-story .sr-only')].map((s) => s.textContent).join('')));
const numbersIn = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
const option = (page: Page, text: string) => page.locator(`label.segmented__option[data-speak="${text}"]`);

/** The number of pages in a PDF made by Chromium. */
const pdfPages = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

/** The text of each page of a PDF (pdf.js, as the site's 一題一頁 uses it). */
async function pdfText(pdf: Buffer): Promise<string[]> {
  const { getDocument, VerbosityLevel } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({ data: new Uint8Array(pdf), disableFontFace: true, useSystemFonts: false, verbosity: VerbosityLevel.ERRORS });
  const doc = await task.promise;
  const out: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    out.push(content.items.map((it) => ('str' in it ? it.str : '')).join(' '));
  }
  await task.destroy();
  return out;
}

/** Every number of `want` is in `have` (as many times as wanted). */
function containsAll(have: number[], want: number[]) {
  const left = [...have];
  return want.every((n) => {
    const i = left.indexOf(n);
    if (i < 0) return false;
    left.splice(i, 1);
    return true;
  });
}

/** Papers whose content is taller than the paper (cut off or spilling onto a second page). */
const overfull = (page: Page) =>
  page.locator('.print-sheet').evaluateAll((els) => els.map((el, i) => ({ i, over: el.scrollHeight - el.clientHeight })).filter((x) => x.over > 1));

test('故事題學習單: choose it from 列印, change the options, 換一批, and a reload keeps the set', async ({ page }) => {
  await asGrownup(page);
  await page.goto('/grownups/print');
  await page.locator('a.gu-card[href$="/grownups/print/story-problems"]').click();
  await expect(page).toHaveURL(/\/grownups\/print\/story-problems$/);
  await expect(page.getByRole('heading', { level: 1, name: '故事題學習單' })).toBeVisible();

  // by default: 4 problems on one page, empty bar frames (names only, no numbers), the answers page
  await expect(page.locator('.ss-item')).toHaveCount(4);
  await expect(problemPages(page)).toHaveCount(1);
  await expect(problemPages(page).locator('.ss-bars--frame')).toHaveCount(4);
  await expect(problemPages(page).locator('.ss-seg__num')).toHaveCount(0);
  await expect(answers(page)).toHaveCount(1);
  // 名字 and 日期 lines, like the 直式學習單
  await expect(problemPages(page).locator('.ss-name .sr-only')).toHaveText(['名字', '日期']);

  // each problem: 算式 and 答 lines, 答 with the measure word of the question (幾個 → 個)
  for (const item of await page.locator('.ss-item').all()) {
    const question = await item.locator('.ss-ask .sr-only').textContent();
    const unit = question!.match(/幾(.)/)![1];
    await expect(item.locator('.ss-write')).toHaveCount(2);
    await expect(item.locator('.ss-write').nth(0).locator('.sr-only')).toHaveText(['算式：']);
    await expect(item.locator('.ss-write').nth(1).locator('.sr-only')).toHaveText(['答：', unit]);
  }

  // 換一批: another set, a new number on the sheet
  const first = await stories(page);
  await expect(page.locator('.ss-seed').first()).toHaveText('mathshoes #1');
  await btn(page, '換一批').click();
  await expect(page.locator('.ss-seed').first()).toHaveText('mathshoes #2');
  const second = await stories(page);
  expect(second).toHaveLength(4);
  expect(second).not.toEqual(first);

  // a reload shows the same set
  await page.reload();
  await expect(page.locator('.ss-item')).toHaveCount(4);
  expect(await stories(page)).toEqual(second);

  // 6 題: two pages of three
  await option(page, '6 題').click();
  await expect(page.locator('.ss-item')).toHaveCount(6);
  await expect(problemPages(page)).toHaveCount(2);
  await expect(problemPages(page).nth(1).locator('.ss-no')).toHaveText(['(4)', '(5)', '(6)']);

  // 全部混合: two-digit stories (every answer key equation has a number over 20)
  await option(page, '全部混合（100 以內，不用進位、退位）').click();
  const eqs = await answers(page).locator('.ss-key__eq').allTextContents();
  expect(eqs).toHaveLength(6);
  for (const eq of eqs) expect(Math.max(...numbersIn(eq))).toBeGreaterThan(20);

  // 印出長條圖: the known numbers and exactly one ? in each picture
  await option(page, '印出長條圖').click();
  const bars = problemPages(page).locator('.ss-bars--filled');
  await expect(bars).toHaveCount(6);
  for (const b of await bars.all()) {
    const written = await b.locator('.ss-seg__num').allTextContents();
    expect(written).toHaveLength(3);
    expect(written.filter((w) => w === '?')).toHaveLength(1);
  }
  // 不要長條圖: a space to draw in instead
  await option(page, '不要長條圖').click();
  await expect(problemPages(page).locator('.ss-bars')).toHaveCount(0);
  await expect(page.locator('.ss-draw')).toHaveCount(6);

  // the answers page can be turned off
  await page.locator('label.switch', { hasText: '附上答案頁' }).click();
  await expect(answers(page)).toHaveCount(0);

  // never a score, stars, a time or a count of right answers
  await expect(page.locator('main')).not.toContainText(/答對|分數|星星|分鐘|秒/);
});

test('故事題學習單 prints: the expected pages, the problems’ numbers and the answers', async ({ page }) => {
  await asGrownup(page, { level: 2, count: 4, bars: 'frame', answers: true, seed: 5 });
  await page.goto(SHEET);
  await expect(page.locator('.ss-item')).toHaveCount(4);
  const told = (await stories(page)).map(numbersIn);
  const solved = (await answers(page).locator('.ss-key__eq').allTextContents()).map(numbersIn);

  // 4 problems + answers: two A4 pages; the problems' numbers on the first, the answers on the last
  let pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true });
  expect(pdfPages(pdf)).toBe(2);
  let text = await pdfText(pdf);
  expect(text).toHaveLength(2);
  for (const nums of told) expect(containsAll(numbersIn(text[0]), nums), `${nums} on the sheet`).toBe(true);
  for (const nums of solved) expect(containsAll(numbersIn(text[1]), nums), `${nums} on the answers page`).toBe(true);
  expect(text[1].replace(/\s+/g, '')).toContain('給大人：答案');

  // 6 problems (3 + 3) + answers: three pages; without the answers: two
  await option(page, '6 題').click();
  await expect(page.locator('.ss-item')).toHaveCount(6);
  pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true });
  expect(pdfPages(pdf)).toBe(3);
  await page.locator('label.switch', { hasText: '附上答案頁' }).click();
  await expect(answers(page)).toHaveCount(0);
  pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true });
  expect(pdfPages(pdf)).toBe(2);
  text = await pdfText(pdf);
  const six = (await stories(page)).map(numbersIn);
  for (const [i, nums] of six.entries()) expect(containsAll(numbersIn(text[i < 3 ? 0 : 1]), nums), `${nums} on page ${i < 3 ? 1 : 2}`).toBe(true);

  // print media: only the paper; the options, the corner's bar and the site header are hidden
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.print-page > .no-print')).toBeHidden();
  await expect(page.locator('.gu-bar')).toBeHidden();
  await expect(page.locator('.ss-item').first()).toBeVisible();
  expect(await page.locator('.ss-item').first().evaluate((el) => getComputedStyle(el).breakInside)).toBe('avoid');
  expect(await overfull(page)).toEqual([]);
});

test('故事題學習單: every rung’s sets fit their pages (the longest stories too)', async ({ page }) => {
  await page.setViewportSize({ width: 794, height: 1123 });
  await asGrownup(page);
  await page.goto(SHEET);
  // seed 329 (rung 2) and 14 (rung 3) hold the longest stories the engine writes
  for (const [level, seed] of [
    [0, 75],
    [1, 166],
    [2, 329],
    [3, 14],
  ]) {
    await page.evaluate(([key, c]) => localStorage.setItem(key, JSON.stringify(c)), [KEY, { level, count: 4, bars: 'filled', answers: true, seed }] as const);
    await page.reload();
    for (let k = 0; k < 4; k++) {
      await expect(page.locator('.ss-seed').first()).toHaveText(`mathshoes #${seed + k}`);
      await page.emulateMedia({ media: 'print' });
      expect(await overfull(page), `rung ${level} #${seed + k}`).toEqual([]);
      await page.emulateMedia({ media: 'screen' });
      await btn(page, '換一批').click();
    }
  }
});

test('故事題學習單: with very large zhuyin the papers grow and the problems go on to the next page whole', async ({ page }) => {
  await asGrownup(page, { level: 2, count: 4, bars: 'frame', answers: false, seed: 329 }, { zhuyinScale: 0.8 });
  await page.goto(SHEET);
  await expect(page.locator('.ss-item')).toHaveCount(4);
  // nothing is cut off: the paper is as tall as what is in it
  expect(await page.locator('.print-sheet').evaluateAll((els) => els.every((el) => el.scrollHeight <= el.clientHeight + 1))).toBe(true);
  const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true });
  expect(pdfPages(pdf)).toBeGreaterThan(1);
  const text = await pdfText(pdf);
  const all = numbersIn(text.join(' '));
  for (const nums of (await stories(page)).map(numbersIn)) expect(containsAll(all, nums)).toBe(true);
});

test('故事題學習單: one key reaches 換一批 past the options in one stop', async ({ page }) => {
  await asGrownup(page, undefined, { scanMode: 'keys' });
  await page.goto(SHEET);
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  // the corner is its own chunk: wait until the sheet is there before the first press
  await expect(page.locator('.ss-item')).toHaveCount(4);
  const lit: string[] = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press(' ');
    lit.push(
      await page.evaluate(() => {
        const el = document.querySelector('[data-scan-current]');
        return el?.getAttribute('data-scan-block') ?? el?.getAttribute('data-speak') ?? '';
      }),
    );
    if (lit.at(-1) === '換一批') break;
  }
  // the four groups of options are one stop, not eleven
  expect(lit).toEqual(['回到列印', '選題目', '換一批']);
  await page.keyboard.press('Enter');
  await expect(page.locator('.ss-seed').first()).toHaveText('mathshoes #2');
});

test('故事題學習單: keyboard only', async ({ page }) => {
  await asGrownup(page);
  await page.goto(SHEET);
  // a radio group moves with the arrow keys
  await page.locator('input[type="radio"][value="4"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('input[type="radio"][value="6"]')).toBeChecked();
  await expect(page.locator('.ss-item')).toHaveCount(6);
  await btn(page, '換一批').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.ss-seed').first()).toHaveText('mathshoes #2');
  await page.getByRole('switch', { name: /附上答案頁/ }).focus();
  await page.keyboard.press(' ');
  await expect(answers(page)).toHaveCount(0);
});

test('故事題學習單 axe, 48px targets and no sideways scroll', async ({ page }) => {
  await asGrownup(page, { level: 1, count: 6, bars: 'filled', answers: true, seed: 3 });
  await page.goto(SHEET);
  await page.locator('h1').first().waitFor();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(sw, `at ${width}px`).toBeLessThanOrEqual(width);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('main button, main a.btn, header button, main label.segmented__option, main label.switch')]
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => ({ el: (el.getAttribute('data-speak') ?? el.textContent ?? '').slice(0, 16), r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 47.5 || r.height < 47.5)
        .map(({ el, r }) => `${el} ${Math.round(r.width)}x${Math.round(r.height)}`),
    );
    expect(small, `at ${width}px`).toEqual([]);
  }
});
