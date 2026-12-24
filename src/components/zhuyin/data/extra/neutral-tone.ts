// Neutral tones (輕聲) checked against 教育部《國語辭典簡編本》 (2014_20260929) on
// 2026-12-24 (docs/ZHUYIN_CHECK.md): words the dictionary reads with a neutral
// second syllable, used in several areas of the site. Words the site once read
// as neutral but the dictionary does not (知道、時候、朋友、地方……) are written
// with their full tone instead. Still to be proofread by a person.

export const CHARS: Record<string, string> = {};

export const PHRASES: Record<string, string> = {
  // 簡編本: 知道 ㄓ ㄉㄠˋ (not neutral)
  知道: 'ㄓ ㄉㄠˋ',
  名字: 'ㄇㄧㄥˊ ˙ㄗ',
  位子: 'ㄨㄟˋ ˙ㄗ', // a seat
  個位子: 'ㄍㄜˋ ㄨㄟˋ ˙ㄗ', // 七個位子: otherwise 個位 (ones place) would take 位
  筷子: 'ㄎㄨㄞˋ ˙ㄗ',
  繩子: 'ㄕㄥˊ ˙ㄗ',
  豆子: 'ㄉㄡˋ ˙ㄗ',
  點子: 'ㄉㄧㄢˇ ˙ㄗ', // an idea
  桶子: 'ㄊㄨㄥˇ ˙ㄗ',
  娃娃: 'ㄨㄚˊ ˙ㄨㄚ',
  // stars in the sky (ㄒㄧㄥ ㄒㄧㄥ is another word: hair turning white)
  星星: 'ㄒㄧㄥ ˙ㄒㄧㄥ',
  // 簡編本: 指頭 ㄓˇ ˙ㄊㄡ
  手指頭: 'ㄕㄡˇ ㄓˇ ˙ㄊㄡ',
  // 得 after a verb is ˙ㄉㄜ (也想得出來)
  想得出: 'ㄒㄧㄤˇ ˙ㄉㄜ ㄔㄨ',
};
