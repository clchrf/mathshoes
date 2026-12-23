// 一題一頁: the problem set a grown-up made, kept only in this browser
// (localStorage, prefix mathshoes:v1:, so 清除學習紀錄 clears it too).
// Nothing here is a record of the child: no answers, no ticks, no times.
import { loadJSON, removeKey, saveJSON } from '../../engine/persistence/storage';

export const SET_KEY = 'onepage';
/** where the child is (which problem) and the 圈數字 preference */
export const PLACE_KEY = 'onepage-place';

/** generous limits, so a broken or hostile saved value cannot fill the page */
export const MAX_PROBLEMS = 300;
export const MAX_PROBLEM_CHARS = 4000;
export const MAX_SOURCE_CHARS = 200_000;

export interface OnePageSet {
  /** what the grown-up pasted or the PDF gave (so it can be split again) */
  source: string;
  /** one string per problem, exactly as the grown-up left it */
  problems: string[];
}

export const EMPTY_SET: OnePageSet = { source: '', problems: [] };

/** A saved value of any other shape is not used (→ empty); strings that are too long or not strings are dropped. */
export function sanitizeSet(raw: unknown): OnePageSet {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return EMPTY_SET;
  const r = raw as Record<string, unknown>;
  if (r.v !== 1 || !Array.isArray(r.problems)) return EMPTY_SET;
  const source = typeof r.source === 'string' && r.source.length <= MAX_SOURCE_CHARS ? r.source : '';
  const problems = r.problems.filter((p): p is string => typeof p === 'string' && p.length <= MAX_PROBLEM_CHARS).slice(0, MAX_PROBLEMS);
  return { source, problems };
}

export function loadSet(): OnePageSet {
  return sanitizeSet(loadJSON<unknown>(SET_KEY, null));
}

export function saveSet(set: OnePageSet): void {
  saveJSON(SET_KEY, { v: 1, source: set.source, problems: set.problems });
}

/** The problems the child sees: empty ones (a grown-up's 加一題 not filled in yet) are skipped. */
export const childProblems = (set: OnePageSet) => set.problems.filter((p) => p.trim() !== '');

export interface OnePagePlace {
  /** 0-based; problems.length = the "看完了" page */
  index: number;
  circle: boolean;
}

export const START_PLACE: OnePagePlace = { index: 0, circle: false };

export function sanitizePlace(raw: unknown): OnePagePlace {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return START_PLACE;
  const r = raw as Record<string, unknown>;
  const index = typeof r.index === 'number' && Number.isInteger(r.index) && r.index >= 0 && r.index <= MAX_PROBLEMS ? r.index : 0;
  return { index, circle: r.circle === true };
}

export function loadPlace(): OnePagePlace {
  return sanitizePlace(loadJSON<unknown>(PLACE_KEY, null));
}

export function savePlace(place: OnePagePlace): void {
  saveJSON(PLACE_KEY, place);
}

/** A new set starts at the first problem (the 圈數字 preference stays). */
export function restartPlace(): void {
  savePlace({ ...loadPlace(), index: 0 });
}

/** 刪除這份題目: the set and the place are both gone. */
export function clearSet(): void {
  removeKey(SET_KEY);
  removeKey(PLACE_KEY);
}

/* ------------------------------------------------------------------ */
/* How a problem is shown and read                                     */
/* ------------------------------------------------------------------ */

/** The lines of a problem; '' marks a blank line (a small gap on screen). */
export function problemLines(text: string): string[] {
  return text
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter((l, i, all) => l !== '' || (i > 0 && all[i - 1] !== ''));
}

/**
 * What 聽題目 reads: the same words. Only how they are spoken changes: a
 * line break is a pause, full-width digits become digits (the speech engine
 * then reads 23 as 二十三), an answer line ＿＿＿ is a pause and □ is 框框.
 */
export function problemSpeech(text: string): string {
  return problemLines(text)
    .filter(Boolean)
    .map((l) => (/[。，、？！：；.,?!:;]$/u.test(l) ? l : `${l}。`))
    .join('')
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[_＿]{2,}/g, '，')
    .replace(/[□☐]/g, '框框');
}
