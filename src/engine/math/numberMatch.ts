// Pure logic for 同一個數 (number-match): one number, three looks — the
// numeral, a ten-frame of dots, a spot on the number line. The child is shown
// one look and picks the card that shows the SAME number in another look
// (triple-code / "number ↔ quantity ↔ position" links; see EVIDENCE.md).
//
// Rungs (NUMBER_MATCH_LEVELS):
//   0  numeral → ten-frame   1–10 (A6 數字和數量)
//   1  ten-frame → number line 1–10 (A6, B5 數線上的位置)
//   2  number line → numeral 1–10, only 0, 5, 10 written on the line (B5)
//
// No timers. Options keep a fixed order: small → large, left → right
// (CLAUDE.md §5). Hints 1–4 and the retry line never name the answer when
// the answer is hidden (the numeral of rung 2, the card of rungs 0–1); only
// hint 5 (完整說明) and the lines said after a confirm do. Numbers are written
// as digits: the speech manager reads them in Taiwan Mandarin.

export type Look = 'numeral' | 'frame' | 'line';

export interface MatchTask {
  n: number;
  /** what the child is shown */
  from: Look;
  /** what the options look like */
  to: Look;
  /** option numbers: contiguous, ascending (small → large, left → right) */
  options: number[];
}

/** For grown-ups (GameDef.levels). */
export const NUMBER_MATCH_LEVELS = ['數字 → 十格板（1～10）', '十格板 → 數線（1～10）', '數線 → 數字（1～10）'];
/** Tasks in one short piece. */
export const NUMBER_MATCH_PIECE = 4;
/** Skills observed on each rung. */
export const NUMBER_MATCH_SKILLS: string[][] = [['A6'], ['A6', 'B5'], ['B5']];

const RUNGS: Array<{ from: Look; to: Look; count: number }> = [
  { from: 'numeral', to: 'frame', count: 3 },
  { from: 'frame', to: 'line', count: 3 },
  { from: 'line', to: 'numeral', count: 4 },
];
const MIN = 1;
const MAX = 10;

export const clampMatchLevel = (level: number) => Math.max(0, Math.min(RUNGS.length - 1, Math.round(level) || 0));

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

/** `count` neighbouring numbers that hold `answer`, inside MIN–MAX, ascending. */
export function matchOptions(answer: number, count: number, shift: number): number[] {
  if (answer < MIN || answer > MAX) throw new Error(`answer ${answer} is outside ${MIN}–${MAX}`);
  const s = Math.max(0, Math.min(count - 1, Math.floor(shift)));
  const start = Math.max(MIN, Math.min(MAX - count + 1, answer - s));
  return Array.from({ length: count }, (_, i) => start + i);
}

/** A new task for `level`, never the same number as the one just played. */
export function matchTask(level: number, seed: number, prevN?: number): MatchTask {
  const rung = RUNGS[clampMatchLevel(level)];
  const rand = seededRandom(seed);
  const pool: number[] = [];
  for (let k = MIN; k <= MAX; k++) if (k !== prevN) pool.push(k);
  const n = pool[Math.floor(rand() * pool.length)];
  return { n, from: rung.from, to: rung.to, options: matchOptions(n, rung.count, rand() * rung.count) };
}

/* ------------------------------------------------------------------ words */

/** How a ten-frame of k looks, in words (never the total): 上面 5 個，下面 2 個. */
export function frameWords(k: number): string {
  if (k <= 5) return `上面一排 ${k} 個，下面沒有`;
  if (k === 10) return '上面一排 5 個，下面一排 5 個';
  return `上面一排 5 個，下面 ${k - 5} 個`;
}

/** Where the frog stands on a 0–10 line, in words, from the nearest written mark (0, 5 or 10). */
export function lineWords(k: number): string {
  if (k === 0 || k === 5 || k === 10) return `小青蛙站在 ${k} 的記號上`;
  if (k < 5) return k <= 2 ? `小青蛙在 0 的右邊第 ${k} 格` : `小青蛙在 5 的左邊第 ${5 - k} 格`;
  return k <= 7 ? `小青蛙在 5 的右邊第 ${k - 5} 格` : `小青蛙在 10 的左邊第 ${10 - k} 格`;
}

/** The option a child taps, read aloud and as its accessible name (never the total for pictures). */
export function optionWords(look: Look, k: number): string {
  if (look === 'frame') return frameWords(k);
  if (look === 'line') return lineWords(k);
  return String(k);
}

/** The question. */
export function askLine(task: MatchTask): string {
  if (task.to === 'frame') return `哪一個十格板是 ${task.n}？`;
  if (task.to === 'line') return '十格板有幾個，小青蛙就跳到哪裡。是哪一條數線？';
  return '小青蛙站在數線的哪一個數字？';
}

/** Said when the task appears: what to look at. */
export function lookLine(task: MatchTask): string {
  if (task.from === 'numeral') return `看看數字 ${task.n}，再找一找十格板。`;
  if (task.from === 'frame') return '看看十格板，再找一找數線。';
  return '看看小青蛙站在哪裡。';
}

/** Hints, level 1 → 5. Only level 5 names the answer when the answer is hidden. */
export function matchHints(task: MatchTask): string[] {
  const { n } = task;
  if (task.to === 'frame') {
    return [
      '每個十格板，先看上面那一排。',
      '上面一排裝滿，就是 5 個。',
      '比一比：哪一個十格板，上面滿了，下面還有幾個？',
      n <= 5 ? `${n} 比 5 小，上面那一排還沒有滿。` : `${n} 比 5 多，上面一排要滿，下面還有一些。`,
      `${n} 是 ${frameWords(n)}。`,
    ];
  }
  if (task.to === 'line') {
    return [
      '先數一數十格板：上面一排是 5 個。',
      '數線上有寫 0、5、10，可以從 5 開始找。',
      '看看每條數線上，小青蛙離 5 有幾格。',
      '十格板比 5 多幾個，小青蛙就在 5 的右邊第幾格；少幾個，就在左邊第幾格。',
      `十格板是 ${n} 個，所以${lineWords(n)}，那裡就是 ${n}。`,
    ];
  }
  return [
    '數線從 0 開始，往右越來越大。',
    '數線上寫了 0、5、10，先找到離小青蛙最近的那一個。',
    '從那個記號開始，一格一格數到小青蛙。',
    '往右數就要加，往左數就要減。',
    `${lineWords(n)}，所以是 ${n}。`,
  ];
}

/** After a confirmed option that does not match: the visible consequence, never the answer. */
export function retryLine(task: MatchTask, chosen: number): string {
  if (task.to === 'frame') return `你選的十格板是${frameWords(chosen)}。和數字 ${task.n} 一樣嗎？再看一次。`;
  if (task.to === 'line') return `你選的數線，${lineWords(chosen)}。再數一數十格板，看看一不一樣。`;
  return '再看看小青蛙站的地方，從最近的記號開始數。';
}

/** Said after the match. */
export function foundLine(task: MatchTask): string {
  const { n } = task;
  if (task.to === 'frame' || task.from === 'frame') return `數字 ${n}、十格板 ${n} 個、數線上的 ${n}，都是同一個數！`;
  return `數線上的 ${n} 和數字 ${n}，是同一個數！`;
}

/** What the child just did, for the end of a short piece. */
export function findingLine(task: MatchTask): string {
  if (task.to === 'frame') return '數字和十格板，可以是同一個數：先看上面那一排 5 個。';
  if (task.to === 'line') return '十格板有幾個，小青蛙就跳到數線的幾：從 5 開始找最快。';
  return '數線上的位置也是數字：從 0、5、10 開始數。';
}
