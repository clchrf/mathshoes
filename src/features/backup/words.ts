// The words of 紀錄備份和搬家 (BackupPage). Everything shown about a file is
// made here from counts and dates; nothing from the file itself is shown.
import { noPractice, type BackupSummary, type LoadProblem } from './backup';

export type Problem = LoadProblem | 'unreadable' | 'write-failed';

const UNCHANGED = '這台裝置的紀錄沒有改變。';

/** Kind words for every way a file can fail. Nothing from the file itself is ever shown. */
export const PROBLEM_TEXT: Record<Problem, string> = {
  'too-big': `這個檔案太大了，不是數鞋的紀錄檔。${UNCHANGED}`,
  'not-json': `這個檔案打不開。它可能不是數鞋的紀錄檔，或是檔案壞了。${UNCHANGED}`,
  unreadable: `這個檔案讀不出來。請再選一次，或換一個檔案試試。${UNCHANGED}`,
  'not-ours': `這個檔案不是數鞋的紀錄檔。數鞋的紀錄檔名稱像「mathshoes-records-2026-12-29.json」。${UNCHANGED}`,
  newer: `這個紀錄檔是比較新版的數鞋存的，這裡的數鞋還看不懂。請過一會兒重新整理這一頁（數鞋會自己換成最新版），再試一次。${UNCHANGED}`,
  broken: `這個紀錄檔有些地方壞了，沒有辦法載入。${UNCHANGED}`,
  empty: `這個紀錄檔裡沒有可以載入的紀錄。${UNCHANGED}`,
  'write-failed': `沒有辦法存進這台裝置：瀏覽器的空間可能滿了，或是不允許網站存資料。${UNCHANGED}`,
};

const pad = (n: number) => String(n).padStart(2, '0');
/** 2026 年 12 月 29 日 (this device's calendar) */
export const formatDay = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
};
const formatTime = (t: number) => {
  const d = new Date(t);
  return `${formatDay(t)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** The file's contents as plain lines: counts and dates worked out here, never the file's own words. */
export function summaryLines(s: BackupSummary, skipped: number): string[] {
  const lines = [s.exportedAt !== null ? `存檔時間：${formatTime(s.exportedAt)}` : '存檔時間：檔案裡沒有寫。'];
  if (noPractice(s)) lines.push('練習紀錄：還沒有。');
  else {
    if (s.lastPracticeAt !== null) lines.push(`最近一次練習：${formatDay(s.lastPracticeAt)}`);
    if (s.practiceDays > 0) lines.push(`紀錄裡有練習的日子：${s.practiceDays} 天`);
    lines.push(`有紀錄的能力：${s.skills} 項`);
    lines.push(`上過的課程：${s.lessons} 堂`);
    lines.push(`玩過的遊戲和活動：${s.activities} 個`);
  }
  if (s.otherSaved > 0) lines.push(`其他存下來的畫面和選擇（工具、小鎮、列印……）：${s.otherSaved} 項`);
  lines.push(s.hasSettings ? '學習設定：有，會一起換成檔案裡的設定。' : '學習設定：沒有，這台裝置的設定會留著。');
  if (skipped > 0) lines.push(`另外有 ${skipped} 項不是學習紀錄，或是看不懂，不會載入。`);
  return lines;
}
