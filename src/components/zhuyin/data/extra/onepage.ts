// Zhuyin for 一題一頁 (the grown-ups corner tool and the child's screen).
// Taiwan MOE《國語辭典》readings; 一/不 keep their base tone. STATUS: drafted
// with AI assistance — must be proofread by a person before public release.
// A grown-up's pasted worksheet gets zhuyin only for characters that are in
// the site's dictionary; the page lists the others (missingReadings).

export const CHARS: Record<string, string> = {
  檔: 'ㄉㄤˇ', // 簡編本 lists only ㄉㄤˇ
  掃: 'ㄙㄠˇ',
  描: 'ㄇㄧㄠˊ',
  責: 'ㄗㄜˊ',
  修: 'ㄒㄧㄡ',
  典: 'ㄉㄧㄢˇ',
};

export const PHRASES: Record<string, string> = {
  處理: 'ㄔㄨˇ ㄌㄧˇ',
  讀得出: 'ㄉㄨˊ ˙ㄉㄜ ㄔㄨ',
  讀得到: 'ㄉㄨˊ ˙ㄉㄜ ㄉㄠˋ',
};
