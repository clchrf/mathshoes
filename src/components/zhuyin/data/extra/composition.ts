// Zhuyin for the composition lessons (數字組合、公平分配、湊十、十進位裝箱).
// Taiwan MOE readings; 一/不 in original tone; neutral tone with a leading ˙.
// STATUS: drafted with AI assistance — must be proofread before release.

export const CHARS: Record<string, string> = {
  代: 'ㄉㄞˋ',
  但: 'ㄉㄢˋ',
  例: 'ㄌㄧˋ',
  如: 'ㄖㄨˊ',
  致: 'ㄓˋ',
  虛: 'ㄒㄩ',
  超: 'ㄔㄠ',
  叫: 'ㄐㄧㄠˋ',
  另: 'ㄌㄧㄥˋ',
  蓋: 'ㄍㄞˋ',
  扣: 'ㄎㄡˋ',
  依: 'ㄧ',
  輪: 'ㄌㄨㄣˊ',
  流: 'ㄌㄧㄡˊ',
  事: 'ㄕˋ',
  落: 'ㄌㄨㄛˋ',
  止: 'ㄓˇ',
  牠: 'ㄊㄚ',
  情: 'ㄑㄧㄥˊ',
  氣: 'ㄑㄧˋ',
  失: 'ㄕ',
  望: 'ㄨㄤˋ',
  留: 'ㄌㄧㄡˊ',
  被: 'ㄅㄟˋ',
  製: 'ㄓˋ',
  冰: 'ㄅㄧㄥ',
  區: 'ㄑㄩ',
  伸: 'ㄕㄣ',
  筒: 'ㄊㄨㄥˇ',
};

export const PHRASES: Record<string, string> = {
  // 散 in 散裝 (loose, not boxed) is ㄙㄢˇ
  散裝: 'ㄙㄢˇ ㄓㄨㄤ',
  // 得 as a structural particle is neutral
  對得上: 'ㄉㄨㄟˋ ˙ㄉㄜ ㄕㄤˋ',
  看得見: 'ㄎㄢˋ ˙ㄉㄜ ㄐㄧㄢˋ',
  放得進: 'ㄈㄤˋ ˙ㄉㄜ ㄐㄧㄣˋ',
  分得: 'ㄈㄣ ˙ㄉㄜ',
  // 地 as an adverbial particle; 地方 the noun
  順序地: 'ㄕㄨㄣˋ ㄒㄩˋ ˙ㄉㄜ',
  地方: 'ㄉㄧˋ ㄈㄤ', // 簡編本: not neutral
  // 行 meaning a line of text is ㄏㄤˊ
  一行: 'ㄧ ㄏㄤˊ',
  兩行: 'ㄌㄧㄤˇ ㄏㄤˊ',
  // 數 as a verb
  再數一數: 'ㄗㄞˋ ㄕㄨˇ ㄧ ㄕㄨˇ',
  // others
  當成: 'ㄉㄤˋ ㄔㄥˊ',
  為止: 'ㄨㄟˊ ㄓˇ',
  分法: 'ㄈㄣ ㄈㄚˇ',
  平均分配: 'ㄆㄧㄥˊ ㄐㄩㄣ ㄈㄣ ㄆㄟˋ',
  偶數: 'ㄡˇ ㄕㄨˋ',
  湊十: 'ㄘㄡˋ ㄕˊ',
  空心: 'ㄎㄨㄥ ㄒㄧㄣ',
  實心: 'ㄕˊ ㄒㄧㄣ',
  拆開: 'ㄔㄞ ㄎㄞ',
  十位: 'ㄕˊ ㄨㄟˋ',
  個位: 'ㄍㄜˋ ㄨㄟˋ',
};
