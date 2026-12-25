// Readings for 一雙一雙 (equal-groups: equal groups, 乘法, 倍, turning an array)
// and its grown-up texts. New characters: 瓣 (花瓣) and 洗 (洗好的襪子, a play
// idea). 乘 (core), 倍 (another area), 段, 號, 式, 朵, 盒, 隻, 雙 already had
// readings. Polyphones pinned by context here: 數 the verb in 三個三個數 …
// 十個十個數 and 幾個幾個數 (ㄕㄨˇ; without these phrases 個數 would read as the noun ㄕㄨˋ);
// 轉 in 轉一轉／轉回來 is core's ㄓㄨㄢˇ (改換方向), as in the skill 轉一轉、翻一翻.
// To be proofread before release.
export const CHARS: Record<string, string> = {
  瓣: 'ㄅㄢˋ',
  洗: 'ㄒㄧˇ',
};

export const PHRASES: Record<string, string> = {
  // skip counting: 數 is the verb (兩個兩個數 and 五個五個數 are in other areas)
  幾個幾個數: 'ㄐㄧˇ ㄍㄜˋ ㄐㄧˇ ㄍㄜˋ ㄕㄨˇ',
  三個三個數: 'ㄙㄢ ㄍㄜˋ ㄙㄢ ㄍㄜˋ ㄕㄨˇ',
  四個四個數: 'ㄙˋ ㄍㄜˋ ㄙˋ ㄍㄜˋ ㄕㄨˇ',
  六個六個數: 'ㄌㄧㄡˋ ㄍㄜˋ ㄌㄧㄡˋ ㄍㄜˋ ㄕㄨˇ',
  十個十個數: 'ㄕˊ ㄍㄜˋ ㄕˊ ㄍㄜˋ ㄕㄨˇ',
  花瓣: 'ㄏㄨㄚ ㄅㄢˋ',
};
