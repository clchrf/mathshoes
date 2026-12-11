import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { fresh, spoken, stubSpeech } from './helpers';

// 步道 games: 走步道 (shoe-path) and 跳到荷葉 (lily-pad), played with the keyboard only.

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const button = (page: Page, name: string) => page.locator('main').getByRole('button', { name, exact: true }).first();

/** Move focus to a control and press Enter, the way a keyboard user does. */
async function enter(target: Locator) {
  await target.focus();
  await target.press('Enter');
}

/** Tab from the top of the page until this control has focus. */
async function tabTo(page: Page, target: Locator, max = 60) {
  await page.locator('body').focus();
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error('control is not reachable with Tab');
}

async function noSideScroll(page: Page) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).include('main').withTags(TAGS).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
}

for (const width of [320, 1024]) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('走步道: roll, predict and walk to the end with the keyboard', async ({ page }) => {
      await fresh(page);
      await stubSpeech(page);
      await page.goto('/go/shoe-path');
      const game = page.locator('.sp');
      await expect(game).toHaveAttribute('data-phase', 'roll');
      await noSideScroll(page);
      await axe(page);
      await tabTo(page, button(page, '擲骰子'));

      let checkedPredict = false;
      for (let i = 0; i < 80; i++) {
        const phase = await game.getAttribute('data-phase');
        if (phase === 'arrived') break;
        if (phase === 'roll') await enter(button(page, '擲骰子'));
        else if (phase === 'walk') {
          const before = Number(await game.getAttribute('data-pos'));
          await enter(button(page, '走一步'));
          await expect.poll(async () => Number(await game.getAttribute('data-pos'))).toBe(before + 1);
        } else if (phase === 'predict') {
          if (!checkedPredict) {
            checkedPredict = true;
            await noSideScroll(page);
            await axe(page);
          }
          const radio = page.getByRole('radio').first();
          await radio.focus();
          await page.keyboard.press('Space');
          await enter(button(page, '確定'));
          await expect(game).toHaveAttribute('data-phase', 'walk');
        }
      }
      await expect(game).toHaveAttribute('data-phase', 'arrived');
      await expect(game).toHaveAttribute('data-pos', '10');
      await expect.poll(() => spoken(page)).toContainEqual(expect.stringContaining('骰子是'));
      await enter(button(page, '下一步'));
      await expect(page.locator('.game-shell__finding')).toContainText('每走一步就多');
      await noSideScroll(page);
    });

    test('跳到荷葉: move the frog to each pad with the keyboard', async ({ page }) => {
      await fresh(page);
      await stubSpeech(page);
      await page.goto('/go/lily-pad');
      const game = page.locator('.lp');
      await expect(game).toHaveAttribute('data-phase', 'place');
      await noSideScroll(page);
      await axe(page);
      await tabTo(page, button(page, '往右 1 步'));

      for (let task = 0; task < 5; task++) {
        await expect(game).toHaveAttribute('data-phase', 'place');
        await expect(game).toHaveAttribute('data-index', String(task));
        const target = Number(await page.locator('.lp__target-n').textContent());
        // the line labels only its two ends before 確定
        await expect(page.locator('.lp-label')).toHaveText(['0', '10']);
        const at = async () => Math.round(parseFloat((await page.locator('.lp-pointer').getAttribute('style'))!.replace(/.*left:\s*/, '')) / 10);
        while ((await at()) < target) await enter(button(page, '往右 1 步'));
        while ((await at()) > target) await enter(button(page, '往左 1 步'));
        await enter(button(page, '確定'));
        await expect(game).toHaveAttribute('data-phase', 'placed');
        await expect(game).toHaveAttribute('data-target', String(target));
        await expect.poll(() => spoken(page)).toContainEqual(expect.stringContaining('剛剛好在荷葉上'));
        if (task === 0) await axe(page);
        await noSideScroll(page);
        // focus already sits on 下一步
        await expect(button(page, '下一步')).toBeFocused();
        await page.keyboard.press('Enter');
      }
      await expect(page.locator('.game-shell__finding')).toContainText('在');
    });
  });
}
