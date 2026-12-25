import { describe, expect, it } from 'vitest';
import { annotate } from './annotate';

// Regression tests for the readings fixed when the site's zhuyin was compared
// with 教育部《國語辭典簡編本》 (version 2014_20260929) on 2026-12-24.
// See docs/ZHUYIN_CHECK.md. Every case is text the site shows; only the
// readings the site uses are written here.

/** Readings of all hanzi in `text`, space-separated. */
const read = (text: string) =>
  annotate(text)
    .flatMap((t) => (t.kind === 'han' ? [t.reading] : []))
    .join(' ');
/** Readings of each `ch` in `text`, in order. */
const at = (text: string, ch: string) => annotate(text).flatMap((t) => (t.kind === 'han' && t.char === ch ? [t.reading] : []));

describe('國語辭典簡編本 check (2026-12-24)', () => {
  it('和 is ㄏㄜˊ, also as "and" (owner decision 2026-12-24)', () => {
    expect(read('我和你')).toBe('ㄨㄛˇ ㄏㄜˊ ㄋㄧˇ');
    expect(at('數字和數量', '和')).toEqual(['ㄏㄜˊ']);
    expect(at('大人和孩子各疊一座塔', '和')).toEqual(['ㄏㄜˊ']);
    expect(read('總和')).toBe('ㄗㄨㄥˇ ㄏㄜˊ');
  });

  it('words the dictionary does not read with a neutral tone', () => {
    const cases: Record<string, string> = {
      時候: 'ㄕˊ ㄏㄡˋ',
      地方: 'ㄉㄧˋ ㄈㄤ',
      朋友: 'ㄆㄥˊ ㄧㄡˇ',
      小朋友: 'ㄒㄧㄠˇ ㄆㄥˊ ㄧㄡˇ',
      知道: 'ㄓ ㄉㄠˋ',
      休息: 'ㄒㄧㄡ ㄒㄧˊ',
      衣服: 'ㄧ ㄈㄨˊ',
      漂亮: 'ㄆㄧㄠˋ ㄌㄧㄤˋ',
      力氣: 'ㄌㄧˋ ㄑㄧˋ',
      沒關係: 'ㄇㄟˊ ㄍㄨㄢ ㄒㄧˋ',
      乾淨: 'ㄍㄢ ㄐㄧㄥˋ',
      腦袋: 'ㄋㄠˇ ㄉㄞˋ',
      喇叭: 'ㄌㄚˇ ㄅㄚ',
      舒服: 'ㄕㄨ ㄈㄨˊ',
      熱鬧: 'ㄖㄜˋ ㄋㄠˋ',
      眼睛: 'ㄧㄢˇ ㄐㄧㄥ',
      // 裝一裝、分一分 (added 2026-12-24): 回來 is not neutral either
      拿回來: 'ㄋㄚˊ ㄏㄨㄟˊ ㄌㄞˊ',
    };
    for (const [text, r] of Object.entries(cases)) expect(read(text), text).toBe(r);
    expect(at('家長角落的地方', '方')).toEqual(['ㄈㄤ']);
  });

  it('the main reading, not the 變 variant', () => {
    const cases: Record<string, string> = {
      晚上: 'ㄨㄢˇ ㄕㄤˋ',
      早上: 'ㄗㄠˇ ㄕㄤˋ',
      耳朵: 'ㄦˇ ㄉㄨㄛˇ',
      用耳朵數: 'ㄩㄥˋ ㄦˇ ㄉㄨㄛˇ ㄕㄨˇ',
      窗戶: 'ㄔㄨㄤ ㄏㄨˋ',
      葡萄: 'ㄆㄨˊ ㄊㄠˊ',
      蘿蔔糕: 'ㄌㄨㄛˊ ㄅㄛˊ ㄍㄠ',
      哎呀: 'ㄞ ㄧㄚ',
    };
    for (const [text, r] of Object.entries(cases)) expect(read(text), text).toBe(r);
  });

  it('words the dictionary reads with a neutral tone', () => {
    const cases: Record<string, string> = {
      名字: 'ㄇㄧㄥˊ ˙ㄗ',
      位子: 'ㄨㄟˋ ˙ㄗ',
      筷子: 'ㄎㄨㄞˋ ˙ㄗ',
      繩子: 'ㄕㄥˊ ˙ㄗ',
      豆子: 'ㄉㄡˋ ˙ㄗ',
      點子: 'ㄉㄧㄢˇ ˙ㄗ',
      桶子: 'ㄊㄨㄥˇ ˙ㄗ',
      娃娃: 'ㄨㄚˊ ˙ㄨㄚ',
      星星: 'ㄒㄧㄥ ˙ㄒㄧㄥ',
      手指頭: 'ㄕㄡˇ ㄓˇ ˙ㄊㄡ',
      // 裝一裝、分一分 (added 2026-12-24)
      籃子: 'ㄌㄢˊ ˙ㄗ',
      袋子: 'ㄉㄞˋ ˙ㄗ',
      盤子: 'ㄆㄢˊ ˙ㄗ',
    };
    for (const [text, r] of Object.entries(cases)) expect(read(text), text).toBe(r);
    // 個位 (ones place) must not take 位 from 位子
    expect(at('七個位子，坐了五個人。', '子')).toEqual(['˙ㄗ']);
    expect(at('個位上面有幾顆', '位')).toEqual(['ㄨㄟˋ']);
  });

  it('characters with a single reading in the dictionary', () => {
    expect(at('播放', '播')).toEqual(['ㄅㄛˋ']);
    expect(read('重播')).toBe('ㄔㄨㄥˊ ㄅㄛˋ');
    expect(at('擲骰子', '擲')).toEqual(['ㄓˊ']);
    expect(at('這個檔案打不開。', '檔')).toEqual(['ㄉㄤˇ']);
    expect(at('括號裡是另一種寫法', '括')).toEqual(['ㄍㄨㄚ']);
    expect(at('還差幾個', '差')).toEqual(['ㄔㄚ']);
    expect(read('偏好')).toBe('ㄆㄧㄢ ㄏㄠˋ');
  });

  it('polyphones by meaning in site sentences', () => {
    expect(at('先數一數十格板：上面一排是 5 個。', '數')).toEqual(['ㄕㄨˇ', 'ㄕㄨˇ']);
    expect(at('往右數就要加，往左數就要減。', '數')).toEqual(['ㄕㄨˇ', 'ㄕㄨˇ']);
    expect(at('按「聽一聽」，數一數「咚」幾下。', '數')).toEqual(['ㄕㄨˇ', 'ㄕㄨˇ']);
    expect(at('多 1 個的算式也想得出來。', '得')).toEqual(['˙ㄉㄜ']);
    expect(read('不留空隙地排好')).toBe('ㄅㄨˋ ㄌㄧㄡˊ ㄎㄨㄥˋ ㄒㄧˋ ˙ㄉㄜ ㄆㄞˊ ㄏㄠˇ');
    expect(at('一支接一支量桌子邊，量了 3 次', '量')).toEqual(['ㄌㄧㄤˊ', 'ㄌㄧㄤˊ']);
    expect(at('看看數量了沒有', '量')).toEqual(['ㄌㄧㄤˋ']);
    // 當 "to use as / serve as" is ㄉㄤ; only the words 當作／當成 are ㄉㄤˋ
    for (const text of ['一個紙箱當公車', '一支筷子當一份', '用蛋盒當十格板', '用五和十當好幫手', '當早餐店的小店員'])
      expect(at(text, '當'), text).toEqual(['ㄉㄤ']);
    expect(at('把筷子當成一份', '當')).toEqual(['ㄉㄤˋ']);
    expect(at('用五和十當作好幫手', '當')).toEqual(['ㄉㄤˋ']);
    expect(at('選項固定為「左邊｜一樣多｜右邊」', '為')).toEqual(['ㄨㄟˊ']);
    expect(at('按鈕之間空大一點', '空')).toEqual(['ㄎㄨㄥˋ']);
    expect(at('格子是空的', '空')).toEqual(['ㄎㄨㄥ']);
    expect(at('多行中文', '行')).toEqual(['ㄏㄤˊ']);
    // 乘法花圃 (times-tables): 種 to plant ㄓㄨㄥˋ, kinds ㄓㄨㄥˇ; 為 as in 作為 ㄨㄟˊ;
    // 數 the verb ㄕㄨˇ, the noun in 數字 ㄕㄨˋ
    expect(at('花一排一排種，每排一樣多。', '種')).toEqual(['ㄓㄨㄥˋ']);
    expect(at('每個乘法都有好幾種想法', '種')).toEqual(['ㄓㄨㄥˇ']);
    expect(at('課綱說「以熟練為目標」', '為')).toEqual(['ㄨㄟˊ']);
    expect(at('五個五個數：5、10、15。', '數')).toEqual(['ㄕㄨˇ']);
    expect(at('看看每一格的最後一個數字', '數')).toEqual(['ㄕㄨˋ']);
  });

  it('乘法花圃 words as in the dictionary', () => {
    expect(read('乘法花圃')).toBe('ㄔㄥˊ ㄈㄚˇ ㄏㄨㄚ ㄆㄨˇ');
    expect(read('熟練')).toBe('ㄕㄡˊ ㄌㄧㄢˋ');
    expect(read('有把握')).toBe('ㄧㄡˇ ㄅㄚˇ ㄨㄛˋ');
    expect(read('規律')).toBe('ㄍㄨㄟ ㄌㄩˋ');
    expect(read('框框')).toBe('ㄎㄨㄤ ㄎㄨㄤ');
    expect(read('虛線')).toBe('ㄒㄩ ㄒㄧㄢˋ');
    expect(read('問號')).toBe('ㄨㄣˋ ㄏㄠˋ');
    expect(read('限時測驗')).toBe('ㄒㄧㄢˋ ㄕˊ ㄘㄜˋ ㄧㄢˋ');
    expect(read('計分')).toBe('ㄐㄧˋ ㄈㄣ');
    expect(at('混在一起', '混')).toEqual(['ㄏㄨㄣˋ']);
    expect(at('個位圈起來', '圈')).toEqual(['ㄑㄩㄢ']);
  });

  it('皮夾 words as in the dictionary', () => {
    const cases: Record<string, string> = {
      皮夾: 'ㄆㄧˊ ㄐㄧㄚˊ',
      紙鈔: 'ㄓˇ ㄔㄠ',
      大鈔: 'ㄉㄚˋ ㄔㄠ',
      錢幣: 'ㄑㄧㄢˊ ㄅㄧˋ',
      找錢: 'ㄓㄠˇ ㄑㄧㄢˊ',
      換錢: 'ㄏㄨㄢˋ ㄑㄧㄢˊ',
      價錢: 'ㄐㄧㄚˋ ㄑㄧㄢˊ',
      客人: 'ㄎㄜˋ ㄖㄣˊ',
      水壺: 'ㄕㄨㄟˇ ㄏㄨˊ',
      雨傘: 'ㄩˇ ㄙㄢˇ',
      書包: 'ㄕㄨ ㄅㄠ',
      球鞋: 'ㄑㄧㄡˊ ㄒㄧㄝˊ',
      玩具: 'ㄨㄢˊ ㄐㄩˋ',
      故事: 'ㄍㄨˋ ㄕˋ',
      回來: 'ㄏㄨㄟˊ ㄌㄞˊ',
      部分: 'ㄅㄨˋ ㄈㄣˋ',
    };
    for (const [w, r] of Object.entries(cases)) expect(read(w), w).toBe(r);
    // 百 ㄅㄞˇ (not the literary ㄅㄛˊ); 張 ㄓㄤ; 數 the verb ㄕㄨˇ
    expect(at('一張一百元', '百')).toEqual(['ㄅㄞˇ']);
    expect(at('一張一張數，看紙鈔上的數字', '數')).toEqual(['ㄕㄨˇ', 'ㄕㄨˋ']);
    expect(at('數大錢', '數')).toEqual(['ㄕㄨˇ']);
    expect(at('數紙鈔和錢幣時', '數')).toEqual(['ㄕㄨˇ']);
    expect(at('再一百一百數。', '數')).toEqual(['ㄕㄨˇ']);
  });
});
