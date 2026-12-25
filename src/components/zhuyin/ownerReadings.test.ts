import { describe, expect, it } from 'vitest';
import { annotate } from './annotate';

/** The readings the owner decided on 2026-12-24 after the dictionary check (docs/ZHUYIN_CHECK.md). */
const read = (text: string) =>
  annotate(text)
    .filter((t) => t.kind === 'han')
    .map((t) => (t.kind === 'han' ? `${t.char}${t.reading}` : ''))
    .join(' ');

describe('owner decisions on readings (2026-12-24)', () => {
  it.each([
    // 空: "cells left empty" reads ㄎㄨㄥˋ like 空格; "is empty" keeps ㄎㄨㄥ
    ['看看空了幾格。', '空ㄎㄨㄥˋ'],
    ['空幾格，就加幾格。', '空ㄎㄨㄥˋ'],
    ['滿是十，這裡空一格。', '空ㄎㄨㄥˋ'],
    ['有 3 個空格。', '空ㄎㄨㄥˋ'],
    ['十格板還有2個空格。', '空ㄎㄨㄥˋ'],
    ['盒子是空的。', '空ㄎㄨㄥ'],
    ['答案格還空著。', '空ㄎㄨㄥ'],
    // 囉 at the end of a sentence stays ˙ㄌㄨㄛ
    ['開始囉！', '囉˙ㄌㄨㄛ'],
    // 阿嬤 stays ㄚ ㄇㄚˋ
    ['阿嬤', '嬤ㄇㄚˋ'],
  ])('%s has %s', (text, want) => {
    expect(read(text).split(' ')).toContain(want);
  });
});
