// Readings for 乘法花圃 (times-tables: 十十乘法, the patterns of the 乘法表) and
// its grown-up texts. New characters, each as in 教育部《國語辭典簡編本》
// (2014_20260929; checked by script on 2026-12-24): 圃 ㄆㄨˇ (花圃), 熟 ㄕㄡˊ
// (熟練; the dictionary gives only ㄕㄡˊ), 握 ㄨㄛˋ (把握、有把握). Everything else
// the game says was already read the dictionary's way: 乘法 ㄔㄥˊ ㄈㄚˇ, 規律
// ㄍㄨㄟ ㄌㄩˋ, 框框 ㄎㄨㄤ ㄎㄨㄤ, 虛線 ㄒㄩ ㄒㄧㄢˋ, 輪流 ㄌㄨㄣˊ ㄌㄧㄡˊ, 問號
// ㄨㄣˋ ㄏㄠˋ, 速度 ㄙㄨˋ ㄉㄨˋ, 測驗 ㄘㄜˋ ㄧㄢˋ, 限時 ㄒㄧㄢˋ ㄕˊ, 格子 ㄍㄜˊ ˙ㄗ,
// 窗戶 ㄔㄨㄤ ㄏㄨˋ, 混 ㄏㄨㄣˋ (混在一起), 圈 ㄑㄩㄢ (圈起來).
// One phrase: 為 in 「以熟練為目標」 (課綱 N-2-7, quoted for grown-ups) means 作為, so
// ㄨㄟˊ (as the dictionary's 作為), not core's ㄨㄟˋ (因為、為了). Every other
// polyphone in the game's lines already reads right in context (數 the verb in
// 一排一排數 and 五個五個數; 種 ㄓㄨㄥˋ in 一排一排種, ㄓㄨㄥˇ in 好幾種).
// To be proofread before release.
export const CHARS: Record<string, string> = {
  圃: 'ㄆㄨˇ',
  熟: 'ㄕㄡˊ',
  握: 'ㄨㄛˋ',
};

export const PHRASES: Record<string, string> = {
  熟練為目標: 'ㄕㄡˊ ㄌㄧㄢˋ ㄨㄟˊ ㄇㄨˋ ㄅㄧㄠ',
};
