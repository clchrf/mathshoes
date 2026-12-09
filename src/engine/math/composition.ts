// Pure helpers for the composition lessons: part–whole splits, fair sharing,
// make-ten moves and base-ten packing. Every move preserves the total.
import { fairShare, makeTenPlan, packTens } from './operations';
import { numberToChinese } from './numbers';

/* ------------------------------------------------------------------ */
/* Part–whole                                                          */
/* ------------------------------------------------------------------ */

export interface Split {
  left: number;
  right: number;
}

/**
 * Move one ball between the two parts. 'left' = one ball goes from the right
 * part to the left part. No-op when the source part is empty.
 */
export function moveOne(split: Split, direction: 'left' | 'right'): Split {
  if (direction === 'left') {
    if (split.right <= 0) return split;
    return { left: split.left + 1, right: split.right - 1 };
  }
  if (split.left <= 0) return split;
  return { left: split.left - 1, right: split.right + 1 };
}

/** Add a new split (identified by its left part) and keep the list ordered 0 → total. */
export function recordSplit(found: number[], left: number): number[] {
  if (found.includes(left)) return found;
  return [...found, left].sort((a, b) => a - b);
}

/** True when every split total = 0 + total … total + 0 has been found. */
export function allSplitsFound(found: number[], total: number): boolean {
  for (let a = 0; a <= total; a++) if (!found.includes(a)) return false;
  return true;
}

/** The left part of the split nearest to `current` that is still missing (or null). */
export function nearestMissingSplit(found: number[], total: number, current: number): number | null {
  let best: number | null = null;
  for (let a = 0; a <= total; a++) {
    if (found.includes(a)) continue;
    if (best === null || Math.abs(a - current) < Math.abs(best - current)) best = a;
  }
  return best;
}

export function splitEquation(total: number, left: number): string {
  return `${total} = ${left} + ${total - left}`;
}

/* ------------------------------------------------------------------ */
/* Fair sharing (no division formula — just one at a time)            */
/* ------------------------------------------------------------------ */

export interface ShareState {
  /** items not given out yet */
  pile: number;
  /** items each receiver has, left → right */
  shares: number[];
}

export function startShare(items: number, groups: number): ShareState {
  if (!Number.isInteger(items) || items < 0) throw new Error('items must be a non-negative integer');
  if (!Number.isInteger(groups) || groups < 1) throw new Error('groups must be a positive integer');
  return { pile: items, shares: Array.from({ length: groups }, () => 0) };
}

export function giveTo(s: ShareState, index: number): ShareState {
  if (s.pile <= 0 || index < 0 || index >= s.shares.length) return s;
  return { pile: s.pile - 1, shares: s.shares.map((n, i) => (i === index ? n + 1 : n)) };
}

export function takeBackFrom(s: ShareState, index: number): ShareState {
  if (index < 0 || index >= s.shares.length || s.shares[index] <= 0) return s;
  return { pile: s.pile + 1, shares: s.shares.map((n, i) => (i === index ? n - 1 : n)) };
}

/** Give one to every receiver — only possible when there is one for each. */
export function giveEachOne(s: ShareState): ShareState {
  if (s.pile < s.shares.length) return s;
  return { pile: s.pile - s.shares.length, shares: s.shares.map((n) => n + 1) };
}

export function sharesEqual(shares: number[]): boolean {
  return shares.every((n) => n === shares[0]);
}

/** Receiver with the fewest items (leftmost on ties) — used for a one-step demo. */
export function neediest(shares: number[]): number {
  let best = 0;
  shares.forEach((n, i) => {
    if (n < shares[best]) best = i;
  });
  return best;
}

export interface ShareSummary {
  total: number;
  equal: boolean;
  /** everyone has the same and the pile is too small to give another round */
  fairDone: boolean;
  each: number;
  leftover: number;
}

export function summarizeShare(s: ShareState): ShareSummary {
  const total = s.pile + s.shares.reduce((a, b) => a + b, 0);
  const equal = sharesEqual(s.shares);
  const fairDone = equal && s.pile < s.shares.length;
  // consistent with the formal result, which the child never sees as a formula
  if (fairDone) {
    const check = fairShare(total, s.shares.length);
    if (check.each !== s.shares[0] || check.remainder !== s.pile) throw new Error('inconsistent share state');
  }
  return { total, equal, fairDone, each: equal ? s.shares[0] : -1, leftover: s.pile };
}

/** Can `n` items be shared by two with nothing left? (偶數) */
export function sharesEvenlyByTwo(n: number): boolean {
  return fairShare(n, 2).remainder === 0;
}

/* ------------------------------------------------------------------ */
/* Make ten (8 + 5 → 8 + 2 + 3 → 10 + 3 → 13)                           */
/* ------------------------------------------------------------------ */

export interface TenFrames {
  /** balls in the first ten-frame */
  first: number;
  /** balls still in the second ten-frame */
  second: number;
}

/** Move one ball from the second frame into the first (never past 10). */
export function moveIntoFirst(f: TenFrames): TenFrames {
  if (f.second <= 0 || f.first >= 10) return f;
  return { first: f.first + 1, second: f.second - 1 };
}

export function moveBackToSecond(f: TenFrames, original: number): TenFrames {
  if (f.first <= original) return f;
  return { first: f.first - 1, second: f.second + 1 };
}

/** Lines of the make-ten story; falls back to a direct sum when no ten can be made. */
export function makeTenLines(a: number, b: number): string[] {
  if (a >= 1 && b >= 1 && a < 10 && b < 10 && a + b > 10) return makeTenPlan(a, b).lines;
  return [`${a}＋${b}`, `${a + b}`];
}

export function isMakeTenPair(a: number, b: number): boolean {
  return Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= 1 && a < 10 && b < 10 && a + b > 10;
}

/* ------------------------------------------------------------------ */
/* Base ten packing                                                    */
/* ------------------------------------------------------------------ */

export interface TensOnes {
  tens: number;
  ones: number;
}

export function valueOf(t: TensOnes): number {
  return t.tens * 10 + t.ones;
}

/** Pack ten loose ones into one box of ten. No-op with fewer than ten. */
export function packOne(t: TensOnes): TensOnes {
  if (t.ones < 10) return t;
  return { tens: t.tens + 1, ones: t.ones - 10 };
}

/** Open one box of ten into ten loose ones. */
export function unpackOne(t: TensOnes): TensOnes {
  if (t.tens <= 0) return t;
  return { tens: t.tens - 1, ones: t.ones + 10 };
}

/** Pack until fewer than ten loose ones remain (same as packTens on the value). */
export function packAll(t: TensOnes): TensOnes {
  const p = packTens(t.ones);
  return { tens: t.tens + p.tens, ones: p.ones };
}

/** Number word used before a measure word: 2 → 兩 (兩個十), otherwise the usual reading. */
export function countWord(n: number): string {
  return n === 2 ? '兩' : numberToChinese(n);
}

/** "2個十和3個一" (display) */
export function tensOnesText(t: TensOnes): string {
  return `${t.tens}個十和${t.ones}個一`;
}

/** "兩個十和三個一" (speech) */
export function tensOnesSpeech(t: TensOnes): string {
  return `${countWord(t.tens)}個十和${countWord(t.ones)}個一`;
}
