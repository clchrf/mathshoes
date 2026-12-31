import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';

type Task = { kind: 'deal' | 'pack' | 'mixed' | 'think'; mode: 'share' | 'pack'; ask: 'each' | 'bags' | 'left'; thing: string; unit: number; total: number; options: number[] };
type State = { level: number; done: number; task: Task; steps: number };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games['pack-and-share'].state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);
const full = (t: Task) => Math.floor(t.total / t.unit);
const left = (t: Task) => t.total % t.unit;
/** The value the child should pick. */
const answerOf = (t: Task) => String(t.ask === 'left' ? left(t) : full(t));
const stepOf = (t: Task) => (t.mode === 'share' ? '發一圈' : '裝一袋');
const SKILL = { independent: 1, supported: 1, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:pack-and-share'] };

/**
 * Start with empty storage, plus skills already answered right twice, so the
 * shell opens the rung after them: [] → 平分, I5 → 分裝, I5+I6 → 分完了嗎,
 * I5–I7 → 用乘法想.
 */
async function start(page: Page, shown: string[], settings: Record<string, unknown> = {}) {
  await page.addInitScript(
    ([ids, set, skill]) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
      const skills = Object.fromEntries((ids as string[]).map((id) => [id, skill]));
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [] }));
    },
    [shown, settings, SKILL] as const,
  );
  await stubSpeech(page);
  await page.goto('/go/pack-and-share');
  await page.locator('main .pk').waitFor();
}

/** Every name, speech text and visible text outside the options and the question. */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .pk')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, .pk__ask').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
const has = (p: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(p);
function leaks(t: Task, parts: string[]): boolean {
  return parts.some((p) => {
    if (t.ask !== 'left') return has(p, full(t));
    const r = left(t);
    if (r === 0) return /沒有剩|剛好(裝|發|分)完|(發|裝|分)完了|籃子裡沒有了/.test(p);
    return new RegExp(`(剩下|還剩|剩|還有)\\s*${r}\\s*(顆|片)|${r}\\s*(顆|片)(不夠|剩)`).test(p);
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

/** Each button's or answer's label fits inside it on one line. */
const fit = (page: Page, selector: string, labelSel: string) =>
  page.locator(selector).evaluateAll(
    (els, labelSel) =>
      els.map((c) => {
        const label = (c.querySelector(labelSel) ?? c) as HTMLElement;
        const cs = getComputedStyle(c);
        const r = c.getBoundingClientRect();
        // the visible pieces (a hanzi with its zhuyin, a digit, a sign): a new line starts below the last one's bottom
        const parts = [...label.querySelectorAll('.zy-run > *')].map((u) => u.getBoundingClientRect()).sort((a, b) => a.top - b.top);
        let lines = 0;
        let bottom = -Infinity;
        for (const q of parts) {
          if (q.top >= bottom - 2) lines++;
          bottom = Math.max(q.top >= bottom - 2 ? q.bottom : bottom, q.bottom);
        }
        // everything shown in it (icon and words) stays inside its padding — except the
        // selected / 答對了 badge and tag, which hang on the corner and the bottom edge
        // on purpose (out of the flow, so nothing moves); they are checked on their own
        const kids = [...c.children]
          .filter((k) => getComputedStyle(k).display !== 'none' && !k.matches('.choice__badge, .choice__mark'))
          .map((k) => k.getBoundingClientRect());
        const inside = kids.every((k) => k.left >= r.left + parseFloat(cs.paddingLeft) - 1 && k.right <= r.right - parseFloat(cs.paddingRight) + 1);
        return { fits: inside && label.scrollWidth <= c.clientWidth + 1, lines, top: Math.round(r.top), left: Math.round(r.left), right: r.right, w: r.width, h: r.height };
      }),
    labelSel,
  );

test('裝一裝、分一分 平分: a piece of four with the keyboard (發一圈 with Enter); nothing names the share before 確定; one finding', async ({ page }) => {
  await start(page, [], { speechMode: 'all' });
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('deal');
    const t = s.task;
    await expect(page.locator('.pk-frog')).toHaveCount(t.unit);
    await expect(page.locator('.pk-basket .pk-item')).toHaveCount(t.total);
    expect(leaks(t, await exposed(page))).toBe(false);
    if (i === 0) {
      // tap the picture: it says what is there, never the share
      await page.locator('.pk-pic').click();
      await expect.poll(async () => (await spoken(page)).some((x) => x.includes('平分給'))).toBe(true);
      expect((await spoken(page)).some((x) => x.includes('分到'))).toBe(false);
      // hints 1–4 never name it
      for (let h = 1; h <= 4; h++) {
        await btn(page, '提示').click();
        expect(leaks(t, await exposed(page)), `hint ${h}`).toBe(false);
      }
      await expect(page.locator('.pk-group--ring')).toHaveCount(full(t));
    }
    // deal everything with the keyboard; 拿回來 takes one round back
    await btn(page, '發一圈').focus();
    for (let k = 0; k < full(t); k++) await page.keyboard.press('Enter');
    await expect(page.locator('.pk-basket .pk-item')).toHaveCount(0);
    await expect(btn(page, '發一圈')).toBeDisabled();
    await expect(page.locator('.pk__ask')).toBeFocused();
    await btn(page, '拿回來').click();
    await expect(page.locator('.pk-basket .pk-item')).toHaveCount(t.unit);
    await btn(page, '發一圈').click();
    const plates = await page.locator('.pk-plate').evaluateAll((els) => els.map((e) => e.querySelectorAll('.pk-item').length));
    expect(plates).toEqual(Array(t.unit).fill(full(t)));
    await expect(page.locator('.pk__status')).toContainText('發完了');
    expect(leaks(t, await exposed(page))).toBe(false);
    const values = await page.getByRole('radio').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(values).toContain(t.unit);
    await answerByKeyboard(page, answerOf(t));
    await expect(page.locator('.pk__found-line')).toContainText(`${full(t)} × ${t.unit} = ${t.total}`);
    await expect(btn(page, i === 3 ? '完成這一小段' : '下一個')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了：一圈一圈發，每隻一樣多');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
  await expect(page.locator('main')).not.toContainText('÷');
});

test('裝一裝、分一分 分裝: the size gets its observation; axe finds nothing with hint 3 open; a right answer packs the rest', async ({ page }) => {
  await start(page, ['I5']);
  const s = await state(page);
  expect(s.task.kind).toBe('pack');
  const t = s.task;
  await btn(page, '裝一袋').click();
  await expect(page.locator('.pk-bag')).toHaveCount(1);
  await expect(page.locator('.pk-bag .pk-item')).toHaveCount(t.unit);
  await answerByKeyboard(page, String(t.unit));
  await expect(page.locator('.choice__mark')).toContainText('再想想');
  for (let k = 0; k < 3; k++) await btn(page, '提示').click();
  await expect(page.locator('.pk-group--ring')).toHaveCount(full(t) - 1);
  expect(leaks(t, await exposed(page))).toBe(false);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await btn(page, '重新選').click();
  await answerByKeyboard(page, answerOf(t));
  await expect(page.locator('.pk-bag')).toHaveCount(full(t));
  await expect(page.locator('.pk__found-line')).toContainText(`${t.unit} × ${full(t)} = ${t.total}`);
});

test('裝一裝、分一分 分完了嗎: remainders are shown and named 剩下, never counted before 確定; four tasks', async ({ page }) => {
  await start(page, ['I5', 'I6']);
  for (let i = 0; i < 4; i++) {
    const t = (await state(page)).task;
    expect(t.kind).toBe('mixed');
    await btn(page, stepOf(t)).focus();
    for (let k = 0; k < full(t); k++) await page.keyboard.press('Enter');
    await expect(page.locator('.pk-basket .pk-item')).toHaveCount(left(t));
    for (let h = 1; h <= 4; h++) {
      await btn(page, '提示').click();
      expect(leaks(t, await exposed(page)), `${i} hint ${h}`).toBe(false);
    }
    await expect(page.locator('.pk-group--rest .pk-item')).toHaveCount(left(t));
    if (t.ask === 'left') await expect(page.locator('.pk__status')).toContainText('不能再');
    await answerByKeyboard(page, answerOf(t));
    await expect(page.locator('.pk__found-line')).toContainText(left(t) > 0 ? `剩下 ${left(t)} ` : '沒有剩下');
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('main')).toContainText('裝不滿一袋的是剩下的');
});

test('裝一裝、分一分 用乘法想: the thought 4 × 幾 = 20？ is said; answering without acting is fine, and the board finishes', async ({ page }) => {
  await start(page, ['I5', 'I6', 'I7']);
  const t = (await state(page)).task;
  expect(t.kind).toBe('think');
  expect(t.mode).toBe('pack');
  await expect(page.locator('.pk__think')).toContainText(`${t.unit} × 幾 = ${t.total}`);
  await btn(page, '裝一袋').click();
  for (let k = 0; k < 3; k++) await btn(page, '提示').click();
  await expect(page.locator('[data-tag]')).toHaveText([String(t.unit)]);
  expect(leaks(t, await exposed(page))).toBe(false);
  await answerByKeyboard(page, answerOf(t));
  await expect(page.locator('.pk-bag')).toHaveCount(full(t));
  await expect(page.locator('.pk__found-line')).toContainText(`${t.unit} × ${full(t)} = ${t.total}`);
  await page.keyboard.press('Enter');
  // the next task shares: 幾 × 3 = 15？
  const u = (await state(page)).task;
  expect(u.mode).toBe('share');
  await expect(page.locator('.pk__think')).toContainText(`幾 × ${u.unit} = ${u.total}`);
});

test('裝一裝、分一分: the tile is on the 小鎮 page, after 一雙一雙', async ({ page }) => {
  await start(page, []);
  await page.goto('/place/town');
  await page.locator('h1').first().waitFor();
  const more = page.getByRole('button', { name: '更多' });
  if (await more.count()) await more.click();
  const tile = page.locator('li[data-activity="pack-and-share"]');
  await expect(tile).toBeVisible();
  const order = await page.locator('li[data-activity]').evaluateAll((els) => els.map((e) => e.getAttribute('data-activity')));
  expect(order.indexOf('pack-and-share')).toBe(order.indexOf('equal-groups') + 1);
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/pack-and-share"]').click();
  await page.locator('main .pk').waitFor();
});

for (const [shown, name] of [
  [['I5', 'I6', 'I7'], '用乘法想'],
  [[], '平分'],
] as const)
  test(`裝一裝、分一分 on a 320px phone (${name}): 拿回來｜發一圈 in one row, three answers in one row, every label on one line; things fit`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await start(page, [...shown]);
    const ops = await fit(page, '.pk__ops .btn', '.zy-run');
    expect(ops).toHaveLength(2);
    expect(ops[0].top, JSON.stringify(ops)).toBe(ops[1].top);
    expect(ops[0].left).toBeLessThan(ops[1].left);
    expect(ops.every((b) => b.fits && b.lines === 1 && b.h >= 48 && b.w >= 48 && b.right <= 320), JSON.stringify(ops)).toBe(true);
    const opts = await fit(page, '.choice', '.choice__label');
    expect(opts).toHaveLength(3);
    expect(new Set(opts.map((b) => b.top)).size, JSON.stringify(opts)).toBe(1);
    expect(opts.every((b, k) => b.fits && b.lines === 1 && b.h >= 48 && b.w >= 48 && b.right <= 320 && (k === 0 || b.left > opts[k - 1].left)), JSON.stringify(opts)).toBe(true);
    // act all the way: the basket, the frogs or the bags stay inside the screen
    const t = (await state(page)).task;
    for (let k = 0; k < full(t); k++) await btn(page, stepOf(t)).click();
    const things = await page.locator('.pk-basket, .pk-frog, .pk-bag, .pk-item').evaluateAll((els) => Math.max(...els.map((e) => e.getBoundingClientRect().right)));
    expect(things).toBeLessThanOrEqual(320);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await answerByKeyboard(page, answerOf(t));
    await expect(page.locator('.choice__mark')).toContainText('答對了');
    expect((await fit(page, '.choice', '.choice__label')).every((b) => b.fits && b.right <= 320)).toBe(true);
    // the tag 答對了 is no wider than its answer, and the corner badge stays on the screen
    const hung = await page.locator('.choice.is-right').evaluate((c) => {
      const box = c.getBoundingClientRect();
      const tag = c.querySelector('.choice__mark')!.getBoundingClientRect();
      const badge = c.querySelector('.choice__badge')!.getBoundingClientRect();
      return { tag: tag.left >= box.left && tag.right <= box.right, badge: badge.right <= 320 };
    });
    expect(hung).toEqual({ tag: true, badge: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

test('裝一裝、分一分 with one key (掃描): Space moves the light, Enter deals, picks the share and 確定', async ({ page }) => {
  await start(page, [], { scanMode: 'keys' });
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  await page.getByRole('radio').first().waitFor();
  const t = (await state(page)).task;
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
  // one press per round: the light stays on 發一圈 while there is more to deal
  await scanTo((el) => el.speak === '發一圈');
  for (let k = 0; k < full(t); k++) {
    await expect(btn(page, '發一圈')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.pk-basket .pk-item')).toHaveCount(0);
  await scanTo((el) => el.tag === 'INPUT' && el.value === answerOf(t));
  await page.keyboard.press('Enter');
  await scanTo((el) => el.speak === '確定');
  await page.keyboard.press('Enter');
  await expect(page.locator('.pk__found-line')).toBeVisible();
});
