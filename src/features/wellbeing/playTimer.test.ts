import { describe, expect, it } from 'vitest';
import { INITIAL_TIMER, SNOOZE_MS, SOON_MS, TICK_GAP_MAX, advance, dayKey, keepPlaying, minutes, phase, sanitizeTimer, sayBye, type TimerState } from './playTimer';

const cfg = { dailyMs: minutes(15) };
/** 9:00 local time on a fixed day, so day boundaries are predictable in any timezone */
const MORNING = new Date(2026, 11, 10, 9, 0, 0).getTime();

/** tick every 15 s for `ms`, active or not */
function play(s: TimerState, start: number, ms: number, active = true): [TimerState, number] {
  let t = start;
  let st = advance(s, t, active);
  while (t < start + ms) {
    t += 15_000;
    st = advance(st, t, active);
  }
  return [st, t];
}

describe('daily play timer', () => {
  it('counts only active time', () => {
    const [a] = play(INITIAL_TIMER, MORNING, minutes(10), true);
    expect(a.activeMs).toBe(minutes(10));
    const [b] = play(INITIAL_TIMER, MORNING, minutes(10), false);
    expect(b.activeMs).toBe(0);
  });

  it('goes play → soon → done at 12 and 15 minutes (default 15 a day)', () => {
    let [s, t] = play(INITIAL_TIMER, MORNING, minutes(11));
    expect(phase(s, t, cfg)).toBe('play');
    [s, t] = play(s, t, minutes(1));
    expect(phase(s, t, cfg)).toBe('soon');
    expect(cfg.dailyMs - s.activeMs).toBeLessThanOrEqual(SOON_MS);
    [s, t] = play(s, t, minutes(3));
    expect(phase(s, t, cfg)).toBe('done');
  });

  it('adds up separate visits on the same day', () => {
    let [s, t] = play(INITIAL_TIMER, MORNING, minutes(8));
    // away for two hours (nothing counts), then back for 8 more minutes
    t += minutes(120);
    [s, t] = play(s, t, minutes(8));
    expect(s.activeMs).toBeGreaterThanOrEqual(minutes(15));
    expect(phase(s, t, cfg)).toBe('done');
  });

  it('does not count a long gap (sleeping laptop) beyond the cap', () => {
    const s = advance(advance(INITIAL_TIMER, MORNING, true), MORNING + minutes(5), true);
    expect(s.activeMs).toBe(TICK_GAP_MAX);
  });

  it('starts from zero on a new day, even after 「明天見」', () => {
    let [s, t] = play(INITIAL_TIMER, MORNING, minutes(16));
    s = sayBye(s, t);
    expect(phase(s, t, cfg)).toBe('bye');
    const tomorrow = new Date(2026, 11, 11, 8, 0, 0).getTime();
    expect(phase(s, tomorrow, cfg)).toBe('play');
    s = advance(s, tomorrow, true);
    expect(s).toMatchObject({ day: dayKey(tomorrow), activeMs: 0, byeAt: null, remindAtMs: null });
  });

  it('「明天見」 freezes the count; 「我還想再玩一下」 always works and reminds again later', () => {
    let [s, t] = play(INITIAL_TIMER, MORNING, minutes(15));
    expect(phase(s, t, cfg)).toBe('done');
    s = sayBye(s, t);
    const frozen = s.activeMs;
    [s, t] = play(s, t, minutes(5));
    expect(s.activeMs).toBe(frozen);
    expect(phase(s, t, cfg)).toBe('bye');
    // never locked: keep playing
    s = keepPlaying(s, t);
    expect(phase(s, t, cfg)).toBe('play');
    [s, t] = play(s, t, SNOOZE_MS - minutes(1));
    expect(phase(s, t, cfg)).toBe('play'); // no "soon" note after a snooze
    [s, t] = play(s, t, minutes(1));
    expect(phase(s, t, cfg)).toBe('done');
  });

  it('a longer daily time from 設定 moves the reminder', () => {
    const [s, t] = play(INITIAL_TIMER, MORNING, minutes(20));
    expect(phase(s, t, { dailyMs: minutes(30) })).toBe('play');
    expect(phase(s, t, { dailyMs: minutes(20) })).toBe('done');
  });

  it('ignores a clock that goes backwards', () => {
    const s = advance(advance(INITIAL_TIMER, MORNING, true), MORNING - 30_000, true);
    expect(s.activeMs).toBe(0);
  });

  it('turns saves from the old rest timer (or garbage) into a fresh start', () => {
    expect(sanitizeTimer({ activeMs: 999_999, lastTick: 1, restStartedAt: null, remindAtMs: null })).toEqual(INITIAL_TIMER);
    expect(sanitizeTimer('x')).toEqual(INITIAL_TIMER);
    expect(sanitizeTimer({ day: '2026-12-10', activeMs: -5, lastTick: 'no', byeAt: null, remindAtMs: 3 })).toEqual({
      day: '2026-12-10',
      activeMs: 0,
      lastTick: null,
      byeAt: null,
      remindAtMs: 3,
    });
  });
});
