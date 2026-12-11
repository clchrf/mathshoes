import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { btn, fresh, spoken, stubSpeech } from './helpers';

// 你怎麼想 (how-think) and the 小劇場 player (ep-steps), played with the keyboard only.

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Press a control the way a keyboard user does: move focus to it, then Enter. */
async function enter(page: Page, speak: string) {
  const b = btn(page, speak).filter({ visible: true }).first();
  await b.focus();
  await page.keyboard.press('Enter');
}

/** Tab from the top of the page until the focused element matches. */
async function tabUntil(page: Page, test: string, max = 80) {
  await page.locator('body').focus();
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    const ok = await page.evaluate((sel) => !!document.activeElement?.matches(sel), test);
    if (ok) return;
  }
  throw new Error(`"${test}" is not reachable with Tab`);
}

/** Choose a radio option with the keyboard: Tab into the group, then arrow keys until `value` is checked. */
async function chooseRadio(page: Page, groupSel: string, value: string) {
  await tabUntil(page, `${groupSel} input[type="radio"]`);
  for (let i = 0; i < 8; i++) {
    const at = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.value);
    if (at === value) {
      await page.keyboard.press('Space');
      return;
    }
    await page.keyboard.press('ArrowRight');
  }
  throw new Error(`radio ${value} not reachable`);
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

    test('你怎麼想: hear an idea, keep it, answer 9＋3 with the keyboard', async ({ page }) => {
      await fresh(page);
      await stubSpeech(page);
      await page.goto('/go/how-think');
      await expect(page.locator('.ht[data-phase="look"]')).toBeVisible();
      await noSideScroll(page);
      await axe(page);

      // friends' ideas are buttons reachable with Tab
      await tabUntil(page, 'button[data-idea="make-ten"]');
      await page.keyboard.press('Enter');
      await expect(page.locator('.ht[data-phase="idea"]')).toBeVisible();
      await enter(page, '下一步');
      await enter(page, '下一步');
      // the idea never says the answer
      await expect(page.locator('.ht-say__bubble')).not.toContainText('12');
      await noSideScroll(page);
      await axe(page);
      await enter(page, '用這個想法');
      await expect(page.locator('.ht[data-phase="answer"]')).toBeVisible();

      // a different number first: the stage shows what it means (no buzzer), then the right one
      await chooseRadio(page, '.ht', '11');
      await enter(page, '確定');
      await expect(page.locator('.ht[data-phase="answer"]')).toBeVisible();
      await enter(page, '重新選');
      await chooseRadio(page, '.ht', '12');
      await enter(page, '確定');
      await expect(page.locator('.ht[data-phase="solved"]')).toBeVisible();
      await expect.poll(() => spoken(page)).toContainEqual(expect.stringContaining('湊'));
      await noSideScroll(page);
      await axe(page);
    });

    test('小劇場 一步一步來: move frame by frame, answer a 想想看, reach the home card', async ({ page }) => {
      await fresh(page);
      await stubSpeech(page);
      await page.goto('/theater/ep-steps');
      const player = page.locator('.theater-player');
      await expect(player).toHaveAttribute('data-frame', 'hello');
      await noSideScroll(page);
      await axe(page);

      // 下一格 with the keyboard
      await enter(page, '下一格');
      await expect(player).toHaveAttribute('data-frame', 'hurry');
      await enter(page, '下一格');
      await expect(player).toHaveAttribute('data-frame', 'p-sock');
      // the pause holds the story until a choice is confirmed
      await expect(btn(page, '下一格')).toBeDisabled();
      await noSideScroll(page);
      await axe(page);
      await chooseRadio(page, '.theater-pause', 'shoe');
      await enter(page, '確定');
      await expect(player).toHaveAttribute('data-frame', 'your-way');
      // the story follows the pick (shoe first), then tries the other way
      await expect.poll(() => spoken(page)).toContainEqual(expect.stringContaining('鞋'));

      // arrow keys move too; walk to the end, confirming each pause with its first option
      for (let guard = 0; guard < 30; guard++) {
        if (await btn(page, '回到小鞋店').filter({ visible: true }).count()) {
          const exits = await page.locator('.theater-controls button[data-speak="回到小鞋店"]').count();
          if (exits) break;
        }
        if (await page.locator('.theater-pause').count()) {
          await page.locator('.theater-pause input[type="radio"]').first().focus();
          await page.keyboard.press('Space');
          await enter(page, '確定');
        } else {
          await page.locator('.theater-player').focus().catch(() => {});
          await btn(page, '下一格').focus();
          await page.keyboard.press('ArrowRight');
        }
      }
      await expect(player).toHaveAttribute('data-frame', 'home');
      await expect(page.locator('.theater-home')).toBeVisible();
      await noSideScroll(page);
      await axe(page);
      await page.locator('.theater-controls button[data-speak="回到小鞋店"]').focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/place\/shop$/);
    });
  });
}
