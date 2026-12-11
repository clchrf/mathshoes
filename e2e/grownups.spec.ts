import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { fresh, passGrownupsGate } from './helpers';

const WORDS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

const SECTIONS = [
  '/grownups',
  '/grownups/learning',
  '/grownups/together',
  '/grownups/stories',
  '/grownups/print',
  '/grownups/print/path-game',
  '/grownups/print/shoe-cards',
  '/grownups/print/ten-frames',
  '/grownups/print/worksheet',
  '/grownups/tools',
  '/grownups/tools/tenframe',
  '/grownups/settings',
  '/grownups/about',
];

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });

async function challenge(page: Page): Promise<number[]> {
  const text = (await page.locator('[data-gate-words]').textContent()) ?? '';
  return Array.from(text)
    .map((ch) => WORDS.indexOf(ch))
    .filter((d) => d >= 0);
}

async function press(page: Page, digits: number[]) {
  const pad = page.getByRole('group', { name: '數字鍵' });
  for (const d of digits) await pad.getByRole('button', { name: String(d), exact: true }).click();
}

async function noHorizontalScroll(page: Page, label = '') {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, label).toBeLessThanOrEqual(1);
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test.describe('大人確認', () => {
  test('a wrong order stays at the check; the right order opens the corner', async ({ page }) => {
    await fresh(page);
    await page.goto('/grownups/about');
    await expect(h1(page)).toContainText('大人確認');
    const first = await challenge(page);
    expect(first).toHaveLength(3);

    await press(page, [...first].reverse());
    await expect(h1(page)).toContainText('大人確認');
    await expect(page.getByRole('status').filter({ hasText: '順序不太對' })).toBeVisible();
    const second = await challenge(page);
    expect(second).toHaveLength(3);
    expect(second.join()).not.toBe(first.join());

    await press(page, second);
    await expect(h1(page)).toContainText('關於數鞋');
    await expect(page.getByRole('navigation', { name: '家長角落' })).toBeVisible();

    // remembered for the session
    await page.goto('/grownups/settings');
    await expect(h1(page)).toContainText('設定');
  });

  test('the number keys on a keyboard work too', async ({ page }) => {
    await fresh(page);
    await page.goto('/grownups');
    const digits = await challenge(page);
    for (const d of digits) await page.keyboard.press(String(d));
    await expect(h1(page)).toContainText('家長角落');
  });

  test('the check passes axe and fits 320px', async ({ page }) => {
    await fresh(page);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/grownups');
    await expect(h1(page)).toContainText('大人確認');
    await noHorizontalScroll(page);
    await axe(page);
  });
});

test.describe('家長角落 sections', () => {
  test.beforeEach(async ({ page }) => {
    await fresh(page);
    await passGrownupsGate(page);
  });

  for (const width of [320, 1024]) {
    test(`every section loads, passes axe and fits at ${width}px`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 900 });
      for (const path of SECTIONS) {
        await page.goto(path);
        await expect(h1(page), path).toHaveCount(1);
        await expect(h1(page), path).not.toContainText('找不到');
        await expect(h1(page), path).not.toContainText('大人確認');
        await noHorizontalScroll(page, path);
        await axe(page);
      }
    });
  }

  test('the back link returns to the child’s world', async ({ page }) => {
    await page.goto('/grownups/learning');
    await page.locator('.gu-bar a[href="/"]').click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('a story answer opens and the next story follows', async ({ page }) => {
    await page.goto('/grownups/stories/jiaozi');
    const answer = page.locator('details.gu-answer').first();
    await answer.locator('summary').click();
    await expect(answer).toHaveAttribute('open', '');
    await page.locator('.gu-pager a').last().click();
    await expect(page).toHaveURL(/\/grownups\/stories\/[a-z-]+$/);
    await expect(page).not.toHaveURL(/jiaozi$/);
  });

  test('settings: daily minutes go up and down in steps of 5', async ({ page }) => {
    await page.goto('/grownups/settings');
    const group = page.getByRole('group', { name: /每天建議時間/ });
    await expect(group).toContainText('15 分鐘');
    await group.locator('button[data-speak="多一點每天建議玩多久"]').click();
    await expect(group).toContainText('20 分鐘');
    await group.locator('button[data-speak="少一點每天建議玩多久"]').click();
    await group.locator('button[data-speak="少一點每天建議玩多久"]').click();
    await expect(group).toContainText('10 分鐘');
    await expect(group.locator('button[data-speak="少一點每天建議玩多久"]')).toBeDisabled();
  });

  test('learning: strands start closed; a jump link opens its strand; summaries open with the keyboard', async ({ page }) => {
    await page.goto('/grownups/learning');
    await expect(page.locator('details.gu-strand')).toHaveCount(8);
    await expect(page.locator('details.gu-strand[open]')).toHaveCount(0);
    await page.locator('.gu-strand-index a[href="#strand-D"]').click();
    await expect(page.locator('#strand-D')).toHaveAttribute('open', '');
    await expect(page.locator('#strand-D .gu-skill').first()).toBeVisible();
    const summaryA = page.locator('#strand-A > summary');
    await summaryA.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#strand-A')).toHaveAttribute('open', '');
  });
});

