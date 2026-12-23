// Readings for 幾點幾分 (clock-minutes: minutes on a clock face, hours and
// minutes, setting a clock). Every hanzi the game uses already has a reading
// (core and time.ts: 針、撥、塗; 分 ㄈㄣ, 格 ㄍㄜˊ, 長 ㄔㄤˊ by default). The
// polyphone 數 is a verb in every counting phrase here and the noun only in
// 數字; the two counting phrases below are pinned here too (same readings as
// party.ts and numberSense.ts), so the game keeps them if those areas change
// (數了 in 數了 5 次 comes from shu.ts).
// 上 in 課本上 stays ㄕㄤˋ (core's default). The textbook's 2 時 is read 兩時,
// like 兩點 (owner decision 2026-12-23; speechText.ts). To be proofread before
// release.
export const CHARS: Record<string, string> = {};

export const PHRASES: Record<string, string> = {
  // 數 the verb: count the big steps by fives, then the small ticks one by one
  五個五個數: 'ㄨˇ ㄍㄜˋ ㄨˇ ㄍㄜˋ ㄕㄨˇ',
  一格一格數: 'ㄧ ㄍㄜˊ ㄧ ㄍㄜˊ ㄕㄨˇ',
};
