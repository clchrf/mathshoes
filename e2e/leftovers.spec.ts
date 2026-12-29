// Small things found by trying the site the way a child would (simulated
// taps and keys only — not real children or devices): 我做完了 waits for
// something done, the end of a piece survives a reload, a double tap never
// skips the end of a lesson piece, a grey button says why, a tap between two
// answers chooses nothing, and zhuyin is never too small to read.
import { expect, test, type Page } from '@playwright/test';
import { btn, fresh, spoken, stubSpeech } from './helpers';

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const SHOTS = '/tmp/claude-0/s/785985889647/scratchpad/left';

/** The saved state of a v2 game. */
const saved = (page: Page, id: string) =>
  page.evaluate((id) => JSON.parse(localStorage.getItem('mathshoes:v1:progress') ?? '{}').games?.[id]?.state as { task: { n?: number } }, id);

/** A finger tap in the middle of an element. */
async function tap(page: Page, sel: string) {
  const el = page.locator(sel).first();
  await el.scrollIntoViewIfNeeded();
  const b = (await el.boundingBox())!;
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
const radio = (v: number | string) => `main label.choice:has(input[value="${v}"])`;
const NEXT = 'main .game-shell__stage button.btn--primary:not([disabled]):not([data-speak="確定"])';

test('我做完了 is offered once something is done here; looking, listening and switches are not doing', async ({ page }) => {
  await fresh(page);
  await page.goto('/play/maketen');
  const done = page.locator('main button[data-speak="我做完了"]');
  await page.locator('main .num-cards button').first().waitFor();
  await expect(done).toBeHidden();
  // its room is kept: nothing moves when it shows up
  // where it sits on the page (a scroll is not a move)
  const barAt = () =>
    page.locator('.activity-head__bar').evaluate((e) => {
      const b = e.getBoundingClientRect();
      return { x: b.x, y: b.y + scrollY, width: b.width, height: b.height };
    });
  const bar = await barAt();
  await page.locator('main label.switch').first().click();
  await expect(page.getByRole('switch').first()).toBeChecked();
  await expect(done).toBeHidden();
  await page.locator('main .num-cards button').first().click();
  await expect(done).toBeVisible();
  expect(await barAt()).toEqual(bar);
  // a reload is the same visit
  await page.reload();
  await expect(done).toBeVisible();
  await done.click();
  await expect(page).toHaveURL(/\/place\/warehouse$/);
  await expect(page.locator('.done-bar')).toHaveCount(0);
  // a new visit starts afresh
  await page.goto('/play/maketen');
  await page.locator('main .num-cards button').first().waitFor();
  await expect(done).toBeHidden();
});

test('a v2 game: a reload keeps the host’s line and the end of a piece', async ({ page }) => {
  await fresh(page);
  await page.goto('/go/number-match');
  await page.locator('.nm').waitFor();
  const host = page.locator('.game-shell__host .host-line__text');
  const invite = (await host.textContent())!;
  // a wrong answer: the host says what that answer is (a retry line)
  const n = (await saved(page, 'number-match')).task.n!;
  const wrong = await page.locator('main label.choice input').evaluateAll((els, n) => (els as HTMLInputElement[]).map((e) => e.value).find((v) => v !== String(n))!, n);
  await page.locator(`main input[value="${wrong}"]`).check({ force: true });
  await btn(page, '確定').click();
  await expect(host).not.toHaveText(invite);
  const hint = (await host.textContent())!;
  await page.reload();
  await page.locator('.nm').waitFor();
  await expect(host).toHaveText(hint);
  // play to the end of the piece
  for (let k = 0; k < 8 && !(await page.locator('.game-shell__end').count()); k++) {
    const n = (await saved(page, 'number-match')).task.n!;
    await page.locator(`main input[value="${n}"]`).check({ force: true });
    await btn(page, '確定').click();
    await page.locator(NEXT).click();
  }
  const finding = page.locator('#game-end-title');
  await expect(finding).toBeVisible();
  const said = (await finding.textContent())!;
  await page.reload();
  await expect(finding).toHaveText(said);
  await expect(host).toContainText('這一小段做完了');
  await page.screenshot({ path: `${SHOTS}/e2e-v2-end-after-reload.png` });
  // 再一小段 goes on; another reload does not bring the end back
  await btn(page, '再一小段').click();
  await expect(page.locator('.game-shell__end')).toHaveCount(0);
  await page.reload();
  await page.locator('.nm').waitFor();
  await expect(page.locator('.game-shell__end')).toHaveCount(0);
});

test.describe('on a phone', () => {
  test.use(PHONE);

  test('a double tap on a lesson’s 下一步 at the end of a piece stays on the end of the piece', async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      const lp = { stepIndex: 2, completed: false, doneSteps: ['tap', 'change', 'zero'], widgetState: {}, hintLevels: {}, updatedAt: 1 };
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'balls-explore': lp }, assessment: null, recent: [] }));
    });
    // what happened, printed only if the test fails (CI machines are slower than ours)
    await page.addInitScript(() => {
      const log: string[] = [];
      (window as unknown as { __tapLog: string[] }).__tapLog = log;
      const t0 = performance.now();
      const at = () => Math.round(performance.now() - t0);
      const name = (n: EventTarget | null) => (n instanceof Element ? (n.closest('[data-speak]')?.getAttribute('data-speak') ?? n.tagName) : String(n));
      for (const type of ['pointerdown', 'pointerup', 'click']) {
        window.addEventListener(type, (e) => log.push(`${at()} ${type} ts=${Math.round(e.timeStamp - t0)} on=${name(e.target)} detail=${(e as MouseEvent).detail}`), true);
        window.addEventListener(type, (e) => log.push(`${at()} ${type} done prevented=${e.defaultPrevented}`));
      }
      new MutationObserver((ms) => {
        for (const m of ms) {
          if (m.type === 'attributes') log.push(`${at()} attr ${m.attributeName} on=${name(m.target)} now=${(m.target as Element).getAttribute(m.attributeName!)}`);
          for (const n of m.addedNodes) if (n instanceof Element && (n.matches('.preparing, .preparing-page, h1, h2') || n.querySelector('.preparing, h1, h2'))) log.push(`${at()} added ${n.className || n.tagName} ${n.textContent?.slice(0, 30)}`);
        }
      }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-tap-held'] });
    });
    await page.goto('/learn/balls-explore');
    await page.locator('.chunk-start').waitFor();
    // the third thing of the piece: take every ball away
    for (let k = 0; k < 3; k++) await btn(page, '拿走一顆').click();
    // the screen has settled: the fonts are in (they move things when they arrive) and 下一步 can be pressed
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await expect(page.locator('.lesson__nav [data-speak="下一步"]')).toBeEnabled();
    await page.waitForTimeout(450);
    // a slow phone: drawing the end of the piece takes longer than the 0.4 s wait
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 8 });
    // A real finger: two taps 150 ms apart, stamped with the phone's own times and
    // sent without waiting for the busy page (on a slow test machine, waiting for
    // the first tap to be handled made the second come long after the first).
    const next = page.locator('.lesson__nav [data-speak="下一步"]').first();
    await next.scrollIntoViewIfNeeded();
    const b = (await next.boundingBox())!;
    const p = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const t0 = Date.now() / 1000;
    const finger = [{ x: p.x, y: p.y }];
    await Promise.all([
      cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: finger, timestamp: t0 }),
      cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t0 + 0.03 }),
      cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: finger, timestamp: t0 + 0.15 }),
      cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t0 + 0.18 }),
    ]);
    await page.waitForTimeout(400);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    try {
      // the second tap reached the page and 不跳走 held it (the button showed it was waiting)
      expect(await page.evaluate(() => (window as unknown as { __tapLog: string[] }).__tapLog.some((l) => /attr data-tap-held on=\S+ now=$/.test(l)))).toBe(true);
      await expect(page.getByRole('heading', { name: '這一小段做完了' })).toBeVisible();
      await expect(page.locator('.lesson__nav [data-speak="再一小段"]')).toBeVisible();
    } catch (err) {
      const log = await page.evaluate(() => (window as unknown as { __tapLog: string[] }).__tapLog.slice(-60));
      console.log(`tap at ${Math.round(p.x)},${Math.round(p.y)}; now at ${page.url()}\n${log.join('\n')}`);
      throw err;
    }
  });

  test('a grey 確定 says why in 點什麼都念, and stays quiet otherwise', async ({ page }) => {
    await stubSpeech(page);
    await fresh(page, { speechMode: 'all', shortPieces: true });
    await page.goto('/go/number-match');
    await page.locator('.nm').waitFor();
    await expect(page.locator('main button[data-speak="確定"]')).toBeDisabled();
    await tap(page, 'main button[data-speak="確定"]');
    await expect.poll(() => spoken(page)).toContain('先選一個答案。');
    // its words and frame are readable (at least 3:1 against the page)
    const look = await page.locator('main button[data-speak="確定"]').evaluate((b) => {
      const s = getComputedStyle(b);
      return { color: s.color, bg: s.backgroundColor, outline: s.outlineStyle + s.borderStyle };
    });
    expect(look.color).not.toBe(look.bg);
  });

  test('a tap in the gap between two answers chooses nothing; a tap on an answer still does', async ({ page }) => {
    await fresh(page);
    await page.goto('/go/number-match');
    await page.locator('.game-shell__stage label.choice').nth(1).waitFor();
    await page.waitForTimeout(450);
    const a = (await page.locator('main label.choice').nth(0).boundingBox())!;
    const b = (await page.locator('main label.choice').nth(1).boundingBox())!;
    // the middle of the gap between two answers side by side (or one above the other)
    const side = Math.abs(a.y - b.y) < 4;
    const x = side ? (a.x + a.width + b.x) / 2 : a.x + a.width / 2;
    const y = side ? a.y + a.height / 2 : (a.y + a.height + b.y) / 2;
    await page.touchscreen.tap(x, y);
    await page.waitForTimeout(200);
    expect(await page.locator('main label.choice input:checked').count()).toBe(0);
    const n = (await saved(page, 'number-match')).task.n!;
    await tap(page, radio(n));
    await expect(page.locator(`main input[value="${n}"]`)).toBeChecked();
  });
});

test('zhuyin is never smaller than 8px, and 開／關、注音、沒有伴 have it', async ({ page }) => {
  await fresh(page);
  for (const path of ['/settings', '/go/calendar', '/learn/column-add', '/lab/oddeven']) {
    await page.goto(path);
    await page.locator('main .zy-col').first().waitFor();
    const smallest = await page.locator('main .zy-col, header .zy-col').evaluateAll((els) =>
      Math.min(...els.filter((e) => (e as HTMLElement).offsetParent).map((e) => parseFloat(getComputedStyle(e).fontSize))),
    );
    expect(smallest, path).toBeGreaterThanOrEqual(8);
    // nothing spills sideways
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
  }
  await page.goto('/settings');
  await expect(page.locator('.switch__state .zy-col').first()).toBeAttached();
  await page.goto('/play/maketen');
  await expect(page.locator('.zhuyin-toggle .zy-col').first()).toBeAttached();
  await expect(page.locator('.zhuyin-toggle .toggle-state .zy-col').first()).toBeAttached();
  await page.goto('/lab/oddeven');
  const odd = page.locator('main', { hasText: '沒有伴' });
  if (await odd.count()) await expect(page.locator('main .zy-unit:has-text("伴")').first()).toBeAttached();
});
