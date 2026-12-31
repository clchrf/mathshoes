// Exact fractions with integers only (docs/ROADMAP.md §2: no floating point
// for fractions). A fraction keeps the form it was written in: 2/4 stays 2/4
// and 五分之五 stays 5/5 until `reduce` is asked for, because in grade 3 the
// written form is the lesson (3 個五分之一 是 五分之三; 五分之五 和 1 一樣大).
//
// Comparing and equality are by value (cross-multiplying integers), so
// 5/5 equals the whole number 1 and 2/4 equals 1/2 without changing either.
// Adding and subtracting are only for the same denominator here (108 課綱
// N-3-9「簡單同分母分數」); different denominators throw rather than guess.
import { fractionToSpeech } from './speechText';

export interface Rational {
  /** numerator (an integer; may be 0 or negative) */
  n: number;
  /** denominator (a positive integer) */
  d: number;
}

const isInt = (k: unknown): k is number => typeof k === 'number' && Number.isSafeInteger(k);

/** n/d as written. The sign moves to the numerator (1/−2 → −1/2); nothing is reduced. */
export function rational(n: number, d: number): Rational {
  if (!isInt(n) || !isInt(d)) throw new RangeError(`rational(${n}, ${d}): integers only`);
  if (d === 0) throw new RangeError('rational: the denominator cannot be 0');
  return d < 0 ? { n: -n || 0, d: -d } : { n, d };
}

/** The whole number k written with denominator d: whole(1, 5) is 五分之五 (5/5). */
export function whole(k: number, d = 1): Rational {
  return rational(k * d, d);
}

/** The unit fraction 1/d (幾分之一). */
export const unit = (d: number): Rational => rational(1, d);

/** A saved or untrusted value that is a well-formed fraction (integers, d > 0). */
export function isRational(x: unknown): x is Rational {
  const r = x as Rational | null;
  return !!r && typeof r === 'object' && isInt(r.n) && isInt(r.d) && r.d > 0 && Object.keys(r).length === 2;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

/** Lowest terms, only when asked: 2/4 → 1/2, 5/5 → 1/1, 0/7 → 0/1. */
export function reduce(r: Rational): Rational {
  if (r.n === 0) return { n: 0, d: 1 };
  const g = gcd(r.n, r.d);
  return { n: r.n / g, d: r.d / g };
}

/** −1, 0 or 1 as a < b, a = b, a > b, by value (integers only). */
export function compare(a: Rational, b: Rational): -1 | 0 | 1 {
  const left = a.n * b.d;
  const right = b.n * a.d;
  return left < right ? -1 : left > right ? 1 : 0;
}

/** Same value (5/5 and 1/1, 2/4 and 1/2 are equal). */
export const equals = (a: Rational, b: Rational): boolean => compare(a, b) === 0;
/** Written the same way (5/5 and 1/1 are not). */
export const sameForm = (a: Rational, b: Rational): boolean => a.n === b.n && a.d === b.d;

/** Equal to the whole number k (五分之五 = 1, 十分之二十 = 2). */
export const equalsWhole = (r: Rational, k: number): boolean => r.n === k * r.d;
/** A whole number in value (5/5, 10/5). */
export const isWhole = (r: Rational): boolean => r.n % r.d === 0;
/** How many wholes it reaches into (5/5 → 1, 7/5 → 2, 0/5 → 0): the bars a picture needs. */
export const wholesSpanned = (r: Rational): number => (r.n <= 0 ? 0 : Math.ceil(r.n / r.d));

function sameDenominator(a: Rational, b: Rational, op: string): void {
  if (a.d !== b.d) throw new RangeError(`${op}: only fractions with the same denominator (${a.d} and ${b.d})`);
}

/** a + b with the same denominator: 2/5 + 1/5 = 3/5 (counting fifths). Not reduced. */
export function addSame(a: Rational, b: Rational): Rational {
  sameDenominator(a, b, 'addSame');
  return { n: a.n + b.n, d: a.d };
}

/** a − b with the same denominator: 5/5 − 2/5 = 3/5. Not reduced; may be 0 or negative. */
export function subSame(a: Rational, b: Rational): Rational {
  sameDenominator(a, b, 'subSame');
  return { n: a.n - b.n, d: a.d };
}

/** "2/5": the notation toSpeechText reads (二 → 五分之二). */
export const toText = (r: Rational): string => `${r.n}/${r.d}`;

/** 五分之二 (the denominator first; 1/2 is 二分之一, never 兩). */
export const toWords = (r: Rational): string => fractionToSpeech(r.n, r.d);
