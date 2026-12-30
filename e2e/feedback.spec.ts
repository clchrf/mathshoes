import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { FEEDBACK_EMAIL } from '../src/config/contact';
import { fresh } from './helpers';

// 意見回饋 (/grownups/feedback): a grown-up writes an email they send
// themselves. Reached from the footer of any child page; shows what the
// letter holds; a mailto: link and a copy button (with a fallback for
// browsers without navigator.clipboard).

/** text without the zhuyin beside each character */
const plain = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => (el.textContent ?? '').replace(/[\u3100-\u312F˙ˊˇˋ]/g, ''));

const SETTINGS = { largeButtons: true, motion: 'off', tapGuard: true };

async function openFromFooter(page: Page, from = '/tools/hundredchart') {
  await page.goto(from);
  await page.locator('h1').first().waitFor();
  await page.locator('footer a[href$="/grownups/feedback"]').click();
  await expect(page).toHaveURL(/\/grownups\/feedback$/);
  // the page loads on its own: wait for its heading, not the old page's
  await expect(page.getByRole('heading', { level: 1, name: /意見回饋/ })).toBeVisible();
}

test('footer link opens the page; it shows the page, device and preferences it will send', async ({ page }) => {
  await fresh(page, SETTINGS);
  await openFromFooter(page);
  expect(await plain(page, 'h1')).toContain('意見回饋');
  // no adult check in front of it
  await expect(page.locator('[data-gate-words]')).toHaveCount(0);

  const facts = await plain(page, '[data-testid="feedback-facts"]');
  expect(facts).toContain('數學工具箱 /tools/hundredchart');
  expect(facts).toMatch(/裝置.*Chrome \d+/);
  expect(facts).toMatch(/螢幕\d+ × \d+/);
  expect(facts).toContain('更大的按鈕');
  expect(facts).toContain('不要動畫');
  expect(facts).toContain('誤觸保護');
  expect(facts).toMatch(/網站版本\d{4}-\d{2}-\d{2}/);

  // the mailto link: the one address, the subject, the same facts, and short enough for old mail apps
  const href = (await page.getByTestId('feedback-mailto').getAttribute('href')) ?? '';
  expect(href.startsWith(`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent('數鞋意見回饋')}&body=`)).toBe(true);
  expect(href.length).toBeLessThanOrEqual(1800);
  const body = decodeURIComponent(href.slice(href.indexOf('&body=') + 6));
  expect(body).toContain('孩子在哪裡卡住');
  expect(body).toContain('頁面：數學工具箱 /tools/hundredchart');
  // the address is on the page as plain text too (for devices without a mail app)
  await expect(page.locator('.fb-address')).toHaveText(FEEDBACK_EMAIL);
});

test('the footer never links to a raw mailto: on a child page', async ({ page }) => {
  await fresh(page);
  await page.goto('/');
  await page.locator('h1').first().waitFor();
  await expect(page.locator('footer a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator('footer a[href$="/grownups/feedback"]')).toHaveCount(1);
});

test('the grown-ups corner and 關於數鞋 link to it', async ({ page }) => {
  await fresh(page);
  await page.goto('/about');
  await page.locator('h1').first().waitFor();
  await page.locator('main a[href$="/grownups/feedback"]').click();
  await expect(page).toHaveURL(/\/grownups\/feedback$/);
  await expect(page.locator('nav[aria-label="家長角落"] a[aria-current="page"][href$="/grownups/feedback"]')).toHaveCount(1);
});

test('copy puts the whole letter on the clipboard and says so calmly', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await fresh(page, SETTINGS);
  await openFromFooter(page, '/go/number-match');
  await page.getByRole('textbox', { name: /你想說的話/ }).fill('大按鈕的時候，下一步被擋住了。');
  await page.locator('main button[data-speak="複製內容"]').click();
  await expect(page.locator('.fb-status')).toContainText('複製好了');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.startsWith('大按鈕的時候，下一步被擋住了。')).toBe(true);
  expect(copied).toContain('--- 數鞋自動附上 ---');
  expect(copied).toContain('頁面：同一個數 /go/number-match');
  expect(copied).not.toContain('孩子在哪裡卡住'); // unanswered prompts are left out
});

test('without navigator.clipboard (old Safari), the letter is opened and selected instead', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'clipboard', { get: () => undefined, configurable: true });
  });
  await fresh(page);
  await page.goto('/grownups/feedback');
  await page.locator('h1').first().waitFor();
  expect(await page.evaluate(() => 'clipboard' in navigator && !!navigator.clipboard)).toBe(false);
  await expect(page.locator('details.fb-letter')).not.toHaveAttribute('open', '');
  await page.locator('main button[data-speak="複製內容"]').click();
  await expect(page.locator('details.fb-letter')).toHaveAttribute('open', '');
  const selected = await page.evaluate(() => String(window.getSelection()));
  expect(selected).toContain('--- 數鞋自動附上 ---');
  await expect(page.locator('.fb-status')).toContainText(/複製好了|選好了/);
});

test('axe finds nothing; fits 320px; every control is reachable by keyboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await fresh(page);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/grownups/feedback');
  await page.locator('h1').first().waitFor();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  // the text box, then the mail link, the copy button and the whole letter, in that order
  const box = page.getByRole('textbox', { name: /你想說的話/ });
  await box.focus();
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', /^mailto:/);
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('data-speak', '複製內容');
  await page.keyboard.press('Enter');
  await expect(page.locator('.fb-status')).toContainText('複製好了');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveClass(/fb-letter__summary/);
  await page.keyboard.press('Enter');
  await expect(page.locator('details.fb-letter')).toHaveAttribute('open', '');

  // controls are at least 48 x 48
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('main button, main a.btn, main summary')]
      .map((el) => ({ el: el.textContent?.slice(0, 12), r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width < 47.5 || r.height < 47.5)
      .map(({ el, r }) => `${el} ${Math.round(r.width)}x${Math.round(r.height)}`),
  );
  expect(small).toEqual([]);
});
