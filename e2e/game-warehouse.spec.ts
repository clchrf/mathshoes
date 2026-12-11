import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { btn, fresh, spoken, stubSpeech } from './helpers';

// 熊熊倉庫 games: 鞋子接龍 (shoe-trains) and 聽數字裝箱 (pack-tens), played with the keyboard only.

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Press a control the way a keyboard user does: move focus to it, then Enter. */
async function enter(page: Page, speak: string) {
  const b = btn(page, speak).filter({ visible: true }).first();
  await b.focus();
  await page.keyboard.press('Enter');
}

/** Tab from the top of the page until a control with this speech text has focus. */
async function tabTo(page: Page, speak: string, max = 60) {
  await page.locator('body').focus();
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => document.activeElement?.getAttribute('data-speak'));
    if (at === speak) return;
  }
  throw new Error(`"${speak}" is not reachable with Tab`);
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

    test('鞋子接龍: build, compare and find two trains with the keyboard', async ({ page }) => {
      await fresh(page);
      await stubSpeech(page);
      await page.goto('/go/shoe-trains');
      await expect(btn(page, '比比看')).toBeVisible();
      await noSideScroll(page);
      await axe(page);

      // the shelf is reachable with Tab, small → large
      await tabTo(page, '三號鞋');
      await page.keyboard.press('Enter');
      await enter(page, '四號鞋');
      await enter(page, '比比看');
      await expect(page.locator('.st-track__label')).toContainText('多');
      await enter(page, '拿掉最後一雙');
      await enter(page, '二號鞋');
      await enter(page, '比比看');
      await expect.poll(() => spoken(page)).toContain('三號鞋接二號鞋，和五號鞋一樣長。');
      await expect(page.locator('.st-found li')).toHaveCount(1);
      await noSideScroll(page);
      await axe(page);

      await enter(page, '再找一個');
      await enter(page, '二號鞋');
      await enter(page, '三號鞋');
      await enter(page, '比比看');
      await expect(page.locator('.st-found li')).toHaveCount(2);
      await expect.poll(async () => (await spoken(page)).join('|')).toContain('轉過來也一樣長');
    });

    test('聽數字裝箱: hear 十三, pack ten ones, confirm with the keyboard', async ({ page }) => {
      await fresh(page);
      await stubSpeech(page);
      await page.goto('/go/pack-tens');
      await expect(btn(page, '加一個一')).toBeVisible();
      await expect.poll(() => spoken(page)).toContain('幫我裝「十三」！');
      // the digits are not on screen before 確定
      await expect(page.locator('main .pt')).not.toContainText('13');
      await noSideScroll(page);
      await axe(page);

      await tabTo(page, '加一個一');
      for (let i = 0; i < 13; i++) await page.keyboard.press('Enter');
      await expect(btn(page, '十個一包起來')).toBeVisible();
      await enter(page, '十個一包起來');
      await expect(page.locator('main .pt-mat').first()).toHaveAttribute('data-tens', '1');
      await expect(page.locator('main [data-digit="tens"]')).toHaveText('');
      await enter(page, '確定');
      await expect(page.locator('main [data-digit="tens"]')).toHaveText('1');
      await expect(page.locator('main [data-digit="ones"]')).toHaveText('3');
      await expect.poll(() => spoken(page)).toContain('十三是一包十和三個一。');
      await noSideScroll(page);
      await axe(page);
      await expect(btn(page, '下一個數')).toBeFocused();
    });
  });
}
