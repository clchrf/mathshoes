// Zhuyin for 小鎮故事題 (story-problems). Taiwan MOE《國語辭典》readings.
// STATUS: drafted with AI assistance — must be proofread by a person before
// public release.

export const CHARS: Record<string, string> = {
  鮪: 'ㄨㄟˇ',
  午: 'ㄨˇ',
  借: 'ㄐㄧㄝˋ',
  鴿: 'ㄍㄜ',
  // 彈 is ㄊㄢˊ in 彈琴; here it only appears in 彈珠 (see PHRASES)
  彈: 'ㄉㄢˋ',
  簿: 'ㄅㄨˋ',
  攤: 'ㄊㄢ',
  芭: 'ㄅㄚ',
  闆: 'ㄅㄢˇ',
  撈: 'ㄌㄠ',
  陣: 'ㄓㄣˋ',
};

export const PHRASES: Record<string, string> = {
  彈珠: 'ㄉㄢˋ ㄓㄨ',
  芭樂: 'ㄅㄚ ㄌㄜˋ',
  老闆: 'ㄌㄠˇ ㄅㄢˇ',
  // 子 as a noun suffix is neutral
  架子: 'ㄐㄧㄚˋ ˙ㄗ',
  攤子: 'ㄊㄢ ˙ㄗ',
  橘子: 'ㄐㄩˊ ˙ㄗ',
  鴿子: 'ㄍㄜ ˙ㄗ',
  早上: 'ㄗㄠˇ ㄕㄤˋ', // 簡編本 main reading (˙ㄕㄤ is its 變 variant)
};
