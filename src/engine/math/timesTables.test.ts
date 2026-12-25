import { describe, expect, it } from 'vitest';
import {
  PRACTICE_ROWS,
  TIMES_PIECE,
  answerValue,
  askText,
  baseOf,
  deriveOptions,
  findingLine,
  fitsRung,
  foundLine,
  isTimesTask,
  lookLine,
  patternOptions,
  pictureLabel,
  practiceFact,
  practiceOptions,
  practiceTask,
  retryLine,
  shownTotals,
  skipOptions,
  strategyOf,
  taskKey,
  timesHints,
  timesTask,
  totalsWords,
  type TimesTask,
} from './timesTables';

const has = (text: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text);
/** Some text names the product (as a number, or as the asked equation with its value). */
function names(t: TimesTask, text: string): boolean {
  const p = t.a * t.b;
  // the mirror task shows b × a = p on purpose (its clue); what must not show is a × b = p
  if (t.kind === 'mirror') return new RegExp(`(?<!\\d)${t.a} × ${t.b}\\s*(=|是)\\s*${p}(?!\\d)`).test(text);
  return has(text, p);
}

function every(): TimesTask[] {
  const out: TimesTask[] = [];
  for (let level = 0; level < 3; level++) for (let slot = 0; slot < TIMES_PIECE; slot++) for (let seed = 1; seed <= 300; seed++) out.push(timesTask(level, seed, slot));
  for (const row of [...PRACTICE_ROWS, 'mix' as const]) for (let slot = 0; slot < TIMES_PIECE; slot++) for (let seed = 1; seed <= 60; seed++) out.push(practiceTask(row, seed, slot));
  return out;
}

describe('乘法花圃 engine (times-tables)', () => {
  it('every task is valid: the product is an option, options small → large, a and b within 2–10, products within 1–10 × 1–10', () => {
    for (const t of every()) {
      expect(isTimesTask(t), JSON.stringify(t)).toBe(true);
      expect(t.options).toContain(t.a * t.b);
      expect([...t.options].sort((x, y) => x - y)).toEqual(t.options);
      expect(new Set(t.options).size).toBe(t.options.length);
      expect(t.a * t.b).toBeLessThanOrEqual(100);
      expect(answerValue(t)).toBe(String(t.a * t.b));
    }
  });

  it('rung 0: 2, 5, 10 by slot; four options: a + b, one row fewer, the product, one row more', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 100; seed++)
      for (let slot = 0; slot < 4; slot++) {
        const t = timesTask(0, seed, slot);
        expect(t.kind).toBe('skip');
        expect(slot < 3 ? [[2], [5], [10]][slot] : [2, 5, 10]).toContain(t.a);
        seen.add(t.b);
        expect(t.options).toHaveLength(4);
      }
    expect([...seen].sort((x, y) => x - y)).toEqual([3, 4, 5, 6, 7, 8, 9]);
    expect(skipOptions(5, 3)).toEqual([8, 10, 15, 20]);
    expect(skipOptions(10, 3)).toEqual([13, 20, 30, 40]);
    // 2 + 4 is also 2 × 3: one more row fills the fourth place
    expect(skipOptions(2, 4)).toEqual([6, 8, 10, 12]);
  });

  it('rung 1: 6 from 5, 9 from 10, 4 as two 2s, then 3, 6, 7, 8 or 9; the question gives the known fact; no 併式', () => {
    expect([2, 3, 4, 5, 6, 7, 8, 9, 10].map(strategyOf)).toEqual(['skip', 'more1', 'double', 'skip', 'more1', 'more2', 'less2', 'less1', 'skip']);
    expect([3, 4, 6, 7, 8, 9].map(baseOf)).toEqual([2, 2, 5, 5, 10, 10]);
    for (let seed = 1; seed <= 60; seed++) {
      expect(timesTask(1, seed, 0).a).toBe(6);
      expect(timesTask(1, seed, 1).a).toBe(9);
      expect(timesTask(1, seed, 2).a).toBe(4);
      expect([3, 6, 7, 8, 9]).toContain(timesTask(1, seed, 3).a);
    }
    const t: TimesTask = { kind: 'derive', a: 6, b: 4, options: deriveOptions(6, 4) };
    expect(t.options).toEqual([21, 24, 28]);
    expect(askText(t)).toBe('5 × 4 = 20。6 × 4 是多少？');
    expect(deriveOptions(9, 3)).toEqual([24, 27, 29]);
    expect(deriveOptions(4, 6)).toEqual([12, 18, 24]);
    expect(deriveOptions(7, 4)).toEqual([22, 28, 32]);
    expect(deriveOptions(8, 4)).toEqual([28, 32, 38]);
    expect(deriveOptions(3, 5)).toEqual([11, 15, 20]);
    expect(timesHints(t)[3]).toBe('4 排，每排多 1 朵，就多 4 朵：20 + 4 是多少？');
    expect(foundLine(t)).toBe('每排先算 5 朵：5 × 4 = 20；每排再多 1 朵，4 排多 4 朵：20 + 4 = 24。所以 6 × 4 = 24。');
    // never a combined expression like 5 × 4 + 4 (N-2-8: 不含併式)
    for (const x of every()) for (const s of [askText(x), foundLine(x), ...timesHints(x)]) expect(/×\s*\d+\s*[+−]|[+−]\s*\d+\s*×/.test(s), s).toBe(false);
  });

  it('rung 2: a step, the 5 column, the 9 column, then a mirror; the options break the pattern', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const kinds = [0, 1, 2, 3].map((slot) => timesTask(2, seed, slot));
      expect(kinds.map((t) => t.kind)).toEqual(['step', 'five', 'nine', 'mirror']);
      expect([3, 4, 6, 7, 8]).toContain(kinds[0].a);
      expect(kinds[0].b).toBeGreaterThanOrEqual(3);
      expect(kinds[0].b).toBeLessThanOrEqual(8);
      expect(kinds[3].a).not.toBe(kinds[3].b);
    }
    expect(patternOptions('step', 6, 7)).toEqual([41, 42, 43]);
    expect(patternOptions('nine', 9, 7)).toEqual([53, 63, 64]);
    expect(patternOptions('mirror', 4, 3)).toEqual([7, 12, 16]);
    expect(retryLine({ kind: 'step', a: 6, b: 7, options: [41, 42, 43] }, '43')).toBe('你選了 43。從 36 到 43，多了 7；6 的乘法，每往下一格都多 6。');
    expect(retryLine({ kind: 'five', a: 5, b: 7, options: [34, 35, 36] }, '34')).toBe('你選了 34。34 的個位是 4；5 的乘法，個位不是 5 就是 0。');
    expect(retryLine({ kind: 'nine', a: 9, b: 7, options: [53, 63, 64] }, '53')).toBe('你選了 53。53 的十位是 5，和上面一格的 54 一樣；9 的乘法每往下一格，十位多 1，個位少 1。');
    expect(retryLine({ kind: 'nine', a: 9, b: 7, options: [53, 63, 64] }, '64')).toBe('你選了 64。64 的個位是 4，和上面一格的 54 一樣；9 的乘法每往下一格，十位多 1，個位少 1。');
    expect(retryLine({ kind: 'mirror', a: 4, b: 3, options: [7, 12, 16] }, '7')).toBe('你選了 7。4 + 3 = 7；4 × 3 是 3 個 4，不是 4 加 3。');
    expect(retryLine({ kind: 'mirror', a: 4, b: 3, options: [7, 12, 16] }, '16')).toBe('你選了 16。16 是 4 × 4，是 4 個 4；4 × 3 是 3 個 4。');
  });

  it('rung 3: four different facts of the chosen row (b = 2 … 9), or four rows mixed; never the same fact twice in a row', () => {
    for (const row of PRACTICE_ROWS)
      for (let seed = 1; seed <= 40; seed++) {
        const facts = [0, 1, 2, 3].map((slot) => practiceFact(row, seed, slot));
        expect(facts.every(([a]) => a === row)).toBe(true);
        expect(new Set(facts.map(([, b]) => b)).size).toBe(4);
        expect(facts.every(([, b]) => b >= 2 && b <= 9)).toBe(true);
      }
    for (let seed = 1; seed <= 40; seed++) {
      const facts = [0, 1, 2, 3].map((slot) => practiceFact('mix', seed, slot));
      expect(new Set(facts.map(([a]) => a)).size).toBe(4);
      const prev = practiceTask('mix', seed, 3);
      const next = practiceTask('mix', seed + 1, 0, prev);
      expect(taskKey(next)).not.toBe(taskKey(prev));
    }
    for (let seed = 1; seed <= 40; seed++) {
      const o = practiceOptions(7, 6, seed);
      expect(o).toHaveLength(3);
      expect(o).toContain(42);
    }
  });

  it('rung 0 hint 3 writes the running totals but the last; a screen reader gets them too, never the last', () => {
    expect(shownTotals(5, 3, 2, false)).toEqual([]);
    expect(shownTotals(5, 3, 3, false)).toEqual([5, 10, '?']);
    expect(shownTotals(5, 3, 0, true)).toEqual([5, 10, 15]);
    expect(totalsWords(5, 3, 3, false)).toBe('數到第 1 排是 5 朵，數到第 2 排是 10 朵，最後一排是問號。');
    expect(totalsWords(5, 3, 3, true)).toBe('');
  });

  it('nothing names the product before it is found: question, look line, picture name, hints 1–4, retry lines', () => {
    for (const t of every()) {
      const where = JSON.stringify(t);
      const before = [askText(t), lookLine(t), pictureLabel(t, false), ...timesHints(t).slice(0, 4), totalsWords(t.a, t.b, 3, false)];
      for (const o of t.options) if (o !== t.a * t.b) before.push(retryLine(t, String(o)));
      for (const s of before) expect(names(t, s), `${where}: ${s}`).toBe(false);
      // hint 5 and the found line do name it
      expect(has(foundLine(t), t.a * t.b), where).toBe(true);
      expect(pictureLabel(t, true).includes(String(t.a * t.b)), where).toBe(true);
    }
  });

  it('a retry line says what the chosen number is, never just 答錯了, never a guess at why', () => {
    for (const t of every())
      for (const o of t.options) {
        if (o === t.a * t.b) continue;
        const line = retryLine(t, String(o));
        expect(line.startsWith(`你選了 ${o}。`), line).toBe(true);
        expect(line).not.toMatch(/錯|粗心|忘記|不會|太快/);
      }
  });

  it('a saved task of another rung or shape is not resumed', () => {
    const t = timesTask(1, 5, 0);
    expect(fitsRung(t, 1)).toBe(true);
    expect(fitsRung(t, 0)).toBe(false);
    expect(isTimesTask({ ...t, options: [24, 21, 28] })).toBe(false);
    expect(isTimesTask({ ...t, a: 5 })).toBe(false); // 5 is counted, not derived
    expect(isTimesTask({ kind: 'drill', a: 2, b: 3, options: [6] })).toBe(false);
    expect(isTimesTask({ kind: 'mirror', a: 3, b: 3, options: [6, 9, 12] })).toBe(false);
  });

  it('the end of a piece says the math (rung 3: the chosen row)', () => {
    for (const lv of [0, 1, 2, 3]) expect(findingLine(lv)).not.toMatch(/^剛剛你發現了/);
    expect(findingLine(3, 6)).toBe('6 的乘法，6 × 1 到 6 × 10 是 6、12、18、24、30、36、42、48、54、60。');
    expect(findingLine(3, 'mix')).toMatch(/9 × 6/);
  });
});
