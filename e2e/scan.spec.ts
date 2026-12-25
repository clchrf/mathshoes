import { expect, test, type Page } from '@playwright/test';

function openAt(page: Page, settings: Record<string, unknown>) {
  return page.addInitScript((settings) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify(settings));
    const lp = { stepIndex: 5, completed: false, doneSteps: [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { 'balls-explore': lp }, assessment: null, recent: [] }));
  }, settings);
}

/** Open the lesson and wait for its own file (pages load when first opened), so no press lands before it. */
async function openLesson(page: Page) {
  await page.goto('/learn/balls-explore');
  await page.locator('.lesson__stage').waitFor();
}

/** Press Space until the lit item matches, like a child with one "next" key. */
async function scanTo(page: Page, match: (el: { tag: string; value: string; speak: string }) => boolean, max = 40) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(' ');
    const el = await page.evaluate(() => {
      const a = document.activeElement as HTMLInputElement;
      return { tag: a.tagName, value: a.value ?? '', speak: a.getAttribute('data-speak') ?? '' };
    });
    if (match(el)) return;
  }
  throw new Error('never lit');
}

test('one key to move, one key to choose: a lesson answer can be chosen and confirmed with Space and Enter', async ({ page }) => {
  await openAt(page, { scanMode: 'keys' });
  await openLesson(page);
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  await scanTo(page, (el) => el.tag === 'INPUT' && el.value === '7');
  // the lit option has the visible frame (on its label)
  await expect(page.locator('[data-scan-current]')).toHaveCount(1);
  await expect(page.locator('[data-scan-current]')).toContainText('7');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: '7' })).toBeChecked();
  // still select → confirm, with 重新選 available
  await scanTo(page, (el) => el.speak === '確定');
  await page.keyboard.press('Enter');
  await expect(page.locator('.lesson__feedback')).toContainText('對了');
  // only one item is ever lit
  await page.keyboard.press(' ');
  await expect(page.locator('[data-scan-current]')).toHaveCount(1);
});

test('scanning a whole step and the next: the light starts on the task, never on 返回, and follows real focus', async ({ page }) => {
  await openAt(page, { scanMode: 'keys' });
  await openLesson(page);
  // wait until scanning is listening, or the first press lands before it
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  await page.keyboard.press(' ');
  // the first lit item is part of the task, not the tool bar
  await expect(page.locator('[data-scan-current]')).not.toHaveAttribute('data-speak', '返回');
  await scanTo(page, (el) => el.tag === 'INPUT' && el.value === '7');
  await page.keyboard.press('Enter');
  await scanTo(page, (el) => el.speak === '確定');
  await page.keyboard.press('Enter');
  // after answering, the locked options are skipped
  await scanTo(page, (el) => el.speak === '下一步');
  await page.keyboard.press('Enter');
  // new step: focus is on the heading, so nothing is lit and Enter cannot choose an unlit thing
  await expect(page.locator('[data-scan-current]')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/learn\/balls-explore/);
  await expect(page.locator('[data-scan-current]')).toHaveCount(1);
  await expect(page.locator('[data-scan-current]')).not.toHaveAttribute('data-speak', '返回');
});

test('after answering, locked choices are not lit', async ({ page }) => {
  await openAt(page, { scanMode: 'keys' });
  await openLesson(page);
  await scanTo(page, (el) => el.tag === 'INPUT' && el.value === '7');
  await page.keyboard.press('Enter');
  await scanTo(page, (el) => el.speak === '確定');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press(' ');
    expect(await page.evaluate(() => (document.activeElement as HTMLInputElement).type)).not.toBe('radio');
  }
});

test('automatic scanning moves the light by itself', async ({ page }) => {
  await openAt(page, { scanMode: 'auto', scanSeconds: 1.5 });
  await openLesson(page);
  await expect(page.locator('[data-scan-current]')).toHaveCount(1, { timeout: 4000 });
  const first = await page.evaluate(() => document.activeElement?.outerHTML);
  await page.waitForTimeout(1700);
  const second = await page.evaluate(() => document.activeElement?.outerHTML);
  expect(second).not.toBe(first);
});

test('scanning is off by default and Space keeps its normal meaning', async ({ page }) => {
  await openLesson(page);
  await expect(page.locator('html')).not.toHaveAttribute('data-scan', /.+/);
  await page.keyboard.press(' ');
  await expect(page.locator('[data-scan-current]')).toHaveCount(0);
});

test('automatic scanning waits the full time again after every press', async ({ page }) => {
  await openAt(page, { scanMode: 'auto', scanSeconds: 2 });
  await openLesson(page);
  await expect(page.locator('[data-scan-current]')).toHaveCount(1, { timeout: 4000 });
  await page.waitForTimeout(1500);
  await page.keyboard.press('Shift'); // not a scan key: nothing happens
  const lit = () => page.evaluate(() => document.querySelector('[data-scan-current]')?.outerHTML ?? '');
  // choose the lit item (a number option): then the light must stay at least ~2 s
  await scanToAuto(page);
  await page.waitForTimeout(150); // picking an answer moves the light to 確定 first
  const after = await lit();
  await page.waitForTimeout(1200);
  expect(await lit()).toBe(after);
});

async function scanToAuto(page: Page) {
  for (let i = 0; i < 40; i++) {
    const v = await page.evaluate(() => (document.activeElement as HTMLInputElement).value ?? '');
    if (v === '6' || v === '7' || v === '8') {
      await page.keyboard.press(' ');
      return;
    }
    await page.waitForTimeout(250);
  }
  throw new Error('no option lit');
}

// Outside lessons too, the light starts on the task — not on 回到…, 重新開始 or a
// mode switch that would start the activity over.
for (const route of ['/town/party', '/town/lift', '/town/bus', '/play/fossil', '/play/space', '/play/fairshare']) {
  test(`one key: the first lit item on ${route} is part of the task, not a tool or a mode switch`, async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ scanMode: 'keys' }));
    });
    await page.goto(route);
    await page.locator('h1').first().waitFor();
    await page.keyboard.press(' ');
    const lit = await page.evaluate(() => {
      const el = document.querySelector('[data-scan-current]');
      const MODES = ['今天想怎麼幫忙？', '要挖多少骨頭？', '選一個任務', '要整理哪一個鞋櫃？', '怎麼加燃料？', '飛多遠？'];
      const legend = el?.closest('fieldset')?.querySelector('legend')?.textContent?.replace(/[ㄅ-ㄩˊˇˋ˙\s]/g, '') ?? '';
      return {
        text: el?.getAttribute('data-speak') ?? el?.textContent?.slice(0, 20),
        inMain: !!el?.closest('main'),
        inActivityHeader: !!el?.closest('.activity-head'),
        modeSwitch: MODES.some((m) => legend.includes(m.replace('？', ''))),
      };
    });
    expect(lit.inMain, JSON.stringify(lit)).toBe(true);
    expect(lit.inActivityHeader, JSON.stringify(lit)).toBe(false);
    expect(lit.modeSwitch, JSON.stringify(lit)).toBe(false);
  });
}

test('one key: the tools moved after the task are still reached — after the task, before the site header', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ scanMode: 'keys' }));
  });
  await page.goto('/town/party');
  await page.locator('h1').first().waitFor();
  await page.locator('.town-party').waitFor(); // the place's own file has loaded
  const seen: string[] = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press(' ');
    const where = await page.evaluate(() => {
      const el = document.querySelector('[data-scan-current]');
      if (!el) return 'none';
      if (el.closest('.site-header')) return 'header';
      if (el.closest('[data-scan-group="tools"]')) return `tools:${el.getAttribute('data-speak') ?? el.textContent?.trim().slice(0, 8)}`;
      return 'task';
    });
    if (seen.at(-1) !== where) seen.push(where);
    if (where === 'header') break;
  }
  const firstTool = seen.findIndex((w) => w.startsWith('tools:'));
  const header = seen.indexOf('header');
  expect(seen[0]).toBe('task');
  expect(firstTool).toBeGreaterThan(0);
  expect(header).toBeGreaterThan(firstTool);
  for (const name of ['回到小鎮', '分糖果', '發氣球']) expect(seen.some((w) => w.startsWith('tools:') && w.includes(name)), `${name} in ${seen.join(' | ')}`).toBe(true);
});

test('fewer presses per answer: a new question starts on the answers, and picking one moves the light to 確定', async ({ page }) => {
  await openAt(page, { scanMode: 'keys' });
  await openLesson(page);
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  // the first press lights something in the task area, not 聽題目 or 看動畫說明
  await page.keyboard.press(' ');
  await expect(page.locator('.lesson__stage [data-scan-current], .lesson__stage[data-scan-current]')).toHaveCount(1);
  await scanTo(page, (el) => el.tag === 'INPUT' && el.value === '7');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: '7' })).toBeChecked();
  // the light is already on 確定: one more Enter confirms
  await expect(page.locator('[data-scan-current]')).toHaveAttribute('data-speak', '確定');
  await page.keyboard.press('Enter');
  await expect(page.locator('.lesson__feedback')).toContainText('對了');
});

test('a two-switch interface that sends 1 and 2 works without any key combination', async ({ page }) => {
  await openAt(page, { scanMode: 'keys', scanKeys: 'digits' });
  await openLesson(page);
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('1');
    const v = await page.evaluate(() => (document.activeElement as HTMLInputElement).value);
    if (v === '7') break;
  }
  await page.keyboard.press('2');
  await expect(page.getByRole('radio', { name: '7' })).toBeChecked();
  await page.keyboard.press('2');
  await expect(page.locator('.lesson__feedback')).toContainText('對了');
});

test('分組掃描: on 學習設定 each group is one stop; choosing a closed group opens it and goes in; 離開這一組 comes back', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ scanMode: 'keys' }));
  });
  await page.goto('/settings');
  await page.locator('h1').first().waitFor();
  const lit = () =>
    page.evaluate(() => {
      const el = document.querySelector('[data-scan-current]');
      return { block: el?.getAttribute('data-scan-block') ?? null, speak: el?.getAttribute('data-speak') ?? '', open: (el as HTMLDetailsElement | null)?.open ?? null };
    });

  // the groups are the stops: a handful of presses reaches 誤觸保護 (closed)
  const stops: string[] = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press(' ');
    const now = await lit();
    if (now.block) stops.push(now.block);
    if (now.block === '誤觸保護') break;
  }
  expect(stops.slice(0, 3)).toEqual(['注音和文字', '朗讀', '畫面和操作']);
  expect(stops).toContain('誤觸保護');
  expect((await lit()).open).toBe(false);

  // choose: the group opens and the light goes to its first item
  await page.keyboard.press('Enter');
  await expect(page.locator('details[data-scan-block="誤觸保護"]')).toHaveAttribute('open', '');
  const inside = await page.evaluate(() => !!document.querySelector('[data-scan-current]')?.closest('details[data-scan-block="誤觸保護"]'));
  expect(inside).toBe(true);
  await expect(page.locator('[data-scan-exit]')).toBeVisible();

  // next … until 離開這一組, then choose it: back on the group
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press(' ');
    if ((await lit()).speak === '離開這一組') break;
    // the lit item is never under the fixed 離開這一組 button
    const covered = await page.evaluate(() => {
      const a = document.querySelector('[data-scan-current]')!.getBoundingClientRect();
      const b = document.querySelector('[data-scan-exit]')!.getBoundingClientRect();
      return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
    });
    expect(covered).toBe(false);
  }
  expect((await lit()).speak).toBe('離開這一組');
  await page.keyboard.press('Enter');
  expect((await lit()).block).toBe('誤觸保護');
  await expect(page.locator('[data-scan-exit]')).toHaveCount(0);
});

test('分組掃描: on the skill map each stage is one closed fold and one stop; going in opens it and reaches its lessons', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ scanMode: 'keys' }));
  });
  await page.goto('/map');
  await page.locator('h1').first().waitFor();
  const lit = () => page.evaluate(() => document.querySelector('[data-scan-current]')?.getAttribute('data-scan-block') ?? document.activeElement?.getAttribute('data-speak') ?? '');
  await page.keyboard.press(' ');
  const first = await lit();
  expect(first.length).toBeGreaterThan(0);
  expect(await page.evaluate(() => !!document.querySelector('details[data-scan-block][data-scan-current]'))).toBe(true);
  // a whole round of the page is far fewer stops than its links
  const seen = new Set<string>();
  for (let i = 0; i < 30; i++) {
    seen.add(await lit());
    await page.keyboard.press(' ');
  }
  const links = await page.locator('main a[href]').count();
  expect(seen.size).toBeLessThan(links);
  // go into a stage: the light lands on one of its lesson links
  while (!(await page.evaluate(() => !!document.querySelector('details[data-scan-block][data-scan-current]')))) await page.keyboard.press(' ');
  await page.keyboard.press('Enter');
  // going in opens the stage's fold; the light then moves through what is inside
  expect(await page.evaluate(() => !!document.querySelector('details[data-scan-block][open]'))).toBe(true);
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!document.querySelector('[data-scan-current]')?.matches('a[href]'))); i++) await page.keyboard.press(' ');
  expect(await page.evaluate(() => !!document.querySelector('[data-scan-current]')?.closest('details[data-scan-block]') && document.querySelector('[data-scan-current]')?.matches('a[href]'))).toBe(true);
});
