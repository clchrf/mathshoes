import { describe, expect, it } from 'vitest';
import { annotate } from '../../components/zhuyin/annotate';

/** reading given to 數 inside `text` */
function shuReading(text: string): Array<string | null> {
  return annotate(text).flatMap((t) => (t.kind === 'han' && t.char === '數' ? [t.reading] : []));
}

describe('數 in town texts', () => {
  it('reads 數 as a verb (ㄕㄨˇ) when counting and as a noun (ㄕㄨˋ) in the name', () => {
    expect(shuReading('兩隻兩隻數：2、4')).toEqual(['ㄕㄨˇ']);
    expect(shuReading('從 35 往上數，十元十元數到 50')).toEqual(['ㄕㄨˇ', 'ㄕㄨˇ']);
    expect(shuReading('兩個兩個數、單雙數')).toEqual(['ㄕㄨˇ', 'ㄕㄨˋ']);
    expect(shuReading('數鞋小鎮')).toEqual(['ㄕㄨˋ']);
    // 太空任務
    expect(shuReading('可以伸出手指頭幫忙數。')).toEqual(['ㄕㄨˇ']);
    expect(shuReading('看看會經過哪些數')).toEqual(['ㄕㄨˋ']);
  });
});
