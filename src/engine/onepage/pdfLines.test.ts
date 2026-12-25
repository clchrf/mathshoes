import { describe, expect, it } from 'vitest';
import { documentText, pageText, plainHan, type PdfTextItem } from './pdfLines';
import { splitProblems } from './split';

/** A piece of text at (x, y) in a 12pt font; CJK characters are 12 wide, others 6. */
function item(str: string, x: number, y: number, size = 12): PdfTextItem {
  const width = Array.from(str).reduce((w, c) => w + (/[\p{Script=Han}，。、？！：；（）]/u.test(c) ? size : size / 2), 0);
  return { str, x, y, width, height: size };
}

describe('pageText', () => {
  it('puts pieces on the same baseline into one line, left to right', () => {
    const items = [item('顆蘋果。', 120, 700), item('小明有', 40, 700), item('5', 80, 700)];
    expect(pageText(items, 1)).toBe('小明有 5 顆蘋果。');
  });

  it('joins CJK pieces that touch without a space', () => {
    expect(pageText([item('小明', 40, 700), item('有', 64, 700)], 1)).toBe('小明有');
  });

  it('keeps lines top to bottom and a tall gap as a blank line', () => {
    const items = [item('2. 7 + 8 =', 40, 600), item('1. 3 + 4 =', 40, 700), item('答：', 40, 682)];
    expect(pageText(items, 1)).toBe('1. 3 + 4 =\n答：\n\n2. 7 + 8 =');
  });

  it('drops pieces that are only zhuyin, so they never make lines of their own', () => {
    const items = [item('小', 40, 700), item('ㄒ', 53, 708, 4), item('ㄧ', 53, 704, 4), item('ㄠˇ', 53, 700, 4), item('明', 60, 700), item('ㄇㄧㄥˊ', 73, 700, 4)];
    expect(pageText(items, 1)).toBe('小明');
  });

  it('joins a line the PDF wrapped at the right edge, not one that ends a sentence', () => {
    const wide = '小明有一盒彩色筆，他送給弟弟和妹妹';
    const items = [
      item(`1. ${wide}`, 40, 700),
      item('各 6 枝，還剩幾枝？', 52, 684),
      item('2. 一共有幾枝？', 40, 668),
    ];
    expect(pageText(items, 1)).toBe(`1. ${wide}各 6 枝，還剩幾枝？\n2. 一共有幾枝？`);
  });

  it('starts a new line where problems are printed side by side', () => {
    const items = [item('1. 23 + 45 =', 40, 700), item('2. 67 - 28 =', 300, 700)];
    expect(pageText(items, 1)).toBe('1. 23 + 45 =\n2. 67 - 28 =');
    expect(splitProblems(pageText(items, 1))).toEqual(['23 + 45 =', '67 - 28 =']);
  });

  it('leaves out the page number at the bottom or top', () => {
    expect(pageText([item('1. 9 + 9 =', 40, 700), item('- 2 -', 280, 40)], 2)).toBe('1. 9 + 9 =');
    expect(pageText([item('第 3 頁', 280, 800), item('1. 9 + 9 =', 40, 700)], 3)).toBe('1. 9 + 9 =');
    // a number that is not this page's number stays
    expect(pageText([item('1. 9 + 9 =', 40, 700), item('18', 40, 684)], 2)).toBe('1. 9 + 9 =\n18');
  });

  it('is empty for a page with no text (a scanned page)', () => {
    expect(pageText([], 1)).toBe('');
    expect(pageText([item('   ', 40, 700)], 1)).toBe('');
  });
});

describe('documentText', () => {
  it('puts a blank line between pages and skips empty pages', () => {
    expect(documentText(['1. 2 + 2 =', '', '2. 3 + 3 ='])).toBe('1. 2 + 2 =\n\n2. 3 + 3 =');
  });
});

describe('plainHan', () => {
  it('turns Kangxi radical look-alikes into ordinary characters, and leaves full-width marks alone', () => {
    expect(plainHan('\u2F00、計算題')).toBe('一、計算題');
    expect(plainHan('\u2F06、應\u2F64題 \u2F29明')).toBe('二、應用題 小明');
    expect(plainHan('81 － 45 = （　）')).toBe('81 － 45 = （　）');
  });

  it('lets a section heading made of radicals be read as one', () => {
    const items = [item('\u2F00、計算題', 40, 700), item('1. 36 + 27 =', 40, 680), item('2. 81 － 45 =', 40, 660)];
    const problems = splitProblems(documentText([pageText(items, 1)]));
    expect(problems).toEqual(['計算題\n36 + 27 =', '計算題\n81 － 45 =']);
  });
});
