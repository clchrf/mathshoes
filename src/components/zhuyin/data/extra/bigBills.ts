// Readings for 皮夾 (big-bills: 100, 500 and 1000 元 bills). Checked against
// 教育部《國語辭典簡編本》: 鈔 ㄔㄠ (紙鈔 ㄓˇ ㄔㄠ, 大鈔 ㄉㄚˋ ㄔㄠ), 夾 ㄐㄧㄚˊ
// (皮夾 ㄆㄧˊ ㄐㄧㄚˊ), 壺 ㄏㄨˊ (水壺 ㄕㄨㄟˇ ㄏㄨˊ), 傘 ㄙㄢˇ (雨傘 ㄩˇ ㄙㄢˇ);
// each has one reading there. 數 the verb is ㄕㄨˇ (數 ㄕㄨˇ「計算」) where
// core would read the noun ㄕㄨˋ; only phrases of three or more characters,
// so no other meaning matches. To be proofread before release.
export const CHARS: Record<string, string> = {
  鈔: 'ㄔㄠ',
  夾: 'ㄐㄧㄚˊ',
  壺: 'ㄏㄨˊ',
  傘: 'ㄙㄢˇ',
};

export const PHRASES: Record<string, string> = {
  // 數 the verb: 數大錢 (the rung's name), 數紙鈔和錢幣, 一張一張數, 一百一百數
  數大錢: 'ㄕㄨˇ ㄉㄚˋ ㄑㄧㄢˊ',
  數紙鈔: 'ㄕㄨˇ ㄓˇ ㄔㄠ',
  一張一張數: 'ㄧ ㄓㄤ ㄧ ㄓㄤ ㄕㄨˇ',
  一百一百數: 'ㄧ ㄅㄞˇ ㄧ ㄅㄞˇ ㄕㄨˇ',
};
