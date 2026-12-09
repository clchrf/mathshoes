import { describe, expect, it } from 'vitest';
import { cellPosition, chartEnd, chartExpression, chartMoveSummary, chartPath, chartPlan, moveOnChart } from './hundredChart';

describe('hundred chart', () => {
  it('places numbers in rows of ten (one row down = +10)', () => {
    expect(cellPosition(1)).toEqual({ row: 0, col: 0 });
    expect(cellPosition(10)).toEqual({ row: 0, col: 9 });
    expect(cellPosition(11)).toEqual({ row: 1, col: 0 });
    expect(cellPosition(43)).toEqual({ row: 4, col: 2 });
    expect(cellPosition(100)).toEqual({ row: 9, col: 9 });
    for (let n = 1; n <= 90; n++) {
      const a = cellPosition(n);
      const b = cellPosition(n + 10);
      expect(b).toEqual({ row: a.row + 1, col: a.col });
    }
    expect(() => cellPosition(0)).toThrow();
    expect(() => cellPosition(101)).toThrow();
    expect(() => cellPosition(2.5)).toThrow();
  });

  it('moves stay inside 1–100', () => {
    expect(moveOnChart(28, 10)).toBe(38);
    expect(moveOnChart(10, 1)).toBe(11); // the end of a row continues on the next row
    expect(moveOnChart(11, -1)).toBe(10);
    expect(moveOnChart(95, 10)).toBeNull();
    expect(moveOnChart(100, 1)).toBeNull();
    expect(moveOnChart(5, -10)).toBeNull();
    expect(moveOnChart(1, -1)).toBeNull();
  });

  it('records every cell along the path', () => {
    expect(chartPath(28, [10, 1, 1])).toEqual([28, 38, 39, 40]);
    expect(chartPath(7, [])).toEqual([7]);
    expect(() => chartPath(99, [10])).toThrow();
    expect(chartEnd(28, [10, 1, 1, 1, 1, 1])).toBe(43);
  });

  it('writes the path as an expression of tens and ones', () => {
    expect(chartExpression(28, [])).toBe('28');
    expect(chartExpression(28, [10, 1, 1, 1, 1, 1])).toBe('28＋10＋5＝43');
    expect(chartExpression(43, [-10, -1, -1])).toBe('43－10－2＝31');
    expect(chartExpression(20, [10, 10, 10])).toBe('20＋30＝50');
    expect(chartExpression(50, [10, -1])).toBe('50＋10－1＝59');
    // Every expression is arithmetically true.
    const cases: Array<[number, Array<10 | 1 | -1 | -10>]> = [[28, [10, 1, 1, 1, 1, 1]], [43, [-10, -1, -1]], [50, [10, -1]], [9, [1, 10, 10, -1]]];
    for (const [s, moves] of cases) {
      const [lhs, rhs] = chartExpression(s, moves).split('＝');
      const value = lhs.match(/[＋－]?\d+/g)!.reduce((a, t) => a + (t.startsWith('－') ? -Number(t.slice(1)) : Number(t.replace('＋', ''))), 0);
      expect(value).toBe(Number(rhs));
    }
  });

  it('plans tens first, then ones', () => {
    expect(chartPlan(28, 43)).toEqual([10, 1, 1, 1, 1, 1]);
    expect(chartPlan(42, 25)).toEqual([-10, -1, -1, -1, -1, -1, -1, -1]);
    expect(chartPlan(30, 30)).toEqual([]);
    for (const [a, b] of [[1, 100], [57, 3], [14, 41]]) expect(chartEnd(a, chartPlan(a, b))).toBe(b);
  });

  it('summarises how many tens and ones were moved', () => {
    expect(chartMoveSummary([10, 1, 1, 1, 1, 1])).toEqual({ tens: 1, ones: 5 });
    expect(chartMoveSummary([-10, -1, 1])).toEqual({ tens: -1, ones: 0 });
  });
});

describe('chartSummaryText', () => {
  it('says the moves in tens and ones', async () => {
    const { chartSummaryText } = await import('./hundredChart');
    expect(chartSummaryText(1, 5)).toBe('一共往前 1 個十，再往前 5 個一');
    expect(chartSummaryText(-1, -2)).toBe('一共往回 1 個十，再往回 2 個一');
    expect(chartSummaryText(0, 3)).toBe('一共往前 3 個一');
  });
});

describe('hundred chart safety and hints', () => {
  it('drops saved moves that would leave the chart', async () => {
    const { chartValidMoves } = await import('./hundredChart');
    expect(chartValidMoves(95, [10, 1])).toEqual([]);
    expect(chartValidMoves(11, [-10, -1, 1])).toEqual([-10]);
    expect(chartValidMoves(28, [10, 1, 'x', 1])).toEqual([10, 1]);
  });
  it('level-3 help frames only the next part and never the answer', async () => {
    const { chartHintCells, chartPlan } = await import('./hundredChart');
    expect(chartHintCells(63, chartPlan(63, 33))).toEqual([53]);
    expect(chartHintCells(53, chartPlan(53, 33))).toEqual([43]);
    expect(chartHintCells(43, chartPlan(43, 33))).toEqual([]);
    expect(chartHintCells(38, chartPlan(38, 43))).toEqual([39, 40, 41, 42]);
    for (const [a, b] of [[28, 43], [42, 25], [36, 59], [47, 67]]) expect(chartHintCells(a, chartPlan(a, b))).not.toContain(b);
  });
});
