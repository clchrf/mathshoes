// Readings for 千的倉庫 (thousands up to 一萬, grade 3). Every character the
// game uses already had a reading; checked against 教育部《國語辭典簡編本》
// (2026-12-25): 倉庫 ㄘㄤ ㄎㄨˋ, 拆 ㄔㄞ, 箱 ㄒㄧㄤ, 疊 ㄉㄧㄝˊ, 層 ㄘㄥˊ,
// 框 ㄎㄨㄤ, 方塊 ㄈㄤ ㄎㄨㄞˋ, 積木 ㄐㄧ ㄇㄨˋ, 當成 ㄉㄤˋ ㄔㄥˊ, 中間
// ㄓㄨㄥ ㄐㄧㄢ, 還是 ㄏㄞˊ ㄕˋ, 為止 ㄨㄟˊ ㄓˇ, 收據 ㄕㄡ ㄐㄩˋ, 月曆 ㄩㄝˋ
// ㄌㄧˋ, 標籤 ㄅㄧㄠ ㄑㄧㄢ, 數字 ㄕㄨˋ ㄗˋ, 倒 ㄉㄠˋ (倒過來). 數 the verb is
// ㄕㄨˇ (數 ㄕㄨˇ「計算」) where core would read the noun ㄕㄨˋ: 一千一千數
// (only a phrase of five characters, so no other meaning matches). To be
// proofread before release.
export const CHARS: Record<string, string> = {};

export const PHRASES: Record<string, string> = {
  // 數 the verb: 一千一千數 (like 一百一百數 in bigBills.ts)
  一千一千數: 'ㄧ ㄑㄧㄢ ㄧ ㄑㄧㄢ ㄕㄨˇ',
};
