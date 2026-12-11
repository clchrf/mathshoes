import { describe, expect, it } from 'vitest';
import {
  FIREFLY_LEVELS,
  answerOptions,
  askLine,
  fireflyAnswer,
  fireflyCells,
  fireflyHints,
  fireflyTask,
  findingLine,
  foundLine,
  guideGroups,
  retryLine,
  rowRuns,
  structureGroups,
  type FireflyTask,
} from './fireflyGlance';
import { numberToChinese } from './numbers';
import { toSpeechText as speech } from './speechText';

/** Every task each rung can produce (all numbers × layouts), with sample options. */
function allTasks(): FireflyTask[] {
  const out: FireflyTask[] = [];
  for (const n of [1, 2, 3, 4, 5]) out.push({ n, layout: 'dice', ask: 'howMany', options: [] });
  for (const n of [3, 4, 5]) out.push({ n, layout: 'five', ask: 'howMany', options: [] });
  for (const n of [6, 7, 8, 9, 10]) out.push({ n, layout: 'ten', ask: 'howMany', options: [] });
  for (const n of [4, 6, 7, 8, 9]) out.push({ n, layout: 'ten', ask: 'toTen', options: [] });
  return out;
}

/** Does this text name `k` (as digits, or as a Chinese numeral / 兩)? */
function names(text: string, k: number): boolean {
  if (new RegExp(`(?<!\\d)${k}(?!\\d)`).test(text)) return true;
  const zh = numberToChinese(k);
  if (text.includes(zh)) return true;
  return k === 2 && text.includes('兩');
}

describe('fireflyCells', () => {
  it('dice faces 1–5 are the standard die patterns', () => {
    expect(fireflyCells('dice', 1)).toEqual([{ x: 1, y: 1 }]);
    expect(fireflyCells('dice', 5)).toHaveLength(5);
    expect(fireflyCells('dice', 5)[2]).toEqual({ x: 1, y: 1 });
    expect(() => fireflyCells('dice', 6)).toThrow();
  });
  it('ten-frame order: top row of five first, then the bottom row', () => {
    const cells = fireflyCells('ten', 7);
    expect(cells).toHaveLength(10);
    expect(cells.slice(0, 5).every((c) => c.y === 0)).toBe(true);
    expect(cells[5]).toEqual({ x: 0, y: 1 });
  });
  it('a row of five always draws five places', () => {
    expect(fireflyCells('five', 3)).toHaveLength(5);
  });
});

describe('structure', () => {
  it('7 on a ten-frame is the full five and two', () => {
    const t: FireflyTask = { n: 7, layout: 'ten', ask: 'howMany', options: [] };
    expect(structureGroups(t)).toEqual([
      { cells: [0, 1, 2, 3, 4], lit: true },
      { cells: [5, 6], lit: true },
    ]);
    // the visible consequence / picture hint is the five-bracket only
    expect(guideGroups(t)).toEqual([{ cells: [0, 1, 2, 3, 4], lit: true }]);
  });
  it('to-ten: lit runs and dark runs per row', () => {
    const t: FireflyTask = { n: 4, layout: 'ten', ask: 'toTen', options: [] };
    expect(structureGroups(t)).toEqual([
      { cells: [0, 1, 2, 3], lit: true },
      { cells: [4], lit: false },
      { cells: [5, 6, 7, 8, 9], lit: false },
    ]);
    const t7: FireflyTask = { n: 7, layout: 'ten', ask: 'toTen', options: [] };
    expect(guideGroups(t7)).toEqual([
      { cells: [0, 1, 2, 3, 4], lit: true },
      { cells: [7, 8, 9], lit: false },
    ]);
  });
  it('dice 5 is two, one and two; a row of 4 shows the empty place', () => {
    expect(structureGroups({ n: 5, layout: 'dice', ask: 'howMany', options: [] }).map((g) => g.cells.length)).toEqual([2, 1, 2]);
    expect(structureGroups({ n: 4, layout: 'five', ask: 'howMany', options: [] })).toEqual([
      { cells: [0, 1, 2, 3], lit: true },
      { cells: [4], lit: false },
    ]);
  });
  it('every structure covers each lit firefly exactly once', () => {
    for (const t of allTasks()) {
      const lit = structureGroups(t)
        .filter((g) => g.lit)
        .flatMap((g) => g.cells)
        .sort((a, b) => a - b);
      expect(lit, `${t.layout} ${t.n}`).toEqual(Array.from({ length: t.n }, (_, i) => i));
    }
  });
  it('rowRuns splits at row ends', () => {
    expect(rowRuns(fireflyCells('ten', 10), [3, 4, 5, 6])).toEqual([[3, 4], [5, 6]]);
  });
});

describe('answerOptions', () => {
  it('contiguous, ascending, contains the answer, stays in range', () => {
    for (let answer = 1; answer <= 10; answer++)
      for (let shift = 0; shift < 4; shift++) {
        const o = answerOptions(answer, 1, 10, 4, shift);
        expect(o).toHaveLength(4);
        expect(o).toContain(answer);
        o.forEach((v, i) => i > 0 && expect(v).toBe(o[i - 1] + 1));
        expect(o[0]).toBeGreaterThanOrEqual(1);
        expect(o[3]).toBeLessThanOrEqual(10);
      }
  });
  it('the answer moves around the window', () => {
    expect(answerOptions(7, 4, 10, 4, 0)).toEqual([7, 8, 9, 10]);
    expect(answerOptions(7, 4, 10, 4, 3)).toEqual([4, 5, 6, 7]);
    expect(answerOptions(1, 1, 6, 3, 2)).toEqual([1, 2, 3]);
  });
});

describe('fireflyTask', () => {
  it('each rung gives its numbers, layouts and question', () => {
    for (let seed = 1; seed < 200; seed++) {
      const t0 = fireflyTask(0, seed);
      expect(t0.n).toBeGreaterThanOrEqual(1);
      expect(t0.n).toBeLessThanOrEqual(5);
      expect(['dice', 'five']).toContain(t0.layout);
      expect(t0.options).toHaveLength(3);
      const t1 = fireflyTask(1, seed);
      expect(t1.layout).toBe('ten');
      expect(t1.n).toBeGreaterThanOrEqual(6);
      expect(t1.options).toContain(t1.n);
      const t2 = fireflyTask(2, seed);
      expect(t2.ask).toBe('toTen');
      expect(t2.n).not.toBe(5);
      expect(t2.options).toContain(10 - t2.n);
    }
  });
  it('is deterministic and never repeats the number just played', () => {
    expect(fireflyTask(1, 42)).toEqual(fireflyTask(1, 42));
    for (let seed = 1; seed < 200; seed++) {
      const prev = fireflyTask(1, seed);
      expect(fireflyTask(1, seed + 1, prev.n).n).not.toBe(prev.n);
    }
  });
  it('clamps the rung', () => {
    expect(fireflyTask(9, 3).ask).toBe('toTen');
    expect(fireflyTask(-1, 3).ask).toBe('howMany');
    expect(FIREFLY_LEVELS).toHaveLength(3);
  });
});

describe('words never leak the answer before a confirm', () => {
  it('hints 1–4, the question and the retry line do not name the answer', () => {
    for (const t of allTasks()) {
      const answer = fireflyAnswer(t);
      const hints = fireflyHints(t);
      expect(hints).toHaveLength(5);
      for (const line of [...hints.slice(0, 4), askLine(t), retryLine(t)]) expect(names(line, answer), `${t.layout} ${t.n}: ${line}`).toBe(false);
      // hint 5 (完整說明) and the lines after a confirm do say it
      expect(names(hints[4], answer), hints[4]).toBe(true);
      expect(names(foundLine(t), answer)).toBe(true);
    }
  });
  it('reads naturally in Taiwan Mandarin', () => {
    const toSpeechText = (t: string) => speech(t).replace(/\s/g, '');
    expect(toSpeechText(foundLine({ n: 7, layout: 'ten', ask: 'howMany', options: [] }))).toBe('五和二，是七！');
    expect(toSpeechText(foundLine({ n: 4, layout: 'dice', ask: 'howMany', options: [] }))).toBe('兩隻和兩隻，是四！');
    expect(findingLine({ n: 7, layout: 'ten', ask: 'howMany', options: [] })).toBe('上面一排是 5，再多 2 隻，是 7。');
    expect(toSpeechText(findingLine({ n: 7, layout: 'ten', ask: 'howMany', options: [] }))).toBe('上面一排是五，再多兩隻，是七。');
    expect(toSpeechText(foundLine({ n: 7, layout: 'ten', ask: 'toTen', options: [] }))).toBe('七和三，是十！');
  });
});
