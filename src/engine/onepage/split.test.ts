import { describe, expect, it } from 'vitest';
import { chineseNumber, cleanText, readMarker, splitPieces, splitProblems } from './split';

/** All characters except whitespace, in order. */
const ink = (s: string) => s.replace(/\s+/g, '');

/** The pieces put back together (numbering included) must be exactly the cleaned text. */
function expectNothingLost(raw: string) {
  const cleaned = cleanText(raw);
  const pieces = splitPieces(cleaned);
  expect(ink(pieces.map((p) => p.marker + p.body).join(''))).toBe(ink(cleaned));
  for (const p of pieces) expect(p.marker + p.body).not.toBe('');
  return pieces;
}

/** Every number and every word of the original problem text is still there, in the same order. */
function expectProblems(raw: string, expected: string[]) {
  expectNothingLost(raw);
  const got = splitProblems(raw);
  expect(got).toEqual(expected);
  for (const p of got) expect(p.trim()).not.toBe('');
}

describe('cleanText', () => {
  it('removes zhuyin and tone marks from PDF text layers, keeps everything else', () => {
    expect(cleanText('小ㄒㄧㄠˇ明ㄇㄧㄥˊ有ㄧㄡˇ 5 顆ㄎㄜ蘋ㄆㄧㄥˊ果ㄍㄨㄛˇ。')).toBe('小明有 5 顆蘋果。');
    expect(cleanText('桌ㄓㄨㄛ ˙子˙ㄗ 上ㄕㄤˋ')).toBe('桌子上');
    // a real space with no zhuyin in it stays
    expect(cleanText('數學練習 姓名：')).toBe('數學練習 姓名：');
    expect(cleanText('ㄅㄆㄇ')).toBe('');
  });

  it('removes a line that was only zhuyin and joins the lines around it', () => {
    expect(cleanText('ㄒㄧㄠˇ ㄇㄧㄥˊ\n小明有\nㄧㄡˇ\n5 顆糖')).toBe('小明有 5 顆糖');
    expect(cleanText('媽媽買了\nㄇㄞˇ ˙ㄌㄜ\n蘋果')).toBe('媽媽買了蘋果');
  });

  it('normalises every kind of space and line break', () => {
    expect(cleanText('1.\t23\u3000+\u00A045 =（\u3000\u3000）\r\n\r\n\r\n\r\n2. 67 － 28 ＝')).toBe('1. 23 + 45 =（ ）\n\n2. 67 － 28 ＝');
    expect(cleanText('  小 明 有 5 顆 \u200B糖  ')).toBe('小 明 有 5 顆 糖');
  });

  it('keeps full-width digits, symbols and blanks exactly', () => {
    const s = '３＋□＝８　答：＿＿＿＿ 個';
    expect(cleanText(s)).toBe('３＋□＝８ 答：＿＿＿＿ 個');
  });

  it('is idempotent', () => {
    const raw = '一、計ㄐㄧˋ算ㄙㄨㄢˋ\n\n\n1.  23 + 45 =\n小 明';
    expect(cleanText(cleanText(raw))).toBe(cleanText(raw));
  });
});

describe('readMarker', () => {
  it('reads the usual question numbers', () => {
    const cases: Array<[string, string, number]> = [
      ['1. 小明', 'arabic', 1],
      ['12．小明', 'arabic', 12],
      ['３、小明', 'arabic', 3],
      ['4）小明', 'arabic', 4],
      ['5) 小明', 'arabic', 5],
      ['(1) 小明', 'paren', 1],
      ['（12）小明', 'paren', 12],
      ['⑶小明', 'paren', 3],
      ['①小明', 'circled', 1],
      ['⑳ 小明', 'circled', 20],
      ['㉑小明', 'circled', 21],
      ['一、計算題', 'cjk', 1],
      ['十二、應用題', 'cjk', 12],
      ['（三）小明', 'cjk-paren', 3],
      ['第1題 小明', 'di', 1],
      ['第十題：小明', 'di', 10],
      ['⒉小明', 'arabic', 2],
    ];
    for (const [line, kind, value] of cases) {
      const m = readMarker(line);
      expect(m, line).not.toBeNull();
      expect(m!.kind, line).toBe(kind);
      expect(m!.value, line).toBe(value);
      expect(m!.text + m!.rest, line).toBe(line);
    }
  });

  it('does not take numbers in the text for question numbers', () => {
    for (const line of ['1.5 公尺長', '3 + 4 = ', '10、20、30、（ ）', '三、四年級一共有 120 人', '(1+2)×3', '23 顆', '一共有幾個？']) {
      expect(readMarker(line), line).toBeNull();
    }
  });

  it('reads Chinese numbers 1–99', () => {
    expect(chineseNumber('一')).toBe(1);
    expect(chineseNumber('十')).toBe(10);
    expect(chineseNumber('十五')).toBe(15);
    expect(chineseNumber('二十')).toBe(20);
    expect(chineseNumber('九十九')).toBe(99);
    expect(chineseNumber('一二')).toBeNull();
    expect(chineseNumber('十十')).toBeNull();
  });
});

describe('splitProblems', () => {
  it('splits 1. 2. 3. and keeps the wording and numbers exactly', () => {
    expectProblems(
      '1. 小明有 35 張貼紙，送給弟弟 12 張，小明還剩下幾張？\n答：＿＿＿＿張\n2. 一盒鉛筆有 12 枝，媽媽買了 3 盒，一共有幾枝？\n3. 23 + 45 = (    )',
      ['小明有 35 張貼紙，送給弟弟 12 張，小明還剩下幾張？\n答：＿＿＿＿張', '一盒鉛筆有 12 枝，媽媽買了 3 盒，一共有幾枝？', '23 + 45 = ( )'],
    );
  });

  it('splits 1、 2、 and full-width numbers', () => {
    expectProblems('１、３＋５＝\n２、９－４＝\n３、哥哥有 15 元，買了一枝 8 元的筆，還剩幾元？', ['３＋５＝', '９－４＝', '哥哥有 15 元，買了一枝 8 元的筆，還剩幾元？']);
  });

  it('splits (1) （2） and ① ②', () => {
    expectProblems('(1) 7 + 8 =\n（2）16 - 9 =\n(3) 40 + 30 =', ['7 + 8 =', '16 - 9 =', '40 + 30 =']);
    expectProblems('①比一比，哪一條繩子比較長？\n②數一數，圖中有幾隻小鳥？', ['比一比，哪一條繩子比較長？', '數一數，圖中有幾隻小鳥？']);
  });

  it('splits 第1題 第2題', () => {
    expectProblems('第1題 停車場有 26 輛車，開走了 9 輛，還有幾輛？\n第2題：50 比 32 多多少？', ['停車場有 26 輛車，開走了 9 輛，還有幾輛？', '50 比 32 多多少？']);
  });

  it('keeps sub-questions (1)(2) with their story under 1. 2.', () => {
    const raw = '1. 小華有 18 顆彈珠。\n(1) 送給妹妹 5 顆，還剩幾顆？\n(2) 再買 10 顆，一共有幾顆？\n2. 一條緞帶長 30 公分，剪掉 12 公分，還剩幾公分？';
    expectProblems(raw, ['小華有 18 顆彈珠。\n(1) 送給妹妹 5 顆，還剩幾顆？\n(2) 再買 10 顆，一共有幾顆？', '一條緞帶長 30 公分，剪掉 12 公分，還剩幾公分？']);
  });

  it('uses 一、二、 as sections and puts the section on each of its problems', () => {
    const raw = '一、計算題：\n1. 36 + 27 =\n2. 81 - 45 =\n二、應用題\n1. 學校有 48 個男生和 39 個女生，一共有幾人？\n2. 公車上有 30 人，下車 14 人，還有幾人？';
    const pieces = expectNothingLost(raw);
    expect(pieces.map((p) => p.role)).toEqual(['heading', 'problem', 'problem', 'heading', 'problem', 'problem']);
    expect(splitProblems(raw)).toEqual([
      '計算題：\n36 + 27 =',
      '計算題：\n81 - 45 =',
      '應用題\n學校有 48 個男生和 39 個女生，一共有幾人？',
      '應用題\n公車上有 30 人，下車 14 人，還有幾人？',
    ]);
  });

  it('lets each section use its own numbering', () => {
    const raw = '一、填填看\n(1) 3 + □ = 10\n(2) □ - 4 = 6\n二、想一想\n① 10 比 7 多幾？';
    expectProblems(raw, ['填填看\n3 + □ = 10', '填填看\n□ - 4 = 6', '想一想\n10 比 7 多幾？']);
  });

  it('treats 一、二、 as problems when nothing is numbered inside them', () => {
    expectProblems('一、小明有 5 顆蘋果，吃了 2 顆，還剩幾顆？\n二、樹上有 8 隻鳥，飛走 3 隻，還有幾隻？', ['小明有 5 顆蘋果，吃了 2 顆，還剩幾顆？', '樹上有 8 隻鳥，飛走 3 隻，還有幾隻？']);
  });

  it('keeps a title before the first number as its own page', () => {
    expectProblems('二年級數學練習 姓名：＿＿＿\n1. 5 + 6 =\n2. 7 + 8 =', ['二年級數學練習 姓名：＿＿＿', '5 + 6 =', '7 + 8 =']);
  });

  it('does not cut at a number that is part of the text', () => {
    expectProblems('1. 數一數，接下去寫：\n10、20、30、（ ）、50\n2. 1.5 公尺和 2 公尺，哪一個比較長？', ['數一數，接下去寫：\n10、20、30、（ ）、50', '1.5 公尺和 2 公尺，哪一個比較長？']);
    expectProblems('1. 三年級有 25 人。\n三、四年級一共有幾人？\n2. 9 + 9 =', ['三年級有 25 人。\n三、四年級一共有幾人？', '9 + 9 =']);
  });

  it('does not cut at a number that jumps out of order', () => {
    expectProblems('1. 小明家在 3 樓。\n8. 是小華家的樓層。\n2. 6 + 7 =', ['小明家在 3 樓。\n8. 是小華家的樓層。', '6 + 7 =']);
  });

  it('starts again at 1 on a new page of the worksheet', () => {
    expectProblems('1. 2 + 2 =\n2. 3 + 3 =\n1. 4 + 4 =\n2. 5 + 5 =', ['2 + 2 =', '3 + 3 =', '4 + 4 =', '5 + 5 =']);
  });

  it('allows a worksheet that starts in the middle (page 2)', () => {
    expectProblems('6. 8 + 5 =\n7. 9 + 4 =', ['8 + 5 =', '9 + 4 =']);
  });

  it('a number on its own line takes the lines below it', () => {
    expectProblems('1.\n小明有 12 元。\n2.\n小華有 20 元。', ['小明有 12 元。', '小華有 20 元。']);
  });

  it('falls back to blank-line paragraphs when there are no numbers', () => {
    expectProblems('小明有 5 顆糖，又買了 4 顆，一共有幾顆？\n\n停車場有 12 輛車，開走 5 輛，還有幾輛？\n\n\n36 + 18 =', [
      '小明有 5 顆糖，又買了 4 顆，一共有幾顆？',
      '停車場有 12 輛車，開走 5 輛，還有幾輛？',
      '36 + 18 =',
    ]);
    expectProblems('一題就好：8 - 3 =', ['一題就好：8 - 3 =']);
  });

  it('strips zhuyin from a PDF text layer before splitting', () => {
    expectProblems('1. 小ㄒㄧㄠˇ明ㄇㄧㄥˊ有ㄧㄡˇ 7 顆ㄎㄜ球ㄑㄧㄡˊ。\n2. 9 + 1 =', ['小明有 7 顆球。', '9 + 1 =']);
  });

  it('never returns empty problems', () => {
    expect(splitProblems('')).toEqual([]);
    expect(splitProblems('   \n\n  ')).toEqual([]);
    expect(splitProblems('1.\n2.\n3. 4 + 4 =')).toEqual(['4 + 4 =']);
    expect(splitProblems('一、\n1. 2 + 3 =')).toEqual(['2 + 3 =']);
  });

  it('keeps every number of a long worksheet, in order', () => {
    const lines = Array.from({ length: 30 }, (_, i) => `${i + 1}. ${i + 10} + ${i * 2} = （  ）`);
    const got = splitProblems(lines.join('\n'));
    expect(got).toHaveLength(30);
    got.forEach((p, i) => expect(p).toBe(`${i + 10} + ${i * 2} = （ ）`));
    expect(ink(got.join(''))).toBe(ink(lines.map((l) => l.replace(/^\d+\. /, '')).join('')));
  });
});
