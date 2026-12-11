// 走步道 — the linear number board game, as pure functions.
//
// Why a straight path: in Siegler & Ramani (2008, 2009) four 15-minute
// sessions of a LINEAR number board game (not a circular one) improved
// preschoolers' number-line estimation, counting on and magnitude
// comparison, and counting on from the current square while moving helped
// most. So the game keeps three things: a linear board (small left, big
// right), saying each number you land on, and counting on from where you are.
//
// Everything here is deterministic given an injected random source, so the
// game and its tests share one source of truth.
import type { SkillStatus } from '../assessment/skillStatus';

/** A random source in [0, 1). Inject a fixed one in tests. */
export type Rng = () => number;

export type ShoePathLevel = 0 | 1 | 2;

export interface ShoePathBoard {
  /** the start stone (the frog stands here before the first roll) */
  from: number;
  /** the end stone */
  to: number;
  /** 'row' = one straight row; 'hundred' = rows of ten like a hundred chart */
  layout: 'row' | 'hundred';
}

/** The ladder, for grown-ups (GameDef.levels). */
export const SHOE_PATH_LEVELS = ['1～10', '1～20', '1～100'];

export const SHOE_PATH_BOARDS: readonly ShoePathBoard[] = [
  { from: 0, to: 10, layout: 'row' },
  { from: 0, to: 20, layout: 'row' },
  { from: 0, to: 100, layout: 'hundred' },
];

export function clampLevel(level: number): ShoePathLevel {
  if (!Number.isFinite(level) || level <= 0) return 0;
  return level >= 2 ? 2 : 1;
}

export function boardFor(level: number): ShoePathBoard {
  return SHOE_PATH_BOARDS[clampLevel(level)];
}

/** An ordinary six-sided die. */
export const DIE_FACES = 6;

/** Roll a die: 1 … faces, each equally likely. */
export function rollDie(rng: Rng, faces = DIE_FACES): number {
  const r = Math.floor(rng() * faces) + 1;
  return Math.min(faces, Math.max(1, r));
}

/** The frog never walks past the end stone: reaching it ends the piece. */
export function landingOf(from: number, roll: number, end: number): number {
  return Math.min(end, from + roll);
}

/** True when the roll is more than the stones left (the frog stops at the end). */
export function overshoots(from: number, roll: number, end: number): boolean {
  return from + roll > end;
}

/**
 * The counting-on script: the numbers said while walking, one per step.
 * From 4 with a 3: [5, 6, 7]. Counting starts at the NEXT stone, never the
 * one the frog stands on (counting the start stone is the classic slip).
 */
export function countOnScript(from: number, roll: number, end: number): number[] {
  const out: number[] = [];
  for (let v = from + 1; v <= landingOf(from, roll, end); v++) out.push(v);
  return out;
}

/** The frog's line at the start of a move. */
export function countOnLine(from: number): string {
  return `從 ${from} 開始，往上數！`;
}

/**
 * Ask 「會走到幾？」 before walking from the second turn on (the very first
 * turn is the frog showing how the game goes), and always from level 1 on.
 */
export function asksPrediction(level: number, turnsPlayed: number): boolean {
  return level >= 1 || turnsPlayed >= 1;
}

/**
 * Three options for 「會走到幾？」, small → large, consecutive, one of them
 * the landing stone. The neighbours are the two slips worth seeing: one too
 * few (the start stone counted as "one") and one too many. Where the right
 * answer sits (left, middle, right) comes from `rng`, so position is no clue.
 * Options never go behind the frog unless the board leaves no room.
 * Returns null when the roll overshoots the end (the question would be odd).
 */
export function predictionOptions(from: number, roll: number, board: ShoePathBoard, rng: Rng): number[] | null {
  if (overshoots(from, roll, board.to)) return null;
  const land = from + roll;
  const fits = (lo: number) => [0, 1, 2].filter((i) => land - i >= lo && land - i + 2 <= board.to);
  let slots = fits(from);
  if (slots.length === 0) slots = fits(board.from);
  if (slots.length === 0) slots = [0];
  const idx = slots[Math.min(slots.length - 1, Math.floor(rng() * slots.length))];
  const first = land - idx;
  return [first, first + 1, first + 2];
}

/** Level 2 is a long journey: a piece is this many turns, from wherever the frog is. */
export const L2_PIECE_TURNS = 4;

/** Does the piece end after this move? */
export function pieceEnds(level: number, pos: number, turnsThisPiece: number): boolean {
  const board = boardFor(level);
  if (pos >= board.to) return true;
  return clampLevel(level) === 2 && turnsThisPiece >= L2_PIECE_TURNS;
}

/** Where the next piece starts: level 2 carries on along the hundred path. */
export function nextPieceStart(level: number, pos: number): number {
  const board = boardFor(level);
  return clampLevel(level) === 2 && pos < board.to ? pos : board.from;
}

/**
 * The finding at the end of a piece (one sentence, the math just done).
 * 「從 1 走到 10，每走一步就多 1。」 When the walk crossed a ten, add the
 * decade change: 「…；10 再走一步就是 11。」
 */
export function pathFinding(start: number, end: number): string {
  const first = Math.max(1, start);
  const base = `從 ${first} 走到 ${end}，每走一步就多 1`;
  let ten = Math.floor((end - 1) / 10) * 10;
  if (ten < first || ten < 10) ten = 0;
  return ten ? `${base}；${ten} 再走一步就是 ${ten + 1}。` : `${base}。`;
}

/**
 * Five levels of help for 「會走到幾？」 (CLAUDE.md §7):
 * 1 look where the frog is · 2 count on from here · 3 the die's dots beside
 * the next stones · 4 the frog takes the first step · 5 walk it together.
 * Never "答錯了"; level 5 is the full explanation.
 */
export function predictionHints(from: number, roll: number): string[] {
  const script = countOnScript(from, roll, Number.MAX_SAFE_INTEGER);
  const land = from + roll;
  return [
    `青蛙現在站在 ${from}。`,
    `從 ${from} 開始，往上數 ${roll} 步。`,
    `骰子有 ${roll} 個點，一格放一個點。`,
    `青蛙先走一步，走到 ${from + 1}。`,
    `我們一起數：${script.join('、')}。走到 ${land}。`,
  ];
}

/** Skills a prediction shows (activities.ts lists A3, B4, B5 for this game). */
export const PREDICTION_SKILLS = ['B5', 'B4'];

/**
 * Starting rung from the child's records. Conservative: the longer paths
 * need several independent records, not one lucky answer. The game itself
 * also climbs at most one rung per piece (see the game's new-piece logic).
 */
export function pickShoePathLevel(statusOf: (skillId: string) => SkillStatus): ShoePathLevel {
  const b4 = statusOf('B4');
  const b5 = statusOf('B5');
  if (b4 === 'independent' && b5 === 'independent') return 2;
  if (b4 === 'independent' || b5 === 'independent') return 1;
  return 0;
}
