import { describe, expect, it } from 'vitest';
import { beatGroups, beatTimes, stepBeats } from './beats';

describe('beats', () => {
  it('spaces beats evenly with a short pause after each five', () => {
    expect(beatTimes(0)).toEqual([]);
    expect(beatTimes(3, 700, 400)).toEqual([0, 700, 1400]);
    expect(beatTimes(7, 700, 400)).toEqual([0, 700, 1400, 2100, 2800, 3900, 4600]);
    const t = beatTimes(20);
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]);
    expect(() => beatTimes(21)).toThrow();
    expect(() => beatTimes(-1)).toThrow();
  });

  it('groups beats in fives', () => {
    expect(beatGroups(0)).toEqual([]);
    expect(beatGroups(4)).toEqual([4]);
    expect(beatGroups(7)).toEqual([5, 2]);
    expect(beatGroups(10)).toEqual([5, 5]);
    expect(beatGroups(12)).toEqual([5, 5, 2]);
  });

  it('keeps a tapped count in range', () => {
    expect(stepBeats(0, -1)).toBe(0);
    expect(stepBeats(20, 1)).toBe(20);
    expect(stepBeats(4, 1, 5)).toBe(5);
    expect(stepBeats(5, 1, 5)).toBe(5);
  });
});
