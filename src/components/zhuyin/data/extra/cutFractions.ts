// Readings for 切一切 (simple fractions, grade 3). Checked against 教育部
// 《國語辭典簡編本》 (2014_20260929) on 2026-12-31: 蔥 ㄘㄨㄥ, 蔥油餅 ㄘㄨㄥ
// ㄧㄡˊ ㄅㄧㄥˇ, 吐司 ㄊㄨˇ ㄙ (「長條形可以切片的麵包」), 蛋糕 ㄉㄢˋ ㄍㄠ,
// 切 ㄑㄧㄝ (「從中割斷、分開」), 塗 ㄊㄨˊ, 擦 ㄘㄚ, 平分 ㄆㄧㄥˊ ㄈㄣ, 部分
// ㄅㄨˋ ㄈㄣˋ, 一半 ㄧ ㄅㄢˋ, 斜線 ㄒㄧㄝˊ ㄒㄧㄢˋ, 虛線 ㄒㄩ ㄒㄧㄢˋ, 號碼
// ㄏㄠˋ ㄇㄚˇ, 剩 ㄕㄥˋ, 越 ㄩㄝˋ; 數 the verb is ㄕㄨˇ (「計算」), the noun
// in 分數 ㄕㄨˋ (一塊一塊數 and 一份一份數 are phrases, as 一個一個數 is); 得 after a verb ˙ㄉㄜ (助詞, 「跑得快」): 切得一樣大. The
// other characters already had these readings. To be proofread by a person
// before release (CLAUDE.md §3).
export const CHARS: Record<string, string> = {
  蔥: 'ㄘㄨㄥ',
};

export const PHRASES: Record<string, string> = {
  // 得 as a complement after 切: 要切得一樣大
  切得: 'ㄑㄧㄝ ˙ㄉㄜ',
  // 數 the verb at the end of a clause (like 一個一個數 in numberSense.ts)
  一塊一塊數: 'ㄧ ㄎㄨㄞˋ ㄧ ㄎㄨㄞˋ ㄕㄨˇ',
  一份一份數: 'ㄧ ㄈㄣˋ ㄧ ㄈㄣˋ ㄕㄨˇ',
};
