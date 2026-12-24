// Zhuyin for the 小劇場 episodes and the 你怎麼想 game.
// Taiwan Mandarin readings (教育部《國語辭典》). To be proofread by a person.

export const CHARS: Record<string, string> = {
  戴: 'ㄉㄞˋ',
  涼: 'ㄌㄧㄤˊ',
  怕: 'ㄆㄚˋ',
  濕: 'ㄕ',
  磚: 'ㄓㄨㄢ',
  紋: 'ㄨㄣˊ',
  串: 'ㄔㄨㄢˋ',
  珠: 'ㄓㄨ',
  黏: 'ㄋㄧㄢˊ',
  哎: 'ㄞ',
  滾: 'ㄍㄨㄣˇ',
  處: 'ㄔㄨˋ',
  鱗: 'ㄌㄧㄣˊ',
  套: 'ㄊㄠˋ',
  澆: 'ㄐㄧㄠ',
  露: 'ㄌㄨˋ',
};

export const PHRASES: Record<string, string> = {
  // 簡編本 main reading of 哎呀 (ㄞ ˙ㄧㄚ is its 變 variant)
  哎呀: 'ㄞ ㄧㄚ',
  // 露 in everyday speech (露出) is ㄌㄡˋ
  露出: 'ㄌㄡˋ ㄔㄨ',
  // 到處 ㄔㄨˋ (place)
  到處: 'ㄉㄠˋ ㄔㄨˋ',
  // 數 as a verb (count): ㄕㄨˇ
  往回數: 'ㄨㄤˇ ㄏㄨㄟˊ ㄕㄨˇ',
  一步一步數: 'ㄧ ㄅㄨˋ ㄧ ㄅㄨˋ ㄕㄨˇ',
  數起: 'ㄕㄨˇ ㄑㄧˇ',
  // 重 = again: ㄔㄨㄥˊ
  重看: 'ㄔㄨㄥˊ ㄎㄢˋ',
  // 分 = divide/sort: ㄈㄣ
  分好了: 'ㄈㄣ ㄏㄠˇ ˙ㄌㄜ',
  // 長 = grow: ㄓㄤˇ
  長不大: 'ㄓㄤˇ ㄅㄨˋ ㄉㄚˋ',
  // 種 = to plant: ㄓㄨㄥˋ
  來種: 'ㄌㄞˊ ㄓㄨㄥˋ',
  // structural 得: ˙ㄉㄜ
  滾得: 'ㄍㄨㄣˇ ˙ㄉㄜ',
  緊張得: 'ㄐㄧㄣˇ ㄓㄤ ˙ㄉㄜ',
  收得: 'ㄕㄡ ˙ㄉㄜ',
};
