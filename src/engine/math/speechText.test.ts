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
