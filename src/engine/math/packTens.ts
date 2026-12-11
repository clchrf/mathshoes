// 聽數字裝箱 (pack tens): Chinese number names → place value.
// Chinese names are transparent ("四十二" = four tens and two), so the child
// can build a number straight from hearing it: tens LEFT, ones RIGHT; ten
// ones pack into one ten (十個一包). The traps (BLUEPRINT §1.4): 十三 vs 三十,
// 二十 = 兩個十, teens are said 十X (not 一十X).
//
// Pure functions only (no React), unit tested in packTens.test.ts.
import { numberToChinese } from './numbers';

export interface Built {
  tens: number;
  ones: number;
}

export const MAX_TENS = 9;
/** ones may go past nine so that ten of them can be packed into a ten */
export const MAX_ONES = 19;

/** The spoken name, as toSpeechText reads it: 13 → 十三, 20 → 二十, 42 → 四十二. */
export const numberName = (n: number): string => numberToChinese(n);

/** a counted 2 is 兩 (兩包十, 兩個一); every other count keeps its digit name */
export const countWord = (n: number): string => (n === 2 ? '兩' : numberToChinese(n));

export const valueOf = (b: Built): number => b.tens * 10 + b.ones;

/** 42 → { tens: 4, ones: 2 } */
export const splitNumber = (n: number): Built => ({ tens: Math.floor(n / 10), ones: n % 10 });

/** A build can be written with two digits only when it has at most nine ones. */
export const isCanonical = (b: Built): boolean => b.ones <= 9;

export const clampBuilt = (b: Built): Built => ({
  tens: Math.max(0, Math.min(MAX_TENS, Math.floor(b.tens) || 0)),
  ones: Math.max(0, Math.min(MAX_ONES, Math.floor(b.ones) || 0)),
});

/** 十個一包起來: ten ones become one ten. Never automatic: the child presses it. */
export const canPack = (b: Built): boolean => b.ones >= 10 && b.tens < MAX_TENS;
export const pack = (b: Built): Built => (canPack(b) ? { tens: b.tens + 1, ones: b.ones - 10 } : { ...b });

/** 拆開一包: one ten becomes ten ones. */
export const canUnpack = (b: Built): boolean => b.tens >= 1 && b.ones + 10 <= MAX_ONES;
export const unpack = (b: Built): Built => (canUnpack(b) ? { tens: b.tens - 1, ones: b.ones + 10 } : { ...b });

export interface BuildCheck {
  value: number;
  /** same amount as the target */
  equal: boolean;
  /** at most nine ones (can be written with digits) */
  canonical: boolean;
  /** equal and canonical: the task is done */
  done: boolean;
}

export function checkBuild(b: Built, target: number): BuildCheck {
  const value = valueOf(b);
  const canonical = isCanonical(b);
  return { value, equal: value === target, canonical, done: value === target && canonical };
}

/** What the mat holds, in words: 四包十和兩個一 · 三包十 · 兩個一 · 沒有東西 */
export function piecesText(b: Built): string {
  const t = b.tens > 0 ? `${countWord(b.tens)}包十` : '';
  const o = b.ones > 0 ? `${countWord(b.ones)}個一` : '';
  if (t && o) return `${t}和${o}`;
  return t || o || '沒有東西';
}

/** The finding: 四十二是四包十和兩個一。 · 十三是一包十和三個一。 · 二十是兩包十。 */
export const partsSentence = (n: number): string => `${numberName(n)}是${piecesText(splitNumber(n))}。`;

/** The name split at 十 for the hint that puts each part over its column: 42 → ['四十', '二'], 13 → ['十', '三'], 30 → ['三十', ''] */
export function splitName(n: number): [string, string] {
  const { tens, ones } = splitNumber(n);
  const left = tens === 0 ? '' : numberName(tens * 10);
  return [left, ones === 0 ? '' : numberName(ones)];
}

const inRange = (n: number) => Number.isInteger(n) && n >= 1 && n <= 99;
const digitsSwapped = (n: number) => (n % 10) * 10 + Math.floor(n / 10);

/**
 * The partner for a contrast task, aimed at one trap:
 * teen 1X ↔ X0 (十三 vs 三十) · X0 ↔ 1X (二十 vs 十二) · XY ↔ YX (二十三 vs 三十二).
 */
export function contrastPartner(n: number): number {
  const { tens, ones } = splitNumber(n);
  if (tens === 1 && ones >= 2) return ones * 10;
  if (ones === 0 && tens >= 2) return 10 + tens;
  if (ones !== 0 && ones !== tens && tens >= 2) return digitsSwapped(n);
  // 11, 22, 33…: no swap trap; the nearest ten apart keeps "one more ten" in view
  return n + 10 <= 99 ? n + 10 : n - 10;
}

/** [smaller, larger]: options always run small → large, left → right. */
export function contrastPair(n: number): [number, number] {
  const m = contrastPartner(n);
  return n < m ? [n, m] : [m, n];
}

/**
 * Three name options for "這裡是多少？", small → large. Besides the answer:
 * counting every piece as a one (三包十和一個一 → 四), and the swapped or
 * teen/ty partner (三十一 ↔ 十三, 二十 ↔ 十二).
 */
export function nameOptions(n: number): number[] {
  const { tens, ones } = splitNumber(n);
  const picks: number[] = [];
  const add = (m: number) => {
    if (inRange(m) && m !== n && !picks.includes(m) && picks.length < 2) picks.push(m);
  };
  add(tens + ones); // every piece counted as one
  add(contrastPartner(n));
  add(digitsSwapped(n) >= 10 ? digitsSwapped(n) : n + 10);
  add(n + 10);
  add(n - 10);
  add(n + 1);
  return [...picks, n].sort((a, b) => a - b);
}

/* ------------------------------------------------------------- tasks */

export type PackTask =
  /** hear a name, build it on the mat */
  | { kind: 'build'; n: number }
  /** see a mat, choose its name from three */
  | { kind: 'name'; n: number; options: number[] }
  /** hear a name, choose the mat (two mats, a trap pair) */
  | { kind: 'contrast'; n: number; options: [number, number] };

const b = (n: number): PackTask => ({ kind: 'build', n });
const name = (n: number): PackTask => ({ kind: 'name', n, options: nameOptions(n) });
const contrast = (n: number): PackTask => ({ kind: 'contrast', n, options: contrastPair(n) });

/**
 * The ladder (game.levels): L0 hear 11–19 and build; L1 hear 20–99 and
 * build; L2 the reverse (mat → name) and contrast pairs for the traps.
 * Fixed order so a piece can be resumed and tests are stable.
 */
export const PACK_LADDER: PackTask[][] = [
  [b(13), b(17), b(11), b(15), b(19), b(12), b(16), b(14), b(18)],
  [b(42), b(30), b(27), b(61), b(85), b(20), b(93), b(56), b(74), b(38)],
  [name(31), contrast(30), name(20), contrast(12), name(13), contrast(23), name(47), contrast(14), name(60), contrast(52)],
];

export const clampPackLevel = (level: number): number => Math.max(0, Math.min(PACK_LADDER.length - 1, Math.floor(level) || 0));

export function packTaskAt(level: number, index: number): PackTask {
  const list = PACK_LADDER[clampPackLevel(level)];
  return list[((Math.floor(index) % list.length) + list.length) % list.length];
}

/** Skills a finished task tells us about. E1 (packing) is recorded separately, when it happens. */
export function packSkills(task: PackTask): string[] {
  if (task.kind === 'build') return task.n < 20 ? ['E3'] : ['E3', 'E4'];
  return task.kind === 'name' ? ['E4', 'E5'] : ['E5'];
}

/** numbers in one short piece */
export const PACK_PIECE = 4;
