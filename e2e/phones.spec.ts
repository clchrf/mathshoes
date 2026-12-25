import { expect, test, devices, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { stubSpeech } from './helpers';

// Phones, on the BUILT site (the build is what old phones get):
//   npm run test:preview          (builds, previews, runs this and offline.spec.ts)
// Against another copy, e.g. the published site:
//   PREVIEW_URL=https://mathshoes.clchrf.com npx playwright test -c playwright.preview.config.ts
// Emulated phones (Safari's engine and Chrome's, narrow screens, touch, a slow
// network) catch most layout and loading problems, but not everything an old
// real phone does: see ACCESSIBILITY.md for the real-phone checklist.
const PREVIEW_URL = process.env.PREVIEW_URL;
test.skip(!PREVIEW_URL, 'needs the built site: set PREVIEW_URL (see the comment above)');

const ROUTES = ['/', '/place/path', '/go/number-match', '/go/measure', '/go/story-problems', '/learn/balls-explore', '/learn/column-add', '/town/market', '/settings'];

const PHONES = [
  // a small iPhone (iPhone SE 1st gen size), Safari's engine
  { name: 'small iPhone', engine: 'webkit', use: { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } } },
  // a small Android phone, Chrome's engine
  { name: 'small Android', engine: 'chromium', use: { ...devices['Galaxy S5'] } },
] as const;

async function phoneContext(browser: Browser, use: object, settings?: Record<string, unknown>): Promise<BrowserContext> {
  const context = await browser.newContext({ ...use, locale: 'zh-TW', reducedMotion: 'reduce' });
  if (settings) {
    await context.addInitScript((s) => {
      if (!sessionStorage.getItem('phone-init')) {
        sessionStorage.setItem('phone-init', '1');
        localStorage.setItem('mathshoes:v1:settings', JSON.stringify(s));
      }
    }, settings);
  }
  return context;
}

/** every route opens, shows its title, fits the screen and throws no error */
async function walk(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`${page.url()}: ${e.message}`));
  const wide: string[] = [];
  for (const route of ROUTES) {
    await page.goto(`${PREVIEW_URL}${route}`);
    await page.locator('h1').first().waitFor({ state: 'attached', timeout: 30_000 });
    await expect(page.locator('main').first()).toBeVisible();
    const [sw, w] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    if (sw > w) wide.push(`${route} (${sw}px > ${w}px)`);
  }
  expect(errors).toEqual([]);
  expect(wide).toEqual([]);
}

for (const phone of PHONES) {
  test.describe(phone.name, () => {
    test.skip(({ browserName }) => browserName !== 'chromium', 'one run; each phone picks its own engine below');

    test('every page opens and fits the screen', async ({ playwright }) => {
      test.setTimeout(180_000);
      const browser = await playwright[phone.engine].launch();
      const context = await phoneContext(browser, phone.use);
      const page = await context.newPage();
      await stubSpeech(page);
      await walk(page);
      await browser.close();
    });

    test('with large buttons, every page still fits', async ({ playwright }) => {
      test.setTimeout(180_000);
      const browser = await playwright[phone.engine].launch();
      const context = await phoneContext(browser, phone.use, { largeButtons: true });
      const page = await context.newPage();
      await stubSpeech(page);
      await walk(page);
      // the large-button size really is on
      await page.goto(`${PREVIEW_URL}/go/number-match`);
      const h = await page.getByRole('radio').first().evaluate((el) => (el.closest('label') ?? el).getBoundingClientRect().height);
      expect(h).toBeGreaterThanOrEqual(64);
      await browser.close();
    });

    test('a game can be played with taps', async ({ playwright }) => {
      test.setTimeout(120_000);
      const browser = await playwright[phone.engine].launch();
      const context = await phoneContext(browser, phone.use);
      const page = await context.newPage();
      await stubSpeech(page);
      await page.goto(`${PREVIEW_URL}/go/number-match`);
      const first = page.getByRole('radio').first();
      await expect(first).toBeAttached();
      await (await first.evaluateHandle((el) => el.closest('label') ?? el)).asElement()!.tap();
      await expect(first).toBeChecked();
      await page.getByRole('button', { name: /確定/ }).first().tap();
      // an answer was taken: the page shows feedback or the next step, and no error
      await expect(page.locator('[role="status"], [aria-live]').first()).toBeAttached();
      await browser.close();
    });
  });
}

test('first visit on a slow phone network', async ({ browser }) => {
  test.setTimeout(240_000);
  const context = await browser.newContext({ ...devices['Galaxy S5'], locale: 'zh-TW' });
  const page = await context.newPage();
  // "Slow 3G"-like: 400 kbit/s down, 400 ms latency
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 50_000 });
  const start = Date.now();
  // time until the home can be used (not the page's load event: fonts for the text on screen keep arriving after)
  await page.goto(`${PREVIEW_URL}/`, { waitUntil: 'commit', timeout: 180_000 });
  await expect(page.getByRole('link', { name: '出發' })).toBeVisible({ timeout: 180_000 });
  const seconds = (Date.now() - start) / 1000;
  const kB = await page.evaluate(() =>
    Math.round(performance.getEntriesByType('resource').reduce((n, e) => n + ((e as PerformanceResourceTiming).transferSize || 0), 0) / 1024),
  );
  console.log(`slow network: home ready in ${seconds.toFixed(1)} s, about ${kB} kB so far besides the page itself`);
  expect(seconds).toBeLessThan(120);
  await context.close();
});

test.describe('the first screen (before the site has arrived)', () => {
  test('on a slow network the frog and 準備中…… show quickly, then the site replaces them, styled', async ({ browser }) => {
    test.setTimeout(240_000);
    const context = await browser.newContext({ ...devices['Galaxy S5'], locale: 'zh-TW' });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 50_000 });
    const csp: string[] = [];
    page.on('console', (m) => {
      if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text());
    });
    const start = Date.now();
    await page.goto(`${PREVIEW_URL}/`, { waitUntil: 'commit' });
    await expect(page.locator('#boot-wait')).toBeVisible({ timeout: 30_000 });
    const bootSeconds = (Date.now() - start) / 1000;
    const firstPaint = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1);
    await expect(page.getByRole('link', { name: '出發' })).toBeVisible({ timeout: 180_000 });
    const homeSeconds = (Date.now() - start) / 1000;
    console.log(`slow network: first screen in ${bootSeconds.toFixed(1)} s (first paint ${Math.round(firstPaint)} ms), home in ${homeSeconds.toFixed(1)} s`);
    await expect(page.locator('#boot')).toHaveCount(0);
    // the site's styles are on when it shows (the page background is not the browser's white)
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
    expect(await page.locator('link[data-main-css]').evaluateAll((ls) => ls.every((l) => (l as HTMLLinkElement).rel === 'stylesheet'))).toBe(true);
    expect(csp).toEqual([]);
    expect(bootSeconds).toBeLessThan(homeSeconds);
    await context.close();
  });

  test('still loading after a while: it says the network is slow; nothing moves', async ({ browser }) => {
    test.setTimeout(60_000);
    const context = await browser.newContext({ ...devices['Galaxy S5'], locale: 'zh-TW' });
    const page = await context.newPage();
    // the site's code never arrives
    await page.route(/\/assets\/.*\.js$/, (r) => r.abort());
    await page.goto(`${PREVIEW_URL}/`);
    await expect(page.locator('#boot-wait')).toBeVisible();
    await expect(page.locator('#boot-slow')).toBeHidden();
    await expect(page.locator('#boot-slow')).toBeVisible({ timeout: 15_000 });
    const moving = await page.evaluate(() => document.getAnimations().length);
    expect(moving).toBe(0);
    await context.close();
  });

  test('a browser too old for the site says so at once', async ({ browser }) => {
    const context = await browser.newContext({ ...devices['Galaxy S5'], locale: 'zh-TW' });
    const page = await context.newPage();
    // pretend this browser has no JavaScript modules (and so cannot run the site)
    await page.addInitScript(() => {
      delete (HTMLScriptElement.prototype as { noModule?: boolean }).noModule;
    });
    await page.route(/\/assets\/.*\.js$/, (r) => r.abort());
    await page.goto(`${PREVIEW_URL}/`);
    await expect(page.locator('#boot-old')).toBeVisible();
    await expect(page.locator('#boot-wait')).toBeHidden();
    await expect(page.getByRole('status')).toContainText('這個瀏覽器太舊了');
    await context.close();
  });
});
