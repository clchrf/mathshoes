// Readings for the child's world: places and activities (src/world).
// Taiwan readings per 教育部《國語辭典》; to be proofread by a person before release.
export const CHARS: Record<string, string> = {
  缺: 'ㄑㄩㄝ',
  類: 'ㄌㄟˋ',
  擲: 'ㄓˊ', // 簡編本 lists only ㄓˊ
  躍: 'ㄩㄝˋ',
  藏: 'ㄘㄤˊ',
  雨: 'ㄩˇ',
  劇: 'ㄐㄩˋ',
};

export const PHRASES: Record<string, string> = {
  // 種 as a verb (to plant) is ㄓㄨㄥˋ; the default ㄓㄨㄥˇ is the noun
  種花: 'ㄓㄨㄥˋ ㄏㄨㄚ',
  要種: 'ㄧㄠˋ ㄓㄨㄥˋ',
  排種: 'ㄆㄞˊ ㄓㄨㄥˋ',
  接著: 'ㄐㄧㄝ ˙ㄓㄜ',
  看得見: 'ㄎㄢˋ ˙ㄉㄜ ㄐㄧㄢˋ',
  小劇場: 'ㄒㄧㄠˇ ㄐㄩˋ ㄔㄤˇ',
};
