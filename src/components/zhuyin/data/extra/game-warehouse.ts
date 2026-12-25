// Zhuyin for the 熊熊倉庫 games: 鞋子接龍 (shoe-trains) and 聽數字裝箱
// (pack-tens). Taiwan Mandarin readings (教育部《國語辭典》); 一、不 keep their
// original tones like the rest of the site. To be proofread by a person
// before release.
export const CHARS: Record<string, string> = {
  架: 'ㄐㄧㄚˋ',
};

export const PHRASES: Record<string, string> = {
  // 差 "short of a target" (還差一步): 國語辭典簡編本 lists 差 only as ㄔㄚ/ㄔㄞ/ㄘ/ㄘㄨㄛ,
  // and 相差、差別 are ㄔㄚ, so 還差 is ㄏㄞˊ ㄔㄚ (checked 2026-12-24)
  還差: 'ㄏㄞˊ ㄔㄚ', // 簡編本: 差 (lacking) is ㄔㄚ
  // 長 is ㄓㄤˇ in "looks like" (十三長這樣)
  長這樣: 'ㄓㄤˇ ㄓㄜˋ ㄧㄤˋ',
  // core's 再數 would leave the second 數 as the noun ㄕㄨˋ
  再數數看: 'ㄗㄞˋ ㄕㄨˇ ㄕㄨˇ ㄎㄢˋ',
};
