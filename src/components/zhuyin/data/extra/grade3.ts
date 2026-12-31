// Readings for the grade-3 preparation (docs/ROADMAP.md, batch 0): the planned
// skills E7–E10, G18–G21, I13–I16, J1–J4, K1–K8, their grown-up guide texts,
// the J and K play ideas, and the unit words toSpeechText knows (公升、毫升、
// 公斤、公克、毫米、公里、萬、億).
// Every reading below was compared by script with 教育部《國語辭典簡編本》
// (2014_20260929) on 2026-12-25: the single-character entries, and the words
// 量杯 ㄌㄧㄤˊ ㄅㄟ, 公升 ㄍㄨㄥ ㄕㄥ, 毫升 ㄏㄠˊ ㄕㄥ, 公斤 ㄍㄨㄥ ㄐㄧㄣ, 公克 ㄍㄨㄥ ㄎㄜˋ,
// 毫米 ㄏㄠˊ ㄇㄧˇ, 公里 ㄍㄨㄥ ㄌㄧˇ, 分母 ㄈㄣ ㄇㄨˇ, 摺紙 ㄓㄜˊ ㄓˇ, 廚房 ㄔㄨˊ ㄈㄤˊ,
// 飲料 ㄧㄣˇ ㄌㄧㄠˋ, 棉花 ㄇㄧㄢˊ ㄏㄨㄚ, 容量 ㄖㄨㄥˊ ㄌㄧㄤˋ, 重量 ㄓㄨㄥˋ ㄌㄧㄤˋ.
// 秤 is ㄔㄥˋ both as the scale and as the verb (簡編本: 「測量輕重…秤重」); its
// other reading ㄆㄧㄥˊ only points to 天秤. 量 is ㄌㄧㄤˋ as a noun (容量、重量,
// the core default) and ㄌㄧㄤˊ as the verb, so the verb uses below are phrases.
// 得 after a verb is ˙ㄉㄜ (裝得多), like 排得、看得 elsewhere.
// To be proofread by a person before release (CLAUDE.md §3).
export const CHARS: Record<string, string> = {
  萬: 'ㄨㄢˋ',
  億: 'ㄧˋ',
  升: 'ㄕㄥ',
  毫: 'ㄏㄠˊ',
  斤: 'ㄐㄧㄣ',
  克: 'ㄎㄜˋ',
  里: 'ㄌㄧˇ',
  母: 'ㄇㄨˇ',
  沉: 'ㄔㄣˊ',
  秤: 'ㄔㄥˋ',
  摺: 'ㄓㄜˊ',
  掂: 'ㄉㄧㄢ',
  廚: 'ㄔㄨˊ',
  飲: 'ㄧㄣˇ',
  棉: 'ㄇㄧㄢˊ',
};

export const PHRASES: Record<string, string> = {
  // 量 the verb (measure with): 用杯子量容量、用積木量、用大杯量; 量杯 as in the dictionary
  量杯: 'ㄌㄧㄤˊ ㄅㄟ',
  杯子量: 'ㄅㄟ ˙ㄗ ㄌㄧㄤˊ',
  積木量: 'ㄐㄧ ㄇㄨˋ ㄌㄧㄤˊ',
  大杯量: 'ㄉㄚˋ ㄅㄟ ㄌㄧㄤˊ',
  // 得 as a complement: 裝得多 (holds more)
  裝得: 'ㄓㄨㄤ ˙ㄉㄜ',
};
