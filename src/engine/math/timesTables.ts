// Pure logic for 乘法花圃 (times-tables): the multiplication facts 1–10 × 1–10
// learned from equal rows, from facts the child already knows, and from the
// patterns of the 乘法表 — never from speed.
//
// 108 課綱 (S1; full text in docs/CURRICULUM_MAP.md):
//   N-2-7  「十十乘法：乘除直式計算的基礎，以熟練為目標。」(n-I-4)
//   R-2-3  「兩數相乘的順序不影響其積：乘法交換律。」(r-I-2) — the mirror tasks of rung 2
// 熟練 here means sure and able to work a fact out again, not fast: no timers,
// no counting of right answers, no streaks, nothing that shows what is left.
//
// TEXTBOOK ORDER (owner confirmed 2026-12-24, as in 一雙一雙): every equation is
// 每份的數量 × 份數. a × b is b rows of a flowers, read 「b 個 a」. The picture
// always has b rows (份) of a flowers (每份). No 併式 (N-2-8 「不含併式」): a
// derived fact is told as separate equations (5 × 4 = 20；20 + 4 = 24), never
// 5 × 4 + 4.
//
// Rungs (TIMES_LEVELS), each a short piece of TIMES_PIECE tasks:
//   0  2、5、10 的乘法   a × b with a in 2, 5, 10: b rows of a flowers, count by
//                       the row (5、10、15). Options: a + b, one row fewer,
//                       the product, one row more (4, small → large)
//   1  用會的算不會的    a × b with a in 3, 4, 6, 7, 8, 9, from a 2, 5 or 10
//                       fact shown in the question: 6 = 5 + 1 (more1), 7 = 5 + 2
//                       (more2), 9 = 10 − 1 (less1), 8 = 10 − 2 (less2),
//                       4 = 2 + 2 (double), 3 = 2 + 1 (more1). The child
//                       picks the product; hint 3 boxes the known part
//   2  乘法表的規律      one column of the 乘法表 (a × 1 … a × 10, a cell '?'):
//                       往下一格多一個 a (step), 5 的乘法個位是 5 或 0 (five),
//                       9 的乘法十位多 1、個位少 1 (nine); or two columns side
//                       by side, b × a shown and a × b asked (mirror)
//   3  自己選一排練習    the child picks a row (2–10) or 混在一起; four facts of
//                       it, mixed, with the strategy hints of rungs 0 and 1
//
// Hints 1–4, the pictures' names and the retry lines never name the product;
// only hint 5 and the lines said after a right answer do. Numbers are digits
// with spaces: the speech manager reads them (6 × 4 = 24 → 六乘以四等於二十四,
// 2 排 → 兩排, 20 + 4 → 二十加四).

/* ------------------------------------------------------------------ types */

/** Rung 0: a in 2, 5, 10; b rows of a flowers. */
export interface SkipTask {
  kind: 'skip';
  a: number;
  b: number;
  options: number[];
}
/** Rung 1: a × b from the known base × b. */
export interface DeriveTask {
  kind: 'derive';
  a: number;
  b: number;
  options: number[];
}
/** Rung 2: one column of the table (a × 1 … a × 10), a × b is '?'. */
export interface ColumnTask {
  kind: 'step' | 'five' | 'nine';
  a: number;
  b: number;
  options: number[];
}
/** Rung 2: two columns (a and b); b × a is shown, a × b is '?'. */
export interface MirrorTask {
  kind: 'mirror';
  a: number;
  b: number;
  options: number[];
}
/** Rung 3: a fact of the chosen row (or of all rows), no picture until hint 3. */
export interface PracticeTask {
  kind: 'practice';
  a: number;
  b: number;
  options: number[];
}

export type TimesTask = SkipTask | DeriveTask | ColumnTask | MirrorTask | PracticeTask;
export type TimesKind = TimesTask['kind'];
export const TIMES_KINDS: TimesKind[] = ['skip', 'derive', 'step', 'five', 'nine', 'mirror', 'practice'];

/** What the child practises on rung 3: one row (2–10) or all of them mixed. */
export type PracticeRow = number | 'mix';
/** The rows to choose from on rung 3, small → large. */
export const PRACTICE_ROWS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

/** How a fact is worked out from 2, 5 and 10 (rungs 1 and 3). */
export type Strategy = 'skip' | 'more1' | 'more2' | 'less1' | 'less2' | 'double';

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const TIMES_LEVELS = [
  '2、5、10 的乘法（一排一排數：5 × 3 是 5、10、15）',
  '用會的算不會的（5 × 4 = 20，每排多 1 朵，6 × 4 是 20 + 4）',
  '乘法表的規律（往下一格多一個 6；3 × 4 和 4 × 3 一樣多）',
  '自己選一排練習（2～10 的乘法，或混在一起；不計時）',
];
/** Tasks in one short piece. */
export const TIMES_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const TIMES_SKILLS: string[][] = [['I9'], ['I10'], ['I11'], ['I12']];

export const clampTimesLevel = (level: number) => Math.max(0, Math.min(TIMES_LEVELS.length - 1, Math.round(level) || 0));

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
const pick = <T>(rand: Rand, list: T[]): T => list[Math.floor(rand() * list.length)] ?? list[0];
const between = (rand: Rand, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
/** The list in a seeded order. */
function shuffled<T>(seed: number, list: T[]): T[] {
  const rand = seededRandom(seed);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* ---------------------------------------------------------------- words */

/** 3 × 4 (no result) */
export const times = (a: number, b: number) => `${a} × ${b}`;
/** 3 × 4 = 12 */
export const fact = (a: number, b: number) => `${a} × ${b} = ${a * b}`;
/** 5、10、15 */
export const runningTotals = (a: number, b: number) => Array.from({ length: b }, (_, i) => a * (i + 1));
const listed = (a: number, b: number) => runningTotals(a, b).join('、');

/** 兩個兩個數 · 五個五個數 · 十個十個數 (hanzi, so 數 the verb gets its reading by phrase) */
const SKIP_WORD: Record<number, string> = { 2: '兩個兩個數', 5: '五個五個數', 10: '十個十個數' };
export const skipWord = (a: number) => SKIP_WORD[a] ?? `${a} 個 ${a} 個數`;

/** b 排花，每排 a 朵 */
export const bedWords = (a: number, b: number) => `${b} 排花，每排 ${a} 朵`;

/* ------------------------------------------------------------ strategies */

/** How a × b is worked out: 2, 5, 10 by counting; the others from them. */
export function strategyOf(a: number): Strategy {
  if (a === 2 || a === 5 || a === 10) return 'skip';
  if (a === 3 || a === 6) return 'more1';
  if (a === 7) return 'more2';
  if (a === 9) return 'less1';
  if (a === 8) return 'less2';
  return 'double';
}
/** The known per-row number the strategy starts from: 6 and 7 from 5, 8 and 9 from 10, 3 and 4 from 2. */
export function baseOf(a: number): number {
  switch (strategyOf(a)) {
    case 'skip':
      return a;
    case 'more1':
      return a - 1;
    case 'more2':
      return 5;
    case 'less1':
    case 'less2':
      return 10;
    case 'double':
      return 2;
  }
}

/* ------------------------------------------------------------ the options */

const ascending = (list: number[]) => [...new Set(list)].sort((x, y) => x - y);

/** Rung 0: a + b, one row fewer, the product, one row more (two more if two of them meet). */
export function skipOptions(a: number, b: number): number[] {
  let out = ascending([a + b, a * (b - 1), a * b, a * (b + 1)].filter((v) => v > 0));
  if (out.length < 4) out = ascending([...out, a * (b + 2)]);
  return out;
}

/**
 * Rung 1: the product, the known part changed only once (20 + 1 instead of
 * one more in every row), and one more or fewer in every row.
 */
export function deriveOptions(a: number, b: number): number[] {
  const p = a * b;
  const B = baseOf(a) * b;
  switch (strategyOf(a)) {
    case 'more1':
      return ascending([B + 1, p, p + b]);
    case 'more2':
      return ascending([B + 2, p, p + b]);
    case 'less1':
      return ascending([p - b, p, B - 1]);
    case 'less2':
      return ascending([p - b, p, B - 2]);
    case 'double':
      return ascending([B, p - b, p]);
    default:
      return ascending([a + b, p, a * (b + 1)]);
  }
}

/** Rung 2: a column (one off, or for 9: the tens or the ones did not change) or the mirror (a + b, one more a). */
export function patternOptions(kind: ColumnTask['kind'] | 'mirror', a: number, b: number): number[] {
  const p = a * b;
  if (kind === 'nine') return ascending([p - 10, p, p + 1]);
  if (kind === 'mirror') return ascending([a + b, p, a * (b + 1)]);
  return ascending([p - 1, p, p + 1]);
}

/** Rung 3: the product and two of: a + b, one row off, one per row off (seeded, distinct). */
export function practiceOptions(a: number, b: number, seed: number): number[] {
  const p = a * b;
  const near = [...new Set([a + b, a * (b - 1), a * (b + 1), (a - 1) * b, (a + 1) * b])].filter((v) => v > 0 && v !== p);
  const two = shuffled(seed, near).slice(0, 2);
  return ascending([p, ...two]);
}

/* ------------------------------------------------------------ the tasks */

/** A short key: two tasks with the same key look the same to the child. */
export const taskKey = (t: TimesTask) => `${t.kind}:${t.a}x${t.b}`;

/** Rung 0 rows (a) by slot: 2, 5, 10, then any of them. */
const SKIP_ROWS = [[2], [5], [10], [2, 5, 10]];
/** Rung 1 rows by slot: 6 (5 + 1), 9 (10 − 1), 4 (2 + 2), then 3, 6, 7, 8 or 9. */
const DERIVE_ROWS = [[6], [9], [4], [3, 6, 7, 8, 9]];
/** Rung 2 kinds by slot. */
const PATTERN_KINDS: Array<ColumnTask['kind'] | 'mirror'> = ['step', 'five', 'nine', 'mirror'];

function makeTask(rung: number, rand: Rand, slot: number): TimesTask {
  if (rung === 0) {
    const a = pick(rand, SKIP_ROWS[slot]);
    const b = between(rand, slot === 3 ? 4 : 3, 9);
    return { kind: 'skip', a, b, options: skipOptions(a, b) };
  }
  if (rung === 1) {
    const a = pick(rand, DERIVE_ROWS[slot]);
    const b = between(rand, 3, 9);
    return { kind: 'derive', a, b, options: deriveOptions(a, b) };
  }
  const kind = PATTERN_KINDS[slot];
  if (kind === 'mirror') {
    let a = between(rand, 2, 9);
    let b = between(rand, 2, 9);
    for (let k = 0; a === b && k < 12; k++) b = between(rand, 2, 9);
    if (a === b) [a, b] = [3, 4];
    return { kind, a, b, options: patternOptions(kind, a, b) };
  }
  const a = kind === 'five' ? 5 : kind === 'nine' ? 9 : pick(rand, [3, 4, 6, 7, 8]);
  const b = between(rand, 3, kind === 'step' ? 8 : 9);
  return { kind, a, b, options: patternOptions(kind, a, b) };
}

/** The task for one slot (0 … TIMES_PIECE − 1) of a piece on rungs 0–2; never the same as `prev`. */
export function timesTask(level: number, seed: number, slot: number, prev?: TimesTask | null): TimesTask {
  const rung = Math.min(2, clampTimesLevel(level));
  const i = Math.max(0, Math.min(TIMES_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed * 7 + i);
  let t = makeTask(rung, rand, i);
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = makeTask(rung, rand, i);
  return t;
}

/** The facts (a, b) of rung 3, slot by slot: one row with b = 2 … 9 in a seeded order, or every row mixed. */
export function practiceFact(row: PracticeRow, seed: number, slot: number): [number, number] {
  const i = Math.max(0, Math.floor(slot) || 0);
  const bs = shuffled(seed * 13 + 5, [2, 3, 4, 5, 6, 7, 8, 9]);
  if (row === 'mix') {
    const as = shuffled(seed * 17 + 3, PRACTICE_ROWS);
    return [as[i % as.length], bs[i % bs.length]];
  }
  return [row, bs[i % bs.length]];
}

/** The task for one slot of rung 3 (the row the child chose); never the same as `prev`. */
export function practiceTask(row: PracticeRow, seed: number, slot: number, prev?: TimesTask | null): PracticeTask {
  let [a, b] = practiceFact(row, seed, slot);
  if (prev && prev.a === a && prev.b === b) [a, b] = practiceFact(row, seed, slot + TIMES_PIECE);
  return { kind: 'practice', a, b, options: practiceOptions(a, b, seed * 31 + slot) };
}

/** Which rung a kind of task belongs on. */
const RUNG_OF: Record<TimesKind, number> = { skip: 0, derive: 1, step: 2, five: 2, nine: 2, mirror: 2, practice: 3 };
/** Whether a task belongs on a rung (a saved state of another rung starts over). */
export const fitsRung = (t: TimesTask, level: number) => RUNG_OF[t.kind] === clampTimesLevel(level);

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const sortedOptions = (o: unknown, n: number[]): o is number[] =>
  Array.isArray(o) && n.includes(o.length) && o.every((k) => int(k, 1, 120)) && o.every((k, i) => i === 0 || o[i - 1] < k);

/** A saved task we can show again, or false. */
export function isTimesTask(raw: unknown): raw is TimesTask {
  const t = raw as TimesTask | undefined;
  if (!t || typeof t !== 'object' || !TIMES_KINDS.includes(t.kind)) return false;
  if (!int(t.a, 2, 10) || !int(t.b, 2, 10)) return false;
  const ok = (n: number[]) => sortedOptions(t.options, n) && t.options.includes(t.a * t.b);
  switch (t.kind) {
    case 'skip':
      return [2, 5, 10].includes(t.a) && ok([4]);
    case 'derive':
      return strategyOf(t.a) !== 'skip' && ok([3]);
    case 'step':
    case 'mirror':
    case 'practice':
      return (t.kind !== 'mirror' || t.a !== t.b) && ok([3]);
    case 'five':
      return t.a === 5 && ok([3]);
    case 'nine':
      return t.a === 9 && int(t.b, 3, 9) && ok([3]);
  }
}

/** For grown-ups and tests: the answer as the option value the child picks. */
export const answerValue = (t: TimesTask) => String(t.a * t.b);

/** The answer options as the child sees them (numbers, small → large). */
export const timesOptions = (t: TimesTask) => t.options.map((n) => ({ value: String(n), label: String(n), numeric: true }));

/* ----------------------------------------------------------- the words */

/** The question. Rung 1 gives the fact to start from. */
export function askText(t: TimesTask): string {
  if (t.kind === 'derive') return `${fact(baseOf(t.a), t.b)}。${times(t.a, t.b)} 是多少？`;
  return `${times(t.a, t.b)} 是多少？`;
}

/** Rung 2: the columns of the table on the stage (small → large, left → right). */
export const columnsOf = (t: TimesTask): number[] => (t.kind === 'mirror' ? [Math.min(t.a, t.b), Math.max(t.a, t.b)] : [t.a]);

/** Said when the task appears. */
export function lookLine(t: TimesTask): string {
  switch (t.kind) {
    case 'skip':
    case 'derive':
      return `${bedWords(t.a, t.b)}。${askText(t)}`;
    case 'mirror': {
      const [lo, hi] = columnsOf(t);
      return `這是 ${lo} 的乘法和 ${hi} 的乘法。${askText(t)}`;
    }
    case 'practice':
      return askText(t);
    default:
      return `這是 ${t.a} 的乘法。${askText(t)}`;
  }
}

/** Said on rung 3 before a row is chosen. */
export const CHOOSE_ASK = '想練習幾的乘法？';
export const CHOOSE_LINE = '想練習幾的乘法？選一個，或是混在一起。';
export const MIX_LABEL = '混在一起';
/** The row's name on the practice stage: 6 的乘法 · 混在一起 */
export const rowName = (row: PracticeRow) => (row === 'mix' ? MIX_LABEL : `${row} 的乘法`);

/**
 * The picture (or table) in words — its name, and what a tap reads: what is
 * there, never the product until the answer is found.
 */
export function pictureLabel(t: TimesTask, solved = false): string {
  const p = t.a * t.b;
  switch (t.kind) {
    case 'skip':
    case 'derive':
    case 'practice':
      return `${bedWords(t.a, t.b)}。${solved ? `一共 ${p} 朵。` : ''}`;
    case 'mirror': {
      const [lo, hi] = columnsOf(t);
      return `乘法表裡 ${lo} 的乘法和 ${hi} 的乘法，從乘 1 到乘 10。${solved ? `${fact(t.a, t.b)}。` : `${times(t.a, t.b)} 是問號。`}`;
    }
    default:
      return `乘法表裡 ${t.a} 的乘法，從 ${times(t.a, 1)} 到 ${times(t.a, 10)}。${solved ? `${fact(t.a, t.b)}。` : `${times(t.a, t.b)} 是問號。`}`;
  }
}

/** What a tap on a cell of the table reads: the fact, or the question for the '?' cell. */
export const cellSpeech = (a: number, k: number, asked: boolean) => (asked ? `${times(a, k)} 是多少？` : fact(a, k));

/* ------------------------------------------------------------ the hints */

/** Rung 0 (picture on the stage from the start). */
function skipHints(a: number, b: number): string[] {
  const p = a * b;
  return [
    `${times(a, b)} 是 ${b} 個 ${a}：看看圖，有 ${b} 排，每排 ${a} 朵。`,
    `每排一樣多，可以${skipWord(a)}，一排一排往上加。`,
    '我在每一排後面寫上數到那裡有幾朵。最後一排的問號，你來數。',
    `數到第 ${b - 1} 排是 ${a * (b - 1)} 朵。最後一排還有 ${a} 朵，再加 ${a}。`,
    `${skipWord(a)}：${listed(a, b)}。${fact(a, b)}，${b} 排花一共 ${p} 朵。`,
  ];
}

/** Rung 1 (picture on the stage; the question gives base × b). */
function deriveHints(a: number, b: number): string[] {
  const p = a * b;
  const base = baseOf(a);
  const B = base * b;
  const first = `看看圖：${b} 排花，每排 ${a} 朵。題目裡的 ${times(base, b)}，是每排 ${base} 朵。`;
  switch (strategyOf(a)) {
    case 'more1':
      return [
        first,
        `每排先看 ${base} 朵，是 ${fact(base, b)}。每排還多 1 朵。`,
        `我把每排前面 ${base} 朵框起來了：框框裡是 ${fact(base, b)}。框框外面，每排還有 1 朵。`,
        `${b} 排，每排多 1 朵，就多 ${b} 朵：${B} + ${b} 是多少？`,
        `每排先算 ${base} 朵：${fact(base, b)}；每排再多 1 朵，${b} 排多 ${b} 朵：${B} + ${b} = ${p}。所以 ${fact(a, b)}。`,
      ];
    case 'more2':
      return [
        first,
        `每排先看 5 朵，是 ${fact(5, b)}。每排還多 2 朵，是 ${times(2, b)}。`,
        `我把每排前面 5 朵框起來，後面 2 朵也框起來了：${fact(5, b)}，${fact(2, b)}。`,
        `${B} 和 ${2 * b} 合起來：${B} + ${2 * b} 是多少？`,
        `${fact(5, b)}，${fact(2, b)}，${B} + ${2 * b} = ${p}。所以 ${fact(a, b)}。`,
      ];
    case 'less1':
      return [
        first,
        `如果每排有 10 朵，是 ${fact(10, b)}。可是每排少 1 朵。`,
        `我在每排後面補上 1 朵虛線的花，框成每排 10 朵：${fact(10, b)}。虛線的花是少了的。`,
        `${b} 排，每排少 1 朵，就少 ${b} 朵：${B} − ${b} 是多少？`,
        `${fact(10, b)}；每排少 1 朵，${b} 排少 ${b} 朵：${B} − ${b} = ${p}。所以 ${fact(a, b)}。`,
      ];
    case 'less2':
      return [
        first,
        `如果每排有 10 朵，是 ${fact(10, b)}。可是每排少 2 朵，是少了 ${times(2, b)}。`,
        `我在每排後面補上 2 朵虛線的花，框成每排 10 朵：${fact(10, b)}。虛線的花是少了的，${fact(2, b)}。`,
        `${b} 排，每排少 2 朵，就少 ${2 * b} 朵：${B} − ${2 * b} 是多少？`,
        `${fact(10, b)}；每排少 2 朵，${b} 排少 ${2 * b} 朵：${B} − ${2 * b} = ${p}。所以 ${fact(a, b)}。`,
      ];
    default:
      return [
        first,
        `每排 4 朵，可以分成 2 朵和 2 朵：${fact(2, b)}，有兩個。`,
        `我把每排分成兩半，框成兩個框框：每個框框都是 ${fact(2, b)}。`,
        `兩個 ${B}：${B} + ${B} 是多少？`,
        `${fact(2, b)}，兩個 ${B} 是 ${B} + ${B} = ${p}。所以 ${fact(a, b)}。`,
      ];
  }
}

/** Rung 2: the patterns of the table. */
function patternHints(t: ColumnTask | MirrorTask): string[] {
  const { a, b } = t;
  const p = a * b;
  const prev = a * (b - 1);
  if (t.kind === 'five')
    return [
      '這是 5 的乘法，看看每一格的最後一個數字（個位）。',
      '5 的乘法，個位是 5、0、5、0，輪流出現；每往下一格，就多 5。',
      '我把每一格的個位圈起來了：5、0、5、0……',
      `上面一格是 ${fact(5, b - 1)}，再加 5 是多少？個位會是 ${p % 10}。`,
      `${prev} + 5 = ${p}，所以 ${fact(5, b)}，個位是 ${p % 10}。`,
    ];
  if (t.kind === 'nine') {
    const T = Math.floor(prev / 10);
    const O = prev % 10;
    return [
      '這是 9 的乘法，從上往下看：十位和個位怎麼變？',
      '9 的乘法每往下一格，十位多 1，個位少 1。',
      '我在每一格的十位下面畫了線，個位圈起來了。',
      `上面一格是 ${fact(9, b - 1)}：十位是 ${T}，個位是 ${O}。問號這一格，十位是 ${T + 1}，個位呢？`,
      `十位 ${T} 多 1 是 ${T + 1}，個位 ${O} 少 1 是 ${O - 1}：${fact(9, b)}。`,
    ];
  }
  if (t.kind === 'mirror')
    return [
      `問號是 ${times(a, b)}。旁邊是 ${b} 的乘法，找找看 ${times(b, a)}。`,
      `${times(a, b)} 是 ${b} 個 ${a}，${times(b, a)} 是 ${a} 個 ${b}：轉一轉，一樣多。`,
      `我把 ${times(b, a)} 和 ${times(a, b)} 這兩格框起來了。`,
      `${times(b, a)} 那一格寫的數，就是 ${times(a, b)} 的答案。`,
      `${fact(b, a)}，所以 ${fact(a, b)}：轉一轉，一樣多。`,
    ];
  return [
    `這是 ${a} 的乘法，從上往下看：每往下一格，多了幾？`,
    `${times(a, b)} 是 ${b} 個 ${a}，比 ${times(a, b - 1)} 多一個 ${a}。`,
    `我在每兩格中間寫上 + ${a}：每往下一格，都多 ${a}。`,
    `上面一格是 ${fact(a, b - 1)}，再加 ${a} 是多少？`,
    `${prev} + ${a} = ${p}，所以 ${fact(a, b)}；再往下一格，${p} + ${a} = ${p + a}。`,
  ];
}

/** Rung 3: no picture until hint 3, then rung 0's or rung 1's. */
function practiceHints(a: number, b: number): string[] {
  const first = `${times(a, b)} 是 ${b} 個 ${a}，可以想成 ${bedWords(a, b)}。`;
  if (strategyOf(a) === 'skip') {
    const h = skipHints(a, b);
    return [first, h[1], `我把它畫成 ${bedWords(a, b)}，在每一排後面寫上數到那裡有幾朵。最後一排的問號，你來數。`, h[3], h[4]];
  }
  const h = deriveHints(a, b);
  return [first, h[1], h[2], h[3], h[4]];
}

/** Hints, level 1 → 5. Only level 5 names the answer. */
export function timesHints(t: TimesTask): string[] {
  switch (t.kind) {
    case 'skip':
      return skipHints(t.a, t.b);
    case 'derive':
      return deriveHints(t.a, t.b);
    case 'practice':
      return practiceHints(t.a, t.b);
    default:
      return patternHints(t);
  }
}

/** Which strategy the picture shows at hint 3 (rung 0: running totals; rungs 1, 3: totals or boxes). */
export const pictureStrategy = (t: TimesTask): Strategy => (t.kind === 'skip' ? 'skip' : strategyOf(t.a));

/* ----------------------------------------------------------- retry lines */

/** What a number is as a product near a × b (an observation, never a guess at why). */
function whatItIs(c: number, a: number, b: number): string {
  if (c === a + b) return `${a} + ${b} = ${c}；${times(a, b)} 是 ${b} 個 ${a}，不是 ${a} 加 ${b}。`;
  if (c % a === 0) return `${c} 是 ${times(a, c / a)}，是 ${c / a} 個 ${a}；${times(a, b)} 是 ${b} 個 ${a}。`;
  if (c % b === 0) return `${c} 是 ${times(c / b, b)}，是 ${b} 個 ${c / b}；${times(a, b)} 是 ${b} 個 ${a}。`;
  return `${times(a, b)} 是 ${b} 個 ${a}。`;
}

/**
 * After a confirmed answer that does not match: what the chosen number is (an
 * observation of the math), and never the answer.
 */
export function retryLine(t: TimesTask, chosen: string): string {
  const c = Number(chosen);
  const { a, b } = t;
  const pick = `你選了 ${c}。`;
  if (t.kind === 'skip') {
    if (c === a + b) return `${pick}${a} + ${b} = ${c}；這裡有 ${b} 排，每排都有 ${a} 朵，是 ${b} 個 ${a}。`;
    if (c % a === 0) return `${pick}${c} 是 ${c / a} 排花，${c / a} 個 ${a}；這裡有 ${b} 排。`;
    return `${pick}這裡有 ${b} 排，每排 ${a} 朵。`;
  }
  if (t.kind === 'derive') {
    const base = baseOf(a);
    const B = base * b;
    const d = Math.abs(a - base);
    const s = strategyOf(a);
    if ((s === 'more1' || s === 'more2') && c === B + d) return `${pick}${c} 是 ${B} 再多 ${d} 朵；這裡每一排都多 ${d} 朵，有 ${b} 排。`;
    if ((s === 'less1' || s === 'less2') && c === B - d) return `${pick}${c} 是 ${B} 少 ${d} 朵；這裡每一排都少 ${d} 朵，有 ${b} 排。`;
    if (c % b === 0) return `${pick}${c} 是 ${times(c / b, b)}，每排 ${c / b} 朵；這裡每排有 ${a} 朵。`;
    return `${pick}這裡有 ${b} 排，每排 ${a} 朵。`;
  }
  if (t.kind === 'step') {
    const prev = a * (b - 1);
    return `${pick}從 ${prev} 到 ${c}，多了 ${c - prev}；${a} 的乘法，每往下一格都多 ${a}。`;
  }
  if (t.kind === 'five') return `${pick}${c} 的個位是 ${c % 10}；5 的乘法，個位不是 5 就是 0。`;
  if (t.kind === 'nine') {
    const prev = a * (b - 1);
    if (Math.floor(c / 10) === Math.floor(prev / 10)) return `${pick}${c} 的十位是 ${Math.floor(c / 10)}，和上面一格的 ${prev} 一樣；9 的乘法每往下一格，十位多 1，個位少 1。`;
    return `${pick}${c} 的個位是 ${c % 10}，和上面一格的 ${prev} 一樣；9 的乘法每往下一格，十位多 1，個位少 1。`;
  }
  return `${pick}${whatItIs(c, a, b)}`;
}

/** Said (and shown) after the answer is found: the math. */
export const foundLine = (t: TimesTask) => timesHints(t)[4];

/** The finding at the end of a piece (a math idea, not praise; the shell adds 剛剛你發現了). Rung 3 says the chosen row. */
export function findingLine(level: number, row?: PracticeRow | null): string {
  switch (clampTimesLevel(level)) {
    case 0:
      return '2、5、10 的乘法可以一排一排數：5 × 3 是五個五個數，5、10、15。';
    case 1:
      return '不會的乘法可以從會的算出來：5 × 4 = 20，每排多 1 朵，6 × 4 就是 20 + 4 = 24。';
    case 2:
      return '乘法表有規律：6 的乘法每往下一格多 6，3 × 4 和 4 × 3 一樣多。';
    default:
      if (typeof row === 'number') return `${row} 的乘法，${times(row, 1)} 到 ${times(row, 10)} 是 ${listed(row, 10)}。`;
      return '每個乘法都有好幾種想法：9 × 6 可以先算 10 × 6 = 60，每排少 1 朵，60 − 6 = 54。';
  }
}

/* --------------------------------------------------- what the board shows */

/**
 * Rungs 0 and 3 (2, 5, 10): the running totals at the end of each row: none
 * before hint 3; then every one but the last, which is a question mark; all
 * after the answer is found.
 */
export function shownTotals(a: number, b: number, hint: number, solved: boolean): Array<number | '?'> {
  if (solved) return runningTotals(a, b);
  if (hint < 3) return [];
  return [...runningTotals(a, b - 1), '?'];
}

/** The text a screen reader gets for the hint-3 running totals (never the last one before it is found). */
export function totalsWords(a: number, b: number, hint: number, solved: boolean): string {
  if (solved || hint < 3) return '';
  return runningTotals(a, b - 1)
    .map((v, i) => `數到第 ${i + 1} 排是 ${v} 朵`)
    .join('，')
    .concat('，最後一排是問號。');
}
