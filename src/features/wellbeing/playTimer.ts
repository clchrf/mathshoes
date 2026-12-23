// Play-time reminder logic (pure; no DOM, no timers). The site asks for a rest
// after a stretch of ACTIVE play and then lets the child decide: it reminds,
// it never locks (an adult can change the minutes or turn it off in 設定).
//
// What counts as play: time with the page visible and the child interacting
// recently. Gaps longer than TICK_GAP_MAX (sleep, closed laptop) don't count.
// Being away for a whole rest period counts as having rested.

export interface TimerConfig {
  playMs: number;
  restMs: number;
}

export interface TimerState {
  /** active play since the last rest */
  activeMs: number;
  /** wall-clock time of the last tick, or null before the first */
  lastTick: number | null;
  /** set while the child is resting on the rest screen */
  restStartedAt: number | null;
  /** after 「再玩一下」: remind again when activeMs reaches this */
  remindAtMs: number | null;
}

export type TimerPhase = 'play' | 'soon' | 'break' | 'resting' | 'rested';

export const INITIAL_TIMER: TimerState = { activeMs: 0, lastTick: null, restStartedAt: null, remindAtMs: null };

const timeOrNull = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

/** A saved timer in any shape (half-cleared storage, an older version) → a timer the reminder can use. */
export function readTimer(raw: unknown): TimerState {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return INITIAL_TIMER;
  const o = raw as Record<string, unknown>;
  return { activeMs: timeOrNull(o.activeMs) ?? 0, lastTick: timeOrNull(o.lastTick), restStartedAt: timeOrNull(o.restStartedAt), remindAtMs: timeOrNull(o.remindAtMs) };
}
/** the longest gap between ticks that still counts as continuous play */
export const TICK_GAP_MAX = 60_000;
/** the gentle "almost time" note appears this long before the break */
export const SOON_MS = 5 * 60_000;
/** 「再玩一下」 gives this much more play before the next reminder */
export const SNOOZE_MS = 10 * 60_000;

export const minutes = (m: number) => m * 60_000;

/** Move the clock forward to `now`. `active` = page visible and child interacting. */
export function advance(s: TimerState, now: number, active: boolean, cfg: TimerConfig): TimerState {
  if (s.restStartedAt !== null) return { ...s, lastTick: now }; // resting: play time is frozen
  if (s.lastTick === null) return { ...s, lastTick: now };
  const gap = now - s.lastTick;
  if (gap < 0) return { ...s, lastTick: now }; // clock went backwards: ignore
  if (gap >= cfg.restMs) return { ...INITIAL_TIMER, lastTick: now }; // away long enough = rested
  const add = active ? Math.min(gap, TICK_GAP_MAX) : 0;
  return { ...s, activeMs: s.activeMs + add, lastTick: now };
}

/** The point (in active ms) at which the next reminder is due. */
export function dueAt(s: TimerState, cfg: TimerConfig): number {
  return s.remindAtMs ?? cfg.playMs;
}

export function phase(s: TimerState, now: number, cfg: TimerConfig): TimerPhase {
  if (s.restStartedAt !== null) return now - s.restStartedAt >= cfg.restMs ? 'rested' : 'resting';
  const due = dueAt(s, cfg);
  if (s.activeMs >= due) return 'break';
  // the "almost time" note only before the first reminder, not after a snooze
  if (s.remindAtMs === null && s.activeMs >= due - SOON_MS) return 'soon';
  return 'play';
}

/** 「我去休息了」 */
export function startRest(s: TimerState, now: number): TimerState {
  return { ...s, restStartedAt: now, lastTick: now };
}

/** 「我還想再玩一下」: keep playing; remind again after SNOOZE_MS more play. */
export function keepPlaying(s: TimerState, now: number): TimerState {
  return { ...s, restStartedAt: null, remindAtMs: s.activeMs + SNOOZE_MS, lastTick: now };
}

/** Back from a full rest: start a fresh play period. */
export function finishRest(now: number): TimerState {
  return { ...INITIAL_TIMER, lastTick: now };
}

/** How much of the rest is done, 0–1 (for a calm progress bar, not a countdown). */
export function restProgress(s: TimerState, now: number, cfg: TimerConfig): number {
  if (s.restStartedAt === null) return 0;
  return Math.max(0, Math.min(1, (now - s.restStartedAt) / cfg.restMs));
}
