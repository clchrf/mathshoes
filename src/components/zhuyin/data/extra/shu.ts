// 數 as a verb (ㄕㄨˇ, to count) in contexts the site uses; on its own 數 is
// read as the noun ㄕㄨˋ (a number). Found by scanning every site string for
// 數 read as ㄕㄨˋ next to a counting verb. Taiwan MOE《國語辭典》readings.
// STATUS: drafted with AI assistance — must be proofread by a person before
// public release.

export const CHARS: Record<string, string> = {};

export const PHRASES: Record<string, string> = {
  // 先數 would otherwise take 數 and leave 一數 to the noun default
  先數一數: 'ㄒㄧㄢ ㄕㄨˇ ㄧ ㄕㄨˇ',
  一顆一顆數: 'ㄧ ㄎㄜ ㄧ ㄎㄜ ㄕㄨˇ',
  一根一根數: 'ㄧ ㄍㄣ ㄧ ㄍㄣ ㄕㄨˇ',
  一排一排數: 'ㄧ ㄆㄞˊ ㄧ ㄆㄞˊ ㄕㄨˇ',
  也可以數: 'ㄧㄝˇ ㄎㄜˇ ㄧˇ ㄕㄨˇ',
  也可以數一數: 'ㄧㄝˇ ㄎㄜˇ ㄧˇ ㄕㄨˇ ㄧ ㄕㄨˇ',
  數一個數: 'ㄕㄨˇ ㄧ ㄍㄜˋ ㄕㄨˋ',
  你就數一個: 'ㄋㄧˇ ㄐㄧㄡˋ ㄕㄨˇ ㄧ ㄍㄜˋ',
  一起數: 'ㄧ ㄑㄧˇ ㄕㄨˇ',
  數了: 'ㄕㄨˇ ˙ㄌㄜ',
  重複數: 'ㄔㄨㄥˊ ㄈㄨˋ ㄕㄨˇ',
  先數: 'ㄒㄧㄢ ㄕㄨˇ',
  照順序數: 'ㄓㄠˋ ㄕㄨㄣˋ ㄒㄩˋ ㄕㄨˇ',
  用耳朵數: 'ㄩㄥˋ ㄦˇ ㄉㄨㄛˇ ㄕㄨˇ',
  用耳朵數數看: 'ㄩㄥˋ ㄦˇ ㄉㄨㄛˇ ㄕㄨˇ ㄕㄨˇ ㄎㄢˋ',
  數有幾: 'ㄕㄨˇ ㄧㄡˇ ㄐㄧˇ',
  往回數: 'ㄨㄤˇ ㄏㄨㄟˊ ㄕㄨˇ',
  再數數看: 'ㄗㄞˋ ㄕㄨˇ ㄕㄨˇ ㄎㄢˋ',
  看著數: 'ㄎㄢˋ ˙ㄓㄜ ㄕㄨˇ',
  一箱一箱數: 'ㄧ ㄒㄧㄤ ㄧ ㄒㄧㄤ ㄕㄨˇ',
  點數辨識: 'ㄉㄧㄢˇ ㄕㄨˋ ㄅㄧㄢˋ ㄕˋ',
  // v2 sentences (found by the same scan after merging v2)
  個地數: 'ㄍㄜˋ ˙ㄉㄜ ㄕㄨˇ',
  越數越: 'ㄩㄝˋ ㄕㄨˇ ㄩㄝˋ',
  慢慢數: 'ㄇㄢˋ ㄇㄢˋ ㄕㄨˇ',
};
