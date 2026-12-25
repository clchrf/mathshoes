// Grade-3+ readings (docs/ROADMAP.md, batch 0): numbers to 億, decimals,
// fractions, 負, 餘 and the capacity / weight / length units. Table-driven:
// written → what is said. Spaces are pauses only, so they are dropped here.
// The ★ rows of the plan's reading table still need a teacher's confirmation.
import { describe, expect, it } from 'vitest';
import { numberToChinese } from './numbers';
import { decimalToSpeech, fractionToSpeech, readNotation, toSpeechText } from './speechText';

const said = (t: string) => toSpeechText(t).replace(/\s+/g, '');

describe('numberToChinese: 萬 and 億 with Taiwan zero rules', () => {
  it.each([
    [9999, '九千九百九十九'],
    [10000, '一萬'],
    [10005, '一萬零五'],
    [10010, '一萬零一十'],
    [10015, '一萬零一十五'],
    [10100, '一萬零一百'],
    [11000, '一萬一千'],
    [12345, '一萬二千三百四十五'],
    [20300, '二萬零三百'],
    [100000, '十萬'],
    [150000, '十五萬'],
    [100005, '十萬零五'],
    [110000, '十一萬'],
    [301200, '三十萬一千二百'],
    [1000000, '一百萬'],
    [1100000, '一百一十萬'],
    [10000000, '一千萬'],
    [99999999, '九千九百九十九萬九千九百九十九'],
    [100000000, '一億'],
    [100000005, '一億零五'],
    [100010000, '一億零一萬'],
    [101000000, '一億零一百萬'],
    [110000000, '一億一千萬'],
    [100001000, '一億零一千'],
    [1500000000, '十五億'],
  ])('%i → %s', (n, s) => expect(numberToChinese(n)).toBe(s));

  it('keeps every reading under 10000 the same as before', () => {
    // spot checks of the old rules (math.test.ts has the full list)
    expect(numberToChinese(110)).toBe('一百一十');
    expect(numberToChinese(1005)).toBe('一千零五');
    expect(numberToChinese(3050)).toBe('三千零五十');
    expect(numberToChinese(2000)).toBe('二千');
  });

  it('reads negatives with 負 and leaves huge numbers as digits', () => {
    expect(numberToChinese(-3)).toBe('負三');
    expect(numberToChinese(-10005)).toBe('負一萬零五');
    expect(numberToChinese(1e12)).toBe('1000000000000');
  });
});

describe('fractionToSpeech and decimalToSpeech', () => {
  it.each([
    [2, 3, '三分之二'],
    [1, 2, '二分之一'],
    [7, 5, '五分之七'],
    [3, 10, '十分之三'],
  ])('%i/%i → %s', (a, b, s) => expect(fractionToSpeech(a, b)).toBe(s));

  it.each([
    ['0.5', '零點五'],
    ['3.25', '三點二五'],
    ['12.05', '十二點零五'],
    ['2.5', '二點五'],
    ['10.05', '十點零五'],
    ['200.5', '兩百點五'],
  ])('%s → %s', (t, s) => expect(decimalToSpeech(t)).toBe(s));
});

describe('toSpeechText: grade-3+ notation (written → said)', () => {
  it.each([
    // big numbers
    ['10000', '一萬'],
    ['10005', '一萬零五'],
    ['20300', '兩萬零三百'],
    ['20000 元', '兩萬元'],
    ['200000', '二十萬'],
    ['2000000', '兩百萬'],
    ['200000000', '兩億'],
    ['22000', '兩萬二千'],
    ['301200', '三十萬一千二百'],
    ['9999 再多 1 是 10000', '九千九百九十九再多一是一萬'],
    ['10,000', '一萬'],
    ['1,250,000', '一百二十五萬'],
    ['第 20000 名', '第二萬名'],
    // decimals
    ['0.5', '零點五'],
    ['3.25', '三點二五'],
    ['12.05', '十二點零五'],
    ['2.5 公斤', '二點五公斤'],
    ['0.2 公尺', '零點二公尺'],
    ['1.5 + 0.5 = 2', '一點五加零點五等於二'],
    // fractions
    ['2/3', '三分之二'],
    ['1/2 個', '二分之一個'],
    ['2/5 + 1/5 = 3/5', '五分之二加五分之一等於五分之三'],
    ['1 − 2/5 = 3/5', '一減五分之二等於五分之三'],
    ['1 2/3', '一又三分之二'],
    ['2又3/4', '二又四分之三'],
    ['2 又 3/4', '二又四分之三'],
    // negatives
    ['−3', '負三'],
    ['-3', '負三'],
    ['5 − (−3)', '五減負三'],
    ['3 − −2', '三減負二'],
    ['溫度是 −3 度', '溫度是負三度'],
    ['−2/3', '負三分之二'],
    ['−0.5', '負零點五'],
    // division with a remainder
    ['17 ÷ 5 = 3…2', '十七除以五等於三餘二'],
    ['17 ÷ 5 = 3 … 2', '十七除以五等於三餘二'],
    ['17÷5=3……2', '十七除以五等於三餘二'],
    ['17 ÷ 5 = 3...2', '十七除以五等於三餘二'],
    ['22 ÷ 4 = 5 … 2', '二十二除以四等於五餘二'],
    ['17 ÷ 5 = 3 餘 2', '十七除以五等於三餘二'],
    ['18 ÷ 3 = 6', '十八除以三等於六'],
    // units: 兩 before them, like 公分
    ['2 公升', '兩公升'],
    ['2 毫升', '兩毫升'],
    ['2 公斤', '兩公斤'],
    ['2 公克', '兩公克'],
    ['2 毫米', '兩毫米'],
    ['2 公里', '兩公里'],
    ['2 平方公分', '兩平方公分'],
    ['2 秒', '兩秒'],
    ['2 分鐘', '兩分鐘'],
    ['1 公升 = 1000 毫升', '一公升等於一千毫升'],
    ['1 公升 300 毫升 + 500 毫升', '一公升三百毫升加五百毫升'],
    ['2000 公克', '兩千公克'],
    ['200 毫升', '兩百毫升'],
    ['12 公斤', '十二公斤'],
    ['1 公斤和 1000 公克一樣重', '一公斤和一千公克一樣重'],
  ])('%s → %s', (t, s) => expect(said(t)).toBe(s));
});

describe('toSpeechText: what must not change', () => {
  it.each([
    // the old readings
    ['3＋4＝7', '三加四等於七'],
    ['12－5', '十二減五'],
    ['30 − 3', '三十減三'],
    ['2 個十', '兩個十'],
    ['第 2 個', '第二個'],
    ['2 點 5 分', '兩點零五分'],
    ['點點', '點點'],
    ['2 月 2 日', '二月二日'],
    ['2 分', '二分'],
    ['2000', '兩千'],
    ['3050', '三千零五十'],
    ['200 元', '兩百元'],
    // not notation
    ['1、2、3……', '一、二、三……'],
    ['1、2、3……10', '一、二、三……十'],
    ['2026/12/25', '兩千零二十六/十二/二十五'],
    ['N-3-4', 'N-三減四'],
    ['A1–I12', 'A一–I十二'],
  ])('%s → %s', (t, s) => expect(said(t)).toBe(s));

  it('readNotation leaves text without notation alone', () => {
    for (const t of ['數一數有幾個', '3＋4＝7', '2 點 5 分', '第 2 天', '1、2、3……']) expect(readNotation(t)).toBe(t);
  });
});

describe('toSpeechText: math brackets are read through; a note in brackets is its own phrase', () => {
  const say = (t: string) => toSpeechText(t).replace(/\s+/g, '');
  it('reads math brackets without a pause', () => {
    expect(say('5 − (−3)')).toBe('五減負三');
    expect(say('(3 + 4) × 2 = 14')).toBe('三加四乘以二等於十四');
  });
  it('keeps the pause around a note and an answer blank', () => {
    expect(say('盒子（一盒 10 顆）')).toBe('盒子，一盒十顆');
    expect(say('81 − 45 = （　）。')).toBe('八十一減四十五等於。');
  });
});
