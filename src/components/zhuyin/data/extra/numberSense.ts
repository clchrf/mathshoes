// Zhuyin for the number-sense lessons (點數辨識、數量比較、數量守恆實驗室、
// 數字小青蛙). Taiwan MOE《國語辭典》readings; 一/不 in their original tones;
// neutral tone written with a leading ˙. STATUS: drafted with AI assistance —
// must be proofread by a person before public release.

export const CHARS: Record<string, string> = {
  蓋: 'ㄍㄞˋ',
  猜: 'ㄘㄞ',
  檢: 'ㄐㄧㄢˇ',
  查: 'ㄔㄚˊ',
  辨: 'ㄅㄧㄢˋ',
  齊: 'ㄑㄧˊ',
  易: 'ㄧˋ',
  難: 'ㄋㄢˊ',
  另: 'ㄌㄧㄥˋ',
  扣: 'ㄎㄡˋ',
  限: 'ㄒㄧㄢˋ',
  制: 'ㄓˋ',
  決: 'ㄐㄩㄝˊ',
  虛: 'ㄒㄩ',
  佔: 'ㄓㄢˋ',
  擠: 'ㄐㄧˇ',
  亂: 'ㄌㄨㄢˋ',
  守: 'ㄕㄡˇ',
  恆: 'ㄏㄥˊ',
  依: 'ㄧ',
  閉: 'ㄅㄧˋ',
  身: 'ㄕㄣ',
  越: 'ㄩㄝˋ',
  階: 'ㄐㄧㄝ',
  電: 'ㄉㄧㄢˋ',
  刻: 'ㄎㄜˋ',
  弧: 'ㄏㄨˊ',
  並: 'ㄅㄧㄥˋ',
};

/** Context readings: 數 as a verb (to count) is ㄕㄨˇ. */
export const PHRASES: Record<string, string> = {
  一個一個數: 'ㄧ ㄍㄜˋ ㄧ ㄍㄜˋ ㄕㄨˇ',
  一格一格數: 'ㄧ ㄍㄜˊ ㄧ ㄍㄜˊ ㄕㄨˇ',
  一邊數: 'ㄧ ㄅㄧㄢ ㄕㄨˇ',
  往右數: 'ㄨㄤˇ ㄧㄡˋ ㄕㄨˇ',
  往左數: 'ㄨㄤˇ ㄗㄨㄛˇ ㄕㄨˇ',
  數的是: 'ㄕㄨˇ ˙ㄉㄜ ㄕˋ',
  鈕扣: 'ㄋㄧㄡˇ ㄎㄡˋ',
  守恆: 'ㄕㄡˇ ㄏㄥˊ',
};
