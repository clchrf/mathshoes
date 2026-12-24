// Readings for the path games (走步道 shoe-path, 跳到荷葉 lily-pad).
// Most characters are already in core or other areas; these are repeated here
// (same readings) so the games do not depend on another area's file.
// Polyphones are fixed by context in PHRASES. To be proofread before release.
export const CHARS: Record<string, string> = {
  擲: 'ㄓˊ', // 簡編本 lists only ㄓˊ
  骰: 'ㄊㄡˊ',
  荷: 'ㄏㄜˊ',
  葉: 'ㄧㄝˋ',
  靠: 'ㄎㄠˋ',
  近: 'ㄐㄧㄣˋ',
  終: 'ㄓㄨㄥ',
};

export const PHRASES: Record<string, string> = {
  往上數: 'ㄨㄤˇ ㄕㄤˋ ㄕㄨˇ',
  一起數: 'ㄧ ㄑㄧˇ ㄕㄨˇ',
  終點了: 'ㄓㄨㄥ ㄉㄧㄢˇ ˙ㄌㄜ',
  會走到: 'ㄏㄨㄟˋ ㄗㄡˇ ㄉㄠˋ',
  正中間: 'ㄓㄥˋ ㄓㄨㄥ ㄐㄧㄢ',
  中間: 'ㄓㄨㄥ ㄐㄧㄢ',
  這是幾: 'ㄓㄜˋ ㄕˋ ㄐㄧˇ',
};
