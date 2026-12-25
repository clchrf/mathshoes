import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { spoken, stubSpeech } from './helpers';

type Bar = { thing: string; start: number; length: number };
type Task = { kind: string; answer: number | string; options?: number[]; bar?: Bar; shoe?: number; second?: number; top?: Bar; bottom?: Bar };
type State = { level: number; done: number; task: Task; placed: number; aligned: boolean };

const state = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).games.measure.state as State);
const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);

/**
 * Start with empty storage, plus skills already answered right twice (right
 * answers after a hint count too, owner decision 2026-12-23), so the shell
 * opens the rung after them: [] → 比長短, B7 → 用鞋子量, B7+B8 → 步數, B7–B9 → 尺.
 */
async function start(page: Page, shown: string[], settings: Record<string, unknown> = {}) {
  await page.addInitScript(([ids, set]) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify(set));
    const skills = Object.fromEntries(ids.map((id) => [id, { independent: 2, supported: 0, incorrect: 0, skipped: 0, indDays: ['2026-12-01'], indContexts: ['game:measure'] }]));
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills, lessons: {}, assessment: null, recent: [] }));
  }, [shown, settings] as const);
  await stubSpeech(page);
  await page.goto('/go/measure');
  await page.locator('.msr').waitFor();
}

/** Every name, speech text and visible text outside the answer options and the ruler's printed numbers. */
const exposed = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('main .msr')!.cloneNode(true) as HTMLElement;
    root.querySelectorAll('.choices, [data-part="ruler"]').forEach((e) => e.remove());
    const parts: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
    root.querySelectorAll('[aria-label],[data-speak]').forEach((e) => parts.push(e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
    return parts;
  });
const namesNumber = (parts: string[], n: number) => parts.some((p) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(p));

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

/** Lay shoes with the keyboard (Enter on 放一隻鞋) until they reach the end of the thing. */
async function layShoes(page: Page) {
  await btn(page, '放一隻鞋').focus();
  for (let i = 0; i < 12; i++) {
    // the lane's status goes away once the check is done (fewer or more)
    if ((await page.locator('.msr__status').count()) === 0) return;
    if ((await page.locator('.msr__status').getAttribute('data-lane')) === 'exact') return;
    await page.keyboard.press('Enter');
  }
}

test('量一量 比長短: line up the left ends with a button, then 上面｜一樣長｜下面', async ({ page }) => {
  await start(page, []);
  // slot 0: lined up already, ask 比較長
  let s = await state(page);
  expect(s.task.kind).toBe('compare');
  await expect(btn(page, '對齊左邊')).toHaveCount(0);
  await expect(page.getByRole('radio')).toHaveCount(3);
  expect(await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['top', 'same', 'bottom']);
  await answerByKeyboard(page, String(s.task.answer));
  await expect(page.locator('.msr__found-line')).toBeVisible();
  await expect(btn(page, '下一個')).toBeFocused();
  await page.keyboard.press('Enter');
  // slot 1: not lined up — no answers until 對齊左邊
  s = await state(page);
  expect(s.aligned).toBe(false);
  await expect(page.getByRole('radio')).toHaveCount(0);
  await expect(page.locator('.msr-board svg')).toHaveAttribute('aria-label', /沒有對齊/);
  await btn(page, '對齊左邊').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.msr-board svg')).toHaveAttribute('aria-label', /對齊了/);
  await expect(page.getByRole('radio')).toHaveCount(3);
  await answerByKeyboard(page, String(s.task.answer));
  await expect(page.locator('.msr__found-line')).toContainText('對齊左邊以後');
});

test('量一量 用鞋子量: 放一隻鞋｜拿走一隻 lay shoes heel to toe; nothing names the count before 確定', async ({ page }) => {
  await start(page, ['B7'], { speechMode: 'all' }); // 點擊朗讀 on
  const s = await state(page);
  expect(s.task.kind).toBe('shoes');
  const n = Number(s.task.answer);
  await expect(btn(page, '拿走一隻')).toBeDisabled();
  await expect(page.locator('.msr__status')).toHaveAttribute('data-lane', 'empty');
  expect(namesNumber(await exposed(page), n)).toBe(false);
  // tap the picture: it says what is there, not how long
  await page.locator('.msr-board').click();
  await expect.poll(async () => (await spoken(page)).some((t) => t.includes('號鞋來量'))).toBe(true);
  await layShoes(page);
  await expect(page.locator('.msr__status')).toHaveAttribute('data-lane', 'exact');
  await expect(page.locator('[data-part="lane-shoe"]')).toHaveCount(n);
  await expect(page.locator('[data-part="check-badge"]')).toHaveCount(1);
  // one too many, then take it away again
  await page.keyboard.press('Enter');
  await expect(page.locator('.msr__status')).toHaveAttribute('data-lane', 'over');
  await btn(page, '拿走一隻').click();
  await expect(page.locator('.msr__status')).toHaveAttribute('data-lane', 'exact');
  expect(namesNumber(await exposed(page), n)).toBe(false);
  // no speech so far named the answer (speech turns digits into words, so check the found line is not there)
  expect((await spoken(page)).some((t) => t.includes('剛好排到'))).toBe(false);
  await answerByKeyboard(page, String(n));
  await expect(page.locator('.msr__found-line')).toContainText(`${n} 隻`);
});

test('量一量 步數: hints 3 and 4 draw footprints and number the first steps; axe finds nothing', async ({ page }) => {
  await start(page, ['B7', 'B8']);
  const s = await state(page);
  expect(s.task.kind).toBe('steps');
  const n = Number(s.task.answer);
  for (let i = 0; i < 3; i++) await btn(page, '提示').click();
  await expect(page.locator('[data-part="footprint"]')).toHaveCount(n);
  expect(namesNumber(await exposed(page), n)).toBe(false);
  await btn(page, '提示').click();
  await expect(page.locator('[data-part="step-strip"] [data-part="num"]')).toHaveText(['0', '1', '2']);
  expect(namesNumber(await exposed(page), n)).toBe(false);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
  await answerByKeyboard(page, String(n));
  await expect(page.locator('.msr__found-line')).toContainText(`${n} 步長`);
});

test('量一量 尺: from 0, then not from 0 (end − start); a piece ends with one finding', async ({ page }) => {
  await start(page, ['B7', 'B8', 'B9']);
  for (let i = 0; i < 4; i++) {
    const s = await state(page);
    expect(s.task.kind).toBe('ruler');
    const bar = s.task.bar!;
    expect(bar.start > 0).toBe(i >= 2);
    if (i === 2) {
      // a wrong answer first: the end number, when it is offered
      const end = bar.start + bar.length;
      if (s.task.options!.includes(end)) {
        await page.locator(`input[type=radio][value="${end}"]`).check({ force: true });
        await btn(page, '確定').click();
        await expect(page.locator('.msr[data-solved="false"]')).toBeVisible();
        await btn(page, '重新選').click();
      }
    }
    await answerByKeyboard(page, String(s.task.answer));
    if (bar.start > 0) await expect(page.locator('.msr__equation')).toHaveText(`${bar.start + bar.length}－${bar.start}＝${bar.length}`);
    else await expect(page.locator('.msr__equation')).toHaveCount(0);
    await page.keyboard.press('Enter'); // 下一個 / 完成這一小段 has the focus
  }
  await expect(btn(page, '再一小段')).toBeVisible();
  await expect(page.locator('main')).toContainText('剛剛你發現了');
  await expect(page.locator('main')).not.toContainText('剛剛你發現了：剛剛你發現了');
});

test('量一量 用鞋子量: predict fewer or more, then lay the other shoe to check', async ({ page }) => {
  await start(page, ['B7']);
  for (let i = 0; i < 3; i++) {
    const s = await state(page);
    await layShoes(page);
    await answerByKeyboard(page, String(s.task.answer));
    await page.keyboard.press('Enter');
  }
  const s = await state(page);
  expect(s.task.kind).toBe('fewer');
  expect(await page.getByRole('radio').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toEqual(['fewer', 'same', 'more']);
  await answerByKeyboard(page, String(s.task.answer));
  await expect(btn(page, '放一隻鞋')).toBeFocused();
  await layShoes(page);
  await expect(page.locator('.msr__found-line')).toBeVisible();
  await expect(btn(page, '完成這一小段')).toBeFocused();
});

test('量一量: the tile is on the 數鞋步道 page', async ({ page }) => {
  await start(page, []);
  await page.goto('/place/path');
  await page.locator('h1').first().waitFor();
  const tile = page.locator('li[data-activity="measure"]');
  await expect(tile).toBeVisible();
  await tile.locator('.world-tile__pick').click();
  await tile.locator('a[href^="/go/measure"]').click();
  await page.locator('.msr').waitFor();
});

test('量一量 on a 320px phone: every answer stays inside its button (比長短 answers stack, 上面 on top)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await start(page, []);
  await page.getByRole('radio').first().waitFor();
  const boxes = await page.locator('.choice').evaluateAll((els) =>
    els.map((c) => {
      const label = c.querySelector('.choice__label') as HTMLElement;
      const cs = getComputedStyle(c);
      const r = c.getBoundingClientRect();
      return { fits: label.scrollWidth <= c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1, top: r.top };
    }),
  );
  expect(boxes.every((b) => b.fits)).toBe(true);
  // stacked like the picture: 上面… above 一樣長 above 下面…
  expect(boxes[0].top).toBeLessThan(boxes[1].top);
  expect(boxes[1].top).toBeLessThan(boxes[2].top);
});
