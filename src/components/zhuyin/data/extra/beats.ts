// Zhuyin for 聽聲音數數 (counting beats). Taiwan MOE《國語辭典》readings.
// STATUS: drafted with AI assistance — must be proofread by a person before
// public release.

export const CHARS: Record<string, string> = {
  耳: 'ㄦˇ',
  咚: 'ㄉㄨㄥ',
  仔: 'ㄗˇ',
  敲: 'ㄑㄧㄠ',
  拍: 'ㄆㄞ',
  腳: 'ㄐㄧㄠˇ',
};

export const PHRASES: Record<string, string> = {
  耳朵: 'ㄦˇ ㄉㄨㄛˇ', // 簡編本 main reading (˙ㄉㄨㄛ is its 變 variant)
  仔細: 'ㄗˇ ㄒㄧˋ',
  拍拍手: 'ㄆㄞ ㄆㄞ ㄕㄡˇ',
  腳步: 'ㄐㄧㄠˇ ㄅㄨˋ',
};
