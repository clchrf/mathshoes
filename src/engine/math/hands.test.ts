import { describe, expect, it } from 'vitest';
import { fingersUp, handsExpression, handsSplit, handsWords, stepFingers } from './hands';

describe('two hands', () => {
  it('raises fingers left hand first, like a ten-frame fills', () => {
    expect(fingersUp(0).filter(Boolean)).toHaveLength(0);
    expect(fingersUp(7)).toEqual([true, true, true, true, true, true, true, false, false, false]);
    expect(fingersUp(10).every(Boolean)).toBe(true);
    expect(() => fingersUp(11)).toThrow();
    expect(() => fingersUp(-1)).toThrow();
    expect(() => fingersUp(2.5)).toThrow();
  });

  it('splits a number into a hand of five and the rest', () => {
    expect(handsSplit(3)).toEqual({ left: 3, right: 0 });
    expect(handsSplit(5)).toEqual({ left: 5, right: 0 });
    expect(handsSplit(7)).toEqual({ left: 5, right: 2 });
    expect(handsSplit(10)).toEqual({ left: 5, right: 5 });
    for (let n = 0; n <= 10; n++) {
      const { left, right } = handsSplit(n);
      expect(left + right).toBe(n);
    }
  });

  it('stays within 0–10', () => {
    expect(stepFingers(0, -1)).toBeNull();
    expect(stepFingers(10, 1)).toBeNull();
    expect(stepFingers(4, 1)).toBe(5);
    expect(stepFingers(2, 5)).toBe(7);
    expect(stepFingers(6, 5)).toBeNull();
    expect(stepFingers(7, -5)).toBe(2);
  });

  it('says numbers with 5 and 10 as anchors', () => {
    expect(handsWords(0)).toBe('沒有舉起手指');
    expect(handsWords(3)).toBe('3 根手指');
    expect(handsWords(5)).toBe('一整隻手');
    expect(handsWords(7)).toBe('一整隻手和 2 根手指');
    expect(handsWords(10)).toBe('兩整隻手');
    expect(handsExpression(3)).toBe('3');
    expect(handsExpression(5)).toBe('5');
    expect(handsExpression(7)).toBe('7＝5＋2');
    expect(handsExpression(10)).toBe('10＝5＋5');
  });
});
