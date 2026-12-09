import { describe, expect, it } from 'vitest';
import { INITIAL_TIMER, SNOOZE_MS, SOON_MS, TICK_GAP_MAX, advance, finishRest, keepPlaying, minutes, phase, restProgress, startRest, type TimerState } from './playTimer';

const cfg = { playMs: minutes(30), restMs: minutes(10) };
/** tick every 15 s for `ms`, active or not */
function play(s: TimerState, start: number, ms: number, active = true): [TimerState, number] {
  let t = start;
  let st = advance(s, t, active, cfg);
  while (t < start + ms) {
    t += 15_000;
    st = advance(st, t, active, cfg);
  }
  return [st, t];
}

describe('play timer', () => {
  it('counts only active time', () => {
    const [a] = play(INITIAL_TIMER, 0, minutes(10), true);
    expect(a.activeMs).toBe(minutes(10));
    const [b] = play(INITIAL_TIMER, 0, minutes(10), false);
    expect(b.activeMs).toBe(0);
  });

  it('goes play → soon → break at 25 and 30 minutes', () => {
    let [s, t] = play(INITIAL_TIMER, 0, minutes(24));
    expect(phase(s, t, cfg)).toBe('play');
    [s, t] = play(s, t, minutes(1));
    expect(phase(s, t, cfg)).toBe('soon');
    expect(cfg.playMs - s.activeMs).toBeLessThanOrEqual(SOON_MS);
    [s, t] = play(s, t, minutes(5));
    expect(phase(s, t, cfg)).toBe('break');
  });

  it('does not count a long gap (sleeping laptop) beyond the cap', () => {
    const s = advance(advance(INITIAL_TIMER, 0, true, cfg), minutes(5), true, cfg);
    expect(s.activeMs).toBe(TICK_GAP_MAX);
  });

  it('treats being away for a whole rest period as rested', () => {
    const [s, t] = play(INITIAL_TIMER, 0, minutes(29));
    const back = advance(s, t + minutes(10), true, cfg);
    expect(back.activeMs).toBe(0);
    expect(phase(back, t + minutes(10), cfg)).toBe('play');
  });

  it('keeps the count across a short break (reload, a quick drink)', () => {
    const [s, t] = play(INITIAL_TIMER, 0, minutes(20));
    const back = advance(s, t + minutes(3), true, cfg);
    expect(back.activeMs).toBe(s.activeMs + TICK_GAP_MAX);
  });

  it('「再玩一下」 reminds again after ten more minutes, with no early note', () => {
    let [s, t] = play(INITIAL_TIMER, 0, minutes(30));
    expect(phase(s, t, cfg)).toBe('break');
    s = keepPlaying(s, t);
    expect(s.remindAtMs).toBe(s.activeMs + SNOOZE_MS);
    [s, t] = play(s, t, minutes(9));
    expect(phase(s, t, cfg)).toBe('play');
    [s, t] = play(s, t, minutes(1));
    expect(phase(s, t, cfg)).toBe('break');
  });

  it('rests for the set time, freezing play time, then starts fresh', () => {
    const [s0, t0] = play(INITIAL_TIMER, 0, minutes(30));
    let s = startRest(s0, t0);
    expect(phase(s, t0 + minutes(4), cfg)).toBe('resting');
    expect(restProgress(s, t0 + minutes(5), cfg)).toBeCloseTo(0.5);
    s = advance(s, t0 + minutes(5), true, cfg);
    expect(s.activeMs).toBe(s0.activeMs);
    expect(phase(s, t0 + minutes(10), cfg)).toBe('rested');
    const fresh = finishRest(t0 + minutes(10));
    expect(fresh.activeMs).toBe(0);
    expect(phase(fresh, t0 + minutes(10), cfg)).toBe('play');
  });

  it('the child can stop resting early and keep playing', () => {
    const [s0, t0] = play(INITIAL_TIMER, 0, minutes(30));
    const s = keepPlaying(startRest(s0, t0), t0 + minutes(2));
    expect(s.restStartedAt).toBeNull();
    expect(phase(s, t0 + minutes(2), cfg)).toBe('play');
  });
});
