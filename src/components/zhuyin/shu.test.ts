import { describe, expect, it } from 'vitest';
import { annotate } from './annotate';

/** The readings of every 數 in a sentence, in order. */
const shu = (text: string) => (annotate(text) as Array<{ kind: string; char?: string; reading?: string | null }>).filter((t) => t.kind === 'han' && t.char === '數').map((t) => t.reading);

// 數 is a polyphone: ㄕㄨˇ when counting (verb), ㄕㄨˋ for a number (noun).
describe('數: verb ㄕㄨˇ vs noun ㄕㄨˋ in site sentences', () => {
  it.each([
    ['我們再看一次。可以一顆一顆數，也可以先看五顆的那一組。', ['ㄕㄨˇ']],
    ['再聽一次。每聽到一下，就在心裡數一個數。', ['ㄕㄨˇ', 'ㄕㄨˋ']],
    ['一起數：咚是一、咚是二……', ['ㄕㄨˇ']],
    ['可以從上面開始，一排一排數。', ['ㄕㄨˇ']],
    ['每打一個勾，你就數一個。', ['ㄕㄨˇ']],
    ['先想著五，再往後數到七：六、七。數了幾下？', ['ㄕㄨˇ', 'ㄕㄨˇ']],
    ['音效關掉了：看十格板，也可以數。', ['ㄕㄨˇ']],
    ['也可以數一數桌上的東西。', ['ㄕㄨˇ', 'ㄕㄨˇ']],
    ['用耳朵數數看。', ['ㄕㄨˇ', 'ㄕㄨˇ']],
    ['再數數看。', ['ㄕㄨˇ', 'ㄕㄨˇ']],
    ['從 9 往回數 3 個。', ['ㄕㄨˇ']],
    ['一盒是十顆。先數盒子，再數外面的。', ['ㄕㄨˇ', 'ㄕㄨˇ']],
    ['看著數', ['ㄕㄨˇ']],
    ['10、20、30……一箱一箱數。', ['ㄕㄨˇ']],
    // nouns stay ㄕㄨˋ
    ['分給兩個人剛剛好、不會剩下的數是偶數', ['ㄕㄨˋ', 'ㄕㄨˋ']],
    ['數字和數量一起改變', ['ㄕㄨˋ', 'ㄕㄨˋ']],
    ['學數學的一小步', ['ㄕㄨˋ']],
  ])('%s', (text, expected) => {
    expect(shu(text)).toEqual(expected);
  });
});
