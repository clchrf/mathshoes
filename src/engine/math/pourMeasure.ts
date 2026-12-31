// Pure logic for 倒一倒 (pour-measure): capacity, from pouring one container
// into another to 公升 and 毫升 on a measuring cup (熊熊倉庫, host 黑熊包包).
//
// 108 課綱 (S1; kegang notes in docs/CURRICULUM_MAP.md §7):
//   N-2-12 「容量、重量、面積：以操作活動為主。此階段量的教學應包含初步認識、直接比較、
//          間接比較（含個別單位）。不同的量應分不同的單元學習。」 備註「本條目教學無常用單位」;
//          參考教具「容器（含等容量不同形狀）」. So rungs 0–1 never show 公升 or 毫升,
//          and some pairs hold the same but look different.
//   N-3-15 「容量：「公升」、「毫升」。實測、量感、估測與計算。單位換算。」 備註「基於
//          N-3-1 的限制，單位換算公升數限個位數。可使用複名數協助加減計算（複名數不做乘除）。」
//          參考教具「3 公升量杯、1 公升量杯」. So every 公升 number here is 1–9, compound
//          quantities are only added and subtracted, and the cups are the 1 公升 and
//          3 公升 measuring cups.
//
// Rungs (POUR_LEVELS), each a short piece of POUR_PIECE tasks, one skill each.
// Slot 0 always comes first (the gentle start); slots 1–3 come in an order
// drawn from the piece's seed (pieceSlots), so no kind of task, and no
// 一樣多, sits at a fixed point of the piece.
//   0  K1  比容量: one container (full) poured into the other with a button;
//          does it overflow, fill just, or stay not full? (左邊｜一樣多｜右邊)
//   1  K2  用杯子量: 倒一杯 until full and count the cups; two containers by
//          their cup counts (same cup); the same container with a big cup and a
//          small cup (杯子大，杯數就少); one measured with big cups, one with small
//          cups (measure both with the small cup before comparing)
//   2  K3  公升和毫升: read a 1 公升 cup (multiples of 100, then 50 with 放大看);
//          a 1 公升 bottle poured into the cup reaches 1000 毫升; read 「1 公升 200
//          毫升」 on a 3 公升 cup
//   3  K4  換算和複名數加減: 2 公升 = 2000 毫升, 1 公升 300 毫升 = 1300 毫升; add and
//          subtract compound quantities on rows of 1 公升 cups (倒在一起 fills one cup
//          to 1000 and leaves the rest in the next: regrouping you can see)
//
// Wrong options are the slips to meet, as hypotheses (EVIDENCE.md), never a
// guess said to the child:
//   - taller holds more (a tall, thin thermos against a short, wide jar)
//   - more cups means more, though the cups are not the same size
//   - a bigger cup needs more cups (or the same number)
//   - reading the line below the water, or the line above
//   - each small line taken as 10 毫升 (300 and one small line read as 310)
//   - 1 公升 = 100 毫升 (1 公升 300 毫升 → 400 毫升; 2 公升 → 200 毫升)
//   - the number kept, the unit changed (2 公升 → 2 毫升)
//   - the digits pushed together (1 公升 300 毫升 → 130 毫升; 1 公升 50 毫升 → 150 毫升)
//   - 公升 added to 毫升 directly (1 公升 300 毫升 + 500 毫升 → 801 毫升)
//   - the 1000 毫升 dropped instead of regrouped into 1 公升 (1 公升 700 毫升 + 500 毫升
//     → 1 公升 200 毫升), or regrouped and also kept (→ 2 公升 1200 毫升)
//   - the smaller 毫升 taken from the bigger one (2 公升 200 毫升 − 500 毫升 → 2 公升
//     300 毫升), or a 公升 opened and not taken away (→ 2 公升 700 毫升)
//   - the 公升 forgotten (2 公升 800 毫升 − 300 毫升 → 500 毫升)
// Beside the slips, a few options are near amounts, also as hypotheses: a cup
// or a bottle more or fewer, a small line or two of the scale off, 100 毫升
// (or 1 公升) off in one column. They let the answer be the smallest, a
// middle or the largest option (placed): with slips alone it sat at the same
// place every time (most slips are smaller than the answer), and a child could
// learn the place instead of the math. A near amount could be the result (a
// sum more than each part, what is left less than what was there and not what
// was poured out). Only 1 公升 = 1000 毫升 keeps its answer last (readingTask).
// The retry line for any wrong option only says what was chosen.
// No timers, nothing counts right answers. Number and amount options: small →
// large, left → right; 左邊｜一樣多｜右邊 and 比較少｜一樣多｜比較多 fixed. Hints 1–4, the
// picture's name and the retry lines never name the answer; only hint 5 and the
// lines said after a right confirm do. Amounts are written one way
// (units.ts amountText), so speech reads exactly what is shown.
import { numberToChinese } from './numbers';
import { addCompound, amountText, compoundKey, fromSmall, isCanonical, isCompound, parseCompoundKey, subCompound, toSmall, type Compound } from './units';

/* ------------------------------------------------------------------ types */

export type Side = 'left' | 'same' | 'right';
export type Change = 'fewer' | 'same' | 'more';

/** Containers of rungs 0–1, all with straight walls so the water rises evenly. */
export type ShapeId = 'thermos' | 'vase' | 'kettle' | 'carton' | 'jar' | 'pot';
export const SHAPES: ShapeId[] = ['thermos', 'vase', 'kettle', 'carton', 'jar', 'pot'];
export const SHAPE_NAME: Record<ShapeId, string> = { thermos: '保溫瓶', vase: '花瓶', kettle: '水壺', carton: '牛奶盒', jar: '罐子', pot: '鍋子' };

/**
 * A container: `cap` is how many small cups it holds (rungs 0–1 have no
 * standard unit, so this is never shown as a number), `h` its drawn height.
 * Its drawn width follows from both (vesselWidth), so a drawing is honest:
 * the inside is a cylinder whose volume is cap small cups.
 */
export interface Vessel {
  shape: ShapeId;
  cap: number;
  h: number;
}

/** Rung 0: the left one is full; 把左邊倒進右邊 shows which holds more. */
export interface PourTask {
  kind: 'pour';
  left: Vessel;
  right: Vessel;
  ask: 'more' | 'less';
  answer: Side;
}
/** Rung 1: 倒一杯 until full; how many cups? */
export interface CountTask {
  kind: 'count';
  vessel: Vessel;
  answer: number;
  options: number[];
}
/** Rung 1: both measured with the same small cup (rows of cups under them). */
export interface CupsTask {
  kind: 'cups';
  left: Vessel;
  right: Vessel;
  answer: Side;
}
/** Rung 1: measured with one cup (shown); now with the other cup: fewer or more cups? */
export interface BigCupTask {
  kind: 'big-cup';
  vessel: Vessel;
  /** the cup it was measured with first */
  first: 'small' | 'big';
  answer: Change;
}
/** Rung 1: one side measured with big cups, the other with small cups. */
export interface MixedTask {
  kind: 'mixed';
  left: Vessel;
  right: Vessel;
  /** the side measured with big cups */
  bigSide: 'left' | 'right';
  answer: Side;
}
/** Rung 2: read a measuring cup (1 公升 cup in 毫升; 3 公升 cup in 公升 and 毫升). Options are compound keys. */
export interface ReadTask {
  kind: 'read';
  cup: 1000 | 3000;
  ml: number;
  options: string[];
}
/** Rung 2: a 1 公升 bottle poured into a 1 公升 measuring cup: 1 公升 = ? 毫升. */
export interface LitreTask {
  kind: 'litre';
  options: string[];
}
/** Rung 3: an amount in 公升 (and 毫升) to write in 毫升. `whole`: only 公升 (shown as 1 公升 bottles). */
export interface ConvertTask {
  kind: 'convert';
  from: Compound;
  whole: boolean;
  options: string[];
}
/** Rung 3: a + b (倒在一起), on rows of 1 公升 cups. */
export interface AddTask {
  kind: 'add';
  a: Compound;
  b: Compound;
  options: string[];
}
/** Rung 3: a − b (倒出 b), on rows of 1 公升 cups. */
export interface SubTask {
  kind: 'sub';
  a: Compound;
  b: Compound;
  options: string[];
}

export type PourTaskAny = PourTask | CountTask | CupsTask | BigCupTask | MixedTask | ReadTask | LitreTask | ConvertTask | AddTask | SubTask;
export type PourKind = PourTaskAny['kind'];
export const POUR_KINDS: PourKind[] = ['pour', 'count', 'cups', 'big-cup', 'mixed', 'read', 'litre', 'convert', 'add', 'sub'];

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const POUR_LEVELS = [
  '比容量（把一個倒進另一個，看會不會滿出來；高的不一定裝得多）',
  '用杯子量（倒一杯、數杯數；用一樣的杯子才能比；杯子大，杯數就少）',
  '公升和毫升（看 1 公升、3 公升量杯的刻度；1 公升是 1000 毫升）',
  '換算和複名數加減（公升數是個位數；倒在一起、倒出來，滿 1000 毫升換成 1 公升）',
];
/** Tasks in one short piece. */
export const POUR_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const POUR_SKILLS: string[][] = [['K1'], ['K2'], ['K3'], ['K4']];
/** The most 公升 anywhere (N-3-15 備註: 公升數限個位數). */
export const MAX_LITRES = 9;
/** A big cup holds two small cups. */
export const BIG_CUP = 2;
/** The most small cups a container of rungs 0–1 holds. */
export const MAX_CUPS = 8;

export const clampPourLevel = (level: number) => Math.max(0, Math.min(POUR_LEVELS.length - 1, Math.round(level) || 0));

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

/* ---------------------------------------------------------- the drawing */

/** Volume scale: a cylinder of width w and height h holds w²·h / VOLUME small cups. */
const VOLUME = 43350;
/** Drawn inside width of a container (honest: w² · h is proportional to cap). */
export const vesselWidth = (v: Pick<Vessel, 'cap' | 'h'>) => Math.round(Math.sqrt((v.cap * VOLUME) / v.h) * 10) / 10;
/** The small cup and the big cup (two small cups) as vessels of the same scale. */
export const SMALL_CUP: Pick<Vessel, 'cap' | 'h'> = { cap: 1, h: 40 };
export const BIG_CUP_VESSEL: Pick<Vessel, 'cap' | 'h'> = { cap: BIG_CUP, h: Math.round(40 * Math.cbrt(BIG_CUP) * 10) / 10 };

/** Heights by look: tall and thin, middling, short and wide. */
const TALL: Array<Pick<Vessel, 'shape' | 'h'>> = [
  { shape: 'thermos', h: 150 },
  { shape: 'vase', h: 140 },
];
const MIDDLE: Array<Pick<Vessel, 'shape' | 'h'>> = [
  { shape: 'kettle', h: 110 },
  { shape: 'carton', h: 112 },
];
const SHORT: Array<Pick<Vessel, 'shape' | 'h'>> = [
  { shape: 'jar', h: 70 },
  { shape: 'pot', h: 58 },
];
const make = (look: Pick<Vessel, 'shape' | 'h'>, cap: number): Vessel => ({ ...look, cap });

/* -------------------------------------------------------- the options */

export const SIDE_OPTIONS = [
  { value: 'left', label: '左邊' },
  { value: 'same', label: '一樣多' },
  { value: 'right', label: '右邊' },
];
/** Fewer on the left, more on the right (CLAUDE.md §5). */
export const CHANGE_OPTIONS = [
  { value: 'fewer', label: '比較少', display: '比較 少' },
  { value: 'same', label: '一樣多', display: '一樣 多' },
  { value: 'more', label: '比較多', display: '比較 多' },
];
export const sideWord = (s: Side) => SIDE_OPTIONS.find((o) => o.value === s)!.label;
export const changeWord = (c: Change) => CHANGE_OPTIONS.find((o) => o.value === c)!.label;
const sideOf = (left: number, right: number, ask: 'more' | 'less' = 'more'): Side => (left === right ? 'same' : (left > right) === (ask === 'more') ? 'left' : 'right');

const ml = (n: number): Compound => ({ big: 0, small: n });
/** The most an option may hold: under 10 公升 (N-3-15 備註: 公升數限個位數). */
const MAX_AMOUNT = (MAX_LITRES + 1) * 1000 - 1;

/**
 * Amounts `step`, 2·`step` … `steps`·`step` away from `around`, nearest first,
 * below before above; only those `fits` allows (a sum is more than each part,
 * what is left is less than what was there and not what was poured out).
 */
function nearAmounts(around: Compound, step: number, steps: number, fits: (n: number) => boolean = () => true): Compound[] {
  const v = toSmall(around);
  return Array.from({ length: steps }, (_, i) => [v - (i + 1) * step, v + (i + 1) * step])
    .flat()
    .filter((n) => n > 0 && n <= MAX_AMOUNT && fits(n))
    .map((n) => fromSmall(n));
}

/**
 * `n` amount options, small → large (by what they hold), as keys, with the
 * answer at a seeded place. On each side of the answer the named slips come
 * first, then the near amounts, in the order given. The place is drawn evenly
 * from the places these allow: with two candidates above and three below, four
 * options can put the answer second, third or last, not first. Every option is
 * positive and at most `max` (a cup's top line, or under 10 公升).
 */
function placed(rand: Rand, answer: Compound, slips: Compound[], near: Compound[], n: number, max = MAX_AMOUNT): string[] {
  const a = toSmall(answer);
  const seen = new Set<number>([a]);
  const below: Compound[] = [];
  const above: Compound[] = [];
  for (const c of [...slips, ...near]) {
    const v = toSmall(c);
    if (v <= 0 || v > max || seen.has(v)) continue;
    seen.add(v);
    (v < a ? below : above).push(c);
  }
  const lo = Math.max(0, n - 1 - above.length);
  const k = between(rand, lo, Math.max(lo, Math.min(n - 1, below.length)));
  return [...below.slice(0, k), answer, ...above.slice(0, n - 1 - k)].sort((x, y) => toSmall(x) - toSmall(y)).map(compoundKey);
}

/* ---------------------------------------------------------- the tasks */

/**
 * Rung 0, the tall one on either side every time. slot 0: the tall one holds
 * less; 1: different shapes that hold the same about half the time, else one
 * cup apart either way (pour to see); 2: the tall one holds more; 3: like 0,
 * sometimes 「比較少」.
 */
function pourTask(rand: Rand, slot: number): PourTask {
  let a: Vessel;
  let b: Vessel;
  if (slot === 1) {
    const cap = between(rand, 4, 6);
    a = make(pick(rand, TALL), cap + (rand() < 0.5 ? 0 : pick(rand, [-1, 1])));
    b = make(pick(rand, SHORT), cap);
  } else if (slot === 2) {
    a = make(pick(rand, MIDDLE), between(rand, 6, 7));
    b = make(SHORT[0], between(rand, 3, 4));
  } else {
    const cap = between(rand, 3, 5);
    a = make(pick(rand, TALL), cap);
    b = make(pick(rand, SHORT), cap + between(rand, 1, 2));
  }
  const [left, right] = rand() < 0.5 ? [a, b] : [b, a];
  const ask = slot === 3 && rand() < 0.5 ? 'less' : 'more';
  return { kind: 'pour', left, right, ask, answer: sideOf(left.cap, right.cap, ask) };
}

/** Counting cups: three numbers in a row around the answer, the answer first, second or third (at least 1, at most MAX_CUPS + 1). */
function countOptions(rand: Rand, n: number): number[] {
  const starts = [n - 2, n - 1, n].filter((s) => s >= 1 && s + 2 <= MAX_CUPS + 1);
  const s = pick(rand, starts);
  return [s, s + 1, s + 2];
}

/** Rung 1. */
function cupsTask(rand: Rand, slot: number): PourTaskAny {
  switch (slot) {
    case 0: {
      const v = make(pick(rand, [...MIDDLE, SHORT[0], TALL[0]]), between(rand, 4, MAX_CUPS));
      return { kind: 'count', vessel: v, answer: v.cap, options: countOptions(rand, v.cap) };
    }
    case 1: {
      // the taller one holds fewer cups (now and then the same)
      const tall = make(pick(rand, TALL), between(rand, 3, 5));
      const short = make(pick(rand, SHORT), rand() < 0.2 ? tall.cap : tall.cap + between(rand, 1, 3));
      const [left, right] = rand() < 0.5 ? [tall, short] : [short, tall];
      return { kind: 'cups', left, right, answer: sideOf(left.cap, right.cap) };
    }
    case 2: {
      const v = make(pick(rand, [...MIDDLE, SHORT[0]]), pick(rand, [4, 6, 8]));
      const first = rand() < 0.6 ? 'small' : 'big';
      return { kind: 'big-cup', vessel: v, first, answer: first === 'small' ? 'fewer' : 'more' };
    }
    default: {
      // big cups: n of them; small cups on the other side: more than n, at most 2n
      const n = between(rand, 2, 4);
      const m = between(rand, n + 1, Math.min(MAX_CUPS, 2 * n));
      const big = make(pick(rand, [...MIDDLE, SHORT[0]]), BIG_CUP * n);
      const small = make(pick(rand, TALL), m);
      const bigSide = rand() < 0.5 ? 'left' : 'right';
      const [left, right] = bigSide === 'left' ? [big, small] : [small, big];
      return { kind: 'mixed', left, right, bigSide, answer: sideOf(left.cap, right.cap) };
    }
  }
}

/** The labelled line just below a level (the line under the water), and how many small lines up from it. */
export function lineBelow(cup: 1000 | 3000, level: number): { below: number; ticks: number; tick: number } {
  const label = cup === 1000 ? 100 : 1000;
  const tick = cup === 1000 ? 50 : 100;
  const below = Math.max(0, Math.ceil(level / label) * label - label);
  return { below, ticks: Math.round((level - below) / tick), tick };
}

/**
 * The slips for reading a level, in the order they are kept: the labelled
 * line under the water read (or the line above), one small line off, and the
 * small lines counted as 10 毫升 each (300 and one small line read as 310); on
 * the 3 公升 cup also only the 公升 under the water read (1 公升 200 毫升 as
 * 1 公升), or the 公升 above it.
 */
export function readSlips(cup: 1000 | 3000, level: number): Compound[] {
  const { below, ticks, tick } = lineBelow(cup, level);
  const asTens = below + ticks * 10;
  const out = cup === 1000 && level % 100 === 0 ? [level - 100, level - tick, level + 100] : [level - tick, asTens, level + tick, ...(cup === 3000 ? [below, below + 1000] : [])];
  return [...new Set(out)].filter((v) => v > 0 && v <= cup).map((v) => (cup === 1000 ? ml(v) : fromSmall(v)));
}
/** Four amounts the cup can show: the slips, then the lines one, two, three small lines off. */
function readTask(rand: Rand, cup: 1000 | 3000, level: number): ReadTask {
  const answer = cup === 1000 ? ml(level) : fromSmall(level);
  const { tick } = lineBelow(cup, level);
  const near = nearAmounts(answer, tick, 3).map((c) => (cup === 1000 ? ml(toSmall(c)) : c));
  return { kind: 'read', cup, ml: level, options: placed(rand, answer, readSlips(cup, level), near, 4, cup) };
}

/** 1 公升 = 100 毫升, the labelled line under the top, and 1000 毫升. */
const LITRE_OPTIONS = [ml(100), ml(900), ml(1000)];

/** Rung 2. slot 0: 100s on the 1 公升 cup; 1: the 1 公升 bottle; 2: 50s on the 1 公升 cup; 3: 公升 and 毫升 on the 3 公升 cup. */
function readingTask(rand: Rand, slot: number): PourTaskAny {
  switch (slot) {
    case 0:
      return readTask(rand, 1000, between(rand, 2, 9) * 100);
    case 1:
      // The one slot whose answer keeps its place (last): 1000 毫升 is the top
      // line of the 1 公升 cup, and every option is drawn in that cup for
      // 「你選的」, so no option can be more. The question and its answer are
      // the same every time (a fact to know, 1 公升 = 1000 毫升), and the slot
      // moves around the piece, so its place is not a pattern of the piece.
      return { kind: 'litre', options: LITRE_OPTIONS.map(compoundKey) };
    case 2:
      return readTask(rand, 1000, between(rand, 1, 9) * 100 + 50);
    default:
      return readTask(rand, 3000, between(rand, 1, 2) * 1000 + between(rand, 1, 9) * 100);
  }
}

/** The slips for writing an amount in 毫升. */
export function convertSlips(from: Compound): Compound[] {
  const { big: l, small: m } = from;
  if (m === 0) return [ml(l), ml(l * 100)]; // 2 公升 → 2 毫升 (the unit changed), → 200 毫升 (1 公升 = 100 毫升)
  const squash = m % 100 === 0 ? Number(`${l}${m / 10}`) : Number(`${l}${m}`); // 1 公升 300 毫升 → 130; 1 公升 50 毫升 → 150
  return [ml(l * 100 + m), ml(squash), ml(l + m)]; // → 400 毫升; → 130 毫升; 公升 added to 毫升 → 301 毫升
}
/** Near amounts of an answer in 毫升 (convert): a bottle or a cup more or fewer; with 毫升 too, the last cup a line or two off. */
function convertNear(from: Compound): Compound[] {
  const answer = ml(toSmall(from));
  const cup = nearAmounts(answer, 1000, 1);
  const line = from.small % 100 === 0 ? 100 : 50;
  const near = from.small === 0 ? cup : [...nearAmounts(answer, line, 1), ...cup, ...nearAmounts(answer, 2 * line, 1)];
  return near.map((c) => ml(toSmall(c)));
}
function convertTask(rand: Rand): ConvertTask {
  if (rand() < 0.4) {
    const from = { big: between(rand, 2, MAX_LITRES), small: 0 };
    return { kind: 'convert', from, whole: true, options: placed(rand, ml(toSmall(from)), convertSlips(from), convertNear(from), 3) };
  }
  const from = { big: between(rand, 1, 3), small: rand() < 0.2 ? 50 : between(rand, 1, 9) * 100 };
  return { kind: 'convert', from, whole: false, options: placed(rand, ml(toSmall(from)), convertSlips(from), convertNear(from), 4) };
}

/** The slips for a + b. */
export function addSlips(a: Compound, b: Compound): Compound[] {
  const { smallSum, regrouped } = addCompound(a, b);
  const bigs = a.big + b.big;
  if (regrouped)
    return [
      { big: bigs, small: smallSum - 1000 }, // the 1000 毫升 dropped, not made 1 公升
      { big: bigs + 1, small: smallSum }, // made 1 公升 and also kept
    ];
  return [
    ml(bigs + smallSum), // 公升 added to 毫升 directly: 1 + 300 + 500 = 801 毫升
    ml(bigs * 100 + smallSum), // 1 公升 = 100 毫升: 100 + 300 + 500 = 900 毫升
  ];
}
/** The slips for a − b. */
export function subSlips(a: Compound, b: Compound): Compound[] {
  const r = subCompound(a, b);
  if (!r) return [];
  const bigs = a.big - b.big;
  if (r.regrouped)
    return [
      { big: bigs, small: b.small - a.small }, // the smaller 毫升 taken from the bigger: 500 − 200
      { big: bigs, small: 1000 + a.small - b.small }, // a 公升 opened, but not taken away
      ml(1000 + a.small - b.small), // the 公升 forgotten (kept when the two above are the same amount)
    ];
  return [
    ml(a.small - b.small), // the 公升 forgotten
    ml(bigs * 100 + a.small - b.small), // 1 公升 = 100 毫升
  ];
}

/**
 * Near amounts of a sum or a difference: 100 毫升 off (the 毫升 column), then
 * 1 公升 off (the 公升 column). Only ones that could be the result: a sum more
 * than each part; what is left less than what was there, and not the amount
 * poured out.
 */
function columnNear(kind: 'add' | 'sub', answer: Compound, a: Compound, b: Compound): Compound[] {
  const [va, vb] = [toSmall(a), toSmall(b)];
  const fits = kind === 'add' ? (n: number) => n > va && n > vb : (n: number) => n < va && n !== vb;
  return [...nearAmounts(answer, 100, 1, fits), ...nearAmounts(answer, 1000, 1, fits)];
}
function addTask(rand: Rand, a: Compound, b: Compound): AddTask {
  const { sum } = addCompound(a, b);
  return { kind: 'add', a, b, options: placed(rand, sum, addSlips(a, b), columnNear('add', sum, a, b), 3) };
}

/** Rung 3. slot 0: write in 毫升; 1: add without regrouping; 2: add with regrouping; 3: subtract (mostly with regrouping). */
function unitsTask(rand: Rand, slot: number): PourTaskAny {
  switch (slot) {
    case 0:
      return convertTask(rand);
    case 1: {
      const a = { big: between(rand, 1, 2), small: between(rand, 1, 6) * 100 };
      const b = { big: rand() < 0.3 ? 1 : 0, small: between(rand, 1, 9 - a.small / 100) * 100 };
      return addTask(rand, a, b);
    }
    case 2: {
      const a = { big: between(rand, 1, 2), small: between(rand, 4, 9) * 100 };
      const b = { big: a.big === 1 && rand() < 0.3 ? 1 : 0, small: between(rand, 10 - a.small / 100, 9) * 100 };
      return addTask(rand, a, b);
    }
    default: {
      const borrow = rand() < 0.65;
      const big = between(rand, 2, 3);
      let a: Compound;
      let b: Compound;
      if (borrow) {
        const am = between(rand, 1, 6) * 100;
        a = { big, small: am };
        // a whole 公升 taken too only from 3 公升, so 1 公升 or more is left
        b = { big: big === 3 && rand() < 0.4 ? 1 : 0, small: between(rand, am / 100 + 1, 9) * 100 };
      } else {
        const am = between(rand, 5, 9) * 100;
        a = { big, small: am };
        b = { big: 0, small: between(rand, 1, am / 100 - 1) * 100 };
      }
      const d = subCompound(a, b)!.difference;
      // a − b = b would put the answer in the question: take a little less
      if (toSmall(d) === toSmall(b)) b = { ...b, small: b.small - 100 };
      const difference = subCompound(a, b)!.difference;
      return { kind: 'sub', a, b, options: placed(rand, difference, subSlips(a, b), columnNear('sub', difference, a, b), 3) };
    }
  }
}

export function taskKey(t: PourTaskAny): string {
  const v = (x: Vessel) => `${x.shape}${x.cap}`;
  switch (t.kind) {
    case 'pour':
      return `p:${v(t.left)}|${v(t.right)}|${t.ask}`;
    case 'count':
      return `n:${v(t.vessel)}`;
    case 'cups':
      return `c:${v(t.left)}|${v(t.right)}`;
    case 'big-cup':
      return `b:${v(t.vessel)}|${t.first}`;
    case 'mixed':
      return `m:${v(t.left)}|${v(t.right)}|${t.bigSide}`;
    case 'read':
      return `r:${t.cup}:${t.ml}`;
    case 'litre':
      return 'l';
    case 'convert':
      return `v:${compoundKey(t.from)}`;
    case 'add':
    case 'sub':
      return `${t.kind}:${compoundKey(t.a)}|${compoundKey(t.b)}`;
  }
}

const clampSlot = (n: number) => Math.max(0, Math.min(POUR_PIECE - 1, Math.floor(n) || 0));

/** The task of one slot (0 … POUR_PIECE − 1, the skill steps listed at the top) on `level`; never the same as `prev`. */
export function pourSlotTask(level: number, seed: number, slot: number, prev?: PourTaskAny): PourTaskAny {
  const rung = clampPourLevel(level);
  const i = clampSlot(slot);
  const rand = seededRandom(seed * 7 + i * 101 + rung * 1009);
  const build = (): PourTaskAny => (rung === 0 ? pourTask(rand, i) : rung === 1 ? cupsTask(rand, i) : rung === 2 ? readingTask(rand, i) : unitsTask(rand, i));
  let t = build();
  for (let k = 0; k < 24 && prev && t.kind !== 'litre' && taskKey(t) === taskKey(prev); k++) t = build();
  return t;
}

/** The slots of a piece in the order they come: slot 0 first, then 1–3 shuffled by the piece's seed. */
export function pieceSlots(level: number, pieceSeed: number): number[] {
  const rand = seededRandom(pieceSeed * 13 + clampPourLevel(level) * 7919 + 5);
  const rest = [1, 2, 3];
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [0, ...rest];
}

/**
 * The task at `position` (0 … POUR_PIECE − 1) of a piece on `level`; never the
 * same as `prev`. The game gives the task at position k the seed
 * pieceSeed + k (each 下一個 adds 1, PourMeasure.game.tsx), so `seed −
 * position` is the same for the whole piece: its order (pieceSlots) holds, and
 * a saved piece goes on in the same order.
 */
export function pourTaskFor(level: number, seed: number, position: number, prev?: PourTaskAny): PourTaskAny {
  const p = clampSlot(position);
  return pourSlotTask(level, seed, pieceSlots(level, seed - p)[p], prev);
}

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const isVessel = (v: unknown): v is Vessel =>
  !!v && typeof v === 'object' && SHAPES.includes((v as Vessel).shape) && int((v as Vessel).cap, 1, 2 * MAX_CUPS) && typeof (v as Vessel).h === 'number' && (v as Vessel).h >= 30 && (v as Vessel).h <= 160 && Object.keys(v).length === 3;
const isSide = (s: unknown): s is Side => s === 'left' || s === 'same' || s === 'right';
/** Small amounts and at most 9 公升 (a slip may write 2 公升 1200 毫升). */
const isAmount = (c: unknown): c is Compound => isCompound(c) && c.big <= MAX_LITRES && c.small <= 9999;
/** 3–4 amounts, positive, small → large, at most `max` (a cup's top line, or under 10 公升), the answer among them (at any place). */
const isAmountOptions = (o: unknown, answer: Compound, max = MAX_AMOUNT): o is string[] => {
  if (!Array.isArray(o) || o.length < 3 || o.length > 4 || !o.every((k) => typeof k === 'string')) return false;
  const parsed = o.map((k) => parseCompoundKey(k));
  if (!parsed.every((c): c is Compound => !!c && isAmount(c))) return false;
  const values = parsed.map((c) => toSmall(c));
  return values.every((v, i) => v > 0 && v <= max && (i === 0 || values[i - 1] < v)) && o.includes(compoundKey(answer));
};
/** Three numbers in a row with the answer among them (at any place; the old [n − 1, n, n + 1] too), at least 1, at most MAX_CUPS + 1. */
const isCountOptions = (o: unknown, answer: number): o is number[] =>
  Array.isArray(o) && o.length === 3 && o.every((n, i) => int(n, 1, MAX_CUPS + 1) && (i === 0 || n === o[i - 1] + 1)) && o.includes(answer);
const isLitreAmount = (c: unknown, min = 1): c is Compound => isAmount(c) && isCanonical(c) && toSmall(c) >= min;

/** A saved task we can show again (every derived value re-checked), or false. */
export function isPourTask(raw: unknown): raw is PourTaskAny {
  const t = raw as PourTaskAny | undefined;
  if (!t || typeof t !== 'object' || !POUR_KINDS.includes(t.kind)) return false;
  switch (t.kind) {
    case 'pour':
      return isVessel(t.left) && isVessel(t.right) && (t.ask === 'more' || t.ask === 'less') && t.answer === sideOf(t.left.cap, t.right.cap, t.ask);
    case 'count':
      return isVessel(t.vessel) && t.vessel.cap <= MAX_CUPS && t.answer === t.vessel.cap && isCountOptions(t.options, t.answer);
    case 'cups':
      return isVessel(t.left) && isVessel(t.right) && t.left.cap <= MAX_CUPS && t.right.cap <= MAX_CUPS && t.answer === sideOf(t.left.cap, t.right.cap);
    case 'big-cup':
      return isVessel(t.vessel) && t.vessel.cap <= MAX_CUPS && t.vessel.cap % BIG_CUP === 0 && (t.first === 'small' || t.first === 'big') && t.answer === (t.first === 'small' ? 'fewer' : 'more');
    case 'mixed': {
      if (!isVessel(t.left) || !isVessel(t.right) || (t.bigSide !== 'left' && t.bigSide !== 'right')) return false;
      const big = t.bigSide === 'left' ? t.left : t.right;
      const small = t.bigSide === 'left' ? t.right : t.left;
      return big.cap % BIG_CUP === 0 && big.cap / BIG_CUP <= MAX_CUPS && small.cap <= MAX_CUPS && t.answer === sideOf(t.left.cap, t.right.cap) && isSide(t.answer);
    }
    case 'read':
      return (t.cup === 1000 || t.cup === 3000) && int(t.ml, 50, t.cup) && t.ml % 50 === 0 && (t.cup === 1000 || t.ml % 100 === 0) && isAmountOptions(t.options, readAnswer(t), t.cup);
    case 'litre':
      return isAmountOptions(t.options, ml(1000), 1000);
    case 'convert':
      return isLitreAmount(t.from, 1000) && t.whole === (t.from.small === 0) && isAmountOptions(t.options, ml(toSmall(t.from)));
    case 'add':
      return isLitreAmount(t.a) && isLitreAmount(t.b) && toSmall(t.a) + toSmall(t.b) < (MAX_LITRES + 1) * 1000 && isAmountOptions(t.options, addCompound(t.a, t.b).sum);
    case 'sub': {
      const r = isLitreAmount(t.a) && isLitreAmount(t.b) ? subCompound(t.a, t.b) : null;
      return !!r && toSmall(r.difference) > 0 && isAmountOptions(t.options, r.difference);
    }
  }
}

const readAnswer = (t: ReadTask): Compound => (t.cup === 1000 ? ml(t.ml) : fromSmall(t.ml));

/** The answer as a compound (amount tasks), or null. */
export function answerAmount(t: PourTaskAny): Compound | null {
  switch (t.kind) {
    case 'read':
      return readAnswer(t);
    case 'litre':
      return ml(1000);
    case 'convert':
      return ml(toSmall(t.from));
    case 'add':
      return addCompound(t.a, t.b).sum;
    case 'sub':
      return subCompound(t.a, t.b)!.difference;
    default:
      return null;
  }
}

/** For grown-ups and tests: the answer as the option value the child picks. */
export function answerValue(t: PourTaskAny): string {
  if (t.kind === 'pour' || t.kind === 'cups' || t.kind === 'big-cup' || t.kind === 'mixed') return t.answer;
  if (t.kind === 'count') return String(t.answer);
  return compoundKey(answerAmount(t)!);
}

/* -------------------------------------------------------------- words */

/** 「4 杯」, 「1 公升 300 毫升」: how an option is shown and said. */
export function optionLabel(t: PourTaskAny, value: string): string {
  if (t.kind === 'pour' || t.kind === 'cups' || t.kind === 'mixed') return sideWord(value as Side);
  if (t.kind === 'big-cup') return changeWord(value as Change);
  if (t.kind === 'count') return `${value} 杯`;
  const c = parseCompoundKey(value);
  return c ? amountText(c) : value;
}

const cupName = (size: 'small' | 'big') => (size === 'small' ? '小杯子' : '大杯子');
const otherCup = (size: 'small' | 'big') => (size === 'small' ? 'big' : 'small');
/** The cup the second measuring uses (big-cup task). */
export const secondCup = (t: BigCupTask) => otherCup(t.first);
/** Cups of `size` that fill a vessel. */
export const cupsOf = (v: Vessel, size: 'small' | 'big') => (size === 'small' ? v.cap : v.cap / BIG_CUP);

export function askText(t: PourTaskAny): string {
  switch (t.kind) {
    case 'pour':
    case 'cups':
    case 'mixed':
      return t.kind === 'pour' && t.ask === 'less' ? '哪一個裝得比較少？' : '哪一個裝得比較多？';
    case 'count':
      return `${SHAPE_NAME[t.vessel.shape]}可以裝幾杯水？`;
    case 'big-cup':
      return `改用${cupName(secondCup(t))}量，杯數會怎樣？`;
    case 'read':
      return t.cup === 1000 ? '量杯裡有多少毫升的水？' : '量杯裡有多少水？';
    case 'litre':
      return '1 公升是幾毫升？';
    case 'convert':
      return `${amountText(t.from)}是幾毫升？`;
    case 'add':
      return `${amountText(t.a)}和 ${amountText(t.b)}倒在一起，一共是多少？`;
    case 'sub':
      return `${amountText(t.a)}倒出 ${amountText(t.b)}，還剩多少？`;
  }
}

/** The host's line when a task appears (one short sentence). */
export function lookLine(t: PourTaskAny): string {
  switch (t.kind) {
    case 'pour':
      return `${SHAPE_NAME[t.left.shape]}和${SHAPE_NAME[t.right.shape]}，誰裝得多呢？倒倒看！`;
    case 'count':
      return `我的${SHAPE_NAME[t.vessel.shape]}可以裝幾杯水？一杯一杯倒倒看。`;
    case 'cups':
      return '這兩個，我都用一樣的小杯子量過了。';
    case 'big-cup':
      return `這個${SHAPE_NAME[t.vessel.shape]}，我先用${cupName(t.first)}量過了。`;
    case 'mixed':
      return `${t.bigSide === 'left' ? '左邊' : '右邊'}我用大杯子量，${t.bigSide === 'left' ? '右邊' : '左邊'}用小杯子量。`;
    case 'read':
      return t.cup === 1000 ? '這是 1 公升的量杯，看看上面的線。' : '這是 3 公升的量杯，看看上面的線。';
    case 'litre':
      return '這一瓶水是 1 公升。';
    case 'convert':
      return t.whole ? '每一瓶都是 1 公升的水。' : '這些量杯都是 1 公升的量杯。';
    case 'add':
      return '左邊和右邊的水，要倒在一起。';
    case 'sub':
      return '量杯裡的水，要倒出一些。';
  }
}

/** Where the water is, said by the labelled line under it and the small lines up from it (never the reading itself). */
export function levelWords(cup: 1000 | 3000, level: number): string {
  if (level <= 0) return '量杯是空的';
  if (level >= cup) return cup === 1000 ? '水裝到最上面那條線' : '水裝到 3 公升那條線';
  const { below, ticks } = lineBelow(cup, level);
  const from = below === 0 ? '杯底' : cup === 1000 ? ` ${below} 那條線` : ` ${below / 1000} 公升那條線`;
  return `水面在${from}再往上 ${ticks} 小格`;
}

/**
 * What the picture of a task shows; `poured`: the task's button was used (or
 * a count of cups); `tags`: the amount is written under each cup (rung 3:
 * always for adding and subtracting, from hint 3 for writing in 毫升).
 * Never the answer.
 */
export interface BoardView {
  poured: number;
  tags?: boolean;
}
export function boardLabel(t: PourTaskAny, view: BoardView): string {
  const name = (v: Vessel) => SHAPE_NAME[v.shape];
  switch (t.kind) {
    case 'pour': {
      if (!view.poured) return `左邊是裝滿水的${name(t.left)}，右邊是空的${name(t.right)}。`;
      return `${name(t.left)}的水倒進${name(t.right)}了：${pourResultWords(t)}`;
    }
    case 'count':
      return view.poured === 0 ? `空的${name(t.vessel)}，和一個小杯子。` : view.poured >= t.vessel.cap ? `${name(t.vessel)}滿了。` : `${name(t.vessel)}裡有水，還沒有滿。`;
    case 'cups':
      return `左邊是${name(t.left)}，下面有 ${t.left.cap} 個小杯子；右邊是${name(t.right)}，下面有 ${t.right.cap} 個小杯子。`;
    case 'big-cup': {
      const n = cupsOf(t.vessel, t.first);
      const second = secondCup(t);
      const now = view.poured === 0 ? '還是空的' : view.poured >= cupsOf(t.vessel, second) ? '滿了' : '裡有水，還沒有滿';
      return `左邊的${name(t.vessel)}用${cupName(t.first)}量，下面有 ${n} 個${cupName(t.first)}；右邊是一樣的${name(t.vessel)}，用${cupName(second)}倒，${now}。`;
    }
    case 'mixed': {
      const big = t.bigSide === 'left' ? t.left : t.right;
      const side = (v: Vessel, isBig: boolean) => `${name(v)}，下面有 ${isBig ? `${v.cap / BIG_CUP} 個大杯子` : `${v.cap} 個小杯子`}`;
      const again = view.poured ? `${t.bigSide === 'left' ? '左邊' : '右邊'}也用小杯子量了，有 ${big.cap} 個小杯子。` : '';
      return `左邊是${side(t.left, t.bigSide === 'left')}；右邊是${side(t.right, t.bigSide === 'right')}。${again}`;
    }
    case 'read':
      return `${t.cup === 1000 ? '1' : '3'} 公升的量杯，${levelWords(t.cup, t.ml)}。`;
    case 'litre':
      return view.poured ? `瓶子空了。1 公升的量杯，${levelWords(1000, 1000)}。` : '一瓶 1 公升的水，和一個空的 1 公升量杯。';
    case 'convert':
      if (t.whole) return `${t.from.big} 瓶 1 公升的水${view.tags ? '，每一瓶下面寫著 1000 毫升' : ''}。`;
      return `${amountText(t.from)}的水：${view.tags ? cupList(cupsFor(t.from)) : cupsWords(cupsFor(t.from))}。`;
    case 'add':
    case 'sub': {
      if (!view.poured) return t.kind === 'add' ? `左邊有 ${amountText(t.a)}的水，右邊有 ${amountText(t.b)}的水。` : `量杯裡有 ${amountText(t.a)}的水。`;
      return `${t.kind === 'add' ? '倒在一起了' : `倒出 ${amountText(t.b)}了`}。量杯裡${t.kind === 'add' ? '' : '剩下'}：${cupList(resultCups(t))}。`;
    }
  }
}

/** 「罐子沒有裝滿。」 after pouring the left into the right. */
export function pourResultWords(t: PourTask): string {
  const right = SHAPE_NAME[t.right.shape];
  return t.left.cap > t.right.cap ? `${right}滿出來了。` : t.left.cap === t.right.cap ? `${right}剛好裝滿。` : `${right}沒有裝滿。`;
}

/** 1 公升 cups holding an amount: full ones, then the rest (always at least one cup). */
export function cupsFor(c: Compound): number[] {
  const n = toSmall(c);
  const full = Math.floor(n / 1000);
  const rest = n % 1000;
  return [...Array.from({ length: full }, () => 1000), ...(rest > 0 || full === 0 ? [rest] : [])];
}
/** 「2 個裝滿的量杯，和一個量杯：水面在 100 那條線再往上 2 小格」 (the reading is left to the child). */
export function cupsWords(cups: number[]): string {
  const full = cups.filter((c) => c >= 1000).length;
  const parts = cups.filter((c) => c > 0 && c < 1000);
  const empty = cups.filter((c) => c <= 0).length;
  const out: string[] = [];
  if (full) out.push(`${full} 個裝滿的 1 公升量杯`);
  for (const p of parts) out.push(`一個量杯${levelWords(1000, p).replace(/^水面/, '，水面')}`);
  if (empty && !full && !parts.length) out.push('空的量杯');
  return out.join('；');
}

/** 「1000 毫升、1000 毫升、200 毫升，還有 1 個空的量杯」: what the tags under the cups say. */
export function cupList(cups: number[]): string {
  const full = cups.filter((c) => c > 0).map((c) => `${c} 毫升`);
  const empty = cups.filter((c) => c <= 0).length;
  return [full.join('、'), empty ? `${full.length ? '還有 ' : ''}${empty} 個空的量杯` : ''].filter(Boolean).join('，');
}

/**
 * The cups of an add or subtract task, before and after the button
 * (倒在一起 / 倒出): `left` the cups the child reads at the end, `right` the
 * other side (add: the cups poured in; sub: what was poured out).
 * Adding pours the right's last cup into the left's last cup until that one is
 * full; the rest stays in the right's cup (so 700 + 500 leaves a full cup and
 * 200). Subtracting pours from the last cup, and when it is not enough, the
 * rest from a full cup (2 公升 200 毫升 − 500 毫升: the 200 cup is emptied and a
 * full cup goes down to 700).
 */
export function workCups(t: AddTask | SubTask, poured: boolean): { left: number[]; right: number[] } {
  const a = cupsFor(t.a);
  const b = cupsFor(t.b);
  if (t.kind === 'add') {
    if (!poured) return { left: a, right: b };
    const left = [...a];
    const right = [...b];
    const li = left.length - 1;
    const ri = right.length - 1;
    const moved = Math.min(1000 - left[li], right[ri]);
    left[li] += moved;
    right[ri] -= moved;
    return { left, right };
  }
  if (!poured) return { left: a, right: [] };
  const left = [...a];
  // whole 公升 first: full cups poured out completely
  let wholes = t.b.big;
  for (let i = left.length - 1; i >= 0 && wholes > 0; i--)
    if (left[i] === 1000) {
      left[i] = 0;
      wholes--;
    }
  let need = t.b.small;
  // the partial cup first, then a full cup
  const order = [...left.keys()].sort((x, y) => (left[x] === 1000 ? 1 : 0) - (left[y] === 1000 ? 1 : 0) || y - x);
  for (const i of order) {
    if (need <= 0) break;
    const take = Math.min(left[i], need);
    left[i] -= take;
    need -= take;
  }
  return { left, right: cupsFor(t.b) };
}

/** The cups the child reads after the button: add, every cup; subtract, the cups left. */
export function resultCups(t: AddTask | SubTask): number[] {
  const { left, right } = workCups(t, true);
  return t.kind === 'add' ? [...left, ...right] : left;
}

/** The amount in some cups. */
export const cupsAmount = (cups: number[]) => fromSmall(cups.reduce((s, c) => s + c, 0));

/* ------------------------------------------------------------ hints */

/** Five hints (CLAUDE.md §7): 1 observe · 2 strategy · 3 picture · 4 part · 5 the whole. 1–4 never name the answer. */
export function pourHints(t: PourTaskAny): string[] {
  switch (t.kind) {
    case 'pour': {
      const L = SHAPE_NAME[t.left.shape];
      const R = SHAPE_NAME[t.right.shape];
      return [
        `看一看${L}和${R}：哪一個高？哪一個胖？`,
        '高的不一定裝得多。把裝滿的水倒進另一個，看會不會滿出來。',
        `看${R}上的虛線：那是裝滿的地方。水倒進去，會超過虛線嗎？`,
        `我幫你把${L}的水倒進${R}了。看看${R}，水到哪裡？`,
        `${L}的水倒進${R}，${pourResultWords(t)}${t.answer === 'same' ? '兩個裝得一樣多。' : `${sideWord(t.answer)}的${SHAPE_NAME[(t.answer === 'left' ? t.left : t.right).shape]}裝得比較${t.ask === 'more' ? '多' : '少'}。`}`,
      ];
    }
    case 'count': {
      const V = SHAPE_NAME[t.vessel.shape];
      return [
        `${V}現在是空的。按「倒一杯」，倒一杯，數一杯。`,
        '一杯一杯倒，倒到滿為止；每倒一杯，下面就多一個小杯子。',
        '倒進去的小杯子，下面會五個五個排好，可以五個五個數。',
        '我先倒了兩杯：一杯、兩杯。接著倒下去，倒到滿。',
        `${V}可以裝 ${t.answer} 杯水。`,
      ];
    }
    case 'cups':
      return [
        '兩個都用一樣的小杯子量過了。看看下面，各有幾杯？',
        '用一樣的杯子量，杯數多的，裝得比較多。',
        '看：兩排小杯子都從左邊排起，一個對一個。',
        '左邊一杯一杯數，右邊也一杯一杯數……',
        t.answer === 'same' ? `左邊 ${t.left.cap} 杯，右邊也是 ${t.right.cap} 杯：兩個裝得一樣多。` : `左邊 ${t.left.cap} 杯，右邊 ${t.right.cap} 杯：${sideWord(t.answer)}裝得比較多。`,
      ];
    case 'big-cup': {
      const V = SHAPE_NAME[t.vessel.shape];
      const second = secondCup(t);
      const nFirst = cupsOf(t.vessel, t.first);
      const nSecond = cupsOf(t.vessel, second);
      return [
        `先看左邊：用${cupName(t.first)}量，倒了幾杯？`,
        `按「用${cupName(second)}倒一杯」，倒到滿，再比一比杯數。`,
        '看：一個大杯子的水，剛好倒滿兩個小杯子。',
        `我幫你倒了一杯${cupName(second)}。接著倒下去，倒到滿。`,
        second === 'big' ? `杯子大，杯數就少：${V}是 ${nFirst} 小杯，只要 ${nSecond} 大杯。` : `杯子小，杯數就多：${V}是 ${nFirst} 大杯，要 ${nSecond} 小杯。`,
      ];
    }
    case 'mixed': {
      const bigWord = t.bigSide === 'left' ? '左邊' : '右邊';
      const smallWord = t.bigSide === 'left' ? '右邊' : '左邊';
      const big = t.bigSide === 'left' ? t.left : t.right;
      const small = t.bigSide === 'left' ? t.right : t.left;
      return [
        `看一看：${bigWord}用的是大杯子，${smallWord}用的是小杯子。`,
        '杯子不一樣大，杯數不能直接比。都用一樣的杯子量，才能比。',
        '看：一個大杯子的水，剛好倒滿兩個小杯子。',
        `我幫你把${bigWord}也用小杯子量了。看看下面，兩邊的小杯子各有幾杯？`,
        big.cap === small.cap
          ? `${bigWord}也用小杯子量，是 ${big.cap} 杯，和${smallWord}一樣：兩個裝得一樣多。`
          : `${bigWord}也用小杯子量，是 ${big.cap} 杯，${small.cap} 杯比較少：${sideWord(t.answer)}裝得比較多。`,
      ];
    }
    case 'read': {
      const { below, tick } = lineBelow(t.cup, t.ml);
      if (t.cup === 1000)
        return [
          '先看量杯旁邊的數字。水面在哪裡？',
          '先找水面下面最近、有數字的那條線，再往上數小格。',
          '按「放大看」，看清楚一點。虛線是水面下面最近、有數字的線。',
          below === 0 ? `虛線是杯底。一小格是 ${tick} 毫升，從杯底往上數……` : `虛線是 ${below}。一小格是 ${tick} 毫升，從 ${below} 往上數……`,
          `水面在 ${t.ml} 那條線：量杯裡有 ${t.ml} 毫升。`,
        ];
      return [
        '先看量杯旁邊的數字：這個量杯的數字，是幾公升。',
        '1 公升到 2 公升中間，分成 10 小格，一小格是多少毫升？先看水面在幾公升上面，再往上數小格。',
        '按「放大看」，看清楚一點。虛線是水面下面最近的那個公升。',
        `虛線是 ${below / 1000} 公升。一小格是 100 毫升，從虛線一小格一小格往上數……`,
        `水面在 ${below / 1000} 公升再往上 ${(t.ml - below) / 100} 小格：是 ${amountText(fromSmall(t.ml))}。`,
      ];
    }
    case 'litre':
      return [
        '這一瓶水是 1 公升。倒進量杯，看看水面到哪裡。',
        '按「把瓶子倒進量杯」，再看量杯旁邊的數字。',
        '看：虛線是 900。水面比虛線還高嗎？',
        '我幫你倒好了。量杯旁邊的數字，一百一百往上數：100、200、300……',
        '1 公升的水倒進量杯，剛好到最上面 1000 那條線：1 公升是 1000 毫升。',
      ];
    case 'convert': {
      const { big: l, small: m } = t.from;
      if (t.whole)
        return [
          '數一數：有幾瓶 1 公升的水？',
          '1 公升是 1000 毫升。',
          '看：每一瓶下面都寫了 1000 毫升。',
          `${l} 公升，就是 ${l} 個 1000 毫升……`,
          `${l} 公升是 ${l * 1000} 毫升。`,
        ];
      return [
        '看一看：有幾個裝滿的量杯？還有一杯，是多少毫升？',
        '一個裝滿的 1 公升量杯，是 1000 毫升。',
        '看：每個量杯下面，都寫了它有多少毫升。',
        `${l} 公升是${l === 1 ? ' 1000 毫升' : ` ${l} 個 1000 毫升`}，再加上 ${m} 毫升……`,
        `${amountText(t.from)}是 ${toSmall(t.from)} 毫升。`,
      ];
    }
    case 'add': {
      const { sum, smallSum, regrouped } = addCompound(t.a, t.b);
      return [
        '看直式：公升對公升，毫升對毫升。',
        '先把毫升加起來，再把公升加起來；毫升滿 1000，就換成 1 公升。',
        `看虛線框：毫升這一欄，${t.a.small} ＋ ${t.b.small}，滿 1000 了嗎？`,
        '我幫你倒在一起了。看看量杯：裝滿的有幾杯？沒裝滿的有多少？',
        regrouped
          ? `${t.a.small} 毫升 ＋ ${t.b.small} 毫升 ＝ ${smallSum} 毫升，是 1 公升 ${smallSum - 1000} 毫升；再加上 ${t.a.big + t.b.big} 公升，一共是 ${amountText(sum)}。`
          : `${t.a.small} 毫升 ＋ ${t.b.small} 毫升 ＝ ${smallSum} 毫升；公升是 ${t.a.big + t.b.big} 公升；一共是 ${amountText(sum)}。`,
      ];
    }
    case 'sub': {
      const r = subCompound(t.a, t.b)!;
      return [
        '看直式：公升對公升，毫升對毫升。',
        '先減毫升；毫升不夠減，就拆開 1 公升，變成 1000 毫升。',
        `看虛線框：毫升這一欄，${t.a.small} 減 ${t.b.small}，夠不夠減？`,
        '我幫你倒出來了。看看量杯：裝滿的有幾杯？沒裝滿的有多少？',
        r.regrouped
          ? `${t.a.small} 毫升不夠減 ${t.b.small} 毫升，拆開 1 公升：${1000 + t.a.small} － ${t.b.small} ＝ ${1000 + t.a.small - t.b.small} 毫升，剩下 ${amountText(r.difference)}。`
          : `${t.a.small} 毫升 － ${t.b.small} 毫升 ＝ ${t.a.small - t.b.small} 毫升；剩下 ${amountText(r.difference)}。`,
      ];
    }
  }
}

/* ------------------------------------------------------------ after 確定 */

/**
 * After a confirmed answer that does not match: what the chosen thing is,
 * or what the stage now shows; never the answer, never a guess at why.
 */
export function retryLine(t: PourTaskAny, chosen: string): string {
  switch (t.kind) {
    case 'pour':
      return `你選了「${sideWord(chosen as Side)}」。${SHAPE_NAME[t.left.shape]}的水倒進${SHAPE_NAME[t.right.shape]}，${pourResultWords(t)}`;
    case 'count': {
      const c = Number(chosen);
      return c < t.answer ? `你選了 ${c} 杯。倒了 ${c} 杯，${SHAPE_NAME[t.vessel.shape]}還沒有滿。` : `你選了 ${c} 杯。還沒倒到 ${c} 杯，${SHAPE_NAME[t.vessel.shape]}就滿了。`;
    }
    case 'cups':
      return `你選了「${sideWord(chosen as Side)}」。兩邊都用一樣的小杯子量，數一數下面各有幾杯。`;
    case 'big-cup':
      return `你選了「${changeWord(chosen as Change)}」。用${cupName(secondCup(t))}倒到滿了，數一數用了幾杯，和左邊比一比。`;
    case 'mixed':
      return `你選了「${sideWord(chosen as Side)}」。${t.bigSide === 'left' ? '左邊' : '右邊'}也用小杯子量了：兩邊的小杯子，各有幾杯？`;
    default: {
      const c = parseCompoundKey(chosen);
      if (!c) return '再看一看量杯。';
      const what = amountText(c);
      // a slip written with 公升 and 1000 毫升 or more (2 公升 1200 毫升) says so; an amount in 毫升
      // only (a slip or a near amount: 1200 毫升) is just named, like every other option
      const extra = c.big > 0 && !isCanonical(c) ? `${c.small} 毫升比 1 公升多。` : toSmall(c) < 20 ? `${what}只有一點點。` : '';
      return `你選了 ${what}。${extra}「你選的」量杯裡就是 ${what}，和題目的水比一比。`;
    }
  }
}

/** Said (and shown) after the answer is found: the math, not praise. */
export function foundLine(t: PourTaskAny): string {
  return pourHints(t)[4];
}

/** The equation under the found line (written with units; shown through <Zh>), or null. */
export function foundEquation(t: PourTaskAny): string | null {
  switch (t.kind) {
    case 'litre':
      return '1 公升 ＝ 1000 毫升';
    case 'convert':
      return `${amountText(t.from)} ＝ ${toSmall(t.from)} 毫升`;
    case 'add':
      return `${amountText(t.a)} ＋ ${amountText(t.b)} ＝ ${amountText(addCompound(t.a, t.b).sum)}`;
    case 'sub':
      return `${amountText(t.a)} － ${amountText(t.b)} ＝ ${amountText(subCompound(t.a, t.b)!.difference)}`;
    default:
      return null;
  }
}

/** The finding at the end of a piece on `level` (a math idea, not praise; the shell frames it). */
export function findingLine(level: number): string {
  switch (clampPourLevel(level)) {
    case 0:
      return '高的瓶子不一定裝得多；倒倒看，就知道哪一個裝得多。';
    case 1:
      return '用一樣的杯子量，杯數才能比；杯子大，杯數就少。';
    case 2:
      return '1 公升就是 1000 毫升；看量杯，先看一小格是多少。';
    default:
      return '1 公升是 1000 毫升；毫升滿 1000，就換成 1 公升。';
  }
}

/* ------------------------------------------------- answer-leak self-check */

/**
 * Ways an amount can be written or said, as patterns: the total in 毫升 (not
 * as the 毫升 part of a bigger amount: 「900 毫升」 is not named by 「1 公升 900 毫升」),
 * and 公升 with 毫升.
 */
function amountPatterns(c: Compound): RegExp[] {
  const n = toSmall(c);
  const zh = numberToChinese(n);
  const out = [new RegExp(`(?<!公升 ?)(?<![\\d:])${n}(?![\\d:])`), new RegExp(`(?<!公升)(?:${zh}|${zh.replace(/^二(?=[百千])/, '兩')})毫升`)];
  if (c.big > 0) {
    out.push(new RegExp(c.small ? `(?<!\\d)${c.big} ?公升 ?${c.small} ?毫升` : `(?<!\\d)${c.big} ?公升(?! ?\\d)`));
    out.push(new RegExp(`(?<![一二三四五六七八九十])${numberToChinese(c.big)}公升${c.small ? `${numberToChinese(c.small)}毫升` : '(?![一二三四五六七八九十百])'}`));
  }
  return out;
}

/** Some text names the answer of `t`. */
export function namesAnswer(parts: readonly string[], t: PourTaskAny): boolean {
  const text = parts.map((p) => p.replace(/\s+/g, ' '));
  switch (t.kind) {
    case 'pour':
    case 'cups':
    case 'mixed':
      return text.some((p) => /(左邊|右邊)(的\S{1,3})?裝得比較(多|少)|裝得一樣多/.test(p));
    case 'big-cup':
      return text.some((p) => /杯數就(少|多)|杯數(比較)?(少|多)/.test(p));
    case 'count': {
      const n = t.answer;
      return text.some((p) => new RegExp(`(?<!\\d)${n}\\s*杯`).test(p) || new RegExp(`(?<![一二三四五六七八九十兩])${numberToChinese(n)}杯`).test(p.replace(/一杯一杯|一杯，數一杯|倒一杯/g, ' ')));
    }
    default: {
      const patterns = amountPatterns(answerAmount(t)!);
      return text.some((p) => patterns.some((r) => r.test(p)));
    }
  }
}
