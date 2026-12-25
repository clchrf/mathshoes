// Pure logic for 一眼看 (firefly-glance, BLUEPRINT §6 game #3): fireflies light
// up in a five / ten structure and the child says how many — or how many more
// make ten — at a glance. No timers anywhere: the child lights them, turns
// them off and lights them again as often as they like.
//
// Rungs (FIREFLY_LEVELS):
//   0  1–5 as dice faces or in a row of five (A1: see small amounts)
//   1  6–10 in a ten-frame: a full top row of five plus N (C3: five as a helper)
//   2  "還差幾隻到十？" on a ten-frame (C4 ten as a helper, C5 complements)
//
// Every sentence here is built so that hints 1–4 and the retry line never
// name the answer (CLAUDE.md §4 不洩漏答案); only hint 5 (完整說明) and the
// lines said after a confirm do. Numbers are written as digits: the speech
// manager reads them in Taiwan Mandarin ("2 隻" → 兩隻).

export type FireflyLayout = 'dice' | 'five' | 'ten';
export type FireflyAsk = 'howMany' | 'toTen';

export interface FireflyTask {
  /** how many fireflies light up */
  n: number;
  layout: FireflyLayout;
  ask: FireflyAsk;
  /** answer choices: contiguous, ascending (small → large, left → right) */
  options: number[];
}

/** For grown-ups (GameDef.levels). */
export const FIREFLY_LEVELS = ['1～5（骰子、一排五格）', '6～10（五和幾）', '還差幾隻到 10'];
/** Tasks in one short piece. */
export const FIREFLY_PIECE = 4;
/** Skills observed on each rung. */
export const FIREFLY_SKILLS: string[][] = [['A1'], ['C3'], ['C4', 'C5']];

interface LevelSpec {
  ask: FireflyAsk;
  numbers: number[];
  optionCount: number;
  min: number;
  max: number;
}

const LEVELS: LevelSpec[] = [
  { ask: 'howMany', numbers: [1, 2, 3, 4, 5], optionCount: 3, min: 1, max: 6 },
  { ask: 'howMany', numbers: [6, 7, 8, 9, 10], optionCount: 4, min: 4, max: 10 },
  // 5 is left out: "the top row is five" would also name the dark row (the answer)
  { ask: 'toTen', numbers: [4, 6, 7, 8, 9], optionCount: 4, min: 1, max: 8 },
];

export const clampFireflyLevel = (level: number) => Math.max(0, Math.min(LEVELS.length - 1, Math.round(level) || 0));

/* ------------------------------------------------------------------ cells */

/** A firefly's place, in cells (one cell = one firefly pitch). */
export interface Cell {
  x: number;
  y: number;
}

/** Standard die faces on a 3×3 grid, reading order (same as manipulatives DICE_PIPS). */
const DICE: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
};

/**
 * Every firefly drawn for a task, lit or not, in fill order.
 * dice: only the n fireflies of the face; five: a row of 5; ten: 2 rows of 5,
 * top row first (ten-frame order).
 */
export function fireflyCells(layout: FireflyLayout, n: number): Cell[] {
  if (layout === 'dice') {
    const face = DICE[n];
    if (!face) throw new Error(`dice layout holds 1–5 fireflies, got ${n}`);
    return face.map(([x, y]) => ({ x, y }));
  }
  if (layout === 'five') {
    if (n < 0 || n > 5) throw new Error(`five layout holds 0–5 fireflies, got ${n}`);
    return Array.from({ length: 5 }, (_, i) => ({ x: i, y: 0 }));
  }
  if (n < 0 || n > 10) throw new Error(`ten layout holds 0–10 fireflies, got ${n}`);
  return Array.from({ length: 10 }, (_, i) => ({ x: i % 5, y: Math.floor(i / 5) }));
}

/** Indices (fill order) of the cells that light up. */
export function litCells(task: Pick<FireflyTask, 'layout' | 'n'>): number[] {
  return Array.from({ length: task.n }, (_, i) => i);
}

export function fireflyAnswer(task: Pick<FireflyTask, 'ask' | 'n'>): number {
  return task.ask === 'toTen' ? 10 - task.n : task.n;
}

/* ----------------------------------------------------------------- groups */

/** One outlined part of the picture. `lit: false` = a part made of dark cells (drawn dashed). */
export interface CellGroup {
  cells: number[];
  lit: boolean;
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

/** Split cell indices into runs that sit next to each other in one row. */
export function rowRuns(cells: Cell[], indices: number[]): number[][] {
  const runs: number[][] = [];
  for (const i of indices) {
    const last = runs[runs.length - 1];
    const prev = last?.[last.length - 1];
    if (last && prev !== undefined && cells[prev].y === cells[i].y && cells[i].x === cells[prev].x + 1) last.push(i);
    else runs.push([i]);
  }
  return runs;
}

function diceGroups(n: number): CellGroup[] {
  switch (n) {
    case 4:
      return [{ cells: [0, 1], lit: true }, { cells: [2, 3], lit: true }];
    case 5:
      return [{ cells: [0, 1], lit: true }, { cells: [2], lit: true }, { cells: [3, 4], lit: true }];
    default:
      // 1 (the centre), 2 and 3 (one diagonal)
      return [{ cells: range(0, n), lit: true }];
  }
}

function darkRuns(task: FireflyTask): CellGroup[] {
  const cells = fireflyCells(task.layout, task.n);
  return rowRuns(cells, range(task.n, cells.length)).map((r) => ({ cells: r, lit: false }));
}

/**
 * The structure outlined after a confirm: the five and the rest
 * ("5 和 2"), the dice parts, or the lit and dark parts of a row / frame.
 */
export function structureGroups(task: FireflyTask): CellGroup[] {
  if (task.layout === 'dice') return diceGroups(task.n);
  const cells = fireflyCells(task.layout, task.n);
  const lit = rowRuns(cells, litCells(task)).map((r) => ({ cells: r, lit: true }));
  if (task.layout === 'ten' && task.ask === 'howMany') return lit;
  return [...lit, ...darkRuns(task)];
}

/**
 * What the stage outlines as a picture hint (level 3) and after a
 * non-matching answer: the full five (ten-frame), the dice parts, or the lit
 * and dark parts of a row. Never labelled with a number.
 */
export function guideGroups(task: FireflyTask): CellGroup[] {
  if (task.layout === 'ten' && task.ask === 'howMany') return [{ cells: range(0, 5), lit: true }];
  if (task.layout === 'ten') {
    const five = task.n >= 5 ? [{ cells: range(0, 5), lit: true }] : [];
    return [...five, ...darkRuns(task)];
  }
  return structureGroups(task);
}

/* ---------------------------------------------------------------- options */

/**
 * `count` contiguous numbers inside [min, max] that contain `answer`,
 * ascending. `shift` (0…count−1) is where the answer would sit; the window is
 * clamped to the range, so near the edges the answer moves to the side.
 */
export function answerOptions(answer: number, min: number, max: number, count: number, shift: number): number[] {
  if (answer < min || answer > max) throw new Error(`answer ${answer} is outside ${min}–${max}`);
  const size = Math.min(count, max - min + 1);
  const s = Math.max(0, Math.min(size - 1, Math.floor(shift)));
  const start = Math.max(min, Math.min(max - size + 1, answer - s));
  return range(start, start + size);
}

/* ------------------------------------------------------------- generation */

/** Small deterministic PRNG (mulberry32): the same seed gives the same task. */
export function seededRandom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A new task for `level`, never the same number as the one just played. */
export function fireflyTask(level: number, seed: number, prevN?: number): FireflyTask {
  const spec = LEVELS[clampFireflyLevel(level)];
  const rand = seededRandom(seed);
  const pool = spec.numbers.filter((k) => k !== prevN);
  const n = pool[Math.floor(rand() * pool.length)];
  let layout: FireflyLayout = 'ten';
  if (spec.ask === 'howMany' && n <= 5) layout = n <= 2 ? 'dice' : rand() < 0.5 ? 'dice' : 'five';
  const task = { n, layout, ask: spec.ask, options: [] as number[] };
  task.options = answerOptions(fireflyAnswer(task), spec.min, spec.max, spec.optionCount, rand() * spec.optionCount);
  return task;
}

/* ------------------------------------------------------------------ words */

/** The question (shown and read after the fireflies light up). */
export function askLine(task: FireflyTask): string {
  return task.ask === 'toTen' ? '還差幾隻到 10？' : '有幾隻？';
}

function diceWords(n: number, end: string): string {
  switch (n) {
    case 1:
      return `中間 1 隻，是 1${end}`;
    case 4:
      return `2 隻和 2 隻，是 4${end}`;
    case 5:
      return `2 隻和 2 隻，中間再 1 隻，是 5${end}`;
    default:
      return `斜斜的 ${n} 隻，是 ${n}${end}`;
  }
}

/** What 點點 says after a matching confirm: the structure, then the number. */
export function foundLine(task: FireflyTask): string {
  const { n } = task;
  if (task.ask === 'toTen') return `${n} 和 ${10 - n}，是 10！`;
  if (task.layout === 'ten') return `5 和 ${n - 5}，是 ${n}！`;
  if (task.layout === 'five') return n === 5 ? '一整排，是 5！' : `差 ${5 - n} 隻就排滿，是 ${n}！`;
  return diceWords(n, '！');
}

/** The finding of a short piece (GameApi.finishPiece), from its last task. */
export function findingLine(task: FireflyTask): string {
  const { n } = task;
  if (task.ask === 'toTen') return `亮了 ${n} 隻，再 ${10 - n} 隻就滿 10。`;
  if (task.layout === 'ten') return n === 10 ? '上面一排是 5，下面一排也是 5，是 10。' : `上面一排是 5，再多 ${n - 5} 隻，是 ${n}。`;
  if (task.layout === 'five') return n === 5 ? '一整排排滿了，是 5。' : `一排 5 格，差 ${5 - n} 隻就排滿，是 ${n}。`;
  return diceWords(n, '。');
}

/** After a non-matching confirm: look again at the structure (never the total). */
export function retryLine(task: FireflyTask): string {
  if (task.ask === 'toTen') return '我們再看看：沒亮的框起來了。';
  if (task.layout === 'ten') return '我們再看看：上面那排是 5 隻。';
  if (task.layout === 'five') return '我們再看看，有沒有空的地方？';
  return '我們再看看，排成什麼形狀？';
}

/**
 * Five hint levels (CLAUDE.md §7): 1 look at the full row → 2 the top row is
 * five → 3 the five-bracket on the stage → 4 count the extra ones together →
 * 5 say it together. Levels 1–4 never name the answer.
 */
export function fireflyHints(task: FireflyTask): string[] {
  const { n } = task;
  if (task.ask === 'toTen') {
    return [
      '看看哪些螢火蟲還沒有亮。',
      '亮的和沒亮的合起來，就是 10 隻。',
      '沒亮的框起來了。',
      n >= 5 ? `上面那排是 5，下面亮了 ${n - 5} 隻。` : `上面那排亮了 ${n} 隻，還沒排滿。`,
      `${n} 和 ${10 - n}，合起來是 10，還差 ${10 - n} 隻。`,
    ];
  }
  if (task.layout === 'ten') {
    return [
      '先看上面那排，排滿了嗎？',
      '上面那排排滿了，就是 5 隻。',
      '框起來的是 5 隻。下面呢？',
      n === 10 ? '下面那排也排滿了。' : `我們一起數下面的：${COUNT_WORDS.slice(0, n - 5).join('、')}。`,
      `5 和 ${n - 5}，合起來是 ${n}。`,
    ];
  }
  if (task.layout === 'five') {
    return [
      '看看這排螢火蟲，排滿了嗎？',
      n === 5 ? '看看有沒有空的地方。' : '排滿是 5 隻。看看空了幾格。',
      n === 5 ? '亮的框起來了。' : '亮的和暗的，都框起來了。',
      n === 5 ? '沒有空的地方，整排都亮了。' : `有 ${5 - n} 個空格。`,
      n === 5 ? '整排都亮了，是 5。' : `差 ${5 - n} 隻就排滿，是 ${n}。`,
    ];
  }
  const shape: Record<number, [string, string]> = {
    1: ['框起來看看，在中間。', '只有中間這裡亮。'],
    2: ['框起來看看，斜斜的。', '上面角落一隻，下面角落一隻。'],
    3: ['框起來看看，斜斜的一條線。', '從上面的角，斜斜走到下面的角。'],
    4: ['框起來看看，上面和下面。', '上面 2 隻，下面也是 2 隻。'],
    5: ['框起來看看，上面、中間、下面。', '上面 2 隻，下面 2 隻，中間還有 1 隻。'],
  };
  return ['看看螢火蟲排成什麼形狀。', '像骰子上的點點，看出形狀就知道。', shape[n][0], shape[n][1], diceWords(n, '。')];
}

/** Counting words for "數下面的：一、二、三" (counting, so 二 not 兩). */
const COUNT_WORDS = ['一', '二', '三', '四', '五'];
