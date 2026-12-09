// Zhuyin for the column-arithmetic area (直式運算板、直式課程、紙本學習單).
// Taiwan Mandarin readings (教育部《國語辭典》); 一／不 written with their
// original tones; neutral tone starts with ˙. To be proofread by a person.

export const CHARS: Record<string, string> = {
  檢: 'ㄐㄧㄢˇ',
  查: 'ㄔㄚˊ',
  取: 'ㄑㄩˇ',
  輸: 'ㄕㄨ',
  劃: 'ㄏㄨㄚˋ',
  擦: 'ㄘㄚ',
  齊: 'ㄑㄧˊ',
  辦: 'ㄅㄢˋ',
  交: 'ㄐㄧㄠ',
  彩: 'ㄘㄞˇ',
  判: 'ㄆㄢˋ',
  斷: 'ㄉㄨㄢˋ',
  箭: 'ㄐㄧㄢˋ',
  態: 'ㄊㄞˋ',
  叉: 'ㄔㄚ',
  純: 'ㄔㄨㄣˊ',
  無: 'ㄨˊ',
  期: 'ㄑㄧˊ',
  棄: 'ㄑㄧˋ',
  覽: 'ㄌㄢˇ',
  鬆: 'ㄙㄨㄥ',
  附: 'ㄈㄨˋ',
};

export const PHRASES: Record<string, string> = {
  // 數 as a noun (number / place) is ㄕㄨˋ
  位數: 'ㄨㄟˋ ㄕㄨˋ',
  數字: 'ㄕㄨˋ ㄗˋ',
  數字鍵: 'ㄕㄨˋ ㄗˋ ㄐㄧㄢˋ',
  // 調 as "adjust" is ㄊㄧㄠˊ
  調整: 'ㄊㄧㄠˊ ㄓㄥˇ',
  // 得 as a complement marker is neutral
  寫得: 'ㄒㄧㄝˇ ˙ㄉㄜ',
  // 係 in 沒關係 is neutral
  沒關係: 'ㄇㄟˊ ㄍㄨㄢ ˙ㄒㄧ',
  怎麼辦: 'ㄗㄣˇ ˙ㄇㄜ ㄅㄢˋ',
  // 劃掉: cross out
  劃掉: 'ㄏㄨㄚˋ ㄉㄧㄠˋ',
  打叉: 'ㄉㄚˇ ㄔㄚ',
  進位格: 'ㄐㄧㄣˋ ㄨㄟˋ ㄍㄜˊ',
  退位格: 'ㄊㄨㄟˋ ㄨㄟˋ ㄍㄜˊ',
  合起來: 'ㄏㄜˊ ㄑㄧˇ ㄌㄞˊ',
};
