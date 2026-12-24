// Pure logic for 一雙一雙 (equal-groups): the first meaning of multiplication.
// Equal groups counted by the group size, written as a multiplication, 倍 as
// copies of one amount, and an array turned round that keeps its total.
//
// 108 課綱 (S1; full text in docs/CURRICULUM_MAP.md):
//   N-2-6  「乘法：乘法的意義與應用。在學習乘法過程，逐步發展「倍」的概念，做為統整
//           乘法應用情境的語言。」(n-I-4)
//   R-2-3  「兩數相乘的順序不影響其積：乘法交換律。」(r-I-2)
// Not covered: 十十乘法 drill (N-2-7; this game is about meaning, never speed),
// two-step problems (N-2-8), sharing and grouping (N-2-9).
//
// TEXTBOOK ORDER (owner confirmed 2026-12-24): Taiwanese grade-2 textbooks write
// 每份的數量 × 份數 = 總數. 4 盒、每盒 3 顆 is 3 × 4 = 12, read 「3 的 4 倍」 or
// 「4 個 3」. Every equation this game shows is in that order (eqText). The
// swapped equation (4 × 3 for that picture) is mathematically equal, so it is
// never an option and never marked wrong; it first appears on rung 3, the rung
// that shows both are equal.
//
// Rungs (GROUPS_LEVELS), each a short piece of GROUPS_PIECE tasks:
//   0  幾個幾個數   K boxed groups of N things (pairs of shoes, boxes of eggs,
//                  flowers and their petals): 一共有幾隻？ Count by the group
//                  size. Options: the number of groups, group size + groups
//                  (the two misconceptions), the total, and one group off.
//                  Sizes 2, 5, 10 first, then 3 or 4; 2 to 5 groups
//   1  寫成乘法     the same pictures; ONE choice per task, alternating: pick
//                  the equation (N × K = NK among N + K = N+K and N × K±1), or
//                  pick the value of a shown N × K
//   2  倍           a small frog jumps s 格; the big frog jumps t 倍 of that.
//                  Misconception: t 倍 read as + t (always an option)
//   3  轉一轉       an array of balls in rows (R 排、每排 C 顆), and a 轉一轉
//                  button that turns it into C 排、每排 R 顆: did the total
//                  change (變少｜一樣多｜變多)? and, knowing C × R, what is
//                  R × C?
//
// No timers, nothing counts right answers. Number options small → large, left
// → right (CLAUDE.md §5); 變少｜一樣多｜變多 in a fixed order (less on the
// left, like 比較少｜一樣多｜比較多 in 量一量). Hints 1–4, the pictures' names and
// the retry lines never name the answer; only hint 5 and the lines said after
// a right answer do. Numbers are digits with spaces (每雙 2 隻): the speech
// manager reads them (2 雙 → 兩雙, 3 × 4 = 12 → 三乘以四等於十二).

/* ------------------------------------------------------------------ types */

/** What the groups are: pairs of shoes, boxes of eggs, flowers with petals. */
export type Thing = 'shoe' | 'egg' | 'flower';
export const THINGS: Thing[] = ['shoe', 'egg', 'flower'];

/** `count` groups of `size` each (每份 size, 份數 count). */
export interface Groups {
  thing: Thing;
  size: number;
  count: number;
}

/** Rung 0: how many in all? */
export interface CountTask {
  kind: 'count';
  g: Groups;
  /** totals, ascending */
  options: number[];
}
/** Rung 1: which equation says the picture? */
export interface WriteTask {
  kind: 'write';
  g: Groups;
  /** equation keys (eqKey), by value ascending */
  options: string[];
}
/** Rung 1: what is the shown N × K? */
export interface ProductTask {
  kind: 'product';
  g: Groups;
  options: number[];
}
/** Rung 2: the big frog jumps `times` 倍 of the small frog's `small` 格. */
export interface TimesTask {
  kind: 'times';
  small: number;
  times: number;
  options: number[];
}
/** Rung 3: `rows` 排、每排 `per` 顆; turned round, does the total change? */
export interface TurnTask {
  kind: 'turn';
  rows: number;
  per: number;
}
/** Rung 3: per × rows is given; what is rows × per? */
export interface SwapTask {
  kind: 'swap';
  rows: number;
  per: number;
  options: number[];
}

export type GroupsTask = CountTask | WriteTask | ProductTask | TimesTask | TurnTask | SwapTask;
export type GroupsKind = GroupsTask['kind'];
export const GROUPS_KINDS: GroupsKind[] = ['count', 'write', 'product', 'times', 'turn', 'swap'];

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const GROUPS_LEVELS = ['幾個幾個數（一雙 2 隻，3 雙是 2、4、6 隻）', '寫成乘法（每份幾個 × 幾份）', '幾倍（2 的 3 倍是 3 個 2）', '轉一轉，一樣多（4 × 3 和 3 × 4）'];
/** Tasks in one short piece. */
export const GROUPS_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const GROUPS_SKILLS: string[][] = [['I1'], ['I2'], ['I3'], ['I4']];
/** Cells on each frog's strip (the start cell and 12 more): never ends at an answer. */
export const STRIP_CELLS = 13;

export const clampGroupsLevel = (level: number) => Math.max(0, Math.min(GROUPS_LEVELS.length - 1, Math.round(level) || 0));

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

/* ---------------------------------------------------------------- words */

interface ThingWords {
  /** the group's measure word: 一雙、一盒、一朵 */
  group: string;
  /** what a group is: 鞋、蛋、花 (3 雙鞋) */
  noun: string;
  /** the counted thing's measure word: 隻、顆、片 */
  unit: string;
  /** what is counted after the unit: 鞋、蛋、花瓣 (一共有幾隻鞋？) */
  item: string;
}
export const THING_WORDS: Record<Thing, ThingWords> = {
  shoe: { group: '雙', noun: '鞋', unit: '隻', item: '鞋' },
  egg: { group: '盒', noun: '蛋', unit: '顆', item: '蛋' },
  flower: { group: '朵', noun: '花', unit: '片', item: '花瓣' },
};

/** 兩個兩個數 … 十個十個數 (hanzi numerals, so 數 the verb gets its reading by phrase). */
const SKIP_WORD: Record<number, string> = { 2: '兩', 3: '三', 4: '四', 5: '五', 6: '六', 10: '十' };
export const skipCount = (n: number) => `${SKIP_WORD[n] ?? n}個${SKIP_WORD[n] ?? n}個數`;

/** 2、4、6 */
export const runningTotals = (size: number, count: number) => Array.from({ length: count }, (_, i) => size * (i + 1));
const listed = (size: number, count: number) => runningTotals(size, count).join('、');

/** 3 × 4 = 12 · 3 + 4 = 7 (the equation the child reads, in the textbook's order) */
export const eqKey = (op: '×' | '+', a: number, b: number) => `${op === '×' ? 'x' : 'p'}:${a}:${b}`;
export function eqParts(key: string): { op: '×' | '+'; a: number; b: number } | null {
  const m = /^([xp]):(\d{1,2}):(\d{1,2})$/.exec(key);
  return m ? { op: m[1] === 'x' ? '×' : '+', a: Number(m[2]), b: Number(m[3]) } : null;
}
export const eqValue = (key: string) => {
  const e = eqParts(key);
  return e ? (e.op === '×' ? e.a * e.b : e.a + e.b) : NaN;
};
export const eqText = (key: string) => {
  const e = eqParts(key);
  return e ? `${e.a} ${e.op} ${e.b} = ${eqValue(key)}` : key;
};
/** 3 × 4 (no result) */
export const times = (a: number, b: number) => `${a} × ${b}`;

/** 3 雙鞋，每雙 2 隻 · 4 盒蛋，每盒 3 顆 · 3 朵花，每朵 5 片花瓣 */
export function groupsWords(g: Groups): string {
  const w = THING_WORDS[g.thing];
  return `${g.count} ${w.group}${w.noun}，每${w.group} ${g.size} ${w.unit}${g.thing === 'flower' ? w.item : ''}`;
}
/** 圓球排成 3 排，每排 4 顆 */
export const arrayWords = (rows: number, per: number) => `圓球排成 ${rows} 排，每排 ${per} 顆`;

/* ------------------------------------------------------------ the tasks */

/**
 * The total among the misconceptions of rung 0: the number of groups, group
 * size + groups, and one group off (fewer or more, `slip`). Distinct, ascending.
 */
export function countOptions(size: number, count: number, slip: 1 | -1): number[] {
  const total = size * count;
  let off = size * (count + slip);
  // one group fewer would be 1 group, or the same number as size + groups (2 × 3 = 2 + 4, 3 × 2 = 3 + 3)
  if (slip < 0 && (count < 3 || off === size + count)) off = size * (count + 1);
  return [count, size + count, total, off].sort((a, b) => a - b);
}
/** Rung 1 and 3: the add misconception, the value and one group off. Distinct, ascending. */
export function nearOptions(size: number, count: number, slip: 1 | -1): number[] {
  let off = size * (count + slip);
  if (slip < 0 && (count < 3 || off === size + count)) off = size * (count + 1);
  return [size + count, size * count, off].sort((a, b) => a - b);
}
/** Rung 1: the equations: size + count, size × count, and size × (count ± 1); by value. */
export function writeOptions(size: number, count: number, slip: 1 | -1): string[] {
  const off = nearOptions(size, count, slip).find((v) => v !== size + count && v !== size * count)!;
  return [eqKey('+', size, count), eqKey('×', size, count), eqKey('×', size, off / size)].sort((a, b) => eqValue(a) - eqValue(b));
}

const sign = (rand: Rand): 1 | -1 => (rand() < 0.5 ? -1 : 1);

/** Rung 0 sizes by slot: 2, 5, 10, then 3 or 4. */
const COUNT_SIZES = [[2], [5], [10], [3, 4]];
/** The thing for a group size: pairs of shoes are 2; 5 petals; boxes of 10 eggs; 3 and 4 either eggs or petals. */
function thingFor(rand: Rand, size: number): Thing {
  if (size === 2) return 'shoe';
  if (size === 10) return 'egg';
  if (size === 5) return 'flower';
  return rand() < 0.5 ? 'egg' : 'flower';
}
function groupsOf(rand: Rand, sizes: number[], distinct = false): Groups {
  const size = pick(rand, sizes);
  const lo = size === 2 ? 3 : 2;
  const hi = size === 10 ? 4 : 5;
  let count = between(rand, lo, hi);
  // on rung 1 the two numbers differ, so the order of the equation shows
  for (let k = 0; distinct && count === size && k < 12; k++) count = between(rand, lo, hi);
  if (distinct && count === size) count = size === hi ? lo : hi;
  return { thing: thingFor(rand, size), size, count };
}

/** Rung 1 sizes by slot (write, product, write, product). */
const WRITE_SIZES = [[2, 5, 10], [3, 4, 5], [3, 4], [2, 3, 4, 5, 10]];

/** Rung 2 pairs [small, times] by slot; the big frog lands inside the 13-cell strip (≤ 10). */
const TIMES_PAIRS: Array<Array<[number, number]>> = [
  [
    [2, 3],
    [2, 4],
  ],
  [
    [3, 2],
    [4, 2],
    [5, 2],
  ],
  [
    [3, 3],
    [2, 5],
    [2, 4],
  ],
  [
    [2, 3],
    [2, 4],
    [2, 5],
    [3, 2],
    [3, 3],
    [4, 2],
    [5, 2],
  ],
];

/** Rung 3 arrays [rows, per] by slot (turn, swap, turn, swap); rows ≠ per, at most 6 in a row. */
const TURN_ARRAYS: Array<Array<[number, number]>> = [
  [
    [2, 3],
    [2, 4],
    [2, 5],
    [3, 4],
    [3, 5],
  ],
  [
    [2, 3],
    [3, 4],
    [2, 5],
    [4, 5],
    [3, 6],
  ],
  [
    [3, 2],
    [4, 2],
    [5, 2],
    [4, 3],
    [5, 3],
  ],
  [
    [4, 3],
    [5, 2],
    [5, 4],
    [6, 3],
    [2, 6],
  ],
];

/** A short key: two tasks with the same key look the same to the child. */
export function taskKey(t: GroupsTask): string {
  switch (t.kind) {
    case 'count':
    case 'write':
    case 'product':
      return `${t.kind[0]}:${t.g.thing}:${t.g.size}x${t.g.count}`;
    case 'times':
      return `t:${t.small}x${t.times}`;
    default:
      return `${t.kind[0]}:${t.rows}x${t.per}`;
  }
}

/** The task for one slot (0 … GROUPS_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function groupsTask(level: number, seed: number, slot: number, prev?: GroupsTask): GroupsTask {
  const rung = clampGroupsLevel(level);
  const i = Math.max(0, Math.min(GROUPS_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed * 7 + i);
  const make = (): GroupsTask => {
    if (rung === 0) {
      const g = groupsOf(rand, COUNT_SIZES[i]);
      return { kind: 'count', g, options: countOptions(g.size, g.count, sign(rand)) };
    }
    if (rung === 1) {
      const g = groupsOf(rand, WRITE_SIZES[i], true);
      return i % 2 === 0 ? { kind: 'write', g, options: writeOptions(g.size, g.count, sign(rand)) } : { kind: 'product', g, options: nearOptions(g.size, g.count, sign(rand)) };
    }
    if (rung === 2) {
      const [small, t] = pick(rand, TIMES_PAIRS[i]);
      return { kind: 'times', small, times: t, options: nearOptions(small, t, sign(rand)) };
    }
    const [rows, per] = pick(rand, TURN_ARRAYS[i]);
    return i % 2 === 0 ? { kind: 'turn', rows, per } : { kind: 'swap', rows, per, options: nearOptions(rows, per, sign(rand)) };
  };
  let t = make();
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = make();
  return t;
}

/** Which rung a kind of task belongs on. */
const RUNG_OF: Record<GroupsKind, number> = { count: 0, write: 1, product: 1, times: 2, turn: 3, swap: 3 };
/** Whether a task belongs on a rung (a saved state of another rung starts over). */
export const fitsRung = (t: GroupsTask, level: number) => RUNG_OF[t.kind] === clampGroupsLevel(level);

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const ascending = (o: unknown, n: number): o is number[] => Array.isArray(o) && o.length === n && o.every((k) => int(k, 1, 99)) && o.every((k, i) => i === 0 || o[i - 1] < k);
const isGroups = (g: unknown): g is Groups => {
  const x = g as Groups | undefined;
  return !!x && typeof x === 'object' && THINGS.includes(x.thing) && int(x.size, 2, 10) && int(x.count, 2, 5) && (x.thing !== 'shoe' || x.size === 2);
};

/** A saved task we can show again, or false. */
export function isGroupsTask(raw: unknown): raw is GroupsTask {
  const t = raw as GroupsTask | undefined;
  if (!t || typeof t !== 'object' || !GROUPS_KINDS.includes(t.kind)) return false;
  switch (t.kind) {
    case 'count':
      return isGroups(t.g) && ascending(t.options, 4) && t.options.includes(t.g.size * t.g.count);
    case 'product':
      return isGroups(t.g) && ascending(t.options, 3) && t.options.includes(t.g.size * t.g.count);
    case 'write': {
      if (!isGroups(t.g) || !Array.isArray(t.options) || t.options.length !== 3) return false;
      const vals = t.options.map((o) => (typeof o === 'string' ? eqValue(o) : NaN));
      return vals.every((v, i) => Number.isFinite(v) && (i === 0 || vals[i - 1] < v)) && t.options.includes(eqKey('×', t.g.size, t.g.count));
    }
    case 'times':
      return int(t.small, 2, 5) && int(t.times, 2, 5) && t.small * t.times < STRIP_CELLS && ascending(t.options, 3) && t.options.includes(t.small * t.times);
    case 'turn':
      return int(t.rows, 2, 6) && int(t.per, 2, 6) && t.rows !== t.per;
    case 'swap':
      return int(t.rows, 2, 6) && int(t.per, 2, 6) && t.rows !== t.per && ascending(t.options, 3) && t.options.includes(t.rows * t.per);
  }
}

/** For grown-ups and tests: the answer as the option value the child picks. */
export function answerValue(t: GroupsTask): string {
  switch (t.kind) {
    case 'count':
    case 'product':
      return String(t.g.size * t.g.count);
    case 'write':
      return eqKey('×', t.g.size, t.g.count);
    case 'times':
      return String(t.small * t.times);
    case 'turn':
      return 'same';
    case 'swap':
      return String(t.rows * t.per);
  }
}

/** 變少｜一樣多｜變多: less on the left, more on the right (fixed, never shuffled); short so the
 *  three stay in one row on a 320px phone (owner decision 2026-12-24). */
export const TURN_OPTIONS = [
  { value: 'fewer', label: '變少' },
  { value: 'same', label: '一樣多' },
  { value: 'more', label: '變多' },
];

/** The answer options as the child sees them. */
export function groupsOptions(t: GroupsTask): Array<{ value: string; label: string; numeric?: boolean }> {
  switch (t.kind) {
    case 'count':
      return t.options.map((n) => ({ value: String(n), label: `${n} ${THING_WORDS[t.g.thing].unit}` }));
    case 'write':
      return t.options.map((k) => ({ value: k, label: eqText(k) }));
    case 'times':
      return t.options.map((n) => ({ value: String(n), label: `${n} 格` }));
    case 'turn':
      return TURN_OPTIONS;
    default:
      return t.options.map((n) => ({ value: String(n), label: String(n), numeric: true }));
  }
}

/* ----------------------------------------------------------- the words */

/** The question. */
export function askText(t: GroupsTask): string {
  switch (t.kind) {
    case 'count': {
      const w = THING_WORDS[t.g.thing];
      return `一共有幾${w.unit}${w.item}？`;
    }
    case 'write': {
      const w = THING_WORDS[t.g.thing];
      return `哪一個算式算出一共有幾${w.unit}${w.item}？`;
    }
    case 'product':
      return `${times(t.g.size, t.g.count)} 是多少？`;
    case 'times':
      return `小青蛙跳 ${t.small} 格。大青蛙跳的是小青蛙的 ${t.times} 倍，大青蛙跳幾格？`;
    case 'turn':
      return '轉一轉以後，圓球變少了、一樣多，還是變多了？';
    case 'swap':
      return `${times(t.per, t.rows)} = ${t.rows * t.per}。${times(t.rows, t.per)} 是多少？`;
  }
}

/** Said when the task appears. */
export function lookLine(t: GroupsTask): string {
  switch (t.kind) {
    case 'count':
    case 'write':
    case 'product':
      return `${groupsWords(t.g)}。${askText(t)}`;
    case 'times':
      return askText(t);
    case 'turn':
      return `${arrayWords(t.rows, t.per)}。${askText(t)}`;
    case 'swap':
      return `${askText(t)}可以按「轉一轉」看看。`;
  }
}

/**
 * The picture in words (its name, and what a tap reads): what is there, never
 * the total until the answer is found. Turned arrays say their new rows.
 */
export function pictureLabel(t: GroupsTask, state: { turned?: boolean; solved?: boolean } = {}): string {
  switch (t.kind) {
    case 'count':
    case 'write':
    case 'product': {
      const w = THING_WORDS[t.g.thing];
      return `${groupsWords(t.g)}。${state.solved ? `一共 ${t.g.size * t.g.count} ${w.unit}${w.item}。` : ''}`;
    }
    case 'times':
      return state.solved
        ? `上面一排是小青蛙：從最左邊的格子跳了 ${t.small} 格。下面一排是大青蛙：跳了 ${t.small * t.times} 格，是小青蛙的 ${t.times} 倍。`
        : `上面一排是小青蛙：從最左邊的格子跳了 ${t.small} 格。下面一排是大青蛙：還在最左邊的格子。`;
    default: {
      const [rows, per] = state.turned ? [t.per, t.rows] : [t.rows, t.per];
      return `${arrayWords(rows, per)}。${state.solved ? `一共 ${t.rows * t.per} 顆。` : ''}`;
    }
  }
}

/** Hints, level 1 → 5. Only level 5 names the answer. */
export function groupsHints(t: GroupsTask): string[] {
  switch (t.kind) {
    case 'count': {
      const { size: n, count: k } = t.g;
      const w = THING_WORDS[t.g.thing];
      return [
        `一個框框是一${w.group}。先看有幾${w.group}，每${w.group}有幾${w.unit}。`,
        `每一${w.group}都一樣多，可以${skipCount(n)}，一${w.group}一${w.group}往上加。`,
        `我在每一${w.group}下面寫上數到那裡有幾${w.unit}。最後一${w.group}的問號，你來數。`,
        `數到第 ${k - 1} ${w.group}是 ${n * (k - 1)} ${w.unit}。最後一${w.group}還有 ${n} ${w.unit}，再加 ${n}。`,
        `${skipCount(n)}：${listed(n, k)}。${k} ${w.group}${w.noun}，一共 ${n * k} ${w.unit}${w.item}。`,
      ];
    }
    case 'write': {
      const { size: n, count: k } = t.g;
      const w = THING_WORDS[t.g.thing];
      return [
        `先看圖：有幾${w.group}？每${w.group}有幾${w.unit}？`,
        `乘法的算式，乘號前面寫每一${w.group}有幾${w.unit}，乘號後面寫有幾${w.group}。`,
        `我在每一${w.group}下面寫上數到那裡有幾${w.unit}。`,
        `${k} ${w.group}、每${w.group} ${n} ${w.unit}，是 ${k} 個 ${n}，乘號前面寫 ${n}。乘號後面要寫幾呢？`,
        `${k} 個 ${n} 寫成 ${times(n, k)}：${listed(n, k)}，${times(n, k)} = ${n * k}。`,
      ];
    }
    case 'product': {
      const { size: n, count: k } = t.g;
      const w = THING_WORDS[t.g.thing];
      return [
        `${times(n, k)} 說的是：每${w.group} ${n} ${w.unit}，有 ${k} ${w.group}。看看圖。`,
        `${times(n, k)} 是 ${k} 個 ${n}：可以${skipCount(n)}，數到第 ${k} ${w.group}。`,
        `我在每一${w.group}下面寫上數到那裡有幾${w.unit}。`,
        `${listed(n, k - 1)}，數了 ${k - 1} ${w.group}。還有最後一${w.group}，再加 ${n}。`,
        `${listed(n, k)}：${times(n, k)} = ${n * k}，${k} ${w.group}${w.noun}一共 ${n * k} ${w.unit}${w.item}。`,
      ];
    }
    case 'times': {
      const { small: s, times: m } = t;
      return [
        '先看小青蛙：它跳了幾格？',
        `${m} 倍就是 ${m} 個 ${s} 格接起來，不是多 ${m} 格。`,
        `我在大青蛙那一排畫了 ${m} 段，每一段都和小青蛙跳的一樣長，下面寫著數到那裡是幾格。`,
        `前面 ${m - 1} 段是 ${s * (m - 1)} 格。再接 1 段 ${s} 格，你來數。`,
        `${s} 的 ${m} 倍是 ${m} 個 ${s}：${listed(s, m)}。大青蛙跳 ${s * m} 格，寫成 ${times(s, m)} = ${s * m}。`,
      ];
    }
    case 'turn': {
      const { rows: r, per: c } = t;
      const p = r * c;
      return [
        '先看圓球：有幾排？每排有幾顆？按「轉一轉」看看。',
        '轉一轉的時候，有沒有圓球被拿走，或是放進來？',
        '我在每一排旁邊寫上數到那裡有幾顆。轉一轉以後，也看看旁邊寫的數。',
        `轉一轉以前，${r} 排、每排 ${c} 顆：${listed(c, r)}，是 ${times(c, r)} = ${p}。轉一轉以後，你來${skipCount(r)}。`,
        `轉一轉以前是 ${times(c, r)} = ${p}，轉一轉以後是 ${times(r, c)} = ${p}：圓球沒有變少，也沒有變多，一樣多。`,
      ];
    }
    case 'swap': {
      const { rows: r, per: c } = t;
      const p = r * c;
      return [
        `看看圓球：${r} 排、每排 ${c} 顆，是 ${times(c, r)} = ${p}。`,
        `${times(r, c)} 是 ${c} 個 ${r}：${c} 排、每排 ${r} 顆。按「轉一轉」看看。`,
        '我在每一排旁邊寫上數到那裡有幾顆。',
        `轉一轉以後，${skipCount(r)}：${listed(r, c - 1)}，還有最後一排。`,
        `轉一轉，圓球一樣多：${times(r, c)} = ${p}，和 ${times(c, r)} = ${p} 一樣。`,
      ];
    }
  }
}

/**
 * After a confirmed answer that does not match: what the chosen answer is (an
 * observation of the math, never a guess at why), and never the answer.
 */
export function retryLine(t: GroupsTask, chosen: string): string {
  if (t.kind === 'turn') {
    const turned = `轉一轉以後是 ${t.per} 排，每排 ${t.rows} 顆。`;
    if (chosen === 'more') return `你選了變多。轉一轉的時候，沒有放進新的圓球；${turned}`;
    return `你選了變少。轉一轉的時候，沒有拿走圓球；${turned}`;
  }
  if (t.kind === 'write') {
    const e = eqParts(chosen);
    const { size: n, count: k } = t.g;
    const w = THING_WORDS[t.g.thing];
    if (e && e.op === '+') return `你選了 ${eqText(chosen)}。${n} + ${k} 是把 ${n} 和 ${k} 合起來；圖上有 ${k} ${w.group}，每${w.group}都有 ${n} ${w.unit}，是 ${k} 個 ${n}。`;
    const b = e ? e.b : k;
    return `你選了 ${eqText(chosen)}。${times(n, b)} 是 ${b} 個 ${n}，要 ${b} ${w.group}；圖上有 ${k} ${w.group}。`;
  }
  const c = Number(chosen);
  if (t.kind === 'count') {
    const { size: n, count: k } = t.g;
    const w = THING_WORDS[t.g.thing];
    const pick = `你選了 ${c} ${w.unit}。`;
    if (c === k) return `${pick}${k} 是有幾${w.group}；每${w.group}有 ${n} ${w.unit}，要數的是一共有幾${w.unit}${w.item}。`;
    if (c === n + k) return `${pick}${n} 再加 ${k} 是 ${c}；可是這裡有 ${k} ${w.group}，每一${w.group}都有 ${n} ${w.unit}。`;
    const groups = c / n;
    return `${pick}${groups} ${w.group}${w.noun}是 ${c} ${w.unit}${w.item}；這裡有 ${k} ${w.group}。`;
  }
  if (t.kind === 'product') {
    const { size: n, count: k } = t.g;
    if (c === n + k) return `你選了 ${c}。${n} + ${k} = ${c}；${times(n, k)} 是 ${k} 個 ${n}，不是 ${n} 加 ${k}。`;
    return `你選了 ${c}。${c} 是 ${c / n} 個 ${n}；${times(n, k)} 是 ${k} 個 ${n}。`;
  }
  if (t.kind === 'times') {
    const { small: s, times: m } = t;
    if (c === s + m) return `你選了 ${c} 格。比 ${s} 格多 ${m} 格是 ${c} 格；${m} 倍是 ${m} 個 ${s} 格接起來。`;
    return `你選了 ${c} 格。${c} 格是 ${c / s} 個 ${s} 格，是 ${s} 的 ${c / s} 倍；這裡是 ${m} 倍。`;
  }
  const { rows: r, per: p } = t;
  if (c === r + p) return `你選了 ${c}。${r} + ${p} = ${c}；${times(r, p)} 是 ${p} 個 ${r}。`;
  return `你選了 ${c}。${c} 是 ${c / r} 個 ${r}；${times(r, p)} 是 ${p} 個 ${r}。`;
}

/** Said (and shown) after the answer is found: the math. */
export function foundLine(t: GroupsTask): string {
  switch (t.kind) {
    case 'count':
      return groupsHints(t)[4];
    case 'write': {
      const { size: n, count: k } = t.g;
      const w = THING_WORDS[t.g.thing];
      return `${k} ${w.group}、每${w.group} ${n} ${w.unit}，是 ${k} 個 ${n}，寫成 ${times(n, k)} = ${n * k}。`;
    }
    case 'product': {
      const { size: n, count: k } = t.g;
      return `${times(n, k)} 是 ${k} 個 ${n}：${listed(n, k)}，${times(n, k)} = ${n * k}。`;
    }
    case 'times':
      return groupsHints(t)[4];
    case 'turn': {
      const { rows: r, per: c } = t;
      const p = r * c;
      return `轉一轉以前，${r} 排、每排 ${c} 顆，是 ${times(c, r)} = ${p}；轉一轉以後，${c} 排、每排 ${r} 顆，是 ${times(r, c)} = ${p}。一樣多。`;
    }
    case 'swap': {
      const { rows: r, per: c } = t;
      const p = r * c;
      return `轉一轉，圓球一樣多：${c} 排、每排 ${r} 顆是 ${times(r, c)} = ${p}，和 ${times(c, r)} = ${p} 一樣。`;
    }
  }
}

/** The finding at the end of a piece on `level` (a math idea, not praise; the shell adds 剛剛你發現了). */
export function findingLine(level: number): string {
  switch (clampGroupsLevel(level)) {
    case 0:
      return '每一份一樣多，可以幾個幾個數：3 雙鞋是 2、4、6，一共 6 隻。';
    case 1:
      return '4 盒、每盒 3 顆是 4 個 3，寫成 3 × 4 = 12：乘號前面寫每一份有幾個，後面寫有幾份。';
    case 2:
      return '2 的 3 倍，就是 3 個 2 接起來：2 × 3 = 6，不是 2 再多 3。';
    default:
      return '3 排、每排 4 顆，轉一轉是 4 排、每排 3 顆：4 × 3 和 3 × 4 一樣多，都是 12。';
  }
}

/* --------------------------------------------------- what the board shows */

/**
 * The running totals under the groups (or beside the rows): none before hint
 * 3; then every one but the last, which is a question mark; all after the
 * answer is found. `n` totals of `size`.
 */
export function shownTotals(size: number, n: number, hint: number, solved: boolean): Array<number | '?'> {
  if (solved) return runningTotals(size, n);
  if (hint < 3) return [];
  return [...runningTotals(size, n - 1), '?'];
}

/** The text a screen reader gets for the hint-3 totals (never the last one before it is found). */
export function totalsWords(t: GroupsTask, hint: number, solved: boolean, turned = false): string {
  if (solved || hint < 3) return '';
  if (t.kind === 'count' || t.kind === 'write' || t.kind === 'product') {
    const w = THING_WORDS[t.g.thing];
    return runningTotals(t.g.size, t.g.count - 1)
      .map((v, i) => `數到第 ${i + 1} ${w.group}是 ${v} ${w.unit}`)
      .join('，')
      .concat('。');
  }
  if (t.kind === 'times') return `大青蛙那一排畫了 ${t.times} 段，下面寫著 ${listed(t.small, t.times - 1)}，最後一段是問號。`;
  const [rows, per] = turned ? [t.per, t.rows] : [t.rows, t.per];
  return `每一排旁邊寫著：${listed(per, rows - 1)}，最後一排是問號。`;
}
