import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';

type Task = { kind: 'skip' | 'derive' | 'step' | 'five' | 'nine' | 'mirror' | 'practice'; a: number; b: number; options: number[] };
type State = { level: number; done: number; task: Task | null; row: number | 'mix' | null };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['times-tables'].state as State);
const task = async (page: Page) => (await state(page)).task!;
/** The task on slot `i`, read only once the page shows it and has saved it (no race after 下一個). */
async function taskAt(page: Page, i: number) {
  await expect(page.locator(`main .tt[data-slot="${i}"][data-solved="false"]`)).toBeVisible();
  await expect.poll(async () => (await state(page)).done).toBe(i);
  return task(page);
}
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const SKILL = { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:times-tables'] };
const RUNG = [[], ['I9'], ['I9', 'I10'], ['I9', 'I10', 'I11']];

/**
 * Start with empty storage, plus the skills already answered right twice, so
 * the shell opens rung `rung`: 2、5、10 → 用會的算不會的 → 乘法表的規律 → 自己選一排.
 */
async function start(page: Page, rung: number, settings: Record<string, unknown> = {}) {
  await page.addInitScript(
    ([ids, set, skill]) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
      const skills = Object.fromEntries((ids as string[]).map((id) => [id, skill]));
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [] }));
    },
    [RUNG[rung], settings, SKILL] as const,
  );
  await stubSpeech(page);
  await page.goto('/go/times-tables');
  await page.locator('main .tt').waitFor();
}

/** Every name, speech text and visible text outside the options and the question. */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .tt')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, .tt__ask').forEach((e) => e.remove());
    const parts: string[] = [];
    // the table as a screen reader reads it: cell by cell, each cell's spans joined (3×9=27)
    root.querySelectorAll('td, th, caption').forEach((e) => parts.push(e.textContent ?? ''));
    root.querySelectorAll('td[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak') ?? ''));
    root.querySelectorAll('table').forEach((e) => e.remove());
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
/** The table's cells as the accessibility tree names them (a screen reader's view). */
const cellNames = (page: Page) => page.locator('main .tt table').getByRole('cell').evaluateAll((els) => els.map((e) => e.textContent ?? ''));
/**
 * Some text gives the answer away. Other facts (a table cell 3 × 9 = 27) are not
 * the answer, even when one of their numbers is the product; the mirror task's
 * clue b × a = p is shown on purpose (a × b = p must not show).
 */
function leaks(t: Task, parts: string[]): boolean {
  const p = t.a * t.b;
  const eq = /(\d+)\s*×\s*(\d+)\s*(?:=|是)\s*(\d+)/g;
  return parts.some((x) => {
    for (const [, f, k, v] of x.matchAll(eq)) if (Number(v) === p && !(t.kind === 'mirror' && Number(f) === t.b && Number(k) === t.a)) return true;
    const rest = x.replace(eq, ' ').replace(/\d+\s*×\s*\d+/g, ' ');
    return new RegExp(`(?<!\\d)${p}(?!\\d)`).test(rest);
  });
}

/** Choose with the keyboard: focus the first option, arrow to the value, then 確定 with Enter. */
async function answerByKeyboard(page: Page, value: string) {
  const radios = page.getByRole('radio');
  const values = await radios.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  await radios.first().focus();
  await page.keyboard.press('Space');
  for (let i = 0; i < values.indexOf(value); i++) await page.keyboard.press('ArrowRight');
  await expect(page.locator(`input[type=radio][value="${value}"]`)).toBeChecked();
  await btn(page, '確定').focus();
  await page.keyboard.press('Enter');
}

/** Each answer's label fits inside its button on one line. */
const fit = (page: Page) =>
  page.locator('.choice').evaluateAll((els) =>
    els.map((c) => {
      const label = c.querySelector('.choice__label') as HTMLElement;
      const cs = getComputedStyle(c);
      const r = c.getBoundingClientRect();
      return { fits: label.scrollWidth <= c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1, lines: Math.round(label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight || '24')) || 1, top: Math.round(r.top), left: Math.round(r.left), right: r.right, w: r.width, h: r.height };
    }),
  );

test('乘法花圃 2、5、10: a piece of four with the keyboard; nothing names the product before 確定; hint 3 writes the running totals but the last', async ({ page }) => {
  await start(page, 0, { speechMode: 'all' });
  for (let i = 0; i < 4; i++) {
    const t = await taskAt(page, i);
    expect(t.kind).toBe('skip');
    expect([2, 5, 10]).toContain(t.a);
    await expect(page.locator('.tt-bed [data-row]')).toHaveCount(t.b);
    await expect(page.locator('.tt-bed [data-flower]')).toHaveCount(t.a * t.b);
    expect(leaks(t, await exposed(page))).toBe(false);
    for (let h = 1; h <= 4; h++) {
      await btn(page, '提示').click();
      expect(leaks(t, await exposed(page)), `hint ${h}`).toBe(false);
    }
    const marks = await page.locator('.tt-bed [data-tag]').allTextContents();
    expect(marks).toEqual([...Array.from({ length: t.b - 1 }, (_, k) => String(t.a * (k + 1))), '?']);
    if (i === 0) {
      // tap the picture: it says what is there, never the product
      await page.locator('.tt-bed').click();
      await expect.poll(async () => (await spoken(page)).some((x) => x.includes('每排'))).toBe(true);
      expect((await spoken(page)).some((x) => x.includes('一共'))).toBe(false);
    }
    const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(values).toEqual([...values].sort((x, y) => x - y));
    expect(values).toContain(t.a + t.b);
    await answerByKeyboard(page, String(t.a * t.b));
    await expect(page.locator('.tt__found-line')).toBeVisible();
    await expect(btn(page, i === 3 ? '完成這一小段' : '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了：2、5、10 的乘法可以一排一排數');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
});

test('乘法花圃 用會的算不會的: the known fact is in the question; a wrong answer gets an observation; hint 3 boxes the known part; axe finds nothing', async ({ page }) => {
  await start(page, 1);
  const t = await task(page);
  expect(t.kind).toBe('derive');
  expect(t.a).toBe(6);
  await expect(page.locator('.tt__ask')).toContainText(`5 × ${t.b} = ${5 * t.b}`);
  const wrong = t.options.find((v) => v !== t.a * t.b)!;
  await answerByKeyboard(page, String(wrong));
  await expect(page.locator('.choice__mark')).toContainText('再想想');
  for (let k = 0; k < 3; k++) await btn(page, '提示').click();
  await expect(page.locator('[data-box]')).toHaveCount(1);
  expect(leaks(t, await exposed(page))).toBe(false);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await btn(page, '重新選').click();
  await answerByKeyboard(page, String(t.a * t.b));
  await expect(page.locator('.tt__found-line')).toContainText(`所以 ${t.a} × ${t.b} = ${t.a * t.b}`);
});

test('乘法花圃 乘法表的規律: a real table; the asked cell is 「?」 for a screen reader too; hint 3 marks the pattern; four tasks; axe finds nothing', async ({ page }) => {
  await start(page, 2);
  for (let i = 0; i < 4; i++) {
    const t = await taskAt(page, i);
    expect(t.kind).toBe(['step', 'five', 'nine', 'mirror'][i]);
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByRole('columnheader')).toHaveCount(t.kind === 'mirror' ? 2 : 1);
    const names = await cellNames(page);
    expect(names).toContain(`${t.a}×${t.b}=?`);
    expect(leaks(t, names)).toBe(false);
    expect(leaks(t, await exposed(page))).toBe(false);
    for (let h = 1; h <= 4; h++) {
      await btn(page, '提示').click();
      expect(leaks(t, await exposed(page)), `hint ${h}`).toBe(false);
    }
    if (t.kind === 'step') await expect(page.locator('[data-step]')).toHaveCount(9);
    if (t.kind === 'five' || t.kind === 'nine') expect(await page.locator('.tt-ring').count()).toBeGreaterThan(5);
    if (t.kind === 'mirror') await expect(page.locator('td.is-pair')).toHaveCount(2);
    if (i === 0) {
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
    }
    await answerByKeyboard(page, String(t.a * t.b));
    await expect(page.locator('td.is-found')).toHaveText(`${t.a}×${t.b}=${t.a * t.b}`);
    await expect(btn(page, i === 3 ? '完成這一小段' : '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('main')).toContainText('3 × 4 和 4 × 3 一樣多');
});

test('乘法花圃 自己選一排: 2 … 10 small → large and 混在一起; four different facts of the row; no timer, no count of what is left', async ({ page }) => {
  await start(page, 3);
  await expect(page.locator('main .tt--choose')).toBeVisible();
  const rows = await page.locator('.tt-rows button').evaluateAll((els) => els.map((e) => e.getAttribute('data-speak')));
  expect(rows).toEqual(['2', '3', '4', '5', '6', '7', '8', '9', '10']);
  const boxes = await page.locator('.tt-rows button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), left: Math.round(r.left) })));
  // left → right, then top → bottom
  for (let k = 1; k < boxes.length; k++) expect(boxes[k].top > boxes[k - 1].top || (boxes[k].top === boxes[k - 1].top && boxes[k].left > boxes[k - 1].left)).toBe(true);
  await btn(page, '8').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.tt__ask')).toBeFocused();
  const seen = new Set<number>();
  for (let i = 0; i < 4; i++) {
    const t = await taskAt(page, i);
    expect(t.kind).toBe('practice');
    expect(t.a).toBe(8);
    seen.add(t.b);
    await expect(page.locator('.tt-bed')).toHaveCount(0);
    expect(leaks(t, await exposed(page))).toBe(false);
    if (i === 0) {
      for (let h = 1; h <= 4; h++) {
        await btn(page, '提示').click();
        expect(leaks(t, await exposed(page)), `hint ${h}`).toBe(false);
      }
      await expect(page.locator('.tt-bed')).toBeVisible();
      await expect(page.locator('[data-ghost]')).toHaveCount(2 * t.b);
    }
    // nothing on the page counts time, right answers or what is left
    await expect(page.locator('main')).not.toContainText(/還差|還有 \d+ 題|秒|分數|連續/);
    await answerByKeyboard(page, String(t.a * t.b));
    await expect(btn(page, i === 3 ? '完成這一小段' : '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  expect(seen.size).toBe(4);
  await expect(page.locator('main')).toContainText('8 的乘法，8 × 1 到 8 × 10 是 8、16、24、32、40、48、56、64、72、80。');
  await btn(page, '再一小段').click();
  await expect(page.locator('main .tt--choose')).toBeVisible();
  await btn(page, '混在一起').click();
  await expect(page.locator('.tt-practice__row')).toContainText('混在一起');
  await btn(page, '換一排').click();
  await expect(page.locator('main .tt--choose')).toBeVisible();
});

test('乘法花圃: the tile is in 規律花園, after 月曆', async ({ page }) => {
  await start(page, 0);
  await page.goto('/place/garden');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="times-tables"]');
  await expect(tile).toBeVisible();
  await expect(tile.locator('[data-picture="times-tables"]')).toBeVisible();
  const order = await page.locator('li[data-activity]').evaluateAll((els) => els.map((e) => e.getAttribute('data-activity')));
  expect(order.indexOf('times-tables')).toBe(order.indexOf('calendar') + 1);
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/times-tables"]').click();
  await page.locator('main .tt').waitFor();
});

test('乘法花圃 on a 320px phone: four numbers two by two, three in one row, each on one line; the bed and the table fit', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, 0);
  const four = await fit(page);
  expect(four).toHaveLength(4);
  expect(four.every((b) => b.fits && b.h >= 48 && b.w >= 48), JSON.stringify(four)).toBe(true);
  expect(four[0].top).toBe(four[1].top);
  expect(four[0].top).toBeLessThan(four[2].top);
  expect(four[0].left).toBeLessThan(four[1].left);
  const bed = await page.locator('.tt-bed__svg').boundingBox();
  expect(bed!.x + bed!.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const t = await task(page);
  await answerByKeyboard(page, String(t.a * t.b));
  await expect(page.locator('.choice__mark')).toContainText('答對了');
  expect((await fit(page)).every((b) => b.fits && b.right <= 320)).toBe(true);
});

test('乘法花圃 on a 320px phone: the two-column table and its + marks fit; the three answers stay in one row', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, 2);
  // the step column with its + marks
  for (let k = 0; k < 3; k++) await btn(page, '提示').click();
  const steps = await page.locator('[data-step]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
  const stage1 = (await page.locator('.tt__stage').boundingBox())!;
  expect(Math.max(...steps)).toBeLessThanOrEqual(stage1.x + stage1.width);
  const three = await fit(page);
  expect(new Set(three.map((b) => b.top)).size, JSON.stringify(three)).toBe(1);
  expect(three.every((b, k) => b.fits && b.h >= 48 && b.w >= 48 && (k === 0 || b.left > three[k - 1].left)), JSON.stringify(three)).toBe(true);
  // go to the mirror task (slot 3): two columns side by side
  for (let i = 0; i < 3; i++) {
    const t = await task(page);
    await answerByKeyboard(page, String(t.a * t.b));
    await page.keyboard.press('Enter');
  }
  expect((await task(page)).kind).toBe('mirror');
  const cells = await page.locator('td').evaluateAll((els) => els.map((e) => ({ right: e.getBoundingClientRect().right, wide: e.scrollWidth <= e.clientWidth + 1, h: e.getBoundingClientRect().height })));
  // both columns stay inside the picture's grey box, not only on the screen
  const stage = (await page.locator('.tt__stage').boundingBox())!;
  expect(Math.max(...cells.map((c) => c.right))).toBeLessThanOrEqual(stage.x + stage.width);
  expect(cells.every((c) => c.wide && c.h < 48), JSON.stringify(cells.slice(0, 3))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  // the 10 × 9 bed of rung 0 is checked above; the choose screen keeps its buttons inside too
});

test('乘法花圃 on a 320px phone: the nine row buttons and 混在一起 fit, at least 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, 3);
  const b = await page.locator('main .tt button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ right: r.right, w: r.width, h: r.height })));
  expect(b.length).toBe(10);
  expect(b.every((x) => x.right <= 320 && x.w >= 48 && x.h >= 48), JSON.stringify(b)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('乘法花圃 with one key (掃描): Space moves the light, Enter picks the product and 確定; on rung 3 Enter picks a row', async ({ page }) => {
  await start(page, 0, { scanMode: 'keys' });
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  await page.getByRole('radio').first().waitFor();
  const t = await task(page);
  const lit = () =>
    page.evaluate(() => {
      const a = document.activeElement as HTMLInputElement;
      return { tag: a.tagName, value: a.value ?? '', speak: a.getAttribute('data-speak') ?? '' };
    });
  const scanTo = async (match: (el: { tag: string; value: string; speak: string }) => boolean) => {
    for (let i = 0; i < 40; i++) {
      if (match(await lit())) return;
      await page.keyboard.press(' ');
    }
    throw new Error('never lit');
  };
  await scanTo((el) => el.tag === 'INPUT' && el.value === String(t.a * t.b));
  await page.keyboard.press('Enter');
  await scanTo((el) => el.speak === '確定');
  await page.keyboard.press('Enter');
  await expect(page.locator('.tt__found-line')).toBeVisible();
});

test('乘法花圃 rung 3 with one key: a row is chosen with Space and Enter', async ({ page }) => {
  await start(page, 3, { scanMode: 'keys' });
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  await page.locator('.tt-rows button').first().waitFor();
  for (let i = 0; i < 40; i++) {
    const speak = await page.evaluate(() => document.activeElement?.getAttribute('data-speak') ?? '');
    if (speak === '5') break;
    await page.keyboard.press(' ');
  }
  await page.keyboard.press('Enter');
  await expect(page.locator('.tt-practice__row')).toContainText('5 的乘法');
  expect((await task(page)).a).toBe(5);
});

test('乘法花圃 with 大按鈕 on a 320px phone: answers and row buttons are at least 64px and stay inside the screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, 0, { largeButtons: true });
  const four = await fit(page);
  expect(four.every((b) => b.fits && b.h >= 64 && b.w >= 64 && b.right <= 320), JSON.stringify(four)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('mathshoes:v1:progress')!);
    for (const id of ['I9', 'I10', 'I11']) p.skills[id] = { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:times-tables'] };
    delete p.games;
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify(p));
  });
  await page.reload();
  await page.locator('main .tt--choose').waitFor();
  const rows = await page.locator('main .tt button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ right: r.right, w: r.width, h: r.height })));
  expect(rows.every((x) => x.right <= 320 && x.w >= 64 && x.h >= 64), JSON.stringify(rows)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
