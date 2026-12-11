// 鞋子接龍 (shoe trains): part–whole with number shoes, like Cuisenaire rod
// trains. A shoe of size n is n steps long, so shoes placed heel-to-toe are
// exactly as long as the sum of their sizes. The child builds a train next to
// a target shoe and compares the two lengths.
//
// Pure functions only (no React), unit tested in shoeTrains.test.ts.
import { numberToChinese } from './numbers';

/** The shelf: shoes 1–9, small → large, left → right. */
export const SHELF: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const MAX_SHOE = 9;

export type TrainKind = 'short' | 'equal' | 'long';

export interface TrainResult {
  kind: TrainKind;
  /** steps missing (short) or sticking out (long); 0 when equal */
  diff: number;
  /** length of the train in steps */
  total: number;
}

export const trainTotal = (sizes: readonly number[]): number => sizes.reduce((a, b) => a + b, 0);

/** Lay the train beside the target shoe (both start at the heel) and compare the ends. */
export function compareTrain(sizes: readonly number[], target: number): TrainResult {
  const total = trainTotal(sizes);
  if (total === target) return { kind: 'equal', diff: 0, total };
  return total < target ? { kind: 'short', diff: target - total, total } : { kind: 'long', diff: total - target, total };
}

/**
 * Every ordered way to make `target` from exactly `parts` shoes of size
 * 1…maxShoe (compositions; 2+3 and 3+2 are different trains). Lexicographic.
 */
export function decompositions(target: number, parts: number, maxShoe = MAX_SHOE): number[][] {
  if (parts <= 0 || target < parts) return [];
  if (parts === 1) return target >= 1 && target <= maxShoe ? [[target]] : [];
  const out: number[][] = [];
  for (let first = 1; first <= Math.min(maxShoe, target - (parts - 1)); first++) {
    for (const rest of decompositions(target - first, parts - 1, maxShoe)) out.push([first, ...rest]);
  }
  return out;
}

export const trainKey = (sizes: readonly number[]): string => sizes.join('+');

const sortedKey = (sizes: readonly number[]) => [...sizes].sort((a, b) => a - b).join('+');

/** Same shoes in a different order ("the same two shoes turned around"). */
export function isTurnedAround(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && trainKey(a) !== trainKey(b) && sortedKey(a) === sortedKey(b);
}

export type FindStatus =
  /** a new way to make the target with the asked number of shoes */
  | 'new'
  /** equal, but this exact train is already in the list */
  | 'again'
  /** equal length, but not with the asked number of shoes (e.g. one 5-shoe for 5) */
  | 'other-count'
  /** not the same length */
  | 'not-equal';

export interface FindResult {
  status: FindStatus;
  result: TrainResult;
  /** the found list after this attempt */
  found: number[][];
  /** an earlier find with the same shoes in another order, if any */
  turnedFrom?: number[];
}

/** Compare a train and, if it is a new way, add it to the found list. */
export function addFind(found: readonly number[][], train: readonly number[], target: number, parts: number): FindResult {
  const result = compareTrain(train, target);
  const list = found.map((f) => [...f]);
  if (result.kind !== 'equal') return { status: 'not-equal', result, found: list };
  if (train.length !== parts) return { status: 'other-count', result, found: list };
  if (list.some((f) => trainKey(f) === trainKey(train))) return { status: 'again', result, found: list };
  const turnedFrom = list.find((f) => isTurnedAround(f, train));
  return { status: 'new', result, found: [...list, [...train]], ...(turnedFrom ? { turnedFrom } : {}) };
}

/** Have all the ways been found? */
export function allFound(found: readonly number[][], target: number, parts: number): boolean {
  const keys = new Set(found.map(trainKey));
  return decompositions(target, parts).every((d) => keys.has(trainKey(d)));
}

/** The first way not found yet (for hints that build one together). */
export function nextUnfound(found: readonly number[][], target: number, parts: number): number[] | undefined {
  const keys = new Set(found.map(trainKey));
  return decompositions(target, parts).find((d) => !keys.has(trainKey(d)));
}

/** "五號鞋接幾號鞋，和九號鞋一樣長？" → 4. Undefined when no single shelf shoe fits. */
export function missingPart(target: number, known: number): number | undefined {
  const m = target - known;
  return m >= 1 && m <= MAX_SHOE ? m : undefined;
}

/* ------------------------------------------------------------- words */

const zh = (n: number) => numberToChinese(n);
/** a counted 2 is 兩 in Taiwan Mandarin (兩步, 兩雙), a size stays 二 (二號鞋) */
const count = (n: number) => (n === 2 ? '兩' : zh(n));

/** 3 → 三號鞋 */
export const shoeName = (n: number): string => `${zh(n)}號鞋`;
/** 2 → 兩步 */
export const stepsText = (n: number): string => `${count(n)}步`;
/** 2 → 兩雙 */
export const pairsText = (n: number): string => `${count(n)}雙`;

/** [3, 2], 5 → 三號鞋接二號鞋，和五號鞋一樣長。 [1, 2, 3] → 一號鞋、二號鞋接三號鞋，… */
export function trainSentence(train: readonly number[], target: number): string {
  const names = train.map(shoeName);
  const joined = names.length <= 2 ? names.join('接') : `${names.slice(0, -1).join('、')}接${names[names.length - 1]}`;
  return `${joined}，和${shoeName(target)}一樣長。`;
}

/** 一樣長 · 還差兩步 · 多了一步 */
export function resultText(r: TrainResult): string {
  if (r.kind === 'equal') return '一樣長';
  return r.kind === 'short' ? `還差${stepsText(r.diff)}` : `多了${stepsText(r.diff)}`;
}

/** 3＋2＝5 (shown small under a found train, after it was found) */
export const trainEquation = (train: readonly number[], target: number): string => `${train.join('＋')}＝${target}`;

/* ------------------------------------------------------------- tasks */

export type ShoeTask =
  /** build trains of `parts` shoes as long as the target; up to `maxFinds` ways */
  | { kind: 'build'; target: number; parts: number; maxFinds: number }
  /** a shoe of size `known` is placed; which shoe fills the rest? */
  | { kind: 'missing'; target: number; known: number };

const build = (target: number, parts = 2, maxFinds = 4): ShoeTask => ({ kind: 'build', target, parts, maxFinds });
const missing = (target: number, known: number): ShoeTask => ({ kind: 'missing', target, known });

/**
 * The ladder (game.levels): L0 targets 2–5 with two shoes; L1 targets 6–10
 * with two shoes; L2 missing parts and three-shoe trains. Fixed order (never
 * random) so a piece can be resumed and tests are stable; a piece moves
 * along the list.
 */
export const SHOE_LADDER: ShoeTask[][] = [
  [build(5), build(4), build(3), build(2), build(5), build(4), build(3)],
  [build(7), build(6), build(8), build(10), build(9), build(6), build(7), build(8)],
  [missing(9, 5), build(6, 3, 2), missing(8, 3), build(7, 3, 2), missing(10, 6), missing(7, 4), build(8, 3, 2), missing(9, 2)],
];

export const clampShoeLevel = (level: number): number => Math.max(0, Math.min(SHOE_LADDER.length - 1, Math.floor(level) || 0));

export function shoeTaskAt(level: number, index: number): ShoeTask {
  const list = SHOE_LADDER[clampShoeLevel(level)];
  return list[((Math.floor(index) % list.length) + list.length) % list.length];
}

/** C1 for wholes up to 5, C2 up to 10; D5 (part and whole) always. */
export const shoeSkills = (task: ShoeTask): string[] => [task.target <= 5 ? 'C1' : 'C2', 'D5'];

/** A short piece is about four finds (a missing part counts as one). */
export const PIECE_UNITS = 4;

/**
 * After a find: end the piece, move to the next task, or keep looking.
 * A piece ends after PIECE_UNITS finds, or when the current target is used
 * up and at least two finds were made (so a piece is never a single tap).
 */
export function afterFind(units: number, targetExhausted: boolean): 'finish' | 'next' | 'more' {
  if (units >= PIECE_UNITS) return 'finish';
  if (targetExhausted) return units >= 2 ? 'finish' : 'next';
  return 'more';
}
