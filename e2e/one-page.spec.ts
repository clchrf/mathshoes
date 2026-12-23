import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { btn, fresh, spoken, stubSpeech } from './helpers';

// 一題一頁: a grown-up pastes a worksheet (or opens a PDF); the child sees one
// problem per screen; it prints one problem per page. Nothing leaves the browser.

const RAW = '一、計算題\n1. 36 + 27 = （　　）\n2. 81 － 45 = （　　）\n二、應用題\n1. 小明有 35 張貼紙，送給弟弟 12 張，還剩下幾張？';
const EXPECTED = ['計算題\n36 + 27 = （ ）', '計算題\n81 － 45 = （ ）', '應用題\n小明有 35 張貼紙，送給弟弟 12 張，還剩下幾張？'];

/** Fresh storage, the adult check already passed in this session. */
async function asGrownup(page: Page, settings?: Record<string, unknown>) {
  await fresh(page, settings);
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
}

const editBoxes = (page: Page) => page.locator('.op-edit textarea');
const cardLines = (page: Page) => page.locator('.op-card__line > span > .sr-only').allTextContents();
const title = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

async function pasteAndSplit(page: Page, text = RAW) {
  await page.goto('/grownups/one-page');
  await page.getByRole('textbox', { name: '把題目貼在這裡' }).fill(text);
  await btn(page, '分成一題一題').click();
}

/** This site's saved keys and values (the break timer, which counts time, left out). */
const savedNow = (page: Page) =>
  page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k !== 'mathshoes:v1:play-timer').sort().map((k) => [k, localStorage.getItem(k)])));

/** The number of pages in a PDF made by Chromium. */
const pdfPages = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

test('一題一頁: paste a worksheet, split it, the child goes through it, then print', async ({ page }) => {
  await stubSpeech(page);
  await asGrownup(page);
  await pasteAndSplit(page);
  await expect(editBoxes(page)).toHaveCount(3);
  expect(await editBoxes(page).evaluateAll((els) => els.map((e) => (e as HTMLTextAreaElement).value))).toEqual(EXPECTED);
  await expect(page.getByRole('status')).toContainText('分成 3 題');

  // the child's screen
  await page.locator('main a[data-speak="給孩子用"]').click();
  await expect(page).toHaveURL(/\/one-page$/);
  await title(page, '第 1 題');
  expect(await cardLines(page)).toEqual(EXPECTED[0].split('\n'));
  await expect(page.locator('main')).not.toContainText('共');
  // 上一題 bottom-left, 下一題 bottom-right
  const prev = await btn(page, '上一題').boundingBox();
  const next = await btn(page, '下一題').boundingBox();
  expect(prev!.x).toBeLessThan(next!.x);
  expect(Math.abs(prev!.y - next!.y)).toBeLessThan(4);
  await expect(btn(page, '上一題')).toBeDisabled();

  await btn(page, '下一題').click();
  await title(page, '第 2 題');
  expect(await cardLines(page)).toEqual(EXPECTED[1].split('\n'));
  // the title gets the focus, so reading starts at the new problem
  await expect(page.locator('h1')).toBeFocused();

  // 聽題目 goes through the one speech manager; numbers are read in Chinese
  await page.getByRole('button', { name: '聽題目' }).click();
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe('計算題。八十一 減 四十五 等於 。');

  // the four steps: big toggles, a check mark (a shape) when ticked
  const beforeTicks = await savedNow(page);
  await page.locator('label.op-step[data-speak="讀題"]').click();
  await page.locator('label.op-step[data-speak="算"]').click();
  await expect(page.getByRole('checkbox', { name: '讀題' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: '圈數字' })).not.toBeChecked();
  await expect(page.locator('label.op-step.is-on svg')).toHaveCount(2);
  // nothing about the steps is saved: storage is the same as before the ticks
  expect(await savedNow(page)).toEqual(beforeTicks);

  // 幫我把數字圈起來: a ring (outline) around each number; the text and the layout stay the same
  const before = await page.locator('.op-card').evaluate((el) => ({ text: el.textContent, h: el.getBoundingClientRect().height }));
  await btn(page, '幫我把數字圈起來').click();
  await expect(btn(page, '幫我把數字圈起來')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.op-card .zy-ring')).toHaveText(['81', '45']);
  expect(await page.locator('.op-card .zy-ring').first().evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
  const after = await page.locator('.op-card').evaluate((el) => ({ text: el.textContent, h: el.getBoundingClientRect().height }));
  expect(after).toEqual(before);

  // a refresh stays on the same problem, with the rings still on
  await page.reload();
  await title(page, '第 2 題');
  await expect(page.locator('.op-card .zy-ring')).toHaveCount(2);

  await btn(page, '上一題').click();
  await title(page, '第 1 題');
  await btn(page, '下一題').click();
  await btn(page, '下一題').click();
  await title(page, '第 3 題');
  await expect(page.locator('.op-card .zy-ring')).toHaveText(['35', '12']);
  await btn(page, '看完了').click();
  await title(page, '這份題目看完了');

  // printed: one problem per page, or two
  await page.goto('/grownups/one-page/print');
  await expect(page.locator('.op-paper')).toHaveCount(3);
  await expect(page.locator('.op-sheet__box')).toHaveCount(12);
  expect(pdfPages(await page.pdf({ format: 'A4', preferCSSPageSize: true }))).toBe(3);
  await page.locator('label.segmented__option[data-speak="一頁兩題"]').click();
  await expect(page.locator('.op-paper')).toHaveCount(2);
  expect(pdfPages(await page.pdf({ format: 'A4', preferCSSPageSize: true }))).toBe(2);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.op-print > .no-print')).toBeHidden();
  await expect(page.locator('.gu-bar')).toBeHidden();
});

test('一題一頁: a PDF is read in the browser; the numbers and words come out exactly', async ({ page, context, baseURL }) => {
  // make a worksheet PDF with a real Chinese text layer
  const maker = await context.newPage();
  await maker.setContent(
    `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><style>
      body { font-family: "Noto Sans TC", "WenQuanYi Zen Hei", "Noto Sans CJK TC", sans-serif; font-size: 16pt; }
      p { margin: 0 0 14pt; }
    </style></head><body>
      <p>一、計算題</p>
      <p>1. 36 + 27 = （　　）</p>
      <p>2. 81 － 45 = （　　）</p>
      <p>二、應用題</p>
      <p>1. 小明有 35 張貼紙，送給弟弟 12 張，還剩下幾張？</p>
      <p>2. 一盒鉛筆有 12 枝，媽媽買了 3 盒，一共有幾枝？</p>
    </body></html>`,
  );
  const pdf = await maker.pdf({ format: 'A4' });
  await maker.close();

  const elsewhere: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) elsewhere.push(r.url());
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await asGrownup(page);
  await page.goto('/grownups/one-page');
  await page.locator('input[type="file"]').setInputFiles({ name: '學習單.pdf', mimeType: 'application/pdf', buffer: pdf });
  await expect(page.getByRole('status')).toContainText('讀好了', { timeout: 20_000 });
  await expect(editBoxes(page)).toHaveCount(4);
  const values = await editBoxes(page).evaluateAll((els) => els.map((e) => (e as HTMLTextAreaElement).value));
  expect(values[0]).toMatch(/^計算題\n36 \+ 27 = （\s*）$/);
  expect(values[1]).toMatch(/^計算題\n81 － 45 = （\s*）$/);
  expect(values[2]).toBe('應用題\n小明有 35 張貼紙，送給弟弟 12 張，還剩下幾張？');
  expect(values[3]).toBe('應用題\n一盒鉛筆有 12 枝，媽媽買了 3 盒，一共有幾枝？');
  // the extracted text is also in the paste box, for the grown-up to see
  await expect(page.getByRole('textbox', { name: '把題目貼在這裡' })).toHaveValue(/小明有 35 張貼紙/);

  // pdf.js and its character maps come from this site, nothing from anywhere else
  expect(elsewhere).toEqual([]);
  expect(errors).toEqual([]);
  const cmap = await page.request.get('/pdfjs/cmaps/UniCNS-UCS2-H.bcmap');
  expect(cmap.status()).toBe(200);
  expect((await cmap.body()).length).toBeGreaterThan(1000);
});

/**
 * A tiny PDF whose Chinese text uses Adobe's predefined UniCNS-UCS2-H
 * encoding and a font that is not embedded (as older Word/Office PDFs do):
 * pdf.js can only read it with the character maps the site serves.
 */
function cmapPdf(lines: string[]): Buffer {
  const hex = (s: string) => Buffer.from(s, 'utf16le').swap16().toString('hex').toUpperCase();
  const content = `BT /F1 20 Tf 72 760 Td 28 TL\n${lines.map((l, i) => `${i ? 'T* ' : ''}<${hex(l)}> Tj`).join('\n')}\nET`;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type0 /BaseFont /MingLiU /Encoding /UniCNS-UCS2-H /DescendantFonts [6 0 R] >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /CIDFontType0 /BaseFont /MingLiU /CIDSystemInfo << /Registry (Adobe) /Ordering (CNS1) /Supplement 0 >> /FontDescriptor 7 0 R /DW 1000 >>',
    '<< /Type /FontDescriptor /FontName /MingLiU /Flags 6 /FontBBox [0 -200 1000 800] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'utf8');
}

test('一題一頁: a PDF that needs character maps (a font that is not embedded) is read too', async ({ page }) => {
  const cmaps: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/pdfjs/cmaps/')) cmaps.push(new URL(r.url()).pathname);
  });
  await asGrownup(page);
  await page.goto('/grownups/one-page');
  await page.locator('input[type="file"]').setInputFiles({ name: 'word.pdf', mimeType: 'application/pdf', buffer: cmapPdf(['1. 小明有 35 張貼紙，還剩幾張？', '2. 一盒鉛筆有 12 枝。']) });
  await expect(page.getByRole('status')).toContainText('讀好了', { timeout: 20_000 });
  expect(await editBoxes(page).evaluateAll((els) => els.map((e) => (e as HTMLTextAreaElement).value))).toEqual(['小明有 35 張貼紙，還剩幾張？', '一盒鉛筆有 12 枝。']);
  expect(cmaps).toContain('/pdfjs/cmaps/UniCNS-UCS2-H.bcmap');
});

test('一題一頁: a .txt file works too, and a PDF without text says so calmly', async ({ page, context }) => {
  await asGrownup(page);
  await page.goto('/grownups/one-page');
  await page.locator('input[type="file"]').setInputFiles({ name: 'sheet.txt', mimeType: 'text/plain', buffer: Buffer.from('(1) 7 + 8 =\n(2) 16 - 9 =\n', 'utf8') });
  await expect(editBoxes(page)).toHaveCount(2);
  expect(await editBoxes(page).evaluateAll((els) => els.map((e) => (e as HTMLTextAreaElement).value))).toEqual(['7 + 8 =', '16 - 9 =']);

  // a "scanned" PDF: only a picture, no text layer
  const maker = await context.newPage();
  await maker.setContent('<!doctype html><body><svg width="400" height="200"><rect x="10" y="10" width="300" height="100" fill="#000"/></svg></body>');
  const pdf = await maker.pdf({ format: 'A4' });
  await maker.close();
  await page.locator('input[type="file"]').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: pdf });
  await expect(page.getByRole('status')).toContainText('沒有讀得到的文字', { timeout: 20_000 });
  // the earlier problems are still there
  await expect(editBoxes(page)).toHaveCount(2);
});

test('一題一頁: one key can reach the steps as one group and go to 下一題', async ({ page }) => {
  await asGrownup(page, { scanMode: 'keys' });
  await pasteAndSplit(page);
  await page.goto('/one-page');
  await title(page, '第 1 題');
  await expect(page.locator('html')).toHaveAttribute('data-scan', 'keys');
  const lit: string[] = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press(' ');
    lit.push(await page.evaluate(() => {
      const el = document.querySelector('[data-scan-current]');
      return el?.getAttribute('data-scan-block') ?? el?.getAttribute('data-speak') ?? '';
    }));
    if (lit.at(-1) === '下一題') break;
  }
  // the four steps are one stop, not four
  expect(lit.filter((x) => x === '一步一步來')).toHaveLength(1);
  expect(lit.filter((x) => ['讀題', '圈數字', '算', '檢查'].includes(x))).toEqual([]);
  expect(lit.at(-1)).toBe('下一題');
  await page.keyboard.press('Enter');
  await title(page, '第 2 題');
});

test('一題一頁: keyboard only', async ({ page }) => {
  await asGrownup(page);
  await pasteAndSplit(page);
  await page.goto('/one-page');
  await title(page, '第 1 題');
  await btn(page, '下一題').focus();
  await page.keyboard.press('Enter');
  await title(page, '第 2 題');
  // a step toggles with Space
  await page.getByRole('checkbox', { name: '檢查' }).focus();
  await page.keyboard.press(' ');
  await expect(page.getByRole('checkbox', { name: '檢查' })).toBeChecked();
});

for (const [route, name] of [
  ['/one-page', 'child'],
  ['/grownups/one-page', 'grown-up'],
  ['/grownups/one-page/print', 'print'],
] as const) {
  test(`一題一頁 axe, 48px buttons and no sideways scroll: ${name}`, async ({ page }) => {
    await asGrownup(page);
    await pasteAndSplit(page);
    await page.goto(route);
    await page.locator('h1').first().waitFor();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(sw, `${route} at ${width}px`).toBeLessThanOrEqual(width);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('main button, main a.btn, header button, main label.op-step, main label.segmented__option')]
          .filter((el) => (el as HTMLElement).offsetParent !== null)
          .map((el) => ({ el: (el.getAttribute('data-speak') ?? el.textContent ?? '').slice(0, 16), r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width < 47.5 || r.height < 47.5)
          .map(({ el, r }) => `${el} ${Math.round(r.width)}x${Math.round(r.height)}`),
      );
      expect(small, `${route} at ${width}px`).toEqual([]);
    }
  });
}
