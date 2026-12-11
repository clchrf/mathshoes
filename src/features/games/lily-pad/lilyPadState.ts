// 跳到荷葉 — the saved screen and every move on it, as pure functions, so the
// game pauses, reloads and resumes on exactly the same screen.
//
// 'place' task:  move the frog with the buttons (or tap the line) → 確定 →
//                'placed': the lily pad appears at the true spot, the frog hops
//                there, the gap shows in steps. Far → 再試一次 once; else next.
// 'read' task:   a pad is already on the line → 「這是幾？」 select → 確定. A
//                non-matching number makes the frog hop to THAT number's spot
//                (the consequence), and the child chooses again.
import { buildPiece, clampLilyLevel, closeness, lineFor, nudge, type LilyLevel, type LilyTask, type Rng } from '../../../engine/math/lilyPad';

export type LilyPhase = 'place' | 'placed' | 'read' | 'read-done';

export interface LilyState {
  v: 1;
  level: LilyLevel;
  tasks: LilyTask[];
  index: number;
  phase: LilyPhase;
  /** the frog marker ('place') */
  guess: number;
  /** the confirmed spot of the last placement */
  placed: number | null;
  /** 0 = first try; 1 = 再試一次 after a far placement */
  attempt: number;
  hint: number;
  /** 'read': option chosen, and the last confirmed non-matching one */
  selected: number | null;
  tried: number | null;
  /** 'read': a non-matching number was confirmed in this task */
  missed: boolean;
  /** last target of the previous piece (never repeated back-to-back) */
  last: number | null;
  fresh?: boolean;
}

export function taskState(base: Omit<LilyState, 'phase' | 'guess' | 'placed' | 'attempt' | 'hint' | 'selected' | 'tried' | 'missed'>): LilyState {
  const t = base.tasks[base.index];
  return {
    ...base,
    phase: t.kind === 'place' ? 'place' : 'read',
    guess: t.kind === 'place' ? t.start : 0,
    placed: null,
    attempt: 0,
    hint: 0,
    selected: null,
    tried: null,
    missed: false,
  };
}

export function newPiece(level: number, rng: Rng, last: number | null = null): LilyState {
  const lv = clampLilyLevel(level);
  return taskState({
    v: 1,
    level: lv,
    tasks: buildPiece(lv, rng, last),
    index: 0,
    last,
  });
}

const isInt = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x);
const PHASES: LilyPhase[] = ['place', 'placed', 'read', 'read-done'];

/** A saved state we can resume, or null (missing, damaged, or a finished piece). */
export function readLilyState(raw: Record<string, unknown> | undefined): LilyState | null {
  if (!raw || raw.v !== 1 || raw.fresh) return null;
  const s = raw as unknown as LilyState;
  if (!isInt(s.level) || !Array.isArray(s.tasks) || !isInt(s.index) || !s.tasks[s.index]) return null;
  if (!PHASES.includes(s.phase) || !isInt(s.guess) || !isInt(s.hint)) return null;
  const t = s.tasks[s.index];
  if (!isInt(t.n) || (t.kind !== 'place' && t.kind !== 'read')) return null;
  if (s.guess < 0 || s.guess > lineFor(s.level).max) return null;
  return s;
}

/** Nothing to resume: a new piece; after a finished one, at most one rung up. */
export function startLily(raw: Record<string, unknown> | undefined, shellLevel: number, rng: Rng): LilyState {
  const prev = raw && raw.v === 1 && raw.fresh ? (raw as unknown as LilyState) : null;
  if (!prev || !isInt(prev.level)) return newPiece(shellLevel, rng);
  return newPiece(Math.min(shellLevel, prev.level + 1), rng, isInt(prev.last) ? prev.last : null);
}

export const current = (s: LilyState): LilyTask => s.tasks[s.index];
export const maxOf = (s: LilyState) => lineFor(s.level).max;

export function move(s: LilyState, delta: number): LilyState {
  return s.phase === 'place' ? { ...s, guess: nudge(s.guess, delta, maxOf(s)) } : s;
}
export function moveTo(s: LilyState, n: number): LilyState {
  return s.phase === 'place' ? { ...s, guess: nudge(n, 0, maxOf(s)) } : s;
}
/** 重新選: the frog goes back to where this try started. */
export function resetGuess(s: LilyState): LilyState {
  const t = current(s);
  if (s.phase !== 'place' || t.kind !== 'place') return s;
  return {
    ...s,
    guess: s.attempt > 0 && s.placed !== null ? s.placed : t.start,
  };
}

/** Hint level; level 4 (示範一部分) moves the frog to the middle of the line. */
export function hint(s: LilyState, level: number): LilyState {
  const next = { ...s, hint: Math.max(s.hint, level) };
  if (s.phase === 'place' && next.hint >= 4 && s.hint < 4) next.guess = maxOf(s) / 2;
  return next;
}

export function confirmPlace(s: LilyState): LilyState {
  return s.phase === 'place' ? { ...s, phase: 'placed', placed: s.guess } : s;
}

/** Far on the first try → one more try at the same number. */
export const canRetry = (s: LilyState) => s.phase === 'placed' && s.attempt === 0 && s.placed !== null && closeness(s.placed, current(s).n, maxOf(s)) === 'far';

export function retry(s: LilyState): LilyState {
  return canRetry(s) ? { ...s, phase: 'place', attempt: 1, guess: s.placed ?? s.guess } : s;
}

export const selectRead = (s: LilyState, n: number): LilyState => (s.phase === 'read' ? { ...s, selected: n } : s);
export const resetRead = (s: LilyState): LilyState => (s.phase === 'read' ? { ...s, selected: null } : s);

export function confirmRead(s: LilyState): LilyState {
  if (s.phase !== 'read' || s.selected === null) return s;
  if (s.selected === current(s).n) return { ...s, phase: 'read-done', tried: null };
  return { ...s, tried: s.selected, missed: true };
}

export const isLastTask = (s: LilyState) => s.index >= s.tasks.length - 1;

/** 下一個 (not after the last task: the piece ends instead). */
export function nextTask(s: LilyState): LilyState {
  if (isLastTask(s)) return s;
  return taskState({
    v: 1,
    level: s.level,
    tasks: s.tasks,
    index: s.index + 1,
    last: s.last,
  });
}

/** Saved for the next piece (再一小段 remounts with it). */
export function finishedPiece(s: LilyState): LilyState {
  return { ...s, fresh: true, last: current(s).n };
}
