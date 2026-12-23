import { describe, expect, it } from 'vitest';
import {
  NUMBER_MATCH_LEVELS,
  NUMBER_MATCH_SKILLS,
  askLine,
  frameWords,
  lineWords,
  lookLine,
  matchHints,
  matchOptions,
  matchTask,
  optionWords,
  retryLine,
  type MatchTask,
} from './numberMatch';

const names = (text: string, n: number) => new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text);

describe('同一個數: tasks', () => {
  it('has one skill list per rung', () => expect(NUMBER_MATCH_SKILLS).toHaveLength(NUMBER_MATCH_LEVELS.length));

  it('options are contiguous, ascending, inside 1–10 and hold the answer', () => {
    for (let level = 0; level < 3; level++) {
      for (let seed = 1; seed < 300; seed++) {
        const t = matchTask(level, seed);
        expect(t.options).toContain(t.n);
        expect(t.options).toEqual([...t.options].sort((a, b) => a - b));
        t.options.forEach((k, i) => i > 0 && expect(k - t.options[i - 1]).toBe(1));
        expect(Math.min(...t.options)).toBeGreaterThanOrEqual(1);
        expect(Math.max(...t.options)).toBeLessThanOrEqual(10);
      }
    }
  });

  it('the same seed gives the same task; the last number is not repeated', () => {
    expect(matchTask(1, 42)).toEqual(matchTask(1, 42));
    for (let seed = 1; seed < 200; seed++) expect(matchTask(0, seed, 7).n).not.toBe(7);
  });

  it('every number 1–10 comes up', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed < 500; seed++) seen.add(matchTask(2, seed).n);
    expect([...seen].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('rungs go numeral → frame → line → numeral', () => {
    expect([0, 1, 2].map((l) => [matchTask(l, 3).from, matchTask(l, 3).to])).toEqual([
      ['numeral', 'frame'],
      ['frame', 'line'],
      ['line', 'numeral'],
    ]);
  });

  it('matchOptions keeps the window inside 1–10', () => {
    expect(matchOptions(1, 3, 2)).toEqual([1, 2, 3]);
    expect(matchOptions(10, 4, 0)).toEqual([7, 8, 9, 10]);
    expect(() => matchOptions(11, 3, 0)).toThrow();
  });
});

describe('同一個數: words never give the hidden answer away', () => {
  it('a ten-frame and a spot on the line are described without their total', () => {
    // up to 5 a ten-frame is just one row (its words are its count, as the picture is);
    // above 5 it is "5 and some more". Next to 0 the spot is counted from 0.
    for (const k of [6, 7, 8, 9]) expect(names(frameWords(k), k)).toBe(false);
    for (const k of [3, 4, 6, 7, 8, 9]) expect(names(lineWords(k), k)).toBe(false);
    expect(frameWords(7)).toBe('上面一排 5 個，下面 2 個');
    expect(lineWords(3)).toBe('小青蛙在 5 的左邊第 2 格');
    expect(lineWords(9)).toBe('小青蛙在 10 的左邊第 1 格');
    expect(optionWords('numeral', 4)).toBe('4');
  });

  it('line → numeral: the question, the first line, hints 1–4 and the retry line never name the number', () => {
    for (let seed = 1; seed < 200; seed++) {
      const t: MatchTask = matchTask(2, seed);
      // on the marks (5, 10) and next to 0 the number is what the picture shows
      if ([1, 2, 5, 10].includes(t.n)) continue;
      for (const line of [askLine(t), lookLine(t), ...matchHints(t).slice(0, 4), retryLine(t, t.options[0])]) expect(names(line, t.n)).toBe(false);
      expect(names(matchHints(t)[4], t.n)).toBe(true);
    }
  });

  it('frame → line: hints 1–4 do not say where the frog must stand', () => {
    for (let seed = 1; seed < 200; seed++) {
      const t = matchTask(1, seed);
      for (const line of matchHints(t).slice(0, 4)) expect(line).not.toContain(lineWords(t.n));
    }
  });

  it('five hints per task', () => {
    for (let level = 0; level < 3; level++) expect(matchHints(matchTask(level, 9))).toHaveLength(5);
  });
});
