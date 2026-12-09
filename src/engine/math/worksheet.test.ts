import { describe, expect, it } from 'vitest';
import { generateWorksheet, makeProblem, mulberry32, needsRegroup, nextSeed } from './worksheet';

describe('worksheet generator', () => {
  it('is deterministic for the same seed and options', () => {
    const o = { op: '+' as const, regroup: 'mixed' as const, count: 10, seed: 42 };
    expect(generateWorksheet(o)).toEqual(generateWorksheet(o));
    expect(generateWorksheet({ ...o, seed: 43 })).not.toEqual(generateWorksheet(o));
  });

  it('PRNG stays in [0, 1)', () => {
    const r = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const x = r();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('addition respects the carry option and stays two-digit', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const p of generateWorksheet({ op: '+', regroup: 'with', count: 12, seed })) {
        expect(needsRegroup(p.a, p.b, '+')).toBe(true);
        expect(p.regroup).toBe(true);
        expect(p.carry).toBe(1);
        expect(p.answer).toBe(p.a + p.b);
        expect(p.answer).toBeLessThanOrEqual(99);
        expect(p.a).toBeGreaterThanOrEqual(10);
        expect(p.b).toBeGreaterThanOrEqual(10);
      }
      for (const p of generateWorksheet({ op: '+', regroup: 'without', count: 12, seed })) {
        expect(needsRegroup(p.a, p.b, '+')).toBe(false);
        expect(p.carry).toBe(0);
      }
    }
  });

  it('subtraction respects the borrow option and never goes negative', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const p of generateWorksheet({ op: '-', regroup: 'with', count: 12, seed })) {
        expect(needsRegroup(p.a, p.b, '-')).toBe(true);
        expect(p.answer).toBe(p.a - p.b);
        expect(p.answer).toBeGreaterThan(0);
        expect(p.borrowedOnes).toBe((p.a % 10) + 10);
        expect(p.borrowedTens).toBe(Math.floor(p.a / 10) - 1);
      }
      for (const p of generateWorksheet({ op: '-', regroup: 'without', count: 12, seed })) {
        expect(needsRegroup(p.a, p.b, '-')).toBe(false);
        expect(p.answer).toBeGreaterThan(0);
        expect(p.borrowedOnes).toBeNull();
      }
    }
  });

  it('mixed sheets contain both kinds, half each', () => {
    for (const op of ['+', '-'] as const) {
      const ps = generateWorksheet({ op, regroup: 'mixed', count: 10, seed: 99 });
      expect(ps.filter((p) => p.regroup)).toHaveLength(5);
      expect(ps.filter((p) => !p.regroup)).toHaveLength(5);
    }
  });

  it('gives the requested number of problems without repeats', () => {
    const ps = generateWorksheet({ op: '-', regroup: 'with', count: 12, seed: 5 });
    expect(ps).toHaveLength(12);
    expect(new Set(ps.map((p) => `${p.a}-${p.b}`)).size).toBe(12);
  });

  it('answer-key records come from the column engine', () => {
    expect(makeProblem(42, 17, '-')).toMatchObject({ answer: 25, borrowedTens: 3, borrowedOnes: 12, regroup: true });
    expect(makeProblem(28, 15, '+')).toMatchObject({ answer: 43, carry: 1, regroup: true });
  });

  it('nextSeed changes the seed deterministically', () => {
    expect(nextSeed(2024)).toBe(nextSeed(2024));
    expect(nextSeed(2024)).not.toBe(2024);
  });
});
