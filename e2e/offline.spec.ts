import { expect, test, type ConsoleMessage, type Request } from '@playwright/test';

// The offline copy (service worker) exists only in the BUILT site, so this
// test runs only against a preview of it:
//   npm run build && npx vite preview --port 5216
//   PREVIEW_URL=http://localhost:5216 npx playwright test e2e/offline.spec.ts
// (with a config whose baseURL is the preview). The normal run (dev server)
// skips it.
const PREVIEW_URL = process.env.PREVIEW_URL;
test.skip(!PREVIEW_URL, 'needs the built site: set PREVIEW_URL (see the comment above)');

test('after one visit the site opens without a network, and never asks another host', async ({ browser }) => {
  const origin = new URL(PREVIEW_URL!).origin;
  const context = await browser.newContext({ serviceWorkers: 'allow', locale: 'zh-TW', reducedMotion: 'reduce' });
  const page = await context.newPage();
  const otherHosts: string[] = [];
  const cspViolations: string[] = [];
  const pageErrors: string[] = [];
  const onRequest = (r: Request) => {
    const u = new URL(r.url());
    if (u.protocol !== 'data:' && u.origin !== origin) otherHosts.push(r.url());
  };
  context.on('request', onRequest);
  page.on('console', (m: ConsoleMessage) => {
    if (/Content Security Policy|Refused to (load|execute|apply|connect|create|frame)/i.test(m.text())) cspViolations.push(m.text());
  });
  page.on('pageerror', (e) => pageErrors.push(e.message));

  // first visit, online: the worker installs the offline copy and takes over this page
  await page.goto(`${origin}/`);
  await expect(page.getByRole('link', { name: '出發' })).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 60_000 });
  const kept = await page.evaluate(async () => {
    const names = await caches.keys();
    const site = names.find((n) => n.startsWith('mathshoes-site-'));
    return site ? (await (await caches.open(site)).keys()).length : 0;
  });
  expect(kept).toBeGreaterThan(50);

  await context.setOffline(true);

  // the pond home, reloaded without a network
  const home = await page.reload();
  expect(home?.fromServiceWorker()).toBe(true);
  await expect(page.getByRole('heading', { level: 1, name: '池塘冒險' })).toBeAttached();
  await expect(page.getByRole('link', { name: '出發' })).toBeVisible();

  // a place on the pond, never opened before
  await page.goto(`${origin}/place/path`);
  await expect(page.locator('#place-title')).toBeVisible();

  // a game (its own file, never opened before)
  await page.goto(`${origin}/go/number-match`);
  await expect(page.getByRole('heading', { level: 1, name: '同一個數' })).toBeAttached();
  await expect(page.getByRole('radio').first()).toBeVisible();

  // a lesson
  await page.goto(`${origin}/learn/balls-explore`);
  await expect(page.getByRole('heading', { level: 1, name: '圓球數量探索' })).toBeVisible();
  await expect(page.locator('#task-heading')).toBeVisible();

  // settings
  await page.goto(`${origin}/settings`);
  await expect(page.getByRole('heading', { level: 1, name: '學習設定' })).toBeVisible();

  // moving inside the site (no page load) also works offline
  await page.goto(`${origin}/`);
  await page.getByRole('link', { name: '出發' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeAttached();

  expect(pageErrors, 'no script errors').toEqual([]);
  expect(cspViolations, 'no Content Security Policy violations').toEqual([]);
  expect(otherHosts, 'no request to another host').toEqual([]);
  await context.close();
});
