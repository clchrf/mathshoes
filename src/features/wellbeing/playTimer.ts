// Daily play-time logic (pure; no DOM, no timers). A grown-up sets how long a
// day of play should be (設定 › 每天建議時間, default 15 minutes, BLUEPRINT
// §4.3). When the day's ACTIVE play reaches it, the frog says 「今天先到這裡，
// 明天見」. It reminds, it never locks: 「我還想再玩一下」 always works.
//
// What counts as play: time with the page visible and the child interacting
// recently. Gaps longer than TICK_GAP_MAX (sleep, closed laptop) don't count.
// A new calendar day (local time) starts from zero.

export interface TimerConfig {
  /** suggested active play per day */
  dailyMs: number;
}

export interface TimerState {
  /** local calendar day these numbers belong to, e.g. "2026-12-10"; null before the first tick */
  day: string | null;
  /** active play today */
  activeMs: number;
  /** wall-clock time of the last tick, or null before the first */
  lastTick: number | null;
  /** the child chose 「明天見」 at this time (today) */
  byeAt: number | null;
  /** after 「我還想再玩一下」: remind again when activeMs reaches this */
  remindAtMs: number | null;
}

/** play → soon (a gentle note) → done (time is up today) → bye (chose 「明天見」) */
export type TimerPhase = 'play' | 'soon' | 'done' | 'bye';

export const INITIAL_TIMER: TimerState = { day: null, activeMs: 0, lastTick: null, byeAt: null, remindAtMs: null };
/** the longest gap between ticks that still counts as continuous play */
export const TICK_GAP_MAX = 60_000;
/** the gentle "almost time" note appears this long before the end of the day's play */
export const SOON_MS = 3 * 60_000;
/** 「我還想再玩一下」 gives this much more play before the next reminder */
export const SNOOZE_MS = 10 * 60_000;

export const minutes = (m: number) => m * 60_000;

/** Local calendar day, e.g. 2026-12-10. */
export function dayKey(now: number): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Stored state from any older version (or garbage) becomes a fresh start. */
export function sanitizeTimer(raw: unknown): TimerState {
  if (!raw || typeof raw !== 'object') return INITIAL_TIMER;
  const r = raw as Partial<TimerState>;
  if (typeof r.day !== 'string') return INITIAL_TIMER;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  return { day: r.day, activeMs: num(r.activeMs) ?? 0, lastTick: num(r.lastTick), byeAt: num(r.byeAt), remindAtMs: num(r.remindAtMs) };
}

/** Move the clock forward to `now`. `active` = page visible and child interacting. */
export function advance(s: TimerState, now: number, active: boolean): TimerState {
  const day = dayKey(now);
  if (s.day !== day) return { ...INITIAL_TIMER, day, lastTick: now }; // a new day starts fresh
  if (s.byeAt !== null) return { ...s, lastTick: now }; // said goodbye: nothing more counts today
  if (s.lastTick === null) return { ...s, lastTick: now };
  const gap = now - s.lastTick;
  if (gap < 0) return { ...s, lastTick: now }; // clock went backwards: ignore
  const add = active ? Math.min(gap, TICK_GAP_MAX) : 0;
  return { ...s, activeMs: s.activeMs + add, lastTick: now };
}

/** The point (in active ms today) at which the next reminder is due. */
export function dueAt(s: TimerState, cfg: TimerConfig): number {
  return s.remindAtMs ?? cfg.dailyMs;
}

export function phase(s: TimerState, now: number, cfg: TimerConfig): TimerPhase {
  if (s.day !== dayKey(now)) return 'play'; // yesterday's numbers: a new day
  if (s.byeAt !== null) return 'bye';
  const due = dueAt(s, cfg);
  if (s.activeMs >= due) return 'done';
  // the "almost time" note only before the first reminder, not after 「再玩一下」
  if (s.remindAtMs === null && s.activeMs >= due - SOON_MS) return 'soon';
  return 'play';
}

/** 「明天見」 */
export function sayBye(s: TimerState, now: number): TimerState {
  return { ...s, day: s.day ?? dayKey(now), byeAt: now, lastTick: now };
}

/** 「我還想再玩一下」: keep playing; remind again after SNOOZE_MS more play. */
export function keepPlaying(s: TimerState, now: number): TimerState {
  return { ...s, day: s.day ?? dayKey(now), byeAt: null, remindAtMs: s.activeMs + SNOOZE_MS, lastTick: now };
}
