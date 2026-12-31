// Readings for 倒一倒 (capacity, grade 2–3). Checked by script against
// 教育部《國語辭典簡編本》 (2014_20260929) on 2026-12-31: 鍋 ㄍㄨㄛ, 縮 ㄙㄨㄛ
// (縮小 ㄙㄨㄛ ㄒㄧㄠˇ), 罐子 ㄍㄨㄢˋ ˙ㄗ, 水壺 ㄕㄨㄟˇ ㄏㄨˊ, 牛奶 ㄋㄧㄡˊ ㄋㄞˇ,
// 量杯 ㄌㄧㄤˊ ㄅㄟ, 公升 ㄍㄨㄥ ㄕㄥ, 毫升 ㄏㄠˊ ㄕㄥ; 倒 is ㄉㄠˋ when water is
// poured (簡編本 倒(二) 2.「把物體或液體從容器中傾倒出來」), which every use here is.
// 鍋子 ㄍㄨㄛ ˙ㄗ like 罐子. 數 the verb is ㄕㄨˇ (數一杯, like 數一數); 杯數 and
// 公升數 are nouns (ㄕㄨˋ), so 數杯數 is ㄕㄨˇ ㄅㄟ ㄕㄨˋ.
// To be proofread by a person before release (CLAUDE.md §3).
export const CHARS: Record<string, string> = {
  鍋: 'ㄍㄨㄛ',
  縮: 'ㄙㄨㄛ',
};

export const PHRASES: Record<string, string> = {
  // 倒一杯，數一杯: count each cup as it is poured
  數一杯: 'ㄕㄨˇ ㄧ ㄅㄟ',
  // 數杯數: count (ㄕㄨˇ) the number of cups (ㄕㄨˋ)
  數杯數: 'ㄕㄨˇ ㄅㄟ ㄕㄨˋ',
  鍋子: 'ㄍㄨㄛ ˙ㄗ',
};
