// Readings for 零錢包 (coin-purse: counting money, exchanging, paying, change).
// Polyphones fixed by context in PHRASES: 數 the verb (數錢、開始數、你來數) is
// ㄕㄨˇ, the noun (個數、一個數) ㄕㄨˋ; 子 is neutral in 包子 (盤子 is in core);
// 還 stays ㄏㄞˊ (還不夠、還沒有; core's default). To be proofread before release.
export const CHARS: Record<string, string> = {};

export const PHRASES: Record<string, string> = {
  // 數 the verb
  數錢: 'ㄕㄨˇ ㄑㄧㄢˊ',
  開始數: 'ㄎㄞ ㄕˇ ㄕㄨˇ',
  來數: 'ㄌㄞˊ ㄕㄨˇ',
  // not a bare 數有: in 這個數有幾個十 數 is a noun (ㄕㄨˋ)
  是數有: 'ㄕˋ ㄕㄨˇ ㄧㄡˇ',
  數有幾下: 'ㄕㄨˇ ㄧㄡˇ ㄐㄧˇ ㄒㄧㄚˋ',
  // neutral 子
  包子: 'ㄅㄠ ˙ㄗ',
};
