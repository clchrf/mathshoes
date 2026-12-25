import { describe, expect, it } from 'vitest';
import { toSpeechText } from './speechText';

/** what is said (spaces are pauses only) */
const said = (t: string) => toSpeechText(t).replace(/\s+/g, '');

describe('toSpeechText: a lone 2 counting things is 兩', () => {
  it('reads 2 before these measure words as 兩', () => {
    expect(said('2 對襪子')).toBe('兩對襪子');
    expect(said('跑 2 圈')).toBe('跑兩圈');
    expect(said('分成 2 組')).toBe('分成兩組');
    expect(said('再過 2 天')).toBe('再過兩天');
    expect(said('妹妹 2 歲')).toBe('妹妹兩歲');
    expect(said('長 2 公分')).toBe('長兩公分');
    expect(said('高 2 公尺')).toBe('高兩公尺');
    expect(said('玩了 2 小時')).toBe('玩了兩小時');
    // the ones that already worked
    expect(said('2 個十')).toBe('兩個十');
    expect(said('個位有 2 個一')).toBe('個位有兩個一');
  });

  it('keeps 二 for ordinals, dates and larger numbers', () => {
    expect(said('第2天')).toBe('第二天');
    expect(said('第 2 天')).toBe('第二天');
    expect(said('2 月 2 日')).toBe('二月二日');
    expect(said('12 天')).toBe('十二天');
    expect(said('22 公分')).toBe('二十二公分');
    expect(said('2 分')).toBe('二分');
  });

  it('the column blocks say 兩個一 (ColumnWidget passes digits)', () => {
    expect(said('十進位積木：十位有 4 個十，個位有 2 個一')).toBe('十進位積木：十位有四個十，個位有兩個一');
  });
});

describe('toSpeechText: a note in parentheses is its own short phrase', () => {
  it('pauses before and after it, never runs it into the words around it', () => {
    expect(toSpeechText('盒子（一盒 10 顆）')).toBe('盒子，一盒 十 顆');
    expect(said('太陽爬到最高（中午）以後是下午')).toBe('太陽爬到最高，中午，以後是下午');
    expect(said('十位(十個一)有 3 個')).toBe('十位，十個一，有三個');
  });
  it('one pause, not two, and none at the start or the end', () => {
    expect(said('是上午（太陽在左邊）。')).toBe('是上午，太陽在左邊。');
    expect(said('（先看圖）數一數')).toBe('先看圖，數一數');
    expect(said('好，（再一次）')).toBe('好，再一次');
  });
});

describe('toSpeechText: an answer blank （　） is a pause, not a word', () => {
  it('ends the sentence where the blank is', () => {
    expect(toSpeechText('81 − 45 = （　）。')).toBe('八十一 減 四十五 等於。');
  });
});
