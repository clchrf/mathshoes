import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fresh, stubSpeech, spoken } from './helpers';

// 一眼看 (firefly-glance) and 接著種花 (garden-patterns): both played with the
// keyboard only, at a phone and a desktop width, with axe on the game stage.

type Saved = Record<string, any>;
const saved = (page: Page, id: string): Promise<Saved> =>
  page.evaluate((g) => JSON.parse(localStorage.getItem('mathshoes:v1:progress') ?? '{}').games?.[g]?.state, id);

/** Press Tab until the focused element matches `selector` (inside main). */
async function tabTo(page: Page, selector: string) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((sel) => !!document.activeElement?.matches(sel) && !!document.activeElement.closest('main'), selector)) return;
  }
  throw new Error(`could not reach ${selector} with Tab`);
}

/** Choose the n-th option of the answer group with the keyboard (Tab in, arrows across). */
async function chooseByKeyboard(page: Page, values: string[], value: string) {
  await tabTo(page, 'main input[type=radio]');
  const at = await page.evaluate(() => (document.activeElement as HTMLInputElement).value);
  const from = values.indexOf(at);
  const to = values.indexOf(value);
  if (from === to) await page.keyboard.press('Space');
  for (let i = from; i < to; i++) await page.keyboard.press('ArrowRight');
  for (let i = from; i > to; i--) await page.keyboard.press('ArrowLeft');
  await expect(page.locator(`main input[type=radio][value="${value}"]`)).toBeChecked();
}

async function pressByKeyboard(page: Page, speak: string) {
  await tabTo(page, `button[data-speak="${speak}"]`);
  await page.keyboard.press('Enter');
}

async function axeOn(page: Page, root: string) {
  const results = await new AxeBuilder({ page }).include(root).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
}

async function noSideScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
}

for (const width of [320, 1024]) {
  test(`一眼看 at ${width}px: a whole piece by keyboard, nothing names the total before 確定`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await fresh(page);
    await stubSpeech(page);
    await page.goto('/go/firefly-glance');
    await expect(page.locator('main button[data-speak="亮起來"]')).toBeVisible();
    await noSideScroll(page);
    for (let i = 0; i < 4; i++) {
      await pressByKeyboard(page, '亮起來');
      await expect(page.locator('main [data-firefly]').first()).toBeVisible();
      const s = await saved(page, 'firefly-glance');
      const answer = s.task.ask === 'toTen' ? 10 - s.task.n : s.task.n;
      const values = (s.task.options as number[]).map(String);
      if (i === 0) {
        await noSideScroll(page);
        await axeOn(page, '.ffg');
        // the picture and what was said do not hold the total
        await expect(page.locator('.ffg__field')).toHaveAttribute('aria-label', '螢火蟲亮了');
        const said = (await spoken(page)).join(' ');
        expect(said).not.toMatch(new RegExp(`(?<!\\d)${answer}(?!\\d)`));
        // 關燈想一想 hides them; 再亮一次 brings them back
        await pressByKeyboard(page, '關燈想一想');
        await expect(page.locator('main [data-firefly]')).toHaveCount(0);
        await pressByKeyboard(page, '再亮一次');
        await expect(page.locator('main [data-firefly]').first()).toBeVisible();
      }
      await chooseByKeyboard(page, values, String(answer));
      await pressByKeyboard(page, '確定');
      await expect(page.locator('.ffg__found')).toBeVisible();
      if (i === 0) await axeOn(page, '.ffg');
      await pressByKeyboard(page, i < 3 ? '再一群' : '完成這一小段');
    }
    await expect(page.locator('main button[data-speak="再一小段"]')).toBeVisible();
    // the progress keeps the observations (never shown as a score)
    const skills = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).skills));
    expect(skills).toContain('A1');
  });

  test(`接著種花 at ${width}px: a whole piece by keyboard, the break is read aloud`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await fresh(page);
    await stubSpeech(page);
    await page.goto('/go/garden-patterns');
    await expect(page.locator('.gp-row')).toBeVisible();
    await noSideScroll(page);
    await axeOn(page, '.gp');
    const kinds = ['round', 'tulip', 'leaf'];
    for (let i = 0; i < 4; i++) {
      const s0 = await saved(page, 'garden-patterns');
      const places = s0.task.ask === 'more3' ? 3 : 1;
      for (let p = 0; p < places; p++) {
        const s = await saved(page, 'garden-patterns');
        const answer = s.task.row[s.task.blanks[s.step]];
        if (i === 0) {
          // a plant that does not fit is planted and the row is read up to it, ending with a question
          await chooseByKeyboard(page, kinds, kinds.find((k) => k !== answer)!);
          await pressByKeyboard(page, '確定');
          await expect(page.locator('.gp-row [data-state="wrong"]')).toHaveCount(1);
          const said = await spoken(page);
          expect(said[said.length - 1]).toMatch(/[圓尖葉]？$/);
          await axeOn(page, '.gp');
          await pressByKeyboard(page, '重新選');
          await expect(page.locator('.gp-row [data-state="wrong"]')).toHaveCount(0);
        }
        await chooseByKeyboard(page, kinds, answer);
        await pressByKeyboard(page, '確定');
      }
      await expect(page.locator('.gp__found')).toBeVisible();
      await pressByKeyboard(page, i < 3 ? '下一排' : '完成這一小段');
    }
    await expect(page.locator('main button[data-speak="再一小段"]')).toBeVisible();
  });
}

test('接著種花 rung 2: which part keeps repeating — parts listed short → long', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    const done = { independent: 3, supported: 0, incorrect: 0, skipped: 0 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: { G2: done, G3: done }, lessons: {}, assessment: null, recent: [], games: {}, activityLog: {} }));
  });
  await page.goto('/go/garden-patterns');
  let s = await saved(page, 'garden-patterns');
  expect(s.task.ask).toBe('missing');
  await chooseByKeyboard(page, ['round', 'tulip', 'leaf'], s.task.row[s.task.blanks[0]]);
  await pressByKeyboard(page, '確定');
  await pressByKeyboard(page, '下一排');
  s = await saved(page, 'garden-patterns');
  expect(s.task.ask).toBe('unit');
  const values = await page.locator('main input[type=radio]').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  expect(values.map(Number)).toEqual([...values.map(Number)].sort((a, b) => a - b));
  await chooseByKeyboard(page, values, String(s.task.unit.length));
  await pressByKeyboard(page, '確定');
  await expect(page.locator('.gp-row [data-frame="solid"]')).toHaveCount(3);
  await axeOn(page, '.gp');
  await noSideScroll(page);
});
