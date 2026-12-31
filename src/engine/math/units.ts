// Measures with a big unit and a small one, 1 big = 1000 small: capacity now
// (公升 / 毫升, 倒一倒), weight next (公斤 / 公克, 秤一秤). Everything is whole
// numbers of the small unit (毫升, 公克) as integers, so no floating point ever
// touches a conversion (docs/ROADMAP.md §2).
//
// 108 課綱 N-3-15 (容量: 「公升」、「毫升」…單位換算) and N-3-16 (重量), 備註:
// 「基於 N-3-1 的限制，單位換算公升數限個位數。可使用複名數協助加減計算（複名數不做乘除）。」
// So a compound quantity (複名數, 「1 公升 300 毫升」) is added and subtracted
// here, with regrouping across 1000; there is deliberately no multiply or
// divide. The single-digit limit on the big unit is a rule of the activities
// that use this (they check it), not of this file: a slip such as
// 「2 公升 1200 毫升」 must still be writable.
//
// Display and speech come from one formatter (amountText): 「1 公升 300 毫升」,
// 「300 毫升」, 「2 公升」. toSpeechText reads that as 一公升三百毫升, 三百毫升,
// 兩公升 (speechText.grade3.test.ts), so the screen, click-to-read and auto-read
// always agree.
import { toSpeechText } from './speechText';

/** A pair of units: 1 big = `per` small. */
export interface UnitPair {
  /** the big unit's name (公升, 公斤) */
  big: string;
  /** the small unit's name (毫升, 公克) */
  small: string;
  /** small units in one big unit */
  per: 1000;
}

export const CAPACITY: UnitPair = { big: '公升', small: '毫升', per: 1000 };
export const WEIGHT: UnitPair = { big: '公斤', small: '公克', per: 1000 };

/**
 * A compound quantity (複名數): `big` big units and `small` small units —
 * for capacity, 公升 and 毫升: { big: 1, small: 300 } is 1 公升 300 毫升.
 * Canonical when 0 ≤ small < 1000; a non-canonical one (2 公升 1200 毫升) is
 * still a quantity, written the way a child might write it.
 */
export interface Compound {
  big: number;
  small: number;
}

const isWhole = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;

/** Both parts are whole numbers ≥ 0. */
export function isCompound(c: unknown): c is Compound {
  return !!c && typeof c === 'object' && isWhole((c as Compound).big) && isWhole((c as Compound).small) && Object.keys(c).length === 2;
}
/** A compound in its usual form: the small part is under one big unit. */
export const isCanonical = (c: Compound, u: UnitPair = CAPACITY) => isCompound(c) && c.small < u.per;

/** 1 公升 300 毫升 → 1300 (毫升). */
export function toSmall(c: Compound, u: UnitPair = CAPACITY): number {
  if (!isCompound(c)) throw new Error(`not a compound quantity: ${JSON.stringify(c)}`);
  return c.big * u.per + c.small;
}

/** 1300 (毫升) → 1 公升 300 毫升. Whole numbers ≥ 0 only. */
export function fromSmall(n: number, u: UnitPair = CAPACITY): Compound {
  if (!isWhole(n)) throw new Error(`expects a whole number of ${u.small}, got ${n}`);
  return { big: Math.floor(n / u.per), small: n % u.per };
}

/** The same amount in its usual form (2 公升 1200 毫升 → 3 公升 200 毫升). */
export const canonical = (c: Compound, u: UnitPair = CAPACITY): Compound => fromSmall(toSmall(c, u), u);

export const sameAmount = (a: Compound, b: Compound, u: UnitPair = CAPACITY) => toSmall(a, u) === toSmall(b, u);

/* ------------------------------------------------------------ add, subtract */

/** What happened in one compound addition, for hints and the found line. */
export interface AddResult {
  sum: Compound;
  /** the small parts together (700 + 500 = 1200), before regrouping */
  smallSum: number;
  /** the small parts reached a big unit: 1000 毫升 became 1 公升 */
  regrouped: boolean;
}

/** a + b with regrouping: 1 公升 700 毫升 + 500 毫升 = 2 公升 200 毫升 (700 + 500 = 1200 = 1 公升 200 毫升). */
export function addCompound(a: Compound, b: Compound, u: UnitPair = CAPACITY): AddResult {
  const smallSum = a.small + b.small;
  return { sum: fromSmall(toSmall(a, u) + toSmall(b, u), u), smallSum, regrouped: canonicalPair(a, b, u) && smallSum >= u.per };
}
const canonicalPair = (a: Compound, b: Compound, u: UnitPair) => isCanonical(a, u) && isCanonical(b, u);

/** What happened in one compound subtraction. */
export interface SubResult {
  difference: Compound;
  /** the small part was too small: one big unit was opened into 1000 small */
  regrouped: boolean;
}

/** a − b with regrouping: 2 公升 200 毫升 − 500 毫升 = 1 公升 700 毫升 (open 1 公升: 1200 − 500 = 700). Null when b is more than a. */
export function subCompound(a: Compound, b: Compound, u: UnitPair = CAPACITY): SubResult | null {
  const d = toSmall(a, u) - toSmall(b, u);
  if (d < 0) return null;
  return { difference: fromSmall(d, u), regrouped: canonicalPair(a, b, u) && a.small < b.small };
}

/* ---------------------------------------------------------------- words */

/**
 * The one way an amount is written, on screen and for speech:
 * 1 公升 300 毫升, 300 毫升, 2 公升 (no 「0 毫升」 after whole big units), 0 毫升.
 * Numbers are digits with spaces around them; toSpeechText reads them.
 */
export function amountText(c: Compound, u: UnitPair = CAPACITY): string {
  if (c.big === 0) return `${c.small} ${u.small}`;
  if (c.small === 0) return `${c.big} ${u.big}`;
  return `${c.big} ${u.big} ${c.small} ${u.small}`;
}

/** An amount of small units as small units only: 1300 → 「1300 毫升」. */
export const smallText = (n: number, u: UnitPair = CAPACITY) => `${n} ${u.small}`;

/** An amount of small units as a compound: 1300 → 「1 公升 300 毫升」. */
export const compoundText = (n: number, u: UnitPair = CAPACITY) => amountText(fromSmall(n, u), u);

/** How the speech manager says it (toSpeechText, spaces dropped): 「1 公升 300 毫升」 → 一公升三百毫升, 「2 公升」 → 兩公升. */
export const amountSpeech = (c: Compound, u: UnitPair = CAPACITY) => toSpeechText(amountText(c, u)).replace(/\s+/g, '');

/** 「1 公升 300 毫升 ＋ 500 毫升 ＝ 1 公升 800 毫升」 (full-width signs, as Equation writes them). */
export function equationText(a: Compound, op: '+' | '-', b: Compound, result: Compound, u: UnitPair = CAPACITY): string {
  return `${amountText(a, u)} ${op === '+' ? '＋' : '－'} ${amountText(b, u)} ＝ ${amountText(result, u)}`;
}

/** Option key for a compound (also non-canonical ones): 「1:300」. */
export const compoundKey = (c: Compound) => `${c.big}:${c.small}`;
/** Back from an option key, or null. */
export function parseCompoundKey(key: string): Compound | null {
  const m = /^(\d+):(\d+)$/.exec(key);
  return m ? { big: Number(m[1]), small: Number(m[2]) } : null;
}
