// Pure logic for 千的倉庫 (thousands): numbers up to 10 000 with place-value
// pieces — a thousand-cube, hundred-squares, ten-bars and ones — in a
// place-value table 千位｜百位｜十位｜個位 (ones on the right, CLAUDE.md §5).
//
// 108 課綱 N-3-1 (S1, PDF p. 26): 「一萬以內的數：含位值積木操作活動。結合點數、
// 位值表徵、位值表。位值單位「千」。位值單位換算。」 備註: 「教學可進行到最後的「一萬」，
// 但不進行超過一萬的教學」. So no number here — task, option, hint or line — is
// ever above 10 000.
//
// Rungs (THOU_LEVELS), each a short piece of THOU_PIECE tasks, one skill each:
//   0  E7  十個百是一千: 拆開 a thousand into ten hundreds, 裝一箱 ten
//          hundreds into a thousand (buttons), and say how much there is
//   1  E8  four-digit numbers, with zeros: read the pieces as a number, write a
//          heard number (三千零五 → 3005), build a heard number with a stepper
//          per column
//   2  E9  order and size: one more thousand / hundred / ten / one, forwards
//          and backwards, always across a whole thousand (3990 再多 10); which
//          of two numbers is bigger (先比位數，再從千位比)
//   3  E10 up to 一萬: ten thousands (cubes, or ten 1000 元 bills), 9999 再多 1
//          and 一萬 少 1, never beyond
// Wrong options are the slips to meet, as hypotheses (EVIDENCE.md), never a
// guess said to the child: a missing 0 (三千零五 → 305), a digit in the wrong
// place (3050 → 3500), counting the pieces instead of their value (one cube
// is 1), a thousand taken as a hundred, a digit that wraps without carrying
// (3990 再多 10 → 3900), 一萬 written 1000.
// No timers, nothing counts right answers. Number options: small → large,
// left → right; 左邊｜一樣大｜右邊 fixed. Hints 1–4, the picture's name and the
// retry lines never name the answer; only hint 5 and the lines said after a
// right confirm do. Pieces are listed by kind (3 個千、5 個十), never summed.
// Numbers are digits; the speech manager reads them (3005 → 三千零五).
import { numberToChinese } from './numbers';

/* ------------------------------------------------------------------ types */

/** Places left → right, as the table shows them. */
export type Place = 'th' | 'h' | 't' | 'o';
export const PLACES: Place[] = ['th', 'h', 't', 'o'];
export const PLACE_VALUE: Record<Place, number> = { th: 1000, h: 100, t: 10, o: 1 };
/** The piece's name: 一個千、一個百、一個十、一個一. */
export const PIECE_NAME: Record<Place, string> = { th: '千', h: '百', t: '十', o: '一' };
/** The column heading. */
export const PLACE_HEAD: Record<Place, string> = { th: '千位', h: '百位', t: '十位', o: '個位' };

/** How many pieces of each kind (a column may hold ten or more before packing). */
export type Pieces = Record<Place, number>;
export type Side = 'left' | 'same' | 'right';

/** 拆開 a thousand into ten hundreds: how many hundreds? */
export interface UnpackTask {
  kind: 'unpack';
  thousands: 1 | 2;
  answer: number;
  options: number[];
}
/** Pieces with ten or more hundreds (or ten thousands): how much is it? `bills`: ten 1000 元 bills instead. */
export interface PackTask {
  kind: 'pack';
  start: Pieces;
  bills?: true;
  answer: number;
  options: number[];
}
/** The pieces of n are in the table: which number is it? */
export interface ReadTask {
  kind: 'read';
  n: number;
  options: number[];
}
/** The bear says n (三千零五): which number is it? */
export interface WriteTask {
  kind: 'write';
  n: number;
  options: number[];
}
/** The bear says n: build it, a stepper per column. */
export interface BuildTask {
  kind: 'build';
  n: number;
}
/** from, one piece more (dir 1) or less (dir −1): which number? */
export interface StepTask {
  kind: 'step';
  from: number;
  by: 1 | 10 | 100 | 1000;
  dir: 1 | -1;
  answer: number;
  options: number[];
}
/** Which number is bigger? `words`: the right one is written in words (三千零五十). */
export interface CompareTask {
  kind: 'compare';
  left: number;
  right: number;
  words: boolean;
  answer: Side;
}

export type ThouTask = UnpackTask | PackTask | ReadTask | WriteTask | BuildTask | StepTask | CompareTask;
export type ThouKind = ThouTask['kind'];
export const THOU_KINDS: ThouKind[] = ['unpack', 'pack', 'read', 'write', 'build', 'step', 'compare'];

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const THOU_LEVELS = [
  '十個百是一千（裝一箱、拆開）',
  '四位數的讀和寫（有 0 的也要會；位值表千位、百位、十位、個位）',
  '四位數的大小和順序（一千一千、一百一百、十個十個往前往後數，跨過整千）',
  '到一萬（十個千是一萬，不超過一萬）',
];
/** Tasks in one short piece. */
export const THOU_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const THOU_SKILLS: string[][] = [['E7'], ['E8'], ['E9'], ['E10']];
/** Never beyond 一萬 (N-3-1 備註). */
export const MAX_NUMBER = 10000;
/** The most hundred-squares the table holds (拆開 stops there). */
export const MAX_HUNDREDS = 20;
/** The most thousand-cubes (ten of them are 一萬). */
export const MAX_THOUSANDS = 10;
/** The most pieces a stepper puts in one column when building. */
export const MAX_BUILD = 9;

export const clampThouLevel = (level: number) => Math.max(0, Math.min(THOU_LEVELS.length - 1, Math.round(level) || 0));

/* ---------------------------------------------------------------- random */

/** Small deterministic PRNG (mulberry32): the same seed gives the same task. */
function seededRandom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const pick = <T>(rand: Rand, list: readonly T[]): T => list[Math.floor(rand() * list.length)] ?? list[0];
const between = (rand: Rand, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const uniq = (list: number[]) => [...new Set(list)];
const ascending = (list: number[]) => [...list].sort((a, b) => a - b);

/* ---------------------------------------------------------- number words */

/** 3005 → 三千零五, 2010 → 兩千零一十, 1200 → 一千二百, 10000 → 一萬 (a leading 2 is 兩, as Taiwan says it). */
export function numberName(n: number): string {
  return numberToChinese(n).replace(/^二(?=[千百萬])/, '兩');
}

/** The digits of 0–9999 by place (0 where there is none). */
export function digitsOf(n: number): Pieces {
  const v = Math.max(0, Math.min(9999, Math.floor(n)));
  return { th: Math.floor(v / 1000), h: Math.floor(v / 100) % 10, t: Math.floor(v / 10) % 10, o: v % 10 };
}
/** What some pieces are worth together. */
export const valueOf = (p: Pieces): number => PLACES.reduce((sum, k) => sum + p[k] * PLACE_VALUE[k], 0);
export const noPieces = (): Pieces => ({ th: 0, h: 0, t: 0, o: 0 });
/** The canonical pieces of a number (10 000 is ten thousand-cubes: there is no bigger piece here). */
export const piecesOf = (n: number): Pieces => (n >= MAX_NUMBER ? { th: 10, h: 0, t: 0, o: 0 } : digitsOf(n));

/** 3 個千、5 個十 (kinds that are there, big → small); '' for none. Never a total. */
export function piecesText(p: Pieces, opts: { zeros?: boolean } = {}): string {
  return PLACES.filter((k) => opts.zeros || p[k] > 0)
    .map((k) => `${p[k]} 個${PIECE_NAME[k]}`)
    .join('、');
}

/** The expanded form: 3050 → 3000＋50 (a single part is the number itself). */
export function expanded(n: number): string {
  const parts = PLACES.map((k) => digitsOf(n)[k] * PLACE_VALUE[k]).filter((v) => v > 0);
  return n >= MAX_NUMBER ? String(n) : parts.join('＋') || '0';
}

/* ------------------------------------------------------- the pack tools */

/** 拆開: one thousand-cube into ten hundred-squares. */
export const canUnpack = (p: Pieces) => p.th >= 1 && p.h + 10 <= MAX_HUNDREDS;
export const unpackOne = (p: Pieces): Pieces => (canUnpack(p) ? { ...p, th: p.th - 1, h: p.h + 10 } : p);
/** 裝一箱: ten hundred-squares into one thousand-cube. */
export const canPack = (p: Pieces) => p.h >= 10 && p.th + 1 <= MAX_THOUSANDS;
export const packOne = (p: Pieces): Pieces => (canPack(p) ? { ...p, th: p.th + 1, h: p.h - 10 } : p);
/** The task's tools (裝一箱｜拆開) and where they start. */
export const hasTools = (t: ThouTask): t is UnpackTask | PackTask => t.kind === 'unpack' || (t.kind === 'pack' && !t.bills);
export const startPieces = (t: ThouTask): Pieces | null => (t.kind === 'unpack' ? { ...noPieces(), th: t.thousands } : t.kind === 'pack' && !t.bills ? { ...t.start } : null);

/* -------------------------------------------------------- wrong options */

/**
 * The slips for a four-digit number with zeros, as numbers: the first zero
 * left out (三千零五 written 305), and the same digits with the zeros in other
 * places (3050 → 3500, 3005). Each is a hypothesis, said to the child only as
 * what that number is.
 */
export function zeroSlips(n: number): number[] {
  const d = String(n).split('').map(Number);
  if (d.length !== 4) return [];
  const out: number[] = [];
  const z = d.findIndex((x, i) => i > 0 && x === 0);
  if (z > 0) out.push(Number(d.filter((_, i) => i !== z).join('')));
  // the nonzero digits after the thousands keep their order; the zeros move
  const tail = d.slice(1);
  const nonzero = tail.filter((x) => x !== 0);
  const zeros = tail.length - nonzero.length;
  if (zeros > 0 && nonzero.length > 0) {
    const places = [0, 1, 2];
    const combos = (k: number, from = 0): number[][] => (k === 0 ? [[]] : places.slice(from).flatMap((p) => combos(k - 1, p + 1).map((c) => [p, ...c])));
    for (const at of combos(nonzero.length)) {
      const t = [0, 0, 0];
      at.forEach((p, i) => (t[p] = nonzero[i]));
      out.push(Number([d[0], ...t].join('')));
    }
  }
  return uniq(out).filter((v) => v !== n && v > 0 && v <= MAX_NUMBER);
}

/** One place's digit moved by one without carrying or borrowing (3990 再多 10 → 3900; 4000 少 10 → 4090). */
export function noCarry(from: number, by: number, dir: 1 | -1): number {
  const digit = Math.floor(from / by) % 10;
  const next = (digit + dir + 10) % 10;
  return from + (next - digit) * by;
}

/** The slips for one step more or less, as numbers within 1–max. */
export function stepSlips(from: number, by: number, dir: 1 | -1, max: number): number[] {
  const answer = from + dir * by;
  const out = [noCarry(from, by, dir)];
  if (by >= 10) out.push(from + (dir * by) / 10); // one place too small (3990 再多 10 → 3991)
  if (answer === MAX_NUMBER) out.push(1000); // 一萬 written with one 0 missing
  if (from === MAX_NUMBER) out.push(1000 - by); // 一萬 taken as 1000, then the step
  if (by <= 100) out.push(from + dir * by * 10); // one place too big
  out.push(from - dir * by); // the other way
  out.push(answer + dir * by); // one step too far
  return uniq(out).filter((v) => v !== answer && v > 0 && v <= max);
}

/* ---------------------------------------------------------- the tasks */

const ZERO_PATTERNS: string[][] = [
  // slot 0 read, 1 build, 2 write, 3 build (rung 1): every number has a 0 inside or at the end
  ['a0b0', 'ab0c', 'a0bc', 'abc0'],
  ['a00b', 'a0b0', 'ab00', 'a0bc'],
  ['a00b', 'a0b0', 'a0bc', 'ab0c'],
  ['ab0c', 'a0b0', 'a00b', 'ab00'],
];
function fromPattern(rand: Rand, pattern: string): number {
  const letters: Record<string, number> = {};
  return Number(
    pattern
      .split('')
      .map((c) => (c === '0' ? '0' : String((letters[c] ??= between(rand, 1, 9)))))
      .join(''),
  );
}
/** n and three zero slips, small → large. */
function zeroOptions(n: number): number[] {
  return ascending([n, ...zeroSlips(n).slice(0, 3)]);
}
function readTask(rand: Rand, slot: number): ReadTask | WriteTask | BuildTask {
  let n = fromPattern(rand, pick(rand, ZERO_PATTERNS[slot]));
  for (let k = 0; k < 20 && zeroSlips(n).length < 3; k++) n = fromPattern(rand, pick(rand, ZERO_PATTERNS[slot]));
  if (slot === 0) return { kind: 'read', n, options: zeroOptions(n) };
  if (slot === 2) return { kind: 'write', n, options: zeroOptions(n) };
  return { kind: 'build', n };
}

/** Rung 0: one or two thousands to 拆開. */
function unpackTask(thousands: 1 | 2): UnpackTask {
  return { kind: 'unpack', thousands, answer: 10 * thousands, options: [thousands, 10 * thousands, 100 * thousands] };
}

/**
 * How much the pieces are worth, and the slips: the number of pieces (a
 * cube counted as 1), the hundreds read as tens, every piece taken as a
 * hundred (a thousand taken as a hundred), 一萬 written 1000.
 */
export function packOptions(start: Pieces, bills = false): number[] {
  const answer = valueOf(start);
  const count = start.th + start.h;
  const asTens = start.th * 1000 + start.h * 10;
  // after packing, the hundreds left over written one place too far right (1 個千、3 個百 → 1030)
  const packedAsTens = (start.th + 1) * 1000 + (start.h - 10) * 10;
  const slips = bills ? [count, 1000] : answer === MAX_NUMBER ? [1000, count, count * 100, asTens] : [count, asTens, count * 100, packedAsTens];
  const out = uniq(slips).filter((v) => v !== answer && v > 0 && v <= MAX_NUMBER);
  return ascending([answer, ...out.slice(0, 3)]);
}
function packTask(start: Pieces, bills = false): PackTask {
  return { kind: 'pack', start, ...(bills ? { bills: true as const } : {}), answer: valueOf(start), options: packOptions(start, bills) };
}

function stepTask(from: number, by: StepTask['by'], dir: 1 | -1, max: number): StepTask {
  const answer = from + dir * by;
  return { kind: 'step', from, by, dir, answer, options: ascending([answer, ...stepSlips(from, by, dir, max).slice(0, 3)]) };
}
/** Rung 2: a step across a whole thousand (or a thousand at a time), within 999–9999. */
function crossingStep(rand: Rand, slot: number): StepTask {
  const by = slot === 0 ? pick(rand, [10, 100, 1] as const) : pick(rand, [1000, 10, 100] as const);
  const dir: 1 | -1 = rand() < 0.5 ? 1 : -1;
  if (by === 1000) {
    const from = dir > 0 ? between(rand, 1, 8) * 1000 + between(rand, 1, 9) * 100 : between(rand, 2, 9) * 1000 + between(rand, 1, 9) * 10;
    return stepTask(from, by, dir, 9999);
  }
  const k = between(rand, 1, 9) * 1000; // the whole thousand crossed
  // a part below `by` so the step still crosses k (3995 + 10, 4005 − 10), half the time
  const r = by > 1 && rand() < 0.5 ? (by === 100 ? between(rand, 1, 9) * 10 : between(rand, 1, 9)) : 0;
  const from = dir > 0 ? k - by + r : k + (r === 0 ? 0 : by - r);
  return stepTask(from, by, dir, 9999);
}

/** Two numbers to compare, kind by slot: different lengths or a whole thousand apart (slot 1), zeros or words (slot 3). */
function compareTask(rand: Rand, slot: number): CompareTask {
  let a: number;
  let b: number;
  let words = false;
  if (slot === 1) {
    if (rand() < 0.5) {
      // three digits with a big first digit vs four digits with a small one (999 和 1000)
      a = pick(rand, [999, 990, 900, between(rand, 5, 9) * 100 + between(rand, 1, 9) * 10 + between(rand, 0, 9)]);
      b = pick(rand, [1000, 1001, 1010, 1000 + between(rand, 0, 9) * 100 + between(rand, 1, 9)]);
    } else {
      // just below and just above a whole thousand (3990 和 4010)
      const k = between(rand, 2, 9) * 1000;
      a = k - pick(rand, [10, 1, 100, 5]);
      b = k + pick(rand, [10, 1, 100, 5]);
    }
  } else {
    const n = fromPattern(rand, pick(rand, ['a0b0', 'a00b', 'ab00', 'a0bc']));
    const slips = zeroSlips(n).filter((v) => v >= 1000);
    a = n;
    b = pick(rand, slips.length ? slips : [n + 1000]);
    words = rand() < 0.5;
    // sometimes the words name the same number
    if (words && rand() < 0.4) b = n;
  }
  const [left, right] = words || rand() < 0.5 ? [a, b] : [b, a];
  return { kind: 'compare', left, right, words, answer: sideOf(left, right) };
}
export const sideOf = (left: number, right: number): Side => (left === right ? 'same' : left > right ? 'left' : 'right');

export function taskKey(t: ThouTask): string {
  switch (t.kind) {
    case 'unpack':
      return `u:${t.thousands}`;
    case 'pack':
      return `p:${t.bills ? 'b' : ''}${t.start.th}/${t.start.h}`;
    case 'read':
    case 'write':
    case 'build':
      return `${t.kind}:${t.n}`;
    case 'step':
      return `s:${t.from}${t.dir > 0 ? '+' : '-'}${t.by}`;
    case 'compare':
      return `c:${t.left}|${t.right}|${t.words ? 'w' : ''}`;
  }
}

/** The task for one slot (0 … THOU_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function thouTask(level: number, seed: number, slot: number, prev?: ThouTask): ThouTask {
  const rung = clampThouLevel(level);
  const i = Math.max(0, Math.min(THOU_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed * 7 + i * 101 + rung * 1009);
  const make = (): ThouTask => {
    switch (rung) {
      case 0:
        if (i === 0) return unpackTask(1);
        if (i === 2) return unpackTask(rand() < 0.5 ? 2 : 1);
        // ten or more hundreds; slot 3 also has a thousand already
        return packTask({ ...noPieces(), th: i === 3 ? 1 : 0, h: between(rand, 10, i === 3 ? 13 : 15) });
      case 1:
        return readTask(rand, i);
      case 2:
        return i % 2 === 0 ? crossingStep(rand, i) : compareTask(rand, i);
      default:
        if (i === 0) return packTask({ ...noPieces(), th: 10 });
        if (i === 2) return rand() < 0.5 ? packTask({ ...noPieces(), th: 10 }, true) : packTask({ ...noPieces(), th: 9, h: 10 });
        // 9999 再多 1 … 9000 再多 1000 (landing on 一萬); 一萬 少 1 … 少 1000
        {
          const by = pick(rand, [1, 10, 100, 1000] as const);
          return i === 1 ? stepTask(MAX_NUMBER - by, by, 1, MAX_NUMBER) : stepTask(MAX_NUMBER, by, -1, MAX_NUMBER);
        }
    }
  };
  let t = make();
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = make();
  return t;
}

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const isAscending = (o: unknown, lo: number, hi: number): o is number[] => Array.isArray(o) && o.length >= 3 && o.length <= 4 && o.every((k) => int(k, 1, MAX_NUMBER)) && o.every((k, i) => i === 0 || o[i - 1] < k) && o[0] >= lo && o[o.length - 1] <= hi;
export const isPieces = (p: unknown, max: Partial<Pieces> = {}): p is Pieces =>
  !!p && typeof p === 'object' && PLACES.every((k) => int((p as Pieces)[k], 0, max[k] ?? 20)) && Object.keys(p).length === 4;

/** A saved task we can show again (every derived number re-checked), or false. */
export function isThouTask(raw: unknown): raw is ThouTask {
  const t = raw as ThouTask | undefined;
  if (!t || typeof t !== 'object' || !THOU_KINDS.includes(t.kind)) return false;
  switch (t.kind) {
    case 'unpack':
      return (t.thousands === 1 || t.thousands === 2) && t.answer === 10 * t.thousands && isAscending(t.options, 1, 200) && t.options.includes(t.answer);
    case 'pack':
      return isPieces(t.start, { th: MAX_THOUSANDS, h: MAX_HUNDREDS, t: 0, o: 0 }) && t.answer === valueOf(t.start) && t.answer <= MAX_NUMBER && isAscending(t.options, 1, MAX_NUMBER) && t.options.includes(t.answer) && (t.bills === undefined || (t.bills === true && t.start.h === 0));
    case 'read':
    case 'write':
      return int(t.n, 1000, 9999) && isAscending(t.options, 1, 9999) && t.options.includes(t.n);
    case 'build':
      return int(t.n, 1000, 9999);
    case 'step':
      return [1, 10, 100, 1000].includes(t.by) && (t.dir === 1 || t.dir === -1) && int(t.from, 1, MAX_NUMBER) && t.answer === t.from + t.dir * t.by && int(t.answer, 1, MAX_NUMBER) && isAscending(t.options, 1, MAX_NUMBER) && t.options.includes(t.answer);
    case 'compare':
      return int(t.left, 1, 9999) && int(t.right, 1, 9999) && typeof t.words === 'boolean' && t.answer === sideOf(t.left, t.right);
  }
}

/** For grown-ups and tests: the answer as the option value the child picks (build: the number to build). */
export function answerValue(t: ThouTask): string {
  switch (t.kind) {
    case 'compare':
      return t.answer;
    case 'read':
    case 'write':
    case 'build':
      return String(t.n);
    default:
      return String(t.answer);
  }
}
/** Build: the built pieces as a confirmed value. */
export const builtKey = (p: Pieces) => `built:${PLACES.map((k) => p[k]).join('')}`;

/* -------------------------------------------------------------- words */

export const SIDE_OPTIONS = [
  { value: 'left', label: '左邊' },
  { value: 'same', label: '一樣大' },
  { value: 'right', label: '右邊' },
];
const sideWord = (s: Side) => SIDE_OPTIONS.find((o) => o.value === s)!.label;
const stepWord = (t: StepTask) => `${t.dir > 0 ? '再多' : '少'} 1 個${PIECE_NAME[placeOf(t.by)]}`;
export const placeOf = (v: number): Place => (v >= 1000 ? 'th' : v >= 100 ? 'h' : v >= 10 ? 't' : 'o');

/** The sign on the picture of a step: 再多 1 個十 / 少 1 個百. */
export const stepSign = (t: StepTask) => stepWord(t);

export function askText(t: ThouTask): string {
  switch (t.kind) {
    case 'unpack':
      return t.thousands === 1 ? '一個千拆開，是幾個百？' : '兩個千拆開，是幾個百？';
    case 'pack':
      return t.bills ? '這些一千元，一共是幾元？' : '倉庫裡一共是多少？';
    case 'read':
      return '倉庫裡的積木是多少？選一個數。';
    case 'write':
      return `「${numberName(t.n)}」要怎麼寫？`;
    case 'build':
      return `幫我裝「${numberName(t.n)}」。`;
    case 'step':
      return `${t.from} ${t.dir > 0 ? '再多' : '少'} ${t.by}，是多少？`;
    case 'compare':
      return '哪一邊的數比較大？';
  }
}

/** The host's line when a task appears (one short sentence). */
export function lookLine(t: ThouTask): string {
  switch (t.kind) {
    case 'unpack':
      return '千的方塊，可以拆開來看看。';
    case 'pack':
      return t.bills ? '我的皮夾裡有好多一千元！' : t.start.h === 0 ? '倉庫裡的千好多！' : '倉庫裡的百好多，可以裝箱了。';
    case 'read':
      return '看看倉庫裡的積木，是多少呢？';
    case 'write':
    case 'build':
      return `聽好喔：${numberName(t.n)}。`;
    case 'step':
      return t.dir > 0 ? '倉庫裡再放一個積木，會變成多少？' : '從倉庫裡拿走一個積木，會變成多少？';
    case 'compare':
      return '兩個數，哪一個比較大？';
  }
}

/** The pieces the picture shows for a task, before any button is pressed. */
export function taskPieces(t: ThouTask): Pieces | null {
  switch (t.kind) {
    case 'unpack':
    case 'pack':
      return startPieces(t);
    case 'read':
      return digitsOf(t.n);
    case 'step':
      return piecesOf(t.from);
    default:
      return null;
  }
}

/** The picture's name: pieces by kind, never a total. */
export function boardLabel(t: ThouTask, pieces: Pieces | null): string {
  if (t.kind === 'pack' && t.bills) return '皮夾裡有十張一千元。';
  if (t.kind === 'compare') return `左邊是 ${t.left}，右邊是${t.words ? `「${numberName(t.right)}」` : ` ${t.right}`}。`;
  const list = pieces ? piecesText(pieces) : '';
  const shelf = list ? `位值表裡有 ${list}。` : '位值表裡還是空的。';
  return t.kind === 'step' ? `${shelf}${stepWord(t)}。` : shelf;
}

/** The counting steps of hint 3 (left small → right big): forwards the three before `from`, backwards the two after it. */
export function countStrip(t: StepTask): number[] {
  return t.dir > 0 ? [t.from - 3 * t.by, t.from - 2 * t.by, t.from - t.by, t.from].filter((v) => v >= 0) : [t.from, t.from + t.by, t.from + 2 * t.by].filter((v) => v <= MAX_NUMBER);
}

/** Hint 4 of a step: the pieces after the first move (one more piece in its column; or the first 拆開 backwards). */
export function stepPartPieces(t: StepTask): Pieces {
  const p = piecesOf(t.from);
  const k = placeOf(t.by);
  if (t.dir > 0) return { ...p, [k]: p[k] + 1 };
  // backwards: unpack the nearest bigger piece there is, into ten of the next place down
  const order = PLACES.slice(0, PLACES.indexOf(k)).reverse();
  if (p[k] > 0) return p;
  const src = order.find((q) => p[q] > 0);
  if (!src) return p;
  const below = PLACES[PLACES.indexOf(src) + 1];
  return { ...p, [src]: p[src] - 1, [below]: p[below] + 10 };
}

const sayPieces = (p: Pieces) => piecesText(p, { zeros: true });

/** Five hints (CLAUDE.md §7): 1 observe · 2 strategy · 3 picture · 4 part · 5 the whole. 1–4 never name the answer. */
export function thouHints(t: ThouTask): string[] {
  switch (t.kind) {
    case 'unpack': {
      const two = t.thousands === 2;
      return [
        '仔細看千的方塊：它是一層一層疊起來的，每一層是一個百。',
        two ? '按「拆開一個千」，兩個千都拆開，再數一數有幾個百。' : '按「拆開一個千」，再數一數有幾個百。',
        '看百位：拆開的百五個五個排好，數一數。',
        two ? '先數一個千：一百、兩百、三百……數到一千。另一個千也一樣。' : '一百、兩百、三百、四百、五百……接著數下去，數到一千。',
        two ? `一個千拆開是 10 個百，兩個千是 ${t.answer} 個百。` : '一個千拆開是 10 個百：一百、兩百……一千。',
      ];
    }
    case 'pack': {
      if (t.bills)
        return [
          '數一數：有幾張一千元？',
          '一千一千數：一千、兩千、三千……',
          '看：五張一千元和五張一千元。',
          '一千、兩千、三千……九千，再一千是幾元？',
          '十張一千元是一萬元，寫成 10000 元。',
        ];
      const { th, h } = t.start;
      const after = { ...t.start, th: th + 1, h: h - 10 };
      if (t.answer === MAX_NUMBER && h === 0)
        return [
          '數一數：有幾個千？',
          '十個一是一個十，十個十是一個百，十個百是一個千。十個千呢？',
          '看：五個千和五個千。',
          '一千、兩千、三千……九千，再一千是多少？',
          '十個千是一萬，寫成 10000。',
        ];
      return [
        '看一看百位：有幾個百？夠不夠裝一箱？',
        '十個百可以裝成一個千。按「裝一箱」試試看。',
        '看：框起來的是十個百，可以裝成一個千。',
        `十個百裝成一個千以後，有 ${after.th} 個千和 ${after.h} 個百。`,
        after.th === 10 ? '十個百是一個千，9 個千再多 1 個千是 10 個千，就是一萬，寫成 10000。' : `十個百是一千。${piecesText(after)}，是 ${t.answer}，念成${numberName(t.answer)}。`,
      ];
    }
    case 'read': {
      const d = digitsOf(t.n);
      return [
        '先看最大的積木：有幾個千？',
        '從千位開始，一位一位說：有幾個千、幾個百、幾個十、幾個一。',
        '看：沒有積木的位，框起來了。那一位要寫 0。',
        `${d.th} 個千是${numberName(d.th * 1000)}，${d.h} 個百……`,
        `${sayPieces(d)}，是 ${t.n}，念成${numberName(t.n)}。`,
      ];
    }
    case 'write':
    case 'build': {
      const d = digitsOf(t.n);
      const name = numberName(t.n);
      const write = t.kind === 'write';
      return [
        `仔細聽「${name}」：先聽到幾千？`,
        write ? '從千位開始，一位一位寫；沒有的位要寫 0。' : '一位一位裝：幾個千、幾個百、幾個十、幾個一；沒有的位不用放。',
        write ? '看：位值表的四格，每格放了積木。' : '看：數名分到每一位上面了。',
        write ? `${numberName(d.th * 1000)}是 ${d.th} 個千，千位寫 ${d.th}；接著看百位……` : `我先放好 ${d.th} 個千。接著看百位……`,
        write ? `${name}是 ${sayPieces(d)}，寫成 ${t.n}。` : `${name}是 ${sayPieces(d)}。按「確定」看看！`,
      ];
    }
    case 'step': {
      const k = placeOf(t.by);
      const head = PLACE_HEAD[k];
      const n = PIECE_NAME[k];
      const fromD = piecesOf(t.from)[k];
      const strip = countStrip(t);
      const part = stepPartPieces(t);
      const fwd = t.dir > 0;
      const countBy = t.by === 1 ? '一個一個' : t.by === 10 ? '十個十個' : t.by === 100 ? '一百一百' : '一千一千';
      const bigger = k === 'th' ? '' : PIECE_NAME[PLACES[PLACES.indexOf(k) - 1]];
      let fourth: string;
      if (t.by === 1000) fourth = `${t.from} ${stepWord(t)}：千位${fwd ? '多' : '少'} 1，百位、十位、個位都不變。`;
      else if (fwd) fourth = `${t.from} 再多 1 個${n}：${head}的 ${fromD} 個${n}再多 1 個，是 ${part[k]} 個${n}，${part[k] >= 10 ? `十個${n}裝成一個${bigger}……` : '……'}`;
      else {
        const opened = PLACES.find((q) => part[q] > piecesOf(t.from)[q]);
        fourth = fromD > 0 ? `${t.from} 少 1 個${n}：${head}的 ${fromD} 個${n}拿走 1 個……` : `${t.from} 少 1 個${n}：${head}沒有${n}，先拆開一個${PIECE_NAME[PLACES[PLACES.indexOf(opened ?? k) - 1]]}，變成 10 個${PIECE_NAME[opened ?? k]}……`;
      }
      return [
        `先看${head}：${t.from} 有幾個${n}？`,
        k === 'th' ? `${fwd ? '再多' : '少'} 1 個千，千位就${fwd ? '多' : '少'} 1。` : fwd ? `再多 1 個${n}，${head}就多 1；十個${n}要裝成一個${bigger}。` : `少 1 個${n}，${head}就少 1；${head}不夠的時候，要拆開大一點的積木。`,
        t.from === MAX_NUMBER ? '看：一萬是十個千，五個千和五個千。' : fwd ? `看：${countBy}數，${strip.join('、')}，下一個是多少？` : `看：${countBy}往回數，${[...strip].reverse().join('、')}，再往回一個是多少？`,
        fourth,
        `${t.from} ${t.dir > 0 ? '再多' : '少'} ${t.by} 是 ${t.answer}${t.answer === MAX_NUMBER ? '，念成一萬' : ''}。`,
      ];
    }
    case 'compare': {
      const right = t.words ? `「${numberName(t.right)}」` : String(t.right);
      const l = String(t.left).length;
      const r = t.right >= 1000 ? 4 : String(t.right).length;
      const L = digitsOf(t.left);
      const R = digitsOf(t.right);
      const first = PLACES.find((k) => L[k] !== R[k]);
      return [
        t.words ? `先把${right}寫成數字，再看兩個數各有幾位。` : '先看兩個數各有幾位。',
        '位數不一樣，位數多的比較大；位數一樣，從千位開始一位一位比。',
        '看：兩個數都放進位值表，千位對千位。',
        l !== r || !first ? `左邊 ${t.left} 是${l === 4 ? '四' : '三'}位數，右邊是${r === 4 ? '四' : '三'}位數……` : `先比千位：左邊是 ${L.th}，右邊是 ${R.th}${first === 'th' ? '……' : '，一樣；再比下一位……'}`,
        t.answer === 'same' ? `${right}寫成數字是 ${t.right}，和 ${t.left} 一樣大。` : `${Math.max(t.left, t.right)} 比 ${Math.min(t.left, t.right)} 大，${sideWord(t.answer)}比較大。`,
      ];
    }
  }
}

/**
 * After a confirmed answer that does not match: what the chosen number is,
 * or what to look at again; never the answer, never a guess at why.
 * Build: `built` is what the child built.
 */
export function retryLine(t: ThouTask, chosen: string, built?: Pieces): string {
  const c = Number(chosen);
  switch (t.kind) {
    case 'unpack':
      if (c === t.thousands) return `你選了 ${c}，是千的方塊有幾個。拆開來，是幾個百呢？按「拆開一個千」看看。`;
      return `你選了 ${c}。${c} 個百，比${t.thousands === 1 ? '一個千' : '兩個千'}多很多。按「拆開一個千」，數一數有幾個百。`;
    case 'pack': {
      const count = t.start.th + t.start.h;
      if (t.bills) return c === count ? `你選了 ${c}，是有幾張一千元。一張是 1000 元，不是 1 元。` : `你選了 ${c}，是一張一千元。皮夾裡有十張。`;
      if (c === count) return `你選了 ${c}，是積木有幾個。${t.start.th > 0 ? `一個千是 1000，${t.start.h > 0 ? '一個百是 100，' : ''}` : '一個百是 100，'}不是 1。`;
      if (c === 1000 && t.answer === MAX_NUMBER) return '你選了 1000，是一個千。看看位值表：這裡不只一個千。';
      if (c === t.start.th * 1000 + t.start.h * 10) return `你選了 ${c}，寫進位值表，${t.start.h} 個百變成在十位了。看看百位的積木。`;
      if (c === count * 100) return `你選了 ${c}。千的方塊也當成百了；一個千是十個百。`;
      return `你選了 ${c}。寫進位值表看看：每一位的數，和積木一樣多嗎？`;
    }
    case 'read':
      return `你選了 ${c}。${mismatch(c, digitsOf(t.n))}`;
    case 'write':
      return `你選的 ${c}，是 ${piecesText(piecesOf(c))}，念成${numberName(c)}。我說的是「${numberName(t.n)}」。`;
    case 'build': {
      const v = built ? valueOf(built) : 0;
      return `你裝的是 ${piecesText(built ?? noPieces())}，寫成 ${v}，念成${numberName(v)}。我說的是「${numberName(t.n)}」。`;
    }
    case 'step': {
      const diff = c - t.from;
      if (t.from === MAX_NUMBER && c === 1000 - t.by) return `你選了 ${c}。${c} 是 1000 少 ${t.by}；這裡是 10000 少 ${t.by}。`;
      if (Math.sign(diff) !== t.dir) return `你選了 ${c}。${c} 比 ${t.from} ${diff < 0 ? '小' : '大'}；${t.dir > 0 ? '再多' : '少'} ${t.by}，會變${t.dir > 0 ? '大' : '小'}。`;
      return `你選了 ${c}。${c} 是 ${t.from} ${t.dir > 0 ? '再多' : '少'} ${amountWords(Math.abs(diff))}，不是${t.dir > 0 ? '再多' : '少'} 1 個${PIECE_NAME[placeOf(t.by)]}。`;
    }
    case 'compare':
      return `你選了「${sideWord(chosen as Side)}」。把兩個數放進位值表，千位對千位，再比一次。`;
  }
}

/** 90 → 9 個十, 1000 → 1 個千 (an amount of one kind of piece); other amounts as digits. */
function amountWords(v: number): string {
  const k = PLACES.find((q) => v >= PLACE_VALUE[q] && v % PLACE_VALUE[q] === 0 && v / PLACE_VALUE[q] < 10);
  return k ? `${v / PLACE_VALUE[k]} 個${PIECE_NAME[k]}` : String(v);
}

/** Read: the first place (from the left) where the chosen number's digit and the pieces differ, said as what is there. */
function mismatch(c: number, pieces: Pieces): string {
  const d = digitsOf(c);
  const k = PLACES.find((q) => d[q] !== pieces[q])!;
  const written = c < PLACE_VALUE[k] ? `${PLACE_HEAD[k]}沒有寫數` : `${PLACE_HEAD[k]}寫的是 ${d[k]}`;
  const there = pieces[k] === 0 ? `${PLACE_HEAD[k]}沒有積木` : `${PLACE_HEAD[k]}有 ${pieces[k]} 個${PIECE_NAME[k]}`;
  return `寫進位值表，${written}，可是${there}。`;
}

/** Said (and shown) after the answer is found: the math, not praise. */
export function foundLine(t: ThouTask): string {
  switch (t.kind) {
    case 'unpack':
    case 'pack':
    case 'step':
    case 'compare':
      return thouHints(t)[4];
    case 'read':
      return `${sayPieces(digitsOf(t.n))}，是 ${t.n}，念成${numberName(t.n)}。`;
    case 'write':
      return `${numberName(t.n)}寫成 ${t.n}：${hasInnerZero(t.n) ? '中間沒有的位，要寫 0。' : '沒有的位，要寫 0。'}`;
    case 'build':
      return `${sayPieces(digitsOf(t.n))}，是${numberName(t.n)}，寫成 ${t.n}。`;
  }
}
const hasInnerZero = (n: number) => /[1-9]0+[1-9]/.test(String(n));

/** The equation under the found line, or null. */
export function foundEquation(t: ThouTask): string | null {
  switch (t.kind) {
    case 'unpack':
      return t.thousands === 1 ? '100×10＝1000' : '100×20＝2000';
    case 'pack':
      return t.bills ? '1000×10＝10000' : t.answer === MAX_NUMBER ? '1000×10＝10000' : `${expanded(t.answer)}＝${t.answer}`;
    case 'read':
    case 'write':
    case 'build':
      return expanded(t.n).includes('＋') ? `${expanded(t.n)}＝${t.n}` : null;
    case 'step':
      return `${t.from}${t.dir > 0 ? '＋' : '－'}${t.by}＝${t.answer}`;
    case 'compare':
      return t.answer === 'same' ? `${t.left}＝${t.right}` : t.answer === 'left' ? `${t.left}＞${t.right}` : `${t.left}＜${t.right}`;
  }
}

/** The finding at the end of a piece on `level` (a math idea, not praise; the shell frames it). */
export function findingLine(level: number): string {
  switch (clampThouLevel(level)) {
    case 0:
      return '十個百裝成一個千，一個千也能拆成十個百。';
    case 1:
      return '四位數從千位開始讀和寫；沒有積木的位寫 0，中間的 0 念「零」。';
    case 2:
      return '比大小先看有幾位，再從千位比；十個十是一個百，十個百是一個千。';
    default:
      return '十個千是一萬：9999 再多 1，就是 10000。';
  }
}

/* ------------------------------------------------- answer-leak self-check */

/** Some text names `n` as a number (digits, or the Chinese words for it). */
export function namesNumber(parts: readonly string[], n: number): boolean {
  const digits = new RegExp(`(?<!\\d)${n}(?!\\d)`);
  const zh = numberToChinese(n);
  const words = [zh, numberName(n)];
  const word = new RegExp(`(?<![一二三四五六七八九十百千萬兩零])(?:${words.join('|')})(?![一二三四五六七八九十百千萬零])`);
  return parts.some((p) => digits.test(p) || word.test(p.replace(/一千元|個千|個百|個十|個一/g, ' ')));
}
