// Pure logic for 裝一裝、分一分 (pack-and-share): sharing equally (平分) and
// packing into equal bags (分裝), the grade-2 experience before division.
//
// 108 課綱 (S1; full text in docs/CURRICULUM_MAP.md):
//   N-2-9  「解題：分裝與平分。以操作活動為主。除法前置經驗。理解分裝與平分之意義與方法。
//           引導學生在解題過程，發現問題和乘法模式的關連。」(n-I-4)
// Division and the ÷ sign are grade 3 (N-3-4): the child never sees ÷ or the
// word 除法. The link is to multiplication instead, in the textbook order of
// 一雙一雙 (equalGroups.ts, owner confirmed 2026-12-24): 每份的數量 × 份數.
//   平分 12 顆 to 3 隻青蛙 → 每隻 4 顆 → 4 × 3 = 12 (4 each, 3 shares)
//   分裝 12 顆, 每袋 3 顆 → 4 袋     → 3 × 4 = 12 (3 in a bag, 4 bags)
//
// Operation, not dragging (以操作活動為主): the child acts it out with buttons.
//   share  發一圈: one round, one to every frog (the dealing strategy)
//   pack   裝一袋: one full bag's worth from the basket into a new bag
//   undo   拿回來: one step back (back on the left, forward on the right)
// A task needs at most 6 presses (q ≤ 6). The child may answer at any time;
// after a right answer the board finishes the dealing or packing.
//
// Rungs (PACK_LEVELS), each a short piece of PACK_PIECE tasks:
//   0  平分      deal T to F frogs until the basket is empty; 每隻青蛙分到幾顆？
//                The number of frogs is always an option (the misconception).
//   1  分裝      T, S in a bag; 可以裝幾袋？ The bag size is always an option.
//   2  分完了嗎   mixed: some do not come out even (14 顆、每袋 3 顆 → 4 袋，剩下 2 顆).
//                Asks 可以裝滿幾袋？, 每隻青蛙分到幾顆？ or 還剩下幾顆？ (0 too).
//   3  用乘法想   「每袋 4 顆，20 顆可以裝幾袋？」 with the thought 4 × 幾 = 20？
//                (sharing: 幾 × 3 = 18？); operating is still allowed.
//
// REMAINDERS (decision): kept, on rung 2, as plain 「剩下幾顆」 — never the word
// 餘數 and never a division sign. The site's younger sharing activities
// (生日派對, 分餅乾, the lesson 公平分配) already name what cannot go round
// 「剩下的」, and N-2-9 asks for 「分裝與平分之意義與方法」: deciding that the
// last few cannot fill a bag IS the meaning of 分裝. 餘數 as a term waits for
// N-3-4. Remainders are always smaller than one share and shown, not hidden.
//
// No answer leaks: the picture's name, the status line under it, hints 1–4
// and the retry lines never name the asked number before 確定; only hint 5
// and the lines said after a right answer do. To keep that checkable, a task
// never has q (the rounds or bags) equal to the number of frogs or the bag
// size, or to twice that (hint 4 says 「每隻 2 顆要 6 顆」), and the status
// line has no numbers that change while the child acts.

import { skipCount } from './equalGroups';

/* ------------------------------------------------------------------ types */

export type Thing = 'strawberry' | 'cookie';
export const THINGS: Thing[] = ['strawberry', 'cookie'];
/** 平分 (share among frogs) or 分裝 (pack into bags). */
export type Mode = 'share' | 'pack';
/** What is asked: each frog's share, the number of full bags, or what is left. */
export type Ask = 'each' | 'bags' | 'left';
/** The rung a task belongs to. */
export type PackKind = 'deal' | 'pack' | 'mixed' | 'think';
export const PACK_KINDS: PackKind[] = ['deal', 'pack', 'mixed', 'think'];

export interface PackTask {
  kind: PackKind;
  mode: Mode;
  ask: Ask;
  thing: Thing;
  /** share: how many frogs; pack: how many go in one bag */
  unit: number;
  /** how many things in the basket at the start */
  total: number;
  /** the answer options, ascending */
  options: number[];
}

/* -------------------------------------------------------------- constants */

/** For grown-ups (GameDef.levels). */
export const PACK_LEVELS = ['平分（一隻一顆，一圈一圈發）', '分裝（每袋裝一樣多，可以裝幾袋）', '分完了嗎（剩下的不夠一份）', '用乘法想（4 × 幾 = 20）'];
/** Tasks in one short piece. */
export const PACK_PIECE = 4;
/** Skills observed on each rung (src/curriculum/skills/skills.ts). */
export const PACK_SKILLS: string[][] = [['I5'], ['I6'], ['I7'], ['I8']];
/** At most this many full rounds or bags: one press each. */
export const MAX_STEPS = 6;
/** At most this many things in the basket (three rows of ten on a phone). */
export const MAX_TOTAL = 30;

export const clampPackLevel = (level: number) => Math.max(0, Math.min(PACK_LEVELS.length - 1, Math.round(level) || 0));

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

/* ---------------------------------------------------------------- words */

interface ThingWords {
  /** 草莓、餅乾 */
  name: string;
  /** its measure word: 顆、片 */
  unit: string;
}
export const THING_WORDS: Record<Thing, ThingWords> = {
  strawberry: { name: '草莓', unit: '顆' },
  cookie: { name: '餅乾', unit: '片' },
};

/** Full rounds dealt (share) or full bags (pack). */
export const fullSteps = (t: Pick<PackTask, 'total' | 'unit'>) => Math.floor(t.total / t.unit);
/** What cannot go round or fill a bag. */
export const leftOver = (t: Pick<PackTask, 'total' | 'unit'>) => t.total % t.unit;
/** The number asked for. */
export const answerOf = (t: PackTask) => (t.ask === 'left' ? leftOver(t) : fullSteps(t));
/** For grown-ups and tests: the answer as the option value the child picks. */
export const answerValue = (t: PackTask) => String(answerOf(t));

/** 3、6、9、12 */
export const runningTotals = (unit: number, n: number) => Array.from({ length: n }, (_, i) => unit * (i + 1));
const listed = (unit: number, n: number) => runningTotals(unit, n).join('、');

/**
 * The forward button: 發一圈 (one to every frog: the site's word for a round
 * of dealing, as in 生日派對's 發一圈) · 裝一袋. Three characters each, like
 * 拿回來, so the two stay in one row on a 320px phone.
 */
export const stepLabel = (t: Pick<PackTask, 'mode'>) => (t.mode === 'share' ? '發一圈' : '裝一袋');
/** The back button. */
export const UNDO_LABEL = '拿回來';

/** 12 顆草莓，平分給 3 隻青蛙 · 12 顆草莓，每袋裝 3 顆 */
export function setupWords(t: PackTask): string {
  const w = THING_WORDS[t.thing];
  const what = `${t.total} ${w.unit}${w.name}`;
  return t.mode === 'share' ? `${what}，平分給 ${t.unit} 隻青蛙` : `${what}，每袋裝 ${t.unit} ${w.unit}`;
}

/* ------------------------------------------------------------ the tasks */

/** A number near q for the options: q − 1 or q + 1 (by `slip`), never `avoid` and never below 1. */
function near(q: number, slip: 1 | -1, avoid: number): number {
  const first = q + slip;
  if (first >= 1 && first !== avoid) return first;
  const other = q - slip;
  return other >= 1 && other !== avoid ? other : q + 2;
}

/**
 * The options, ascending: the answer and the two misconceptions.
 *   each  the number of frogs, the share, and one more (did not stop, or
 *         one less) — with a remainder, one more (the leftovers handed out)
 *   bags  the bag size, the bags, and one more (with a remainder: the
 *         unfilled bag counted) or one less
 *   left  what is left, the rounds or bags, and the number of frogs or the
 *         bag size
 */
export function packOptions(t: Omit<PackTask, 'options'>, slip: 1 | -1): number[] {
  const q = fullSteps(t);
  const r = leftOver(t);
  if (t.ask === 'left') return [r, q, t.unit].sort((a, b) => a - b);
  const other = r > 0 ? near(q, 1, t.unit) : near(q, slip, t.unit);
  return [t.unit, q, other].sort((a, b) => a - b);
}

const sign = (rand: Rand): 1 | -1 => (rand() < 0.5 ? -1 : 1);

/** [unit, q, r]: q ≠ unit and q ≠ 2 × unit (the hints name unit and 2 × unit), r < unit, r ≠ q. */
type Shape = [number, number, number];

/** Rung 0 (deal, [frogs, each]) by slot: 12 for 3 first. */
const DEAL: Shape[][] = [
  [
    [3, 4, 0],
    [2, 5, 0],
  ],
  [
    [2, 3, 0],
    [2, 6, 0],
    [4, 3, 0],
  ],
  [
    [3, 5, 0],
    [2, 5, 0],
    [4, 5, 0],
  ],
  [
    [4, 5, 0],
    [4, 6, 0],
    [3, 4, 0],
  ],
];
/** Rung 1 (pack, [size, bags]) by slot: 12, 每袋 3 first. */
const PACK: Shape[][] = [
  [
    [3, 4, 0],
    [2, 5, 0],
  ],
  [
    [2, 6, 0],
    [4, 3, 0],
    [5, 3, 0],
  ],
  [
    [3, 5, 0],
    [4, 5, 0],
    [2, 3, 0],
  ],
  [
    [5, 4, 0],
    [4, 6, 0],
    [5, 6, 0],
  ],
];
/**
 * Rung 2 by slot: (0) pack with a remainder, 可以裝滿幾袋？; (1) pack, 還剩下幾顆？;
 * (2) share with a remainder, 每隻分到幾顆？; (3) either, 還剩下幾顆？ — sometimes 0.
 */
const MIXED: Array<Array<{ mode: Mode; ask: Ask; shape: Shape }>> = [
  [
    { mode: 'pack', ask: 'bags', shape: [3, 4, 2] },
    { mode: 'pack', ask: 'bags', shape: [2, 5, 1] },
    { mode: 'pack', ask: 'bags', shape: [5, 3, 2] },
    { mode: 'pack', ask: 'bags', shape: [3, 5, 1] },
  ],
  [
    { mode: 'pack', ask: 'left', shape: [3, 4, 1] },
    { mode: 'pack', ask: 'left', shape: [4, 3, 2] },
    { mode: 'pack', ask: 'left', shape: [5, 4, 3] },
    { mode: 'pack', ask: 'left', shape: [2, 5, 1] },
  ],
  [
    { mode: 'share', ask: 'each', shape: [3, 4, 1] },
    { mode: 'share', ask: 'each', shape: [2, 5, 1] },
    { mode: 'share', ask: 'each', shape: [4, 3, 2] },
    { mode: 'share', ask: 'each', shape: [3, 5, 2] },
  ],
  [
    { mode: 'pack', ask: 'left', shape: [3, 4, 0] },
    { mode: 'share', ask: 'left', shape: [3, 4, 2] },
    { mode: 'share', ask: 'left', shape: [2, 5, 0] },
    { mode: 'pack', ask: 'left', shape: [4, 5, 2] },
  ],
];
/** Rung 3 by slot (pack, share, pack, share): even, a little bigger. */
const THINK: Array<Array<{ mode: Mode; shape: Shape }>> = [
  [
    { mode: 'pack', shape: [4, 5, 0] },
    { mode: 'pack', shape: [3, 5, 0] },
    { mode: 'pack', shape: [5, 4, 0] },
  ],
  [
    { mode: 'share', shape: [3, 5, 0] },
    { mode: 'share', shape: [4, 5, 0] },
    { mode: 'share', shape: [2, 6, 0] },
  ],
  [
    { mode: 'pack', shape: [5, 6, 0] },
    { mode: 'pack', shape: [4, 6, 0] },
    { mode: 'pack', shape: [2, 5, 0] },
  ],
  [
    { mode: 'share', shape: [4, 6, 0] },
    { mode: 'share', shape: [3, 4, 0] },
    { mode: 'share', shape: [4, 3, 0] },
  ],
];

/** A short key: two tasks with the same key look the same to the child. */
export const taskKey = (t: PackTask) => `${t.kind}:${t.mode}:${t.ask}:${t.thing}:${t.unit}:${t.total}`;

function build(kind: PackKind, mode: Mode, ask: Ask, thing: Thing, [unit, q, r]: Shape, slip: 1 | -1): PackTask {
  const base = { kind, mode, ask, thing, unit, total: unit * q + r };
  return { ...base, options: packOptions(base, slip) };
}

/** The task for one slot (0 … PACK_PIECE − 1) of a piece on `level`; never the same as `prev`. */
export function packTask(level: number, seed: number, slot: number, prev?: PackTask): PackTask {
  const rung = clampPackLevel(level);
  const i = Math.max(0, Math.min(PACK_PIECE - 1, Math.floor(slot) || 0));
  const rand = seededRandom(seed * 7 + i);
  const make = (): PackTask => {
    // the first task of the first rung is the brief's 12 strawberries for 3 frogs
    const thing: Thing = rung === 0 && i === 0 ? 'strawberry' : pick(rand, THINGS);
    if (rung === 0) return build('deal', 'share', 'each', thing, pick(rand, DEAL[i]), sign(rand));
    if (rung === 1) return build('pack', 'pack', 'bags', thing, pick(rand, PACK[i]), sign(rand));
    if (rung === 2) {
      const m = pick(rand, MIXED[i]);
      return build('mixed', m.mode, m.ask, thing, m.shape, sign(rand));
    }
    const m = pick(rand, THINK[i]);
    return build('think', m.mode, m.mode === 'share' ? 'each' : 'bags', thing, m.shape, sign(rand));
  };
  let t = make();
  for (let k = 0; k < 24 && prev && taskKey(t) === taskKey(prev); k++) t = make();
  return t;
}

/** Whether a task belongs on a rung (a saved state of another rung starts over). */
export const fitsRung = (t: PackTask, level: number) => PACK_KINDS.indexOf(t.kind) === clampPackLevel(level);

/* ------------------------------------------------------------ checking */

const int = (k: unknown, lo: number, hi: number): k is number => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;

/** A saved task we can show again, or false. */
export function isPackTask(raw: unknown): raw is PackTask {
  const t = raw as PackTask | undefined;
  if (!t || typeof t !== 'object' || !PACK_KINDS.includes(t.kind) || !THINGS.includes(t.thing)) return false;
  if (t.mode !== 'share' && t.mode !== 'pack') return false;
  if (!int(t.unit, 2, t.mode === 'share' ? 4 : 6) || !int(t.total, 1, MAX_TOTAL)) return false;
  const q = fullSteps(t);
  const r = leftOver(t);
  if (q < 3 || q > MAX_STEPS || q === t.unit || q === 2 * t.unit || q === r) return false;
  const asks: Ask[] = t.mode === 'share' ? ['each', 'left'] : ['bags', 'left'];
  if (!asks.includes(t.ask)) return false;
  // rungs 0, 1 and 3 come out even and ask for the share or the bags
  if (t.kind !== 'mixed' && (r !== 0 || t.ask === 'left')) return false;
  if (t.kind === 'deal' && t.mode !== 'share') return false;
  if (t.kind === 'pack' && t.mode !== 'pack') return false;
  const o = t.options;
  return Array.isArray(o) && o.length === 3 && o.every((k, n) => int(k, 0, 99) && (n === 0 || o[n - 1] < k)) && o.includes(answerOf(t));
}

/** The answer options as the child sees them: 4 袋 · 4 顆. */
export function packChoices(t: PackTask): Array<{ value: string; label: string }> {
  const unit = t.ask === 'bags' ? '袋' : THING_WORDS[t.thing].unit;
  return t.options.map((n) => ({ value: String(n), label: `${n} ${unit}` }));
}

/* ----------------------------------------------------------- the words */

/** The question. */
export function askText(t: PackTask): string {
  const w = THING_WORDS[t.thing];
  if (t.kind === 'think') return t.mode === 'pack' ? `每袋 ${t.unit} ${w.unit}，${t.total} ${w.unit}可以裝幾袋？` : `${t.total} ${w.unit}平分給 ${t.unit} 隻青蛙，每隻分到幾${w.unit}？`;
  if (t.ask === 'each') return `每隻青蛙分到幾${w.unit}？`;
  if (t.ask === 'bags') return t.kind === 'mixed' ? '可以裝滿幾袋？' : '可以裝幾袋？';
  return t.mode === 'pack' ? `裝好袋子以後，還剩下幾${w.unit}？` : `平分以後，還剩下幾${w.unit}？`;
}

/** Rung 3: the multiplication to think with, in the order 每份 × 份數 (4 × 幾 = 20？ · 幾 × 3 = 18？). */
export function thinkLine(t: PackTask): string | null {
  if (t.kind !== 'think') return null;
  return t.mode === 'pack' ? `${t.unit} × 幾 = ${t.total}？` : `幾 × ${t.unit} = ${t.total}？`;
}

/** Said when the task appears. */
export function lookLine(t: PackTask): string {
  if (t.kind === 'think') return `${askText(t)}想一想：${thinkLine(t)}`;
  return `${setupWords(t)}。${askText(t)}`;
}

/** What happened, said under the picture after a press. */
export type LastMove = 'step' | 'undo' | null;

/**
 * The status line under the picture: what happened and whether there is
 * more to do — never a number that changes while the child acts, and never
 * the answer. When the question is 還剩下幾顆, the end is said the same way
 * whether or not something is left (「發完了」 would answer 0).
 */
export function statusLine(t: PackTask, steps: number, last: LastMove): string {
  const w = THING_WORDS[t.thing];
  const share = t.mode === 'share';
  const more = steps < fullSteps(t);
  let did = '';
  if (last === 'step') did = share ? `每隻青蛙都多了一${w.unit}。` : '裝好一袋了。';
  else if (last === 'undo') did = share ? '拿回來一圈。' : '拿回來一袋。';
  else if (steps === 0) return share ? `按「${stepLabel(t)}」，每隻青蛙各拿一${w.unit}。` : `按「裝一袋」，一次裝 ${t.unit} ${w.unit}。`;
  if (more) return `${did}${share ? '還可以再發一圈。' : '還可以再裝一袋。'}`;
  if (t.ask === 'left') return `${did}${share ? '不能再發一圈了。' : '不能再裝一袋了。'}`;
  if (leftOver(t) === 0) return `${did}${share ? '發完了，籃子裡沒有了。' : '裝完了，籃子裡沒有了。'}`;
  return `${did}${share ? `剩下的不夠每隻再發一${w.unit}了。` : '剩下的不夠裝一袋了。'}`;
}

/** The result in words: 每隻青蛙分到 4 顆 · 裝了 4 袋，剩下 2 顆. */
function resultWords(t: PackTask): string {
  const w = THING_WORDS[t.thing];
  const q = fullSteps(t);
  const r = leftOver(t);
  const left = r > 0 ? `，剩下 ${r} ${w.unit}` : '，沒有剩下';
  return t.mode === 'share' ? `每隻青蛙分到 ${q} ${w.unit}${left}` : `裝了 ${q} 袋${left}`;
}

/**
 * The picture in words (its name, and what a tap reads): the task, never the
 * result until the answer is found.
 */
export function pictureLabel(t: PackTask, solved = false): string {
  return `${setupWords(t)}。${solved ? `${resultWords(t)}。` : ''}`;
}

/** 4 × 3 = 12 (share: 每隻 × 隻數) · 3 × 4 = 12 (pack: 每袋 × 袋數), and + 2 = 14 with a remainder. */
export function equationWords(t: PackTask): string {
  const q = fullSteps(t);
  const r = leftOver(t);
  const eq = t.mode === 'share' ? `${q} × ${t.unit} = ${q * t.unit}` : `${t.unit} × ${q} = ${q * t.unit}`;
  return r > 0 ? `${eq}，${q * t.unit} + ${r} = ${t.total}` : eq;
}

/** Hints, level 1 → 5. Only level 5 names the answer. */
export function packHints(t: PackTask): string[] {
  const w = THING_WORDS[t.thing];
  const u = w.unit;
  const n = t.unit;
  const q = fullSteps(t);
  const r = leftOver(t);
  const T = t.total;
  if (t.kind === 'think') {
    if (t.mode === 'pack')
      return [
        `每袋 ${n} ${u}：裝 1 袋是 ${n} ${u}。要裝到 ${T} ${u}。`,
        `想一想乘法：${n} × 幾 = ${T}？可以${skipCount(n)}，數到 ${T}。`,
        `我把籃子裡的${w.name} ${n} ${u} ${n} ${u}圈起來，裝好的袋子下面也寫上數到那裡是幾${u}。`,
        `${n} × 1 = ${n}，${n} × 2 = ${2 * n}，再往下想：${n} × 幾 = ${T}？`,
        `${listed(n, q)}：${n} × ${q} = ${T}。每袋 ${n} ${u}，${T} ${u}可以裝 ${q} 袋。`,
      ];
    return [
      `${n} 隻青蛙，每隻 1 ${u}是 ${n} ${u}。要分完 ${T} ${u}。`,
      `想一想乘法：每隻幾${u}，${n} 隻青蛙一共是 ${T} ${u}？幾 × ${n} = ${T}？`,
      `我把籃子裡的${w.name} ${n} ${u} ${n} ${u}圈起來：一個圈是每隻發一${u}。`,
      `1 × ${n} = ${n}，2 × ${n} = ${2 * n}，再往下想：幾 × ${n} = ${T}？`,
      `${q} × ${n} = ${T}：每隻 ${q} ${u}，${n} 隻青蛙一共 ${T} ${u}。每隻青蛙分到 ${q} ${u}。`,
    ];
  }
  const tail = equationWords(t);
  if (t.mode === 'share') {
    if (t.ask === 'left')
      return [
        `先看看：有 ${T} ${u}${w.name}，${n} 隻青蛙。平分好以後，看看籃子裡還有沒有。`,
        `按「${stepLabel(t)}」，每隻青蛙各拿一${u}；發到不夠每隻再發一${u}。還在籃子裡的就是剩下的。`,
        `我把籃子裡的${w.name} ${n} ${u} ${n} ${u}圈起來：一個圈發一圈，沒有被圈起來的就是剩下的。`,
        `每隻 1 ${u}要 ${n} ${u}，每隻 2 ${u}要 ${2 * n} ${u}。一直發下去，發到剩下的比 ${n} ${u}少。`,
        `發了 ${q} 圈：每隻青蛙 ${q} ${u}，用了 ${q * n} ${u}，${r > 0 ? `剩下 ${r} ${u}` : '沒有剩下'}。${tail}。`,
      ];
    return [
      `先看看：有 ${T} ${u}${w.name}，${n} 隻青蛙。每隻青蛙都要一樣多。`,
      `按「${stepLabel(t)}」，每隻青蛙各拿一${u}；發完一圈再發下一圈，發到不能再發。`,
      `我把籃子裡的${w.name} ${n} ${u} ${n} ${u}圈起來：一個圈是發一圈要用的。`,
      `每隻 1 ${u}要 ${n} ${u}，每隻 2 ${u}要 ${2 * n} ${u}。每隻再多 1 ${u}，就再用 ${n} ${u}。${T} ${u}可以發幾圈呢？`,
      `一圈一圈發，發了 ${q} 圈：每隻青蛙分到 ${q} ${u}${r > 0 ? `，剩下 ${r} ${u}不夠再發一圈` : ''}。${tail}。`,
    ];
  }
  if (t.ask === 'left')
    return [
      `先看看：有 ${T} ${u}${w.name}，每袋要裝 ${n} ${u}。裝好袋子以後，看看籃子裡還有沒有。`,
      `按「裝一袋」，一次裝 ${n} ${u}，裝到剩下的不夠一袋。還在籃子裡的就是剩下的。`,
      `我把籃子裡的${w.name} ${n} ${u} ${n} ${u}圈起來：一個圈裝一袋，沒有被圈起來的就是剩下的。`,
      `裝 1 袋用 ${n} ${u}，裝 2 袋用 ${2 * n} ${u}。一直裝下去，裝到剩下的比 ${n} ${u}少。`,
      `${listed(n, q)}：裝了 ${q} 袋，用了 ${q * n} ${u}，${r > 0 ? `剩下 ${r} ${u}` : '沒有剩下'}。${tail}。`,
    ];
  return [
    `先看看：有 ${T} ${u}${w.name}，每袋要裝 ${n} ${u}。${t.kind === 'mixed' ? '裝不滿的袋子不算。' : ''}`,
    `按「裝一袋」，一次拿 ${n} ${u}裝進一個袋子，裝到不能再裝，再數有幾袋。`,
    `我把籃子裡的${w.name} ${n} ${u} ${n} ${u}圈起來：一個圈剛好裝一袋。`,
    `裝 1 袋用 ${n} ${u}，裝 2 袋用 ${2 * n} ${u}。每多裝一袋，就再用 ${n} ${u}。${T} ${u}可以裝幾袋呢？`,
    `${n} ${u} ${n} ${u}裝：${listed(n, q)}，裝了 ${q} 袋${r > 0 ? `，剩下 ${r} ${u}不夠裝一袋` : ''}。${tail}。`,
  ];
}

/**
 * After a confirmed answer that does not match: what the chosen number is
 * (an observation of the math, never a guess at why), and never the answer.
 */
export function retryLine(t: PackTask, chosen: string): string {
  const w = THING_WORDS[t.thing];
  const u = w.unit;
  const c = Number(chosen);
  const n = t.unit;
  const q = fullSteps(t);
  if (t.ask === 'left') {
    const pick = `你選了 ${c} ${u}。`;
    if (t.mode === 'pack') {
      if (c === q) return `${pick}${q} 是裝了幾袋；要找的是沒有裝進袋子、還在籃子裡的有幾${u}。`;
      if (c === n) return `${pick}${n} ${u}可以再裝滿一袋；剩下的不夠裝一袋，比 ${n} ${u}少。`;
      return `${pick}再看看籃子裡，沒有裝進袋子的有幾${u}。`;
    }
    if (c === q) return `${pick}${q} 是每隻青蛙分到幾${u}；要找的是平分以後，還在籃子裡的有幾${u}。`;
    if (c === n) return `${pick}${n} ${u}可以每隻再發一${u}；剩下的不夠每隻再發一${u}，比 ${n} ${u}少。`;
    return `${pick}再看看籃子裡，沒有發出去的有幾${u}。`;
  }
  if (t.ask === 'each') {
    if (c === n) return `你選了 ${c} ${u}。${n} 是有幾隻青蛙；要找的是每一隻青蛙分到幾${u}。`;
    const need = c * n;
    if (need > t.total) return `你選了 ${c} ${u}。每隻 ${c} ${u}的話，${n} 隻青蛙要 ${need} ${u}，可是只有 ${t.total} ${u}。`;
    return `你選了 ${c} ${u}。每隻 ${c} ${u}的話，${n} 隻青蛙只用了 ${need} ${u}，剩下的還夠每隻再發一${u}。`;
  }
  if (c === n) return `你選了 ${c} 袋。${n} 是每袋裝幾${u}；要找的是可以裝幾袋。`;
  const need = c * n;
  if (need > t.total) return `你選了 ${c} 袋。${c} 袋、每袋 ${n} ${u}，要 ${need} ${u}，可是只有 ${t.total} ${u}${leftOver(t) > 0 ? '；裝不滿的袋子不算' : ''}。`;
  return `你選了 ${c} 袋。${c} 袋、每袋 ${n} ${u}，只用了 ${need} ${u}，剩下的還夠再裝一袋。`;
}

/** Said (and shown) after the answer is found: the math, with the multiplication. */
export function foundLine(t: PackTask): string {
  if (t.kind === 'think') return packHints(t)[4];
  return `${setupWords(t)}：${resultWords(t)}。${equationWords(t)}。`;
}

/** The finding at the end of a piece on `level` (a math idea; the shell adds 剛剛你發現了). */
export function findingLine(level: number): string {
  switch (clampPackLevel(level)) {
    case 0:
      return '一圈一圈發，每隻一樣多：12 顆平分給 3 隻青蛙，每隻 4 顆，4 × 3 = 12。';
    case 1:
      return '每袋 3 顆，12 顆可以裝 4 袋：3 × 4 = 12。';
    case 2:
      return '裝不滿一袋的是剩下的：14 顆、每袋 3 顆，裝 4 袋，剩下 2 顆。';
    default:
      return '分裝也可以用乘法想：每袋 4 顆，4 × 5 = 20，所以 20 顆可以裝 5 袋。';
  }
}

/* --------------------------------------------------- what the board shows */

/** Things still in the basket after `steps` rounds or bags. */
export const inBasket = (t: PackTask, steps: number) => t.total - Math.max(0, Math.min(steps, fullSteps(t))) * t.unit;

/**
 * Rung 3, hint 3 and after the answer: the running totals under the packed
 * bags (4、8、12). Never more bags than the child packed.
 */
export function bagTags(t: PackTask, steps: number, hint: number, solved: boolean): number[] {
  if (t.kind !== 'think' || t.mode !== 'pack' || (!solved && hint < 3)) return [];
  return runningTotals(t.unit, Math.min(steps, fullSteps(t)));
}

/** The text a screen reader gets for the bag tags before the answer (the same numbers, no more). */
export function tagsWords(t: PackTask, steps: number, hint: number, solved: boolean): string {
  const tags = bagTags(t, steps, hint, solved);
  return solved || tags.length === 0 ? '' : `裝好的袋子下面寫著：${tags.join('、')}。`;
}
