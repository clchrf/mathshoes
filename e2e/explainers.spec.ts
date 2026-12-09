import { expect, test, type Page } from '@playwright/test';

// Every lesson step with an animated explanation.
// after: offered only once the step's goal is met (explainerAfter).
const STEPS: Array<{ lesson: string; index: number; step: string; title: string; after?: boolean }> = [
  { lesson: 'balls-explore', index: 0, step: 'count', title: '一個一個數' },
  { lesson: 'make-ten', index: 0, step: 'look', title: '湊十：8＋5' },
  { lesson: 'base-ten', index: 1, step: '', title: '十個一換成一個十' },
  { lesson: 'number-line-frog', index: 2, step: 'add', title: '加法：往右跳' },
  { lesson: 'number-line-frog', index: 3, step: 'subtract', title: '減法：往左跳', after: true },
  { lesson: 'column-add', index: 3, step: '', title: '十個一換成一個十' },
  { lesson: 'column-sub', index: 3, step: 'exchange', title: '不夠減：拆一個十' },
  { lesson: 'compare', index: 2, step: 'pair-up', title: '一個對一個配對' },
  { lesson: 'conservation', index: 3, step: 'circle', title: '拉開了，有沒有變多？', after: true },
  { lesson: 'dot-cards', index: 4, step: 'five-and-two', title: '分組，一眼看出來' },
  { lesson: 'fair-share', index: 1, step: 'give', title: '輪流一次給一片' },
  { lesson: 'part-whole', index: 4, step: 'pattern', title: '分成兩份：5的組合', after: true },
];

/** Open a lesson at a step, optionally with that step already done. */
async function openStep(page: Page, lesson: string, index: number, doneStep?: string) {
  await page.addInitScript(
    ({ lesson, index, doneStep }) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
      const lp = { stepIndex: index, completed: false, doneSteps: doneStep ? [doneStep] : [], widgetState: {}, hintLevels: {}, updatedAt: 1 };
      localStorage.setItem('mathshoes:v1:progress', JSON.stringify({ version: 1, skills: {}, lessons: { [lesson]: lp }, assessment: null, recent: [] }));
    },
    { lesson, index, doneStep: doneStep ?? null },
  );
  await page.goto(`/learn/${lesson}`);
}

for (const s of STEPS) {
  test(`explainer ${s.lesson} step ${s.index + 1}: right one, fits 320px, zhuyin, final frames with motion off`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openStep(page, s.lesson, s.index, s.after ? s.step : undefined);
    const open = page.locator('[data-speak="看動畫說明"]');
    await expect(open).toBeVisible();
    await open.click();
    if (s.title) await expect(page.locator('.explainer')).toHaveAttribute('aria-label', `動畫說明：${s.title}`);
    const frames = await page.locator('.explainer__dots li').count();
    expect(frames).toBeGreaterThan(1);
    for (let f = 0; f < frames; f++) {
      const r = await page.evaluate(() => {
        const ex = document.querySelector('.explainer')!;
        const er = ex.getBoundingClientRect();
        const out = [...ex.querySelectorAll('*')].filter((e) => {
          const b = e.getBoundingClientRect();
          return b.width > 0 && (b.right > er.right + 1 || b.left < er.left - 1);
        }).length;
        const btns = [...ex.querySelectorAll('.explainer__controls .btn')].map((b) => b.getBoundingClientRect());
        let overlap = false;
        for (let i = 0; i < btns.length; i++)
          for (let j = i + 1; j < btns.length; j++) {
            const a = btns[i], c = btns[j];
            if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) overlap = true;
          }
        const running = document
          .getAnimations()
          .filter((a) => a.playState === 'running' && Number(a.effect?.getTiming?.().duration ?? 0) > 0).length;
        // Visible Chinese must go through <Zh> (each character in .zy-han).
        const walker = document.createTreeWalker(ex, NodeFilter.SHOW_TEXT);
        const bare: string[] = [];
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const el = n.parentElement!;
          if (/[一-鿿]/.test(n.textContent ?? '') && !el.closest('.zy-han, .sr-only, [aria-hidden="true"], svg')) bare.push(n.textContent!.trim());
        }
        return { doc: document.documentElement.scrollWidth, out, overlap, running, bare };
      });
      expect(r, `frame ${f + 1}`).toEqual({ doc: 320, out: 0, overlap: false, running: 0, bare: [] });
      if (f < frames - 1) await page.locator('.explainer [data-speak="下一格"]').click();
    }
  });
}

test('a summary explainer is not offered before the child has tried the step', async ({ page }) => {
  for (const s of STEPS.filter((x) => x.after)) {
    await page.context().clearCookies();
    const p = await page.context().newPage();
    await openStep(p, s.lesson, s.index);
    await expect(p.getByRole('heading', { level: 2 })).toBeVisible();
    await expect(p.locator('[data-speak="看動畫說明"]'), s.lesson).toHaveCount(0);
    await p.close();
  }
});

test('borrow-ten keeps tens left of ones; split-five plates sit side by side', async ({ page }) => {
  await openStep(page, 'column-sub', 3);
  await page.locator('[data-speak="看動畫說明"]').click();
  const tens = await page.locator('.exr__place--tens').boundingBox();
  const ones = await page.locator('.exr__place--ones').boundingBox();
  expect(tens!.x + tens!.width).toBeLessThanOrEqual(ones!.x);

  const p = await page.context().newPage();
  await openStep(p, 'part-whole', 4, 'pattern');
  await p.locator('[data-speak="看動畫說明"]').click();
  const plates = p.locator('.exp__plate');
  const a = await plates.nth(0).boundingBox();
  const b = await plates.nth(1).boundingBox();
  expect(a!.x + a!.width).toBeLessThanOrEqual(b!.x);
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(4);
});
