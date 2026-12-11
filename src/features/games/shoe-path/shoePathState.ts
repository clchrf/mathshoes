// 走步道 — the saved screen and every move on it, as pure functions, so the
// game can pause, reload and resume on exactly the same screen (GameApi
// `setState`), and the rules are testable without a browser.
//
// One turn:  roll  → (predict: 「會走到幾？」 select → 確定) → walk one stone
//            per press → the walk itself shows the result → next roll.
// A piece ends at the end stone (L0 1–10, L1 1–20) or after four turns on
// the hundred path (L2, which then carries on from the same stone).
import {
  asksPrediction,
  boardFor,
  clampLevel,
  landingOf,
  nextPieceStart,
  pieceEnds,
  predictionOptions,
  rollDie,
  type Rng,
  type ShoePathLevel,
} from '../../../engine/math/shoePath';

export type ShoePathPhase = 'roll' | 'predict' | 'walk' | 'arrived';

export interface ShoePathState {
  v: 1;
  level: ShoePathLevel;
  /** the stone the frog stands on */
  pos: number;
  /** where this piece started */
  pieceStart: number;
  /** moves finished in this piece */
  turns: number;
  /** moves finished in total (L0 asks 「會走到幾？」 from the second on) */
  played: number;
  phase: ShoePathPhase;
  /** the die; null before the first roll of a piece */
  roll: number | null;
  /** counts rolls, so the die settles once per roll (not on resume) */
  rolls: number;
  /** where the current (or last) move started */
  from: number;
  /** 「會走到幾？」 options for this move, or null when not asked */
  options: number[] | null;
  selected: number | null;
  /** the confirmed prediction */
  guess: number | null;
  /** hint level for this prediction (0 = none) */
  hint: number;
  /** set right before finishPiece: the next mount starts a new piece */
  fresh?: boolean;
}

export function newGame(level: number): ShoePathState {
  const lv = clampLevel(level);
  const start = boardFor(lv).from;
  return {
    v: 1,
    level: lv,
    pos: start,
    pieceStart: start,
    turns: 0,
    played: 0,
    phase: 'roll',
    roll: null,
    rolls: 0,
    from: start,
    options: null,
    selected: null,
    guess: null,
    hint: 0,
  };
}

const isInt = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x);
const PHASES: ShoePathPhase[] = ['roll', 'predict', 'walk', 'arrived'];

/** A saved state we can resume, or null (missing, damaged, or a finished piece). */
export function readState(raw: Record<string, unknown> | undefined): ShoePathState | null {
  if (!raw || raw.v !== 1 || raw.fresh) return null;
  const s = raw as unknown as ShoePathState;
  const board = boardFor(s.level);
  if (!isInt(s.level) || !isInt(s.pos) || s.pos < board.from || s.pos > board.to) return null;
  if (!PHASES.includes(s.phase) || !isInt(s.from) || !isInt(s.turns) || !isInt(s.played)) return null;
  if ((s.phase === 'predict' || s.phase === 'walk') && !isInt(s.roll)) return null;
  if (s.phase === 'predict' && !Array.isArray(s.options)) return null;
  return s;
}

/**
 * The state to start from when there is nothing to resume. After a finished
 * piece (`fresh`), the frog climbs at most one rung per piece, follows the
 * shell's rung down, and on the hundred path carries on from where it was.
 */
export function startState(raw: Record<string, unknown> | undefined, shellLevel: number): ShoePathState {
  const prev = raw && raw.v === 1 && raw.fresh ? (raw as unknown as ShoePathState) : null;
  if (!prev || !isInt(prev.level)) return newGame(shellLevel);
  const level = clampLevel(Math.min(shellLevel, prev.level + 1));
  const s = newGame(level);
  s.played = isInt(prev.played) ? prev.played : 0;
  if (level === prev.level && isInt(prev.pos) && prev.pos >= s.pos && prev.pos < boardFor(level).to) {
    s.pos = prev.pos;
    s.pieceStart = prev.pos;
    s.from = prev.pos;
  }
  return s;
}

export const landing = (s: ShoePathState) => landingOf(s.from, s.roll ?? 0, boardFor(s.level).to);

/** 擲骰子 */
export function roll(s: ShoePathState, rng: Rng): ShoePathState {
  const r = rollDie(rng);
  const board = boardFor(s.level);
  const options = asksPrediction(s.level, s.played) ? predictionOptions(s.pos, r, board, rng) : null;
  return {
    ...s,
    roll: r,
    rolls: s.rolls + 1,
    from: s.pos,
    options,
    selected: null,
    guess: null,
    hint: 0,
    phase: options ? 'predict' : 'walk',
  };
}

export const select = (s: ShoePathState, n: number): ShoePathState => (s.phase === 'predict' ? { ...s, selected: n } : s);
export const reselect = (s: ShoePathState): ShoePathState => (s.phase === 'predict' ? { ...s, selected: null } : s);

/** 確定: the prediction is kept and the walk checks it. */
export function confirm(s: ShoePathState): ShoePathState {
  if (s.phase !== 'predict' || s.selected === null) return s;
  const next: ShoePathState = { ...s, guess: s.selected, phase: 'walk' };
  // a hint already took the only step: the move is over
  return next.pos >= landing(next) ? endMove(next) : next;
}

/** Is the confirmed (or would-be) prediction the landing stone? */
export const predictionMatches = (s: ShoePathState, n: number | null = s.guess) => n !== null && n === landing(s);

/** A hint level; level 4 (示範一部分) makes the frog take the first step. */
export function hint(s: ShoePathState, level: number): ShoePathState {
  if (s.phase !== 'predict') return s;
  const next = { ...s, hint: Math.max(s.hint, level) };
  if (next.hint >= 4 && s.pos === s.from && s.pos < landing(s)) next.pos = s.pos + 1;
  return next;
}

function endMove(s: ShoePathState): ShoePathState {
  const turns = s.turns + 1;
  const done = { ...s, turns, played: s.played + 1, selected: null };
  return {
    ...done,
    phase: pieceEnds(s.level, s.pos, turns) ? 'arrived' : 'roll',
  };
}

/** 走一步: one stone; the move ends on the landing stone. */
export function step(s: ShoePathState): ShoePathState {
  if (s.phase !== 'walk') return s;
  const land = landing(s);
  const pos = Math.min(land, s.pos + 1);
  const next = { ...s, pos };
  return pos >= land ? endMove(next) : next;
}

/** 一次走完 (L2, after a matching prediction). */
export function walkAll(s: ShoePathState): ShoePathState {
  if (s.phase !== 'walk') return s;
  return endMove({ ...s, pos: landing(s) });
}

/** The saved state handed to the next piece (再一小段 remounts with it). */
export function finishedPiece(s: ShoePathState): ShoePathState {
  return { ...s, fresh: true, pos: nextPieceStart(s.level, s.pos) };
}

/** Stones this piece has walked over (footprints), the start stone included. */
export function trail(s: ShoePathState): number[] {
  const out: number[] = [];
  for (let v = s.pieceStart; v <= s.pos; v++) out.push(v);
  return out;
}
