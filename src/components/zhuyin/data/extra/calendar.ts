// Readings for 月曆 (calendar: 今天／明天／昨天, 幾月幾日, 星期幾, a week of 7
// days). New characters: 昨 (昨天), 弄 (弄反, in the grown-ups' guide) and 某
// (某一天, in the guide). 星、期、曆、號、貼、紙、框、排 already have readings
// (core and other areas). Polyphones pinned by context here: 數 the verb in
// 往後數 7 天 and 開始數 (ㄕㄨˇ); 著 in 寫著／貼著 is neutral; 差 in 只差一天 is
// ㄔㄚ; 假 in 假裝 is ㄐㄧㄚˇ (not 放假's ㄐㄧㄚˋ); 子 in 日子 is neutral.
// 數 after 的 (格子裡寫的數) is the noun, ㄕㄨˋ, core's default. To be proofread before release.
export const CHARS: Record<string, string> = {
  昨: 'ㄗㄨㄛˊ',
  弄: 'ㄋㄨㄥˋ',
  某: 'ㄇㄡˇ',
};

export const PHRASES: Record<string, string> = {
  // pretend: the frog's day is a pretend 今天
  假裝: 'ㄐㄧㄚˇ ㄓㄨㄤ',
  // 著 after a verb of writing or sticking is neutral
  寫著: 'ㄒㄧㄝˇ ˙ㄓㄜ',
  貼著: 'ㄊㄧㄝ ˙ㄓㄜ',
  // 數 the verb: count the days
  開始數: 'ㄎㄞ ㄕˇ ㄕㄨˇ',
  天往後數: 'ㄊㄧㄢ ㄨㄤˇ ㄏㄡˋ ㄕㄨˇ',
  // 子 is neutral in 日子 (days), as in 格子
  日子: 'ㄖˋ ˙ㄗ',
  // 差 as "short by": 只差一天
  只差: 'ㄓˇ ㄔㄚ',
};
