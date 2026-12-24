import { describe, expect, it } from 'vitest';
import { numberToChinese, placeValue, fromPlaceValue, compareQuantities, isEven } from './numbers';
import { decompositions, makeTenPlan, fairShare, packTens, columnAddition, columnSubtraction, moveOnLine, complementTo } from './operations';
import { toSpeechText } from './speechText';

describe('numberToChinese (Taiwan Mandarin)', () => {
  it.each([
    [0, '零'],
    [7, '七'],
    [10, '十'],
    [13, '十三'],
    [20, '二十'],
    [43, '四十三'],
    [99, '九十九'],
    [100, '一百'],
    [101, '一百零一'],
    [110, '一百一十'],
    [1005, '一千零五'],
  ])('%i → %s', (n, s) => expect(numberToChinese(n)).toBe(s));
  it('rejects non-integers', () => expect(() => numberToChinese(1.5)).toThrow());
});

describe('place value', () => {
  it('splits and rebuilds', () => {
    expect(placeValue(23)).toEqual({ hundreds: 0, tens: 2, ones: 3 });
    expect(placeValue(32)).toEqual({ hundreds: 0, tens: 3, ones: 2 });
    expect(placeValue(0)).toEqual({ hundreds: 0, tens: 0, ones: 0 });
    expect(placeValue(100)).toEqual({ hundreds: 1, tens: 0, ones: 0 });
    for (let n = 0; n <= 999; n++) {
      const p = placeValue(n);
      expect(fromPlaceValue(p.tens, p.ones, p.hundreds)).toBe(n);
    }
  });
  it('23 and 32 differ only in digit positions', () => {
    expect(placeValue(23).tens).toBe(placeValue(32).ones);
  });
});

describe('comparison keeps fixed spatial meaning', () => {
  it('left / same / right', () => {
    expect(compareQuantities(6, 7)).toBe('right');
    expect(compareQuantities(5, 5)).toBe('same');
    expect(compareQuantities(8, 6)).toBe('left');
    expect(compareQuantities(0, 0)).toBe('same');
  });
});

describe('composition', () => {
  it('every split of 7 sums to 7', () => {
    const d = decompositions(7);
    expect(d).toHaveLength(8);
    expect(d[0]).toEqual([0, 7]);
    expect(d[3]).toEqual([3, 4]);
    d.forEach(([a, b]) => expect(a + b).toBe(7));
  });
  it('zero has one split', () => expect(decompositions(0)).toEqual([[0, 0]]));
  it('complements to ten', () => {
    expect(complementTo(10, 7)).toBe(3);
    expect(complementTo(10, 10)).toBe(0);
    expect(() => complementTo(10, 11)).toThrow();
  });
});

describe('make ten', () => {
  it('8 + 5 → 8 + 2 + 3 → 10 + 3 → 13', () => {
    const p = makeTenPlan(8, 5);
    expect(p.fill).toBe(2);
    expect(p.rest).toBe(3);
    expect(p.sum).toBe(13);
    expect(p.lines).toEqual(['8＋5', '8＋2＋3', '10＋3', '13']);
  });
  it('works for every valid pair', () => {
    for (let a = 1; a <= 9; a++)
      for (let b = 1; b <= 9; b++) {
        if (a + b <= 10) {
          expect(() => makeTenPlan(a, b)).toThrow();
          continue;
        }
        const p = makeTenPlan(a, b);
        expect(a + p.fill).toBe(10);
        expect(10 + p.rest).toBe(a + b);
      }
  });
});

describe('fair share, odd/even, packing', () => {
  it('shares with remainder', () => {
    expect(fairShare(7, 2)).toEqual({ each: 3, remainder: 1 });
    expect(fairShare(9, 3)).toEqual({ each: 3, remainder: 0 });
    expect(fairShare(0, 2)).toEqual({ each: 0, remainder: 0 });
  });
  it('even numbers share into two equal groups', () => {
    for (let n = 0; n <= 20; n++) expect(fairShare(n, 2).remainder === 0).toBe(isEven(n));
  });
  it('packing ten preserves the number', () => {
    for (let n = 0; n <= 100; n++) {
      const p = packTens(n);
      expect(p.tens * 10 + p.ones).toBe(n);
      expect(p.ones).toBeLessThan(10);
    }
  });
});

describe('column addition', () => {
  it('28 + 15 = 43 with one carry into the tens', () => {
    const r = columnAddition(28, 15);
    expect(r.result).toBe(43);
    expect(r.columns[0]).toMatchObject({ place: 'ones', a: 8, b: 5, total: 13, digit: 3, carryOut: 1 });
    expect(r.columns[1]).toMatchObject({ place: 'tens', a: 2, b: 1, carryIn: 1, total: 4, digit: 4, carryOut: 0 });
    expect(r.hasCarry).toBe(true);
  });
  it('no carry', () => expect(columnAddition(23, 14).hasCarry).toBe(false));
  it('99 + 1 carries twice', () => {
    const r = columnAddition(99, 1);
    expect(r.result).toBe(100);
    expect(r.columns.map((c) => c.carryOut)).toEqual([1, 1]);
  });
  it('digits rebuild the result for all two-digit pairs', () => {
    for (let a = 0; a <= 99; a += 7)
      for (let b = 0; b <= 99; b += 3) {
        const r = columnAddition(a, b);
        const last = r.columns[r.columns.length - 1];
        const digits = r.columns.reduce((acc, c, i) => acc + c.digit * 10 ** i, 0) + last.carryOut * 10 ** r.columns.length;
        expect(digits).toBe(a + b);
      }
  });
});

describe('column subtraction', () => {
  it('42 − 17 = 25 with one borrow', () => {
    const r = columnSubtraction(42, 17);
    expect(r.result).toBe(25);
    expect(r.columns[0]).toMatchObject({ place: 'ones', top: 2, bottom: 7, borrowed: 1, workingTop: 12, digit: 5 });
    expect(r.columns[1]).toMatchObject({ place: 'tens', top: 4, bottom: 1, lent: 1, workingTop: 3, digit: 2 });
  });
  it('100 − 1 borrows across a zero', () => {
    const r = columnSubtraction(100, 1);
    expect(r.result).toBe(99);
    expect(r.columns.map((c) => c.digit)).toEqual([9, 9, 0]);
  });
  it('no negative results in v1', () => expect(() => columnSubtraction(3, 5)).toThrow());
  it('digits rebuild the result', () => {
    for (let a = 0; a <= 99; a += 5)
      for (let b = 0; b <= a; b += 4) {
        const r = columnSubtraction(a, b);
        expect(r.columns.reduce((acc, c, i) => acc + c.digit * 10 ** i, 0)).toBe(a - b);
      }
  });
});

describe('number line', () => {
  it('moves and stays in range', () => {
    expect(moveOnLine(4, 3, 0, 10)).toBe(7);
    expect(moveOnLine(1, -3, 0, 10)).toBe(0);
    expect(moveOnLine(9, 5, 0, 10)).toBe(10);
  });
});

describe('speech text', () => {
  it.each([
    ['3＋4＝7', '三加四等於七'],
    ['8 + 5 = 13', '八 加 五 等於 十三'],
    ['42－17＝25', '四十二減十七等於二十五'],
    ['有 23 顆', '有 二十三 顆'],
    ['7', '七'],
    ['0', '零'],
    ['一整隻手和 2 根手指', '一整隻手和 兩根手指'],
    ['拿 2 盒和 3 顆', '拿 兩盒和 三 顆'],
    ['要往上 2 層。', '要往上 兩層。'],
    ['這一小段要做 2 件事', '這一小段要做 兩件事'],
    ['車上有 2 位', '車上有 兩位'],
    ['2 樓', '二 樓'], // a floor is an ordinal: 二樓, not 兩樓
    ['2 個十和 3 個一', '兩個十和 三 個一'],
    ['敲了 2 下', '敲了 兩下'],
    ['第 2 個', '第 二 個'],
    ['12 個', '十二 個'],
    ['2＋2＝4', '二加二等於四'],
    ['22 顆', '二十二 顆'],
    // clock times: 兩點, 兩點半 (Taiwan Mandarin); other hours keep their numeral
    ['2 點', '兩點'],
    ['2 點半', '兩點半'],
    ['12 點', '十二 點'],
    ['從 2 點到 5 點', '從 兩點到 五 點'],
    ['3 個小時', '三 個小時'],
    ['2 個小時', '兩個小時'],
    ['第 2 點', '第 二 點'],
    ['給 2 點點', '給 二 點點'], // 點點 is the leopard cat, not a time
    ['短針指著 2，長針指著 12。', '短針指著 二，長針指著 十二。'],
    // the textbook form 幾時幾分: 2 時 is 兩時, like 兩點 (owner decision 2026-12-23)
    ['2 時 15 分', '兩時 十五 分'],
    ['課本上寫成 2 時 50 分。', '課本上寫成 兩時 五十 分。'],
    ['2 時', '兩時'],
    ['2時', '兩時'],
    ['12 時 2 分', '十二 時 零二 分'], // 12 時 keeps its numeral
    // one-digit minutes read with 零 (owner decision 2026-12-23)
    ['2 點 2 分', '兩點 零二 分'],
    ['3 點 5 分', '三 點 零五 分'],
    ['2 時 9 分', '兩時 零九 分'],
    ['7 點 10 分', '七 點 十 分'],
    ['長針走一大格是 5 分。', '長針走一大格是 五 分。'],
    ['你選了 4 分。', '你選了 四 分。'],
    ['往前 1 分', '往前 一 分'],
    ['1 個小時 5 分', '一 個小時 五 分'],
    ['給點點 2 分', '給點點 二 分'],
    ['第 2 時', '第 二 時'],
    ['3＋2 時，先想一想', '三加二 時，先想一想'], // 時 here is "when", not a clock time
    ['數到 2 時候', '數到 二 時候'],
    ['過了 2 時間', '過了 二 時間'],
    ['有 2 時鐘', '有 二 時鐘'],
    // money up to 1000 元 (皮夾, N-2-5): a leading 2 before 百 or 千 is 兩, as Taiwan says it
    ['500 元', '五百 元'],
    ['1000 元', '一千 元'],
    ['2 張 100 元', '兩張 一百 元'],
    ['200 元', '兩百 元'],
    ['250 元', '兩百五十 元'],
    ['100、200、300', '一百、兩百、三百'],
    ['100＋100＝200', '一百加一百等於兩百'],
    ['120 元', '一百二十 元'],
    ['第 200 個', '第 二百 個'],
  ])('%s → %s', (input, out) => expect(toSpeechText(input)).toBe(out));
});
