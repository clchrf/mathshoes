// Pure logic for 切一切 (cut-fractions): simple fractions of one continuous
// thing — a 長條蛋糕 or a 吐司 (a bar) and a 蔥油餅 (a circle) — cut into
// parts, shaded with colour AND a pattern (塗色加花紋), compared and added.
//
// 108 課綱 (S1, PDF p. 22 and p. 27):
//   N-2-10 單位分數的認識：從等分配的活動（如摺紙）認識單部分為全部的「幾分之一」。知道日常
//     語言「的一半」…的溝通意義。在已等分割之格圖中，能說明一格為全部的「幾分之一」。
//     備註：學生應知道等分配活動之目的。…分數活動與教學限連續量，不處理離散量。摺紙限「摺半」
//     操作：例如用長方形摺出分母 2、4、8 的單位分數；用圓摺出分母 2 或 4 之單位分數。…
//     「的幾分之一」的用語僅限於活動與溝通，不是分數乘法問題。
//   N-3-9 簡單同分母分數：結合操作活動與整數經驗。簡單同分母分數比較、加、減的意義。牽涉之
//     分數與運算結果皆不超過 2。以單位分數之點數為基礎，連結整數之比較、加、減。知道「和等於 1」
//     的意義。備註：本年級分數教學只用「分數」一詞，不出現「真分數」與「假分數」的名詞，也不含
//     帶分數的教學（N-4-5）。…初步認識分數的應用時，情境應以連續量為主。
// So: continuous quantities only (no 6 cookies in a box in this batch); every
// fraction on screen — task, option, hint, picture — is at most 2; the words
// 真分數、假分數 never appear and a result like 7/5 stays 五分之七 (two bars),
// never 一又五分之二. 「的一半」 is a way of talking about 二分之一, never a
// multiplication.
//
// Rungs (CUT_LEVELS), each a short piece of CUT_PIECE tasks, one skill each:
//   0  J1  幾分之一: 「這樣是平分嗎？」 (some cuts are not equal: an unequal
//          piece of four is not 四分之一), 「塗色的一份是幾分之一？」, and
//          「切成 4 份，一份是幾分之一？」 with the 切成幾份 stepper. Cut into 2, 4,
//          8 first (circles 2 or 4: the fold-in-half shapes), then 3, 5, 6.
//   1  J2  幾分之幾: read the shaded part (3 個五分之一 是 五分之三), shade a
//          fraction with 擦一份｜塗一份, 「五分之三是幾個五分之一？」, and
//          五分之五 is the whole (和 1 一樣大). Cut into 3 … 10.
//   2  J3  比大小: two bars of the same length, one above the other and
//          left-aligned; 上面｜一樣大｜下面. Same denominator first (with 1 and
//          values up to 2), then unit fractions with different denominators
//          (切成越多份，一份就越小; a question for the reviewing teacher, see
//          docs/ROADMAP.md, because N-3-9 names only 同分母 comparison).
//   3  J4  同分母加減: 2/5 + 1/5 = 3/5 counted as 3 個五分之一; 1 − 2/5 with
//          1 shown as 五分之五; sums that are exactly 1 (和等於 1); all ≤ 2.
//
// Wrong options are misconceptions to meet, as hypotheses (EVIDENCE.md),
// never a guess said to the child:
//   part-to-part   1 shaded and 3 not → 三分之一; 2 and 3 → 三分之二
//   swapped parts  naming the part that is NOT shaded (四分之三 for 四分之一)
//   the whole      naming all the pieces instead of one (四分之四)
//   upside down    numerator and denominator swapped (五分之三 → 三分之五)
//   not equal      a piece of an unequal cut called 四分之一 (「是」)
//   bigger cut     「切越多份，一份越大」 (五分之一 bigger than 三分之一)
//   add the bottom adding the denominators too (2/5 + 1/5 = 3/10)
//   at most one    a sum over a whole kept to 五分之五
//   other sign     adding when it says 減, subtracting when it says 加
//   what is gone   the part taken away instead of the part left
//   one piece      naming one piece (1/d) instead of the shaded part
// and near fractions: one or two pieces more or less (3/5 → 2/5, 4/5), the
// next unit fractions (1/4 → 1/5, 1/6, 1/7), one whole for a sum under 1.
// When the child confirms one of them, the stage shows it (a second bar
// under the first, or the dashed line where the chosen bar ends) and the
// host says what it is, neutrally.
//
// No timers, nothing counts right answers. Fraction options are in order of
// size, small → large, left → right; 上面｜一樣大｜下面 and 是｜不是 are fixed.
// So that the place of the right card says nothing, the seed first picks
// the place the answer will take, then a task that allows it, then the
// slips on each side (misconceptions first, near fractions to fill in):
// 1/4 can be the first card (1/4, 1/3, 3/4, 4/4) or the last (1/7, 1/6,
// 1/5, 1/4). Two places cannot change: on a 蔥油餅 nothing is above one
// whole, so 「全部塗滿」 on a circle is shaded, not read; and above a sum of
// 1 or more there are only two cards (one or two pieces more), so of four
// cards it is never the first (it is the second, third or last).
// 是 and 不是 come about as often; 上面 and 下面 too (一樣大 is the answer
// only for 五分之五 and 1: two different counts or unit fractions differ).
// Hints 1–4, the picture's name and the retry lines never name the answer;
// only hint 5 and the lines said after a right confirm do.
// Integers only (rational.ts): no floating point anywhere here.
import { addSame, compare, equals, isRational, rational, subSame, toText, toWords, unit, whole, type Rational } from './rational';

/* ------------------------------------------------------------------ types */

export type Food = 'cake' | 'toast' | 'pancake';
export const FOODS: Food[] = ['cake', 'toast', 'pancake'];
export const FOOD_NAME: Record<Food, string> = { cake: '長條蛋糕', toast: '吐司', pancake: '蔥油餅' };
/** The counting word for one whole: 一條吐司、一張蔥油餅. */
export const FOOD_UNIT: Record<Food, string> = { cake: '條', toast: '條', pancake: '張' };
/** A 蔥油餅 is round; cake and toast are bars. */
export const isRound = (f: Food) => f === 'pancake';

export type YesNo = 'yes' | 'no';
export type Side = 'top' | 'same' | 'bottom';

/** 「這樣是平分嗎？」(ask even) or 「塗色的一份，是四分之一嗎？」(ask unit; two pieces: 「是一半嗎？」). */
export interface EvenTask {
  kind: 'even';
  food: Food;
  /** the pieces' sizes, left → right (bars) or clockwise from the top (circles), in small equal steps */
  parts: number[];
  ask: 'even' | 'unit';
  answer: YesNo;
}
/** Cut into d equal parts, one shaded: 「塗色的一份是幾分之一？」 */
export interface NameTask {
  kind: 'name';
  food: Food;
  d: number;
  options: Rational[];
}
/** 「切成 d 份，一份是幾分之一？」 with the 切成幾份 stepper (the cutting is the activity). */
export interface CutTask {
  kind: 'cut';
  food: Food;
  d: number;
  options: Rational[];
}
/** k of d parts shaded: 「塗色的部分是幾分之幾？」 (k = d: everything shaded). */
export interface ReadTask {
  kind: 'read';
  food: Food;
  d: number;
  k: number;
  options: Rational[];
}
/** 「塗出五分之三。」 with 擦一份｜塗一份 on a bar or circle cut into d. */
export interface ShadeTask {
  kind: 'shade';
  food: Food;
  d: number;
  k: number;
}
/** 「五分之三是幾個五分之一？」 */
export interface UnitsTask {
  kind: 'units';
  food: Food;
  d: number;
  k: number;
  options: number[];
}
/**
 * Two bars, one above the other, left-aligned: which is bigger?
 * pair 'same': the same denominator; 'whole': one of them is 1 (written d = 1);
 * 'unit': two unit fractions with different denominators (teacher review).
 */
export interface CompareTask {
  kind: 'compare';
  food: Food;
  pair: 'same' | 'whole' | 'unit';
  top: Rational;
  bottom: Rational;
  answer: Side;
}
/** a + b, the same denominator (2/5 + 1/5). */
export interface AddTask {
  kind: 'add';
  food: Food;
  a: Rational;
  b: Rational;
  options: Rational[];
}
/** a − b, the same denominator; `fromOne`: a is 1, shown as 五分之五. */
export interface SubTask {
  kind: 'sub';
  food: Food;
  a: Rational;
  b: Rational;
  fromOne: boolean;
  options: Rational[];
}

export type FracTask = EvenTask | NameTask | CutTask | ReadTask | ShadeTask | UnitsTask | CompareTask | AddTask | SubTask;
export type FracKind = FracTask['kind'];
export const FRAC_KINDS: FracKind[] = ['even', 'name', 'cut', 'read', 'shade', 'units', 'compare', 'add', 'sub'];

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const CUT_LEVELS = [
  '幾分之一（先問「這樣是平分嗎？」；先切成 2、4、8 份，再切成 3、5、6 份）',
  '幾分之幾（3 個五分之一是五分之三；五分之五是一整個，和 1 一樣大；最多切成 10 份）',
  '比大小（上下兩條一樣長、左邊對齊；先比切成一樣多份的，再比兩個幾分之一）',
  '同分母加減（數有幾個幾分之一；和等於 1；分數和答案都不超過 2）',
];
/** Tasks in one short piece. */
export const CUT_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const CUT_SKILLS: string[][] = [['J1'], ['J2'], ['J3'], ['J4']];
/** The most parts the 切成幾份 stepper cuts (and any picture has per whole). */
export const MAX_CUTS = 12;
/** The most parts a task itself uses (rung 1: 「最多切成 10 份」). */
export const MAX_DENOMINATOR = 10;
/** No fraction or result above 2 (N-3-9). */
export const MAX_VALUE = whole(2);
/** The biggest denominator an option may have (2/5 + 1/5 written 3/10 needs twice the task's). */
export const MAX_OPTION_DENOMINATOR = 2 * MAX_DENOMINATOR;

export const clampCutLevel = (level: number) => Math.max(0, Math.min(CUT_LEVELS.length - 1, Math.round(level) || 0));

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

/* ------------------------------------------------------------- fractions */

const frac = (n: number, d: number) => rational(n, d);
/** Within what the game shows: a positive fraction, denominator 2 … MAX_OPTION_DENOMINATOR (or 1 for a whole), at most 2. */
const inRange = (r: Rational) => r.n >= 1 && (r.d >= 2 || r.n === 1) && r.d <= MAX_OPTION_DENOMINATOR && compare(r, MAX_VALUE) <= 0;
const sameForm = (a: Rational, b: Rational) => a.n === b.n && a.d === b.d;
/** Slips that can be cards beside `answer`, in the order given: in range, not a whole over 1, one of each size (no two equivalent fractions, none the answer's size); a circle shows one whole, so nothing bigger than one 蔥油餅 there. */
function usable(answer: Rational, slips: Rational[], round: boolean): Rational[] {
  const keep: Rational[] = [];
  for (const s of slips) {
    if (!inRange(s) || s.d === 1 || equals(s, answer) || keep.some((k) => equals(k, s))) continue;
    if (round && compare(s, whole(1)) > 0) continue;
    keep.push(s);
  }
  return keep;
}

/**
 * Answer cards: the answer and the slips, small → large (CLAUDE.md §5).
 * `slips` are misconceptions, `near` neighbouring fractions (one piece more
 * or less, the next unit fractions). Without `at`: the answer and the first
 * `size − 1` slips. With `at`: the answer is card `at` (0 = the smallest)
 * whenever the slips and near fractions allow it, the cards on each side
 * taken in order (misconceptions first), so where the answer sits says
 * nothing about it; `cardPlaces` lists the places it can take.
 */
function cards(answer: Rational, slips: Rational[], near: Rational[], size: number, round: boolean, at?: number): Rational[] {
  const { below, above } = sides(answer, [...slips, ...near], round);
  // as many cards as allow that place (`size`, fewer only where the slips run out: the same rule as cardPlaces)
  if (at !== undefined) for (let n = size; n >= 2; n--) if (at < n && below.length >= at && above.length >= n - 1 - at) return [...below.slice(0, at), answer, ...above.slice(0, n - 1 - at)].sort(compare);
  return [answer, ...usable(answer, slips, round).slice(0, size - 1)].sort(compare);
}
function sides(answer: Rational, list: Rational[], round: boolean) {
  const keep = usable(answer, list, round);
  return { below: keep.filter((r) => compare(r, answer) < 0), above: keep.filter((r) => compare(r, answer) > 0) };
}
/** The places the answer can take among `size` cards (among fewer only if no place gives `size`). */
function cardPlaces(answer: Rational, list: Rational[], size: number, round: boolean): number[] {
  const { below, above } = sides(answer, list, round);
  for (let n = size; n >= 2; n--) {
    const at = Array.from({ length: n }, (_, i) => i).filter((i) => below.length >= i && above.length >= n - 1 - i);
    if (at.length) return at;
  }
  return [0];
}
/** A saved set of cards that could have come from these slips (any place of the answer, the cards of older versions too). */
function cardsFit(o: unknown, answer: Rational, list: Rational[], round: boolean): boolean {
  if (!Array.isArray(o) || o.length < 2 || o.length > 4 || !o.every(isRational)) return false;
  const opts = o as Rational[];
  const pool = usable(answer, list, round);
  return (
    opts.some((r) => sameForm(r, answer)) &&
    opts.every((r, i) => (i === 0 || compare(opts[i - 1], r) < 0) && (sameForm(r, answer) || pool.some((p) => sameForm(p, r))))
  );
}

/** The option value of a fraction: "3/5". */
export const fracValue = (r: Rational) => toText(r);
/** A fraction option value back to a fraction, or null. */
export function parseFrac(v: string | null): Rational | null {
  const m = v ? /^(\d+)\/(\d+)$/.exec(v) : null;
  if (!m) return null;
  const r = { n: Number(m[1]), d: Number(m[2]) };
  return r.d > 0 ? r : null;
}

/** Words: 五分之三; a whole written over 1 is the whole number, as a digit (1). */
export const fracWords = (r: Rational) => (r.d === 1 ? String(r.n) : toWords(r));
/** Notation the speech manager reads: "3/5"; a whole is "1". */
export const fracText = (r: Rational) => (r.d === 1 ? String(r.n) : toText(r));

/** Near fractions of n/d: one piece more, one less, two more, two less (out-of-range ones drop out later). */
const nearBy = (n: number, d: number) => [n + 1, n - 1, n + 2, n - 2].filter((m) => m >= 1).map((m) => frac(m, d));

/** Cards per kind: 1/d and k/d four, everything shaded and a − b three, a + b four. */
export const CARDS = { unit: 4, read: 4, readAll: 3, units: 3, add: 4, sub: 3 } as const;

/**
 * One piece is 1/d; the slips: part-to-part (1 shaded, d − 1 not → 1/(d − 1)),
 * the part that is not shaded ((d − 1)/d), and all the pieces (d/d); near:
 * the next unit fractions down (1/(d + 1), 1/(d + 2), 1/(d + 3)), so 1/d is
 * not always the smallest card.
 */
const unitSlips = (d: number) => [frac(1, d - 1), frac(d - 1, d), frac(d, d)];
const unitNear = (d: number) => [unit(d + 1), unit(d + 2), unit(d + 3)];
export function unitOptions(d: number, round = false, at?: number): Rational[] {
  return cards(unit(d), unitSlips(d), unitNear(d), CARDS.unit, round, at);
}

/**
 * k of d shaded; the slips: part-to-part (k/(d − k)), the unshaded part
 * ((d − k)/d), numerator and denominator swapped (d/k, bars only, ≤ 2), and
 * all of it (d/d); near: one piece (1/d), one or two pieces more or less.
 * Everything shaded (k = d): one piece (1/d) and one piece short
 * ((d − 1)/d); near: one piece more ((d + 1)/d, bars only), and so on.
 */
const readSlips = (k: number, d: number) => (k === d ? [unit(d), frac(d - 1, d)] : [frac(k, d - k), frac(d - k, d), frac(d, k), frac(d, d)]);
const readNear = (k: number, d: number) => (k === d ? nearBy(d, d) : [unit(d), ...nearBy(k, d)]);
export function readOptions(k: number, d: number, round = false, at?: number): Rational[] {
  return cards(frac(k, d), readSlips(k, d), readNear(k, d), k === d ? CARDS.readAll : CARDS.read, round, at);
}

/** How many 1/d in k/d; the slips: the unshaded parts (d − k) and the denominator (d); near: one or two more or fewer (1 … d). */
const unitsSlips = (k: number, d: number) => [d - k, d];
const unitsNear = (k: number) => [k + 1, k - 1, k + 2, k - 2];
const countSides = (k: number, d: number) => {
  const keep = [...new Set([...unitsSlips(k, d), ...unitsNear(k)])].filter((v) => v >= 1 && v <= d && v !== k);
  return { below: keep.filter((v) => v < k), above: keep.filter((v) => v > k) };
};
export function unitsOptions(k: number, d: number, at?: number): number[] {
  const size = CARDS.units;
  const { below, above } = countSides(k, d);
  if (at !== undefined && below.length >= at && above.length >= size - 1 - at) return [...below.slice(0, at), k, ...above.slice(0, size - 1 - at)].sort((a, b) => a - b);
  return [...new Set([k, ...unitsSlips(k, d)].filter((v) => v >= 1))].sort((a, b) => a - b);
}
function unitsPlaces(k: number, d: number): number[] {
  const { below, above } = countSides(k, d);
  const at = [0, 1, 2].filter((i) => below.length >= i && above.length >= CARDS.units - 1 - i);
  return at.length ? at : [0];
}

/** a + b; the slips: denominators added too, kept to one whole, subtracted instead, the part not shaded; near: one or two pieces more or less. */
function addSlips(a: Rational, b: Rational): Rational[] {
  const s = addSame(a, b);
  const slips = [frac(a.n + b.n, a.d + b.d)];
  if (s.n > s.d) slips.push(frac(s.d, s.d));
  if (a.n !== b.n) slips.push(frac(Math.abs(a.n - b.n), a.d));
  if (s.n < s.d) slips.push(frac(s.d - s.n, s.d));
  return slips;
}
/** Near a sum: one or two pieces more or less, and under one whole, one whole (五分之五). */
function addNear(a: Rational, b: Rational): Rational[] {
  const s = addSame(a, b);
  return s.n < s.d ? [...nearBy(s.n, s.d), frac(s.d, s.d)] : nearBy(s.n, s.d);
}
export function addOptions(a: Rational, b: Rational, at?: number): Rational[] {
  return cards(addSame(a, b), addSlips(a, b), addNear(a, b), CARDS.add, false, at);
}

/** a − b; the slips: the part taken away, added instead; near: one or two pieces more or less. */
const subSlips = (a: Rational, b: Rational) => [b, addSame(a, b)];
export function subOptions(a: Rational, b: Rational, at?: number): Rational[] {
  const r = subSame(a, b);
  return cards(r, subSlips(a, b), nearBy(r.n, r.d), CARDS.sub, false, at);
}

/* the places the answer can take among each kind's cards */
const unitPlaces = (d: number, round: boolean) => cardPlaces(unit(d), [...unitSlips(d), ...unitNear(d)], CARDS.unit, round);
const readPlaces = (k: number, d: number, round: boolean) => cardPlaces(frac(k, d), [...readSlips(k, d), ...readNear(k, d)], k === d ? CARDS.readAll : CARDS.read, round);
const addPlaces = (a: Rational, b: Rational) => cardPlaces(addSame(a, b), [...addSlips(a, b), ...addNear(a, b)], CARDS.add, false);
const subPlaces = (a: Rational, b: Rational) => cardPlaces(subSame(a, b), [...subSlips(a, b), ...nearBy(a.n - b.n, a.d)], CARDS.sub, false);

/**
 * A task and the place of its answer among the cards, from the seed. The
 * place comes first (each place about as often), then a group (a cut, as
 * often as the others) and a task in it that allows that place: a small cut
 * leaves the answer few places (1 − 2/3 = 1/3 has nothing smaller), so
 * choosing the task first would put it in the same place again and again.
 */
function placeFirst<T>(rand: Rand, size: number, groups: T[][], placesOf: (c: T) => number[]): { task: T; at: number } {
  const places = groups.map((g) => g.map(placesOf));
  const open = Array.from({ length: size }, (_, i) => i).filter((i) => places.some((g) => g.some((p) => p.includes(i))));
  const at = pick(rand, open);
  const fits = groups.map((g, j) => g.filter((_, i) => places[j][i].includes(at))).filter((g) => g.length);
  return { task: pick(rand, pick(rand, fits)), at };
}

/* -------------------------------------------------------------- the tasks */

/**
 * Cuts for 「這樣是平分嗎？」: equal, and unequal ones whose first piece is not
 * the fair size (so a shaded first piece of an unequal cut is never exactly
 * 四分之一 by chance). Sizes in small equal steps; every cut of k pieces
 * adds up to the same.
 */
export const FAIR_CUTS: Record<number, { equal: number[]; unequal: number[][] }> = {
  2: { equal: [6, 6], unequal: [[5, 7], [7, 5], [4, 8], [8, 4]] },
  3: { equal: [4, 4, 4], unequal: [[5, 3, 4], [3, 5, 4], [6, 3, 3], [3, 4, 5]] },
  4: { equal: [3, 3, 3, 3], unequal: [[4, 2, 3, 3], [2, 3, 4, 3], [4, 3, 2, 3], [2, 4, 3, 3], [5, 2, 3, 2]] },
  5: { equal: [2, 2, 2, 2, 2], unequal: [[3, 1, 2, 2, 2], [1, 3, 2, 2, 2], [3, 2, 2, 1, 2]] },
  6: { equal: [2, 2, 2, 2, 2, 2], unequal: [[3, 2, 1, 2, 2, 2], [1, 2, 3, 2, 2, 2], [3, 1, 2, 2, 2, 2]] },
};
const isEqualCut = (parts: number[]) => parts.every((p) => p === parts[0]);
const total = (parts: number[]) => parts.reduce((a, b) => a + b, 0);

/** The yes/no answer: equal pieces (even), or a first piece of the fair size (unit). */
export function evenAnswer(parts: number[], ask: EvenTask['ask']): YesNo {
  if (ask === 'even') return isEqualCut(parts) ? 'yes' : 'no';
  return parts[0] * parts.length === total(parts) ? 'yes' : 'no';
}

function evenTask(rand: Rand, food: Food, k: number, ask: EvenTask['ask']): EvenTask {
  const cuts = FAIR_CUTS[k];
  // 是 and 不是 about as often (an unequal cut is one of several, the equal one is one)
  const parts = rand() < 0.5 ? cuts.equal : pick(rand, cuts.unequal);
  return { kind: 'even', food, parts: [...parts], ask, answer: evenAnswer(parts, ask) };
}

const barFood = (rand: Rand): Food => (rand() < 0.5 ? 'cake' : 'toast');
const anyFood = (rand: Rand): Food => pick(rand, FOODS);

/** Rung 0: 幾分之一. Slots 0–1 cut into 2, 4, 8 (circles 2 or 4); slots 2–3 into 3, 5, 6. */
function rungZero(rand: Rand, slot: number): FracTask {
  switch (slot) {
    case 0: {
      const food = anyFood(rand);
      const k = rand() < 0.5 ? 2 : 4;
      return evenTask(rand, food, k, k === 2 ? 'unit' : 'even');
    }
    case 1: {
      const food = anyFood(rand);
      const d = isRound(food) ? 4 : pick(rand, [4, 8]);
      return { kind: 'name', food, d, options: unitOptions(d, isRound(food), pick(rand, unitPlaces(d, isRound(food)))) };
    }
    case 2: {
      const food = anyFood(rand);
      const d = pick(rand, [3, 5, 6]);
      return { kind: 'cut', food, d, options: unitOptions(d, isRound(food), pick(rand, unitPlaces(d, isRound(food)))) };
    }
    default: {
      const food = anyFood(rand);
      return evenTask(rand, food, pick(rand, [3, 4, 5, 6]), 'unit');
    }
  }
}

const RUNG1_BAR = [3, 4, 5, 6, 8, 10];
const RUNG1_ROUND = [3, 4, 5, 6, 8];
/** The k of d to shade: 2 … d − 1, with a part-to-part and an unshaded slip that differ from it (k ≠ d − k). */
function shadedCounts(d: number): number[] {
  const ks = Array.from({ length: d - 2 }, (_, i) => i + 2).filter((k) => 2 * k !== d);
  return ks.length ? ks : [d - 1];
}

/** Rung 1: 幾分之幾. read, shade, units, then the whole (五分之五). */
function rungOne(rand: Rand, slot: number): FracTask {
  const food = anyFood(rand);
  const round = isRound(food);
  const ds = round ? RUNG1_ROUND : RUNG1_BAR;
  const byCut = ds.map((d) => shadedCounts(d).map((k) => [d, k] as const));
  switch (slot) {
    case 0: {
      const {
        task: [d, k],
        at,
      } = placeFirst(rand, CARDS.read, byCut, ([d, k]) => readPlaces(k, d, round));
      return { kind: 'read', food, d, k, options: readOptions(k, d, round, at) };
    }
    case 1: {
      const d = pick(rand, ds);
      return { kind: 'shade', food, d, k: pick(rand, shadedCounts(d)) };
    }
    case 2: {
      const {
        task: [d, k],
        at,
      } = placeFirst(rand, CARDS.units, byCut, ([d, k]) => unitsPlaces(k, d));
      return { kind: 'units', food, d, k, options: unitsOptions(k, d, at) };
    }
    default: {
      // all of it: a bar is read (五分之五, with 五分之六 as a card above it);
      // a 蔥油餅 is shaded, because on a circle nothing is above one whole and
      // 五分之五 would always be the last card
      const d = pick(rand, ds);
      return round ? { kind: 'shade', food, d, k: d } : { kind: 'read', food, d, k: d, options: readOptions(d, d, false, pick(rand, readPlaces(d, d, false))) };
    }
  }
}

const sideOf = (top: Rational, bottom: Rational): Side => {
  const c = compare(top, bottom);
  return c === 0 ? 'same' : c > 0 ? 'top' : 'bottom';
};
function compareTask(rand: Rand, pair: CompareTask['pair'], a: Rational, b: Rational): CompareTask {
  const [top, bottom] = rand() < 0.5 ? [a, b] : [b, a];
  return { kind: 'compare', food: barFood(rand), pair, top, bottom, answer: sideOf(top, bottom) };
}

/** Rung 2: 比大小. Same denominator, then 1 or more than 1, then two unit fractions. */
function rungTwo(rand: Rand, slot: number): FracTask {
  if (slot === 0) {
    const d = pick(rand, [3, 4, 5, 6, 8, 10]);
    const a = between(rand, 1, d - 1);
    let b = between(rand, 1, d - 2);
    if (b >= a) b += 1;
    return compareTask(rand, 'same', frac(a, d), frac(b, d));
  }
  if (slot === 1) {
    const d = pick(rand, [3, 4, 5, 6]);
    const r = rand();
    // 五分之五 and 1: the same
    if (r < 0.35) return compareTask(rand, 'whole', frac(d, d), whole(1));
    // less than 1
    if (r < 0.6) return compareTask(rand, 'whole', frac(between(rand, 1, d - 1), d), whole(1));
    // more than 1 (up to 2), against one that is not
    return compareTask(rand, 'same', frac(between(rand, d + 1, 2 * d), d), frac(between(rand, 2, d), d));
  }
  // two unit fractions with different denominators: 切成越多份，一份就越小
  const a = between(rand, 2, 10);
  let b = between(rand, 2, 9);
  if (b >= a) b += 1;
  return compareTask(rand, 'unit', unit(a), unit(b));
}

/**
 * Two different counts of 1/d, each 1 … each, whose sum is sumLo … sumHi (so
 * the slip "subtracted instead" exists), and whose slips leave at least two
 * cards of different sizes (1/6 + 3/6: 4/12, 2/6 and the unshaded 2/6 are all
 * one size, so that pair is not used).
 */
function twoCounts(d: number, sumLo: number, sumHi: number, each: number): Array<[Rational, Rational]> {
  const pairs: Array<[Rational, Rational]> = [];
  for (let a = 1; a <= each; a++)
    for (let b = 1; b <= each; b++) if (a !== b && a + b >= sumLo && a + b <= sumHi && usable(frac(a + b, d), addSlips(frac(a, d), frac(b, d)), false).length >= 2) pairs.push([frac(a, d), frac(b, d)]);
  if (!pairs.length) throw new RangeError(`no sum of two different counts of 1/${d} in ${sumLo}…${sumHi}`);
  return pairs;
}

/** Rung 3: 同分母加減. A sum under 1, 1 − a part, a sum of 1 or more (≤ 2), a difference. */
function rungThree(rand: Rand, slot: number): FracTask {
  const food = barFood(rand);
  const add = (groups: Array<Array<[Rational, Rational]>>): AddTask => {
    const {
      task: [a, b],
      at,
    } = placeFirst(rand, CARDS.add, groups, ([a, b]) => addPlaces(a, b));
    return { kind: 'add', food, a, b, options: addOptions(a, b, at) };
  };
  const sub = (groups: Array<Array<[Rational, Rational]>>, fromOne: boolean): SubTask => {
    const {
      task: [a, b],
      at,
    } = placeFirst(rand, CARDS.sub, groups, ([a, b]) => subPlaces(a, b));
    return { kind: 'sub', food, a, b, fromOne, options: subOptions(a, b, at) };
  };
  switch (slot) {
    case 0:
      // a sum under one whole (three parts can only make 1 + 1: no two different counts)
      return add([4, 5, 6, 8, 10].map((d) => twoCounts(d, 2, d - 1, d - 2)));
    case 1:
      return sub(
        [3, 4, 5, 6, 8, 10].map((d) =>
          Array.from({ length: d - 1 }, (_, i) => i + 1)
            .filter((b) => 2 * b !== d)
            .map((b): [Rational, Rational] => [frac(d, d), frac(b, d)]),
        ),
        true,
      );
    case 2:
      // 和等於 1 half the time; otherwise more than one whole, never more than 2
      // (cut into 4, a sum of 1 has only 4/8 and 2/4 as slips: one size, so not 4)
      if (rand() < 0.5) return add([3, 5, 6].map((d) => twoCounts(d, d, d, d - 1)));
      return add([4, 5, 6].map((d) => twoCounts(d, d + 1, 2 * d, d - 1)));
    default:
      // a − b with a up to 2 (sometimes more than one whole); a + b ≤ 2 too, so "added instead" is a slip on screen
      return sub(
        [3, 4, 5, 6].map((d) => {
          const pairs: Array<[Rational, Rational]> = [];
          for (let a = 2; a <= 2 * d; a++) for (let b = 1; b <= Math.min(a - 1, d, 2 * d - a); b++) if (a !== 2 * b && a !== d) pairs.push([frac(a, d), frac(b, d)]);
          return pairs;
        }),
        false,
      );
  }
}

export function taskKey(t: FracTask): string {
  const f = (r: Rational) => `${r.n}/${r.d}`;
  switch (t.kind) {
    case 'even':
      return `e:${t.food}:${t.ask}:${t.parts.join('-')}`;
    case 'name':
    case 'cut':
      return `${t.kind}:${t.food}:${t.d}`;
    case 'read':
    case 'shade':
    case 'units':
      return `${t.kind}:${t.food}:${t.k}/${t.d}`;
    case 'compare':
      return `c:${f(t.top)}|${f(t.bottom)}`;
    case 'add':
      return `a:${f(t.a)}+${f(t.b)}`;
    case 'sub':
      return `s:${t.fromOne ? '1' : f(t.a)}-${f(t.b)}`;
  }
}

/** The task for one slot (0 … CUT_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function cutTask(level: number, seed: number, slot: number, prev?: FracTask): FracTask {
  const rung = clampCutLevel(level);
  const i = Math.max(0, Math.min(CUT_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed * 7 + i * 101 + rung * 1009);
  const make = (): FracTask => (rung === 0 ? rungZero(rand, i) : rung === 1 ? rungOne(rand, i) : rung === 2 ? rungTwo(rand, i) : rungThree(rand, i));
  let t = make();
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = make();
  return t;
}

/** The kinds each rung gives. */
export const RUNG_KINDS: FracKind[][] = [
  ['even', 'name', 'cut'],
  ['read', 'shade', 'units'],
  ['compare'],
  ['add', 'sub'],
];

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const isFood = (f: unknown): f is Food => FOODS.includes(f as Food);
/** Saved count cards: whole numbers 1 … d, small → large, the answer among them, the rest slips or near counts. */
function countsFit(o: unknown, k: number, d: number): boolean {
  if (!Array.isArray(o) || o.length < 2 || o.length > 4) return false;
  const { below, above } = countSides(k, d);
  return o.includes(k) && o.every((v, i) => int(v, 1, d) && (i === 0 || o[i - 1] < v) && (v === k || below.includes(v) || above.includes(v)));
}

/** A saved task we can show again (every derived value re-checked), or false. */
export function isFracTask(raw: unknown): raw is FracTask {
  const t = raw as FracTask | undefined;
  if (!t || typeof t !== 'object' || !FRAC_KINDS.includes(t.kind) || !isFood(t.food)) return false;
  switch (t.kind) {
    case 'even':
      return Array.isArray(t.parts) && int(t.parts.length, 2, 6) && t.parts.every((p) => int(p, 1, 24)) && (t.ask === 'even' || t.ask === 'unit') && t.answer === evenAnswer(t.parts, t.ask);
    case 'name':
    case 'cut':
      return int(t.d, 2, MAX_DENOMINATOR) && cardsFit(t.options, unit(t.d), [...unitSlips(t.d), ...unitNear(t.d)], isRound(t.food));
    case 'read':
      return int(t.d, 2, MAX_DENOMINATOR) && int(t.k, 1, t.d) && cardsFit(t.options, frac(t.k, t.d), [...readSlips(t.k, t.d), ...readNear(t.k, t.d)], isRound(t.food));
    case 'shade':
      return int(t.d, 2, MAX_DENOMINATOR) && int(t.k, 1, t.d);
    case 'units':
      return int(t.d, 2, MAX_DENOMINATOR) && int(t.k, 1, t.d) && countsFit(t.options, t.k, t.d);
    case 'compare':
      return !isRound(t.food) && isRational(t.top) && isRational(t.bottom) && inRange(t.top) && inRange(t.bottom) && ['same', 'whole', 'unit'].includes(t.pair) && t.answer === sideOf(t.top, t.bottom);
    case 'add':
      return !isRound(t.food) && isRational(t.a) && isRational(t.b) && t.a.d === t.b.d && inRange(t.a) && inRange(t.b) && inRange(addSame(t.a, t.b)) && cardsFit(t.options, addSame(t.a, t.b), [...addSlips(t.a, t.b), ...addNear(t.a, t.b)], false);
    case 'sub':
      return !isRound(t.food) && isRational(t.a) && isRational(t.b) && t.a.d === t.b.d && inRange(t.a) && inRange(t.b) && t.b.n < t.a.n && typeof t.fromOne === 'boolean' && (!t.fromOne || t.a.n === t.a.d) && cardsFit(t.options, subSame(t.a, t.b), [...subSlips(t.a, t.b), ...nearBy(t.a.n - t.b.n, t.a.d)], false);
  }
}

/** The answer as a fraction (where it is one). */
export function answerFrac(t: FracTask): Rational | null {
  switch (t.kind) {
    case 'name':
    case 'cut':
      return unit(t.d);
    case 'read':
    case 'shade':
    case 'units':
      return frac(t.k, t.d);
    case 'add':
      return addSame(t.a, t.b);
    case 'sub':
      return subSame(t.a, t.b);
    default:
      return null;
  }
}

/** For grown-ups and tests: the answer as the option value the child picks (shade: how many parts). */
export function answerValue(t: FracTask): string {
  switch (t.kind) {
    case 'even':
    case 'compare':
      return t.answer;
    case 'shade':
    case 'units':
      return String(t.k);
    default:
      return fracValue(answerFrac(t)!);
  }
}

/* -------------------------------------------------------------- words */

export const YES_NO_OPTIONS = [
  { value: 'yes', label: '是' },
  { value: 'no', label: '不是' },
];
/** One row, fixed (CLAUDE.md §5, the vertical form of 左邊｜一樣多｜右邊). */
export const SIDE_OPTIONS = [
  { value: 'top', label: '上面' },
  // a narrow box (320px, 150% text) breaks 一樣大 between its words, never off the screen
  { value: 'same', label: '一樣大', display: '一樣 大' },
  { value: 'bottom', label: '下面' },
];
const sideWord = (s: Side) => SIDE_OPTIONS.find((o) => o.value === s)!.label;

/** 一條吐司、一張蔥油餅 */
export const oneWhole = (f: Food) => `一${FOOD_UNIT[f]}${FOOD_NAME[f]}`;
/** 「的一半」 of a food: 一條吐司的一半 */
const halfOf = (f: Food) => `${oneWhole(f)}的一半`;
/** 5 個五分之一 */
const unitsOf = (k: number, d: number) => `${k} 個${toWords(unit(d))}`;

export function askText(t: FracTask): string {
  switch (t.kind) {
    case 'even':
      if (t.ask === 'even') return '這樣是平分嗎？';
      return t.parts.length === 2 ? `塗色的部分，是${halfOf(t.food)}嗎？` : `塗色的一份，是${toWords(unit(t.parts.length))}嗎？`;
    case 'name':
      return '塗色的一份，是幾分之一？';
    case 'cut':
      return `切成 ${t.d} 份，一份是幾分之一？`;
    case 'read':
      return '塗色的部分，是幾分之幾？';
    case 'shade':
      return `塗出${toWords(frac(t.k, t.d))}。`;
    case 'units':
      return `${toWords(frac(t.k, t.d))}是幾個${toWords(unit(t.d))}？`;
    case 'compare':
      return '上面和下面，哪一個比較大？';
    case 'add':
    case 'sub':
      return '算一算，是多少？';
  }
}

/** The host's line when a task appears (one short sentence). */
export function lookLine(t: FracTask): string {
  const name = FOOD_NAME[t.food];
  switch (t.kind) {
    case 'even':
      return t.ask === 'even' ? `${name}切好了，每一份一樣大嗎？` : `${name}切好了，還塗了一份。`;
    case 'name':
      return `${name}平分好了，一份塗了顏色。`;
    case 'cut':
      return `這${FOOD_UNIT[t.food]}${name}要切成 ${t.d} 份，一樣大。`;
    case 'read':
      return t.k === t.d ? `${name}全部塗滿了顏色！` : `${name}有幾份塗了顏色。`;
    case 'shade':
      return `我們來幫${name}塗顏色。`;
    case 'units':
      return `${name}平分好了，數一數一份一份。`;
    case 'compare':
      return '兩條一樣長，左邊對齊，比一比。';
    case 'add':
      return `${name}塗了兩次顏色，一共是多少？`;
    case 'sub':
      return t.fromOne ? `一${FOOD_UNIT[t.food]}${name}拿走了幾份。` : `${name}拿走了幾份，還剩多少？`;
  }
}

/** The equation of an add or sub task: "2/5 + 1/5 = ?" ("1 − 2/5 = ?"), or with the answer. */
export function equationText(t: AddTask | SubTask, solved: boolean): string {
  const left = t.kind === 'sub' && t.fromOne ? '1' : fracText(t.a);
  const result = solved ? fracText(answerFrac(t)!) : '?';
  return `${left} ${t.kind === 'add' ? '+' : '−'} ${fracText(t.b)} = ${result}`;
}

/* ------------------------------------------------------------ the picture */

export type Fill = 'none' | 'stripes' | 'dots' | 'gone';
/** One whole (a bar or a circle): its pieces and how each is shown. */
export interface WholePic {
  /** sizes of the pieces in small equal steps, left → right or clockwise from the top */
  parts: number[];
  fills: Fill[];
  /** hint: a number on some pieces (0 = none) */
  numbers?: number[];
  /** hint: small marks every step along the edge, so pieces can be measured */
  ticks?: boolean;
  /** hint: dashed lines that would cut the whole into this many equal pieces */
  ghost?: number;
}
/** The words over a lane: 你選的 ⅖, 平分成 4 份. */
export interface Caption {
  /** words above the picture ('' for none) */
  caption: string;
  /** a fraction after the caption */
  frac: Rational | null;
}
export interface Lane extends Caption {
  id: 'main' | 'second' | 'top' | 'bottom';
  wholes: WholePic[];
  /** false: the room is kept but nothing shows (so nothing moves when it appears) */
  shown: boolean;
  /**
   * Every caption this lane may show after a wrong confirm. Their room is kept
   * from the start (drawn unseen in the same place), so a caption that wraps
   * in a narrow column never moves the picture or 確定 when it appears.
   */
  room: Caption[];
}
export interface Stage {
  round: boolean;
  /** how many wholes wide every bar lane is (the same scale in every lane of the task) */
  span: number;
  /** rows of bars the second lane keeps room for */
  room: number;
  lanes: Lane[];
  /** compare: a dashed line across both bars where this value ends, or null */
  mark: Rational | null;
}

/** What the child has done to the picture. */
export interface View {
  /** 切成幾份 (cut task) */
  cuts: number;
  /** shaded pieces (shade task) */
  shaded: number;
  /** a confirmed option that is still on the screen (wrong), or null */
  chosen: string | null;
  hint: number;
  solved: boolean;
}

const equalParts = (d: number) => Array.from({ length: d }, () => 1);
/** The wholes that show r (each cut into r.d, shaded from the left), with `fill`. A whole number over 1 is uncut. */
export function wholesOf(r: Rational, fill: Fill = 'stripes'): WholePic[] {
  const out: WholePic[] = [];
  const count = Math.max(1, Math.ceil(r.n / r.d));
  for (let w = 0; w < count; w++) {
    const filled = Math.max(0, Math.min(r.d, r.n - w * r.d));
    out.push({ parts: equalParts(r.d), fills: Array.from({ length: r.d }, (_, i) => (i < filled ? fill : 'none')) });
  }
  return out;
}
/** Wholes cut into d, with a run of fills from the left (across wholes). */
function runOf(d: number, runs: Array<[Fill, number]>, wholes: number): WholePic[] {
  const seq: Fill[] = runs.flatMap(([f, n]) => Array.from({ length: n }, () => f));
  return Array.from({ length: wholes }, (_, w) => ({ parts: equalParts(d), fills: Array.from({ length: d }, (_, i) => seq[w * d + i] ?? 'none') }));
}
/** Number the pieces whose fill is in `which`, 1, 2, 3 … across wholes. */
function numbered(wholes: WholePic[], which: Fill[] | 'all'): WholePic[] {
  let k = 0;
  return wholes.map((w) => ({ ...w, numbers: w.fills.map((f) => (which === 'all' || which.includes(f) ? ++k : 0)) }));
}

/**
 * How many wholes wide the bars are, the same in every lane of the task so
 * lengths can be compared left-aligned: 2 when compare, add or sub reaches
 * past one whole, else 1. Other tasks keep one whole per row; a chosen
 * option above 1 (三分之五) then takes a second row (`roomOf`).
 */
export function spanOf(t: FracTask): number {
  const values = t.kind === 'compare' ? [t.top, t.bottom] : t.kind === 'add' ? [addSame(t.a, t.b), ...t.options] : t.kind === 'sub' ? [t.a, ...t.options] : [];
  return Math.max(1, ...values.map((r) => Math.ceil(r.n / r.d)));
}
/** Rows of bars the second lane keeps room for (an option above one whole is two bars, one under the other). */
export function roomOf(t: FracTask): number {
  if (isRound(t.food) || spanOf(t) > 1) return 1;
  const opts = t.kind === 'name' || t.kind === 'cut' || t.kind === 'read' ? t.options : [];
  return Math.max(1, ...opts.map((r) => Math.ceil(r.n / r.d)));
}
/** Where the second picture is: under a bar, beside a circle. */
const whereSecond = (t: FracTask) => (isRound(t.food) ? '旁邊' : '下面');

const CHOSE = '你選的';
/** A chosen option shown under the picture: 你選的 + that fraction; room for every option that can be chosen wrongly. */
function chosenLane(chosen: Rational | null, options: Rational[], answer: Rational): Lane {
  const room = options.filter((o) => !equals(o, answer)).map((o) => ({ caption: CHOSE, frac: o }));
  return { id: 'second', caption: CHOSE, frac: chosen, wholes: chosen ? wholesOf(chosen) : [], shown: !!chosen, room };
}

/** The picture for a task as the child sees it now. */
export function stagePicture(t: FracTask, v: View): Stage {
  const round = isRound(t.food);
  const span = round ? 1 : spanOf(t);
  const room = roomOf(t);
  const hint = v.solved ? 0 : v.hint;
  const chosen = v.solved ? null : parseFrac(v.chosen);
  const main = (wholes: WholePic[], caption = '', f: Rational | null = null, room: Caption[] = []): Lane => ({ id: 'main', caption, frac: f, wholes, shown: true, room });
  switch (t.kind) {
    case 'even': {
      const k = t.parts.length;
      const fills: Fill[] = t.parts.map((_, i) => (t.ask === 'unit' && i === 0 ? 'stripes' : 'none'));
      const fair: WholePic = { parts: equalParts(k), fills: fills.slice() };
      const show = v.solved || v.chosen !== null;
      const words: Caption = { caption: `平分成 ${k} 份`, frac: t.ask === 'unit' && k > 2 ? unit(k) : null };
      return {
        round,
        span,
        room,
        mark: null,
        lanes: [
          main([{ parts: t.parts, fills, ticks: hint >= 3 }]),
          { id: 'second', ...words, wholes: [{ ...fair, ticks: hint >= 3 }], shown: show, room: [words] },
        ],
      };
    }
    case 'name':
    case 'cut': {
      const cuts = t.kind === 'cut' ? (v.solved ? t.d : v.cuts) : t.d;
      const pic: WholePic = { parts: equalParts(cuts), fills: equalParts(cuts).map((_, i) => (cuts >= 2 && i === 0 ? 'stripes' : 'none')) };
      if (t.kind === 'cut' && hint >= 3 && cuts !== t.d) pic.ghost = t.d;
      const shown = t.kind === 'name' && hint >= 3 ? numbered([pic], 'all') : [pic];
      return { round, span, room, mark: null, lanes: [main(shown, '', v.solved ? unit(t.d) : null), chosenLane(chosen, t.options, unit(t.d))] };
    }
    case 'read': {
      const pics = runOf(t.d, [['stripes', t.k]], 1);
      return { round, span, room, mark: null, lanes: [main(hint >= 3 ? numbered(pics, 'all') : pics, '', v.solved ? frac(t.k, t.d) : null), chosenLane(chosen, t.options, frac(t.k, t.d))] };
    }
    case 'shade': {
      const pics = runOf(t.d, [['stripes', v.solved ? t.k : v.shaded]], 1);
      const wrong = v.chosen !== null && !v.solved;
      return {
        round,
        span,
        room,
        mark: null,
        // 你塗的 ⅘: a written fraction is as wide as its denominator
        lanes: [main(hint >= 3 ? numbered(pics, 'all') : pics, wrong ? '你塗的' : '', v.solved ? frac(t.k, t.d) : wrong ? frac(v.shaded, t.d) : null, [{ caption: '你塗的', frac: unit(t.d) }])],
      };
    }
    case 'units': {
      const pics = runOf(t.d, [['stripes', t.k]], 1);
      const m = v.solved || v.chosen === null ? null : Number(v.chosen);
      const chose = (c: number): Caption => ({ caption: `${CHOSE} ${c} 個${toWords(unit(t.d))}`, frac: frac(c, t.d) });
      const second: Lane = { id: 'second', ...(m ? chose(m) : { caption: CHOSE, frac: null }), wholes: m ? wholesOf(frac(m, t.d)) : [], shown: !!m, room: t.options.filter((c) => c !== t.k).map(chose) };
      return { round, span, room, mark: null, lanes: [main(hint >= 3 ? numbered(pics, ['stripes']) : pics, '', v.solved ? frac(t.k, t.d) : null), second] };
    }
    case 'compare': {
      const wrongSide = v.solved ? null : (v.chosen as Side | null);
      const mark = wrongSide === 'bottom' ? t.bottom : wrongSide !== null || hint >= 3 ? t.top : null;
      return {
        round: false,
        span,
        room,
        mark,
        lanes: [
          { id: 'top', caption: '上面', frac: t.top, wholes: wholesOf(t.top), shown: true, room: [] },
          { id: 'bottom', caption: '下面', frac: t.bottom, wholes: wholesOf(t.bottom), shown: true, room: [] },
        ],
      };
    }
    case 'add': {
      const s = addSame(t.a, t.b);
      const pics = runOf(t.a.d, [['stripes', t.a.n], ['dots', t.b.n]], Math.ceil(s.n / s.d));
      return { round: false, span, room, mark: null, lanes: [main(hint >= 3 ? numbered(pics, ['stripes', 'dots']) : pics, '', v.solved ? s : null), chosenLane(chosen, t.options, s)] };
    }
    case 'sub': {
      const r = subSame(t.a, t.b);
      const pics = runOf(t.a.d, [['stripes', r.n], ['gone', t.b.n]], Math.ceil(t.a.n / t.a.d));
      return { round: false, span, room, mark: null, lanes: [main(hint >= 3 ? numbered(pics, ['stripes']) : pics, '', v.solved ? r : null), chosenLane(chosen, t.options, r)] };
    }
  }
}

/** The picture's name (one image for assistive technology): what is there, never the answer before it is found. */
export function pictureLabel(t: FracTask, v: View): string {
  const what = oneWhole(t.food);
  const hint = v.solved ? 0 : v.hint;
  switch (t.kind) {
    case 'even': {
      const k = t.parts.length;
      const sizes = hint >= 3 ? `${isRound(t.food) ? '從最上面開始往右' : '從左邊'}一塊一塊數，每一塊有：${t.parts.map((p) => `${p} 格`).join('、')}。` : '';
      const shade = t.ask === 'unit' ? `第一塊塗了顏色。` : '';
      const fair = v.solved || v.chosen !== null ? `${whereSecond(t)}是平分成 ${k} 份的${FOOD_NAME[t.food]}。` : '';
      return `${what}切成 ${k} 塊。${shade}${sizes}${fair}`;
    }
    case 'name':
      return `${what}平分成 ${t.d} 份，塗了 1 份。${hint >= 3 ? '每一份都寫上了號碼。' : ''}${chosenWords(t, v)}`;
    case 'cut': {
      const cuts = v.solved ? t.d : v.cuts;
      return `${cuts >= 2 ? `${what}切成 ${cuts} 份，塗了 1 份。` : `${what}，還沒有切。`}${chosenWords(t, v)}`;
    }
    case 'read':
      return `${what}平分成 ${t.d} 份，${t.k === t.d ? '全部塗了顏色' : `其中 ${t.k} 份塗了顏色`}。${chosenWords(t, v)}`;
    case 'shade': {
      const n = v.solved ? t.k : v.shaded;
      return `${what}平分成 ${t.d} 份，${n === 0 ? '還沒有塗顏色' : `塗了 ${n} 份`}。`;
    }
    case 'units':
      return `${what}平分成 ${t.d} 份，塗了顏色的部分是${toWords(frac(t.k, t.d))}。${v.solved || v.chosen === null ? '' : `${whereSecond(t)}畫了 ${v.chosen} 個${toWords(unit(t.d))}。`}`;
    case 'compare':
      return `兩條一樣長的${FOOD_NAME[t.food]}，左邊對齊。上面塗了${barWords(t.top)}，下面塗了${barWords(t.bottom)}。`;
    case 'add':
      return `${FOOD_NAME[t.food]}平分成 ${t.a.d} 份：斜線的是${toWords(t.a)}，點點的是${toWords(t.b)}。${chosenWords(t, v)}`;
    case 'sub':
      return `${t.fromOne ? `${what}平分成 ${t.a.d} 份，是${toWords(t.a)}` : `${FOOD_NAME[t.food]}有${toWords(t.a)}`}，虛線的 ${t.b.n} 份拿走了。${chosenWords(t, v)}`;
  }
}
const barWords = (r: Rational) => (r.d === 1 ? '一整條，就是 1' : fracWords(r));
function chosenWords(t: FracTask, v: View): string {
  const c = v.solved ? null : parseFrac(v.chosen);
  return c ? `${whereSecond(t)}畫了你選的${fracWords(c)}。` : '';
}

/* -------------------------------------------------------------- hints */

/** Five hints (CLAUDE.md §7): 1 observe · 2 strategy · 3 picture · 4 part · 5 the whole. 1–4 never name the answer. */
export function cutHints(t: FracTask): string[] {
  const name = FOOD_NAME[t.food];
  switch (t.kind) {
    case 'even': {
      const k = t.parts.length;
      const ok = t.answer === 'yes';
      const first = t.parts[0];
      if (t.ask === 'even')
        return [
          `仔細看：${name}切成的 ${k} 塊，每一塊一樣大嗎？`,
          '平分，就是切成的每一份都一樣大。一塊一塊比比看。',
          `看：${isRound(t.food) ? '邊上' : '下面'}畫了一格一格的記號，數一數每一塊有幾格。`,
          `第一塊有 ${first} 格，第二塊呢？一塊一塊數下去。`,
          ok ? `每一塊都是 ${first} 格，一樣大，是平分。` : `每一塊的格數不一樣多（${t.parts.join('、')}），不一樣大，不是平分。`,
        ];
      const target = k === 2 ? '一半' : toWords(unit(k));
      const all = total(t.parts);
      return [
        `塗色的一份，和其他的${k === 2 ? '那一份' : '每一份'}比一比，一樣大嗎？`,
        k === 2 ? '一半，是平分成 2 份，其中的一份。兩份要一樣大。' : `${target}，是平分成 ${k} 份，其中的一份。要先平分。`,
        `看：${isRound(t.food) ? '邊上' : '下面'}畫了一格一格的記號，數一數每一塊有幾格。`,
        `全部有 ${all} 格，塗色的一份有 ${first} 格。其他的呢？`,
        ok
          ? `每一份都是 ${first} 格，是平分，塗色的一份是${k === 2 ? halfOf(t.food) : target}。`
          : `塗色的有 ${first} 格，${k === 2 ? `另一份有 ${t.parts[1]} 格` : '其他的不一樣多'}，沒有平分，所以不是${k === 2 ? '一半' : target}。`,
      ];
    }
    case 'name':
    case 'cut': {
      const u = toWords(unit(t.d));
      const head = u.slice(0, u.indexOf('之') + 1);
      return [
        t.kind === 'cut' ? `先切一切：按「切成幾份」的「增加」，切成 ${t.d} 份。` : `數一數：${name}平分成幾份？`,
        '平分成幾份，一份就是幾分之一。',
        t.kind === 'cut' ? `看：虛線把${name}平分成 ${t.d} 份。` : '看：每一份都寫上了號碼。',
        `平分成 ${t.d} 份，一份就是「${head}幾」？`,
        `平分成 ${t.d} 份，一份是${u}。`,
      ];
    }
    case 'read': {
      const u = toWords(unit(t.d));
      const head = u.slice(0, u.indexOf('之') + 1);
      const all = t.k === t.d;
      return [
        all ? `數一數：${name}平分成幾份？塗了幾份？` : '先數一數：全部平分成幾份？',
        '先數全部平分成幾份，再數塗了顏色的有幾份。',
        '看：每一份都寫上了號碼。',
        `全部平分成 ${t.d} 份，所以是「${head}幾」。塗了顏色的有幾份？`,
        all ? `平分成 ${t.d} 份，全部塗了，是 ${unitsOf(t.d, t.d)}，就是${toWords(frac(t.d, t.d))}，和 1 一樣大。` : `平分成 ${t.d} 份，塗了 ${t.k} 份，是 ${unitsOf(t.k, t.d)}，就是${toWords(frac(t.k, t.d))}。`,
      ];
    }
    case 'shade': {
      const f = toWords(frac(t.k, t.d));
      const u = toWords(unit(t.d));
      return [
        `看一看：${name}平分成幾份了？`,
        `一份是${u}。${f}是幾個${u}？就塗幾份。`,
        '看：每一份都寫上了號碼，一份一份塗。',
        `我先塗好 1 份，是 1 個${u}。再接著塗。`,
        `${f}是 ${unitsOf(t.k, t.d)}，塗 ${t.k} 份${t.k === t.d ? '，全部塗滿' : ''}。`,
      ];
    }
    case 'units': {
      const u = toWords(unit(t.d));
      return [
        '看圖：塗了顏色的，有幾份？',
        `一份是${u}；塗了幾份，就是幾個${u}。`,
        '看：塗了顏色的每一份都寫上了號碼。',
        `塗色的一份是 1 個${u}。接著一份一份數。`,
        `${toWords(frac(t.k, t.d))}是 ${unitsOf(t.k, t.d)}。`,
      ];
    }
    case 'compare': {
      const T = t.top;
      const B = t.bottom;
      const five =
        t.answer === 'same'
          ? `${barWords(T)}和${barWords(B)}一樣大。${t.pair === 'whole' ? '全部塗滿，就是一整條，就是 1。' : ''}`
          : `${fracWords(t.answer === 'top' ? T : B)}比${fracWords(t.answer === 'top' ? B : T)}大，${sideWord(t.answer)}比較大。`;
      if (t.pair === 'unit')
        return [
          '兩條一樣長，左邊對齊。看塗了顏色的一份，哪一條的比較長？',
          '切成越多份，一份就越小。看哪一條切成比較多份。',
          '看：虛線畫在上面塗色部分的最右邊。下面的塗色，比虛線長還是短？',
          `上面切成 ${T.d} 份，下面切成 ${B.d} 份……`,
          `上面切成 ${T.d} 份，下面切成 ${B.d} 份；切成越多份，一份就越小。${five}`,
        ];
      return [
        '兩條一樣長，左邊對齊。看塗了顏色的部分，哪一條比較長？',
        t.pair === 'whole' ? '1 就是一整條。數一數另一條平分成幾份、塗了幾份。' : '切成一樣多份的時候，塗了越多份，就越大。數一數各塗了幾份。',
        '看：虛線畫在上面塗色部分的最右邊。下面的塗色，比虛線長還是短？',
        T.d === 1 ? `上面是一整條。下面塗了 ${B.n} 份……` : `上面塗了 ${T.n} 份，下面${B.d === 1 ? '是一整條' : `塗了 ${B.n} 份`}……`,
        T.d === 1 || B.d === 1 ? five : `上面是 ${unitsOf(T.n, T.d)}，下面是 ${unitsOf(B.n, B.d)}。${five}`,
      ];
    }
    case 'add': {
      const d = t.a.d;
      const u = toWords(unit(d));
      const s = addSame(t.a, t.b);
      return [
        `看${name}：斜線的是${toWords(t.a)}，點點的是${toWords(t.b)}。`,
        `數一數有幾個${u}：${toWords(t.a)}是 ${t.a.n} 個，${toWords(t.b)}是 ${t.b.n} 個。`,
        '看：塗了顏色的每一份都寫上了號碼。',
        `${unitsOf(t.a.n, d)}，再加 ${unitsOf(t.b.n, d)}，一共是幾個${u}？`,
        `${unitsOf(t.a.n, d)}加 ${unitsOf(t.b.n, d)}，是 ${unitsOf(s.n, d)}，就是${toWords(s)}${foundTail(s)}。`,
      ];
    }
    case 'sub': {
      const d = t.a.d;
      const r = subSame(t.a, t.b);
      const start = t.fromOne ? `1 ${FOOD_UNIT[t.food]}${name}平分成 ${d} 份，就是${toWords(t.a)}` : `${toWords(t.a)}是 ${unitsOf(t.a.n, d)}`;
      return [
        `${start}。虛線的是拿走的。`,
        `${toWords(t.a)}是 ${unitsOf(t.a.n, d)}，拿走 ${t.b.n} 個，還剩幾個？`,
        '看：剩下的每一份都寫上了號碼。',
        `${unitsOf(t.a.n, d)}，拿走 ${unitsOf(t.b.n, d)}……`,
        `${t.fromOne ? `1 是${toWords(t.a)}，` : ''}${unitsOf(t.a.n, d)}拿走 ${unitsOf(t.b.n, d)}，剩下 ${unitsOf(r.n, d)}，就是${toWords(r)}。`,
      ];
    }
  }
}
/** After a sum: 和等於 1, or more than one whole (never 帶分數). */
function foundTail(s: Rational): string {
  if (s.n === s.d) return '，就是 1';
  if (s.n > s.d) return '，比一整條還多';
  return '';
}

/**
 * After a confirmed answer that does not match: what the chosen thing is,
 * or what to look at again; never the answer, never a guess at why.
 * Shade: `shaded` is how many parts the child shaded.
 */
export function retryLine(t: FracTask, chosen: string, shaded = 0): string {
  switch (t.kind) {
    case 'even': {
      const pick_ = YES_NO_OPTIONS.find((o) => o.value === chosen)?.label ?? chosen;
      return `你選了「${pick_}」。${whereSecond(t)}是平分成 ${t.parts.length} 份的樣子，和它比一比。`;
    }
    case 'shade':
      return `你塗了 ${shaded} 份，是${toWords(frac(shaded, t.d))}。要塗的是${toWords(frac(t.k, t.d))}。`;
    case 'units': {
      const m = Number(chosen);
      return `你選了 ${m}：${unitsOf(m, t.d)}是${toWords(frac(m, t.d))}，畫在${whereSecond(t)}了。題目是${toWords(frac(t.k, t.d))}。`;
    }
    case 'compare': {
      const side = chosen as Side;
      if (side === 'same') return '你選了「一樣大」。虛線畫在上面塗色部分的最右邊，下面也塗到那裡嗎？';
      const other = side === 'top' ? '下面' : '上面';
      return `你選了「${sideWord(side)}」。虛線畫在${sideWord(side)}塗色部分的最右邊，${other}的塗色到哪裡呢？`;
    }
    default: {
      const c = parseFrac(chosen);
      if (!c) return '再看一看圖。';
      const parts = c.n > c.d ? `平分成 ${c.d} 份的 ${c.n} 份，比一整條還多` : `平分成 ${c.d} 份的 ${c.n} 份`;
      return `你選的是${fracWords(c)}，就是${parts}，畫在${whereSecond(t)}了。和塗色的部分比一比。`;
    }
  }
}

/** Said (and shown) after the answer is found: the math, not praise. */
export function foundLine(t: FracTask): string {
  switch (t.kind) {
    case 'name':
    case 'cut':
      return t.d === 2 ? `平分成 2 份，一份是二分之一，就是${halfOf(t.food)}。` : cutHints(t)[4];
    default:
      return cutHints(t)[4];
  }
}

/** The equations under the found line (each on its own line), or []. */
export function foundEquations(t: FracTask): string[] {
  if (t.kind !== 'add' && t.kind !== 'sub') return [];
  const s = answerFrac(t)!;
  const eq = equationText(t, true);
  if (s.n === s.d) return [`${eq} = 1`];
  return t.kind === 'sub' && t.fromOne ? [`1 = ${fracText(t.a)}`, eq] : [eq];
}

/** The finding at the end of a piece on `level` (a math idea, not praise; the shell frames it). */
export function findingLine(level: number): string {
  switch (clampCutLevel(level)) {
    case 0:
      return '一樣大的才是平分。平分成 4 份，一份是四分之一。';
    case 1:
      return '3 個五分之一是五分之三；五分之五就是一整個。';
    case 2:
      return '切成越多份，一份就越小。';
    default:
      return '加和減，都是在數有幾個幾分之一。';
  }
}

/* ------------------------------------------------- answer-leak self-check */

const ZH_UNITS = '一二三四五六七八九十兩零';
/** Some text names the fraction r: "3/5" or 五分之三 (not as part of a longer number). */
export function namesFraction(parts: readonly string[], r: Rational): boolean {
  const digits = new RegExp(`(?<![\\d/])${r.n}\\s*/\\s*${r.d}(?![\\d/])`);
  const words = new RegExp(`(?<![${ZH_UNITS}])${toWords(r)}(?![${ZH_UNITS}])`);
  return parts.some((p) => digits.test(p) || words.test(p));
}
