import { describe, expect, it } from 'vitest';
import { columnAddition, columnSubtraction } from './operations';

// Carry / borrow edge cases for the column board (直式). operations.ts is the
// single source of math truth; these tests pin its behaviour at the edges.
describe('columnAddition edge cases', () => {
  it('0 + 0 is a single column with no carry', () => {
    const r = columnAddition(0, 0);
    expect(r.result).toBe(0);
    expect(r.columns).toHaveLength(1);
    expect(r.columns[0]).toMatchObject({ place: 'ones', digit: 0, carryOut: 0 });
    expect(r.hasCarry).toBe(false);
  });

  it('99 + 1 carries twice and the final carry becomes the hundreds digit', () => {
    const r = columnAddition(99, 1);
    expect(r.result).toBe(100);
    expect(r.columns.map((c) => c.digit)).toEqual([0, 0]);
    expect(r.columns.map((c) => c.carryOut)).toEqual([1, 1]);
    expect(r.columns[1].carryIn).toBe(1);
    expect(r.hasCarry).toBe(true);
  });

  it('a zero in the ones place: 40 + 30 has no carry', () => {
    const r = columnAddition(40, 30);
    expect(r.columns.map((c) => c.digit)).toEqual([0, 7]);
    expect(r.hasCarry).toBe(false);
  });

  it('ones adding to exactly ten: 28 + 12 → digit 0, carry 1', () => {
    const r = columnAddition(28, 12);
    expect(r.columns[0]).toMatchObject({ total: 10, digit: 0, carryOut: 1 });
    expect(r.columns[1]).toMatchObject({ a: 2, b: 1, carryIn: 1, total: 4, digit: 4 });
    expect(r.result).toBe(40);
  });

  it('the lesson problem 28 + 15', () => {
    const r = columnAddition(28, 15);
    expect(r.columns[0]).toMatchObject({ total: 13, digit: 3, carryOut: 1 });
    expect(r.columns[1]).toMatchObject({ total: 4, digit: 4, carryIn: 1 });
  });

  it('a one-digit addend still lines up under the ones: 7 + 85', () => {
    const r = columnAddition(7, 85);
    expect(r.columns[0]).toMatchObject({ a: 7, b: 5, digit: 2, carryOut: 1 });
    expect(r.columns[1]).toMatchObject({ a: 0, b: 8, digit: 9 });
    expect(r.result).toBe(92);
  });
});

describe('columnSubtraction edge cases', () => {
  it('100 − 1 borrows across a zero (chain borrow)', () => {
    const r = columnSubtraction(100, 1);
    expect(r.result).toBe(99);
    expect(r.columns).toHaveLength(3);
    const [ones, tens, hundreds] = r.columns;
    expect(ones).toMatchObject({ borrowed: 1, lent: 0, workingTop: 10, digit: 9 });
    expect(tens).toMatchObject({ top: 0, borrowed: 1, lent: 1, workingTop: 9, digit: 9 });
    expect(hundreds).toMatchObject({ top: 1, borrowed: 0, lent: 1, workingTop: 0, digit: 0 });
    expect(r.hasBorrow).toBe(true);
  });

  it('40 − 0 needs no borrow', () => {
    const r = columnSubtraction(40, 0);
    expect(r.result).toBe(40);
    expect(r.columns.map((c) => c.digit)).toEqual([0, 4]);
    expect(r.hasBorrow).toBe(false);
  });

  it('10 − 9: the ones 0 becomes 10, the tens 1 becomes 0', () => {
    const r = columnSubtraction(10, 9);
    expect(r.result).toBe(1);
    expect(r.columns[0]).toMatchObject({ top: 0, bottom: 9, borrowed: 1, workingTop: 10, digit: 1 });
    expect(r.columns[1]).toMatchObject({ top: 1, lent: 1, workingTop: 0, digit: 0 });
  });

  it('42 − 17 (the lesson problem): 4 → 3, 2 → 12', () => {
    const r = columnSubtraction(42, 17);
    expect(r.columns[0]).toMatchObject({ workingTop: 12, digit: 5, borrowed: 1 });
    expect(r.columns[1]).toMatchObject({ workingTop: 3, digit: 2, lent: 1 });
    expect(r.result).toBe(25);
  });

  it('50 − 23: a zero in the ones still borrows', () => {
    const r = columnSubtraction(50, 23);
    expect(r.columns[0]).toMatchObject({ workingTop: 10, digit: 7 });
    expect(r.columns[1]).toMatchObject({ workingTop: 4, digit: 2 });
  });

  it('equal numbers give 0 without borrowing', () => {
    const r = columnSubtraction(37, 37);
    expect(r.result).toBe(0);
    expect(r.columns.map((c) => c.digit)).toEqual([0, 0]);
    expect(r.hasBorrow).toBe(false);
  });

  it('never produces a negative result', () => {
    expect(() => columnSubtraction(5, 7)).toThrow();
  });
});
