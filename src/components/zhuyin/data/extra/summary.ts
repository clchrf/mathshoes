// Zhuyin for 給老師、治療師看的一頁 (家長角落 › summary). The printed page
// itself has no zhuyin (it is for adults); these cover the screen around it,
// which follows the site's zhuyin setting. Taiwan MOE《國語辭典簡編本》
// readings (2014_20260929); 一/不 keep their base tone. STATUS: drafted with
// AI assistance — must be proofread by a person before public release.

export const CHARS: Record<string, string> = {
  治: 'ㄓˋ',
  療: 'ㄌㄧㄠˊ',
  享: 'ㄒㄧㄤˇ',
  視: 'ㄕˋ',
  摘: 'ㄓㄞ',
  審: 'ㄕㄣˇ',
  核: 'ㄏㄜˊ',
  評: 'ㄆㄧㄥˊ',
  診: 'ㄓㄣˇ',
  // 累積 (to build up); the 簡編本's other reading ㄌㄟˋ is "tired"
  累: 'ㄌㄟˇ',
};

export const PHRASES: Record<string, string> = {
  累積: 'ㄌㄟˇ ㄐㄧ',
  審核: 'ㄕㄣˇ ㄏㄜˊ',
  評量: 'ㄆㄧㄥˊ ㄌㄧㄤˊ',
  另存為: 'ㄌㄧㄥˋ ㄘㄨㄣˊ ㄨㄟˊ',
};
