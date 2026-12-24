// Readings for 花園時鐘 (garden-clock: parts of the day, whole and half
// hours, hours between two times). 晚上 is ㄨㄢˇ ㄕㄤˋ, the main reading in 國語辭典簡編本 (checked 2026-12-24);
// 長 in 長針 is ㄔㄤˊ (core's default); 數 the verb (要數的是、數短針) is ㄕㄨˇ,
// 數字 the noun ㄕㄨˋ. To be proofread before release.
export const CHARS: Record<string, string> = {
  針: 'ㄓㄣ',
  撥: 'ㄅㄛ',
  塗: 'ㄊㄨˊ',
};

export const PHRASES: Record<string, string> = {
  晚上: 'ㄨㄢˇ ㄕㄤˋ', // 簡編本 main reading (˙ㄕㄤ is its 變 variant)
  // 數 the verb: count the short hand's jumps
  數短針: 'ㄕㄨˇ ㄉㄨㄢˇ ㄓㄣ',
};
