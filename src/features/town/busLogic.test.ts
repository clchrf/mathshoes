import { describe, expect, it } from 'vitest';
import { busFeedback, busHintAt, newTrip, otherWay, tripExpression, tripLine, tripOptions, tripResult } from './busLogic';

describe('bus stop', () => {
  it('makes stops whose result stays on the 20-seat bus', () => {
    for (let i = 0; i < 500; i++) {
      const t = newTrip();
      expect(t.amount).toBeGreaterThanOrEqual(1);
      expect(t.amount).toBeLessThanOrEqual(9);
      const r = tripResult(t);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(20);
    }
  });

  it('describes the stop without the answer', () => {
    const t = { start: 8, change: 'on' as const, amount: 5 };
    expect(tripLine(t)).toBe('車上有 8 位，這一站上來 5 位。');
    expect(tripLine(t)).not.toContain('13');
    expect(tripExpression(t)).toBe('8＋5＝13');
    expect(tripExpression({ start: 12, change: 'off', amount: 4 })).toBe('12－4＝8');
  });

  it('offers three options smallest first: the answer, the other-way slip, and one next to it', () => {
    expect(tripOptions({ start: 8, change: 'on', amount: 5 }, () => 0)).toEqual([3, 13, 14]);
    expect(tripOptions({ start: 8, change: 'on', amount: 5 }, () => 0.3)).toEqual([3, 12, 13]);
    expect(tripOptions({ start: 8, change: 'on', amount: 5 }, () => 0.9)).toEqual([2, 3, 13]);
    expect(tripOptions({ start: 12, change: 'off', amount: 4 }, () => 0)).toEqual([8, 9, 16]);
    for (let i = 0; i < 300; i++) {
      const t = newTrip();
      const o = tripOptions(t);
      expect(o).toHaveLength(3);
      expect(o).toContain(tripResult(t));
      expect(o).toContain(otherWay(t));
      expect([...o].sort((a, b) => a - b)).toEqual(o);
    }
  });

  it('the answer is not always in the same place of the row', () => {
    for (const change of ['on', 'off'] as const) {
      const seen = new Set<number>();
      for (let i = 0; i < 2000; i++) {
        const t = { ...newTrip(), change };
        seen.add(tripOptions(t).indexOf(tripResult(t)));
      }
      expect(seen.size).toBeGreaterThanOrEqual(2);
    }
  });

  it('feedback names the math when right and nudges without guessing when not', () => {
    expect(busFeedback({ start: 8, change: 'on', amount: 5 }, 13)).toEqual({ right: true, text: '8＋5＝13。現在車上有 13 位。坐滿一邊是 10 位，再 3 位。' });
    expect(busFeedback({ start: 8, change: 'on', amount: 5 }, 3).text).toContain('變多還是變少');
    expect(busFeedback({ start: 8, change: 'on', amount: 5 }, 14).text).toBe('再數一次：從 8 開始，往上數 5 個。');
    for (let l = 1; l <= 4; l++) expect(busHintAt({ start: 8, change: 'on', amount: 5 }, l)).not.toContain('13');
    expect(busHintAt({ start: 8, change: 'on', amount: 5 }, 5)).toContain('13');
    expect(busFeedback({ start: 9, change: 'off', amount: 4 }, 5).text).toBe('9－4＝5。現在車上有 5 位。');
  });
});
