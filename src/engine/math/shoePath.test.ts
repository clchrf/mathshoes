import { describe, expect, it } from 'vitest';
import {
  asksPrediction,
  boardFor,
  clampLevel,
  countOnLine,
  countOnScript,
  landingOf,
  nextPieceStart,
  overshoots,
  pathFinding,
  pickShoePathLevel,
  pieceEnds,
  predictionHints,
  predictionOptions,
  rollDie,
  L2_PIECE_TURNS,
} from './shoePath';
import type { SkillStatus } from '../assessment/skillStatus';

describe('boards', () => {
  it('L0 1–10 and L1 1–20 are one row; L2 is the hundred layout; all start on 0', () => {
    expect(boardFor(0)).toEqual({ from: 0, to: 10, layout: 'row' });
    expect(boardFor(1)).toEqual({ from: 0, to: 20, layout: 'row' });
    expect(boardFor(2)).toEqual({ from: 0, to: 100, layout: 'hundred' });
  });
  it('clamps odd levels', () => {
    expect(clampLevel(-3)).toBe(0);
    expect(clampLevel(9)).toBe(2);
    expect(clampLevel(Number.NaN)).toBe(0);
  });
});

describe('die', () => {
  it('rolls 1–6 from the injected source', () => {
    expect(rollDie(() => 0)).toBe(1);
    expect(rollDie(() => 0.999999)).toBe(6);
    expect(rollDie(() => 0.5)).toBe(4);
  });
  it('every face can come up and nothing else does', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 600; i++) seen.add(rollDie(() => i / 600));
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe('moves', () => {
  it('lands from + roll, stopping at the end stone', () => {
    expect(landingOf(4, 3, 10)).toBe(7);
    expect(landingOf(8, 6, 10)).toBe(10);
    expect(overshoots(8, 6, 10)).toBe(true);
    expect(overshoots(4, 6, 10)).toBe(false);
  });
  it('counts on from the NEXT stone, one number per step', () => {
    expect(countOnScript(4, 3, 10)).toEqual([5, 6, 7]);
    expect(countOnScript(0, 2, 10)).toEqual([1, 2]);
    expect(countOnScript(9, 4, 10)).toEqual([10]);
    expect(countOnLine(4)).toBe('從 4 開始，往上數！');
  });
});

describe('when to ask 「會走到幾？」', () => {
  it('L0 from the second turn on; L1+ always', () => {
    expect(asksPrediction(0, 0)).toBe(false);
    expect(asksPrediction(0, 1)).toBe(true);
    expect(asksPrediction(1, 0)).toBe(true);
    expect(asksPrediction(2, 0)).toBe(true);
  });
});

describe('prediction options', () => {
  const board = boardFor(0);
  it('three consecutive numbers, small → large, including the landing', () => {
    for (let from = 0; from <= 9; from++) {
      for (let roll = 1; roll <= 6; roll++) {
        for (const r of [0, 0.4, 0.9]) {
          const opts = predictionOptions(from, roll, board, () => r);
          if (from + roll > 10) {
            expect(opts).toBeNull();
            continue;
          }
          expect(opts).not.toBeNull();
          const o = opts as number[];
          expect(o).toHaveLength(3);
          expect(o[1]).toBe(o[0] + 1);
          expect(o[2]).toBe(o[1] + 1);
          expect(o).toContain(from + roll);
          expect(o[2]).toBeLessThanOrEqual(10);
          expect(o[0]).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
  it('the answer is not always in the same place', () => {
    const places = new Set<number>();
    for (const r of [0, 0.5, 0.99]) places.add((predictionOptions(3, 3, board, () => r) as number[]).indexOf(6));
    expect(places).toEqual(new Set([0, 1, 2]));
  });
  it('does not offer stones behind the frog when there is room', () => {
    for (const r of [0, 0.5, 0.99]) expect(Math.min(...(predictionOptions(4, 1, board, () => r) as number[]))).toBeGreaterThanOrEqual(4);
  });
  it('near the end it shifts down instead of leaving the board', () => {
    expect(predictionOptions(9, 1, board, () => 0)).toEqual([8, 9, 10]);
    expect(predictionOptions(7, 3, board, () => 0)).toEqual([8, 9, 10]);
  });
});

describe('pieces', () => {
  it('L0/L1 end at the end stone; L2 after four turns', () => {
    expect(pieceEnds(0, 10, 2)).toBe(true);
    expect(pieceEnds(0, 9, 7)).toBe(false);
    expect(pieceEnds(1, 20, 5)).toBe(true);
    expect(pieceEnds(2, 37, L2_PIECE_TURNS)).toBe(true);
    expect(pieceEnds(2, 37, L2_PIECE_TURNS - 1)).toBe(false);
    expect(pieceEnds(2, 100, 1)).toBe(true);
  });
  it('L2 carries on from where the frog is; the others start again at 0', () => {
    expect(nextPieceStart(2, 37)).toBe(37);
    expect(nextPieceStart(2, 100)).toBe(0);
    expect(nextPieceStart(0, 10)).toBe(0);
  });
  it('the finding says the math just done', () => {
    expect(pathFinding(0, 10)).toBe('從 1 走到 10，每走一步就多 1。');
    expect(pathFinding(0, 20)).toBe('從 1 走到 20，每走一步就多 1；10 再走一步就是 11。');
    expect(pathFinding(23, 37)).toBe('從 23 走到 37，每走一步就多 1；30 再走一步就是 31。');
    expect(pathFinding(23, 28)).toBe('從 23 走到 28，每走一步就多 1。');
    expect(pathFinding(30, 34)).toBe('從 30 走到 34，每走一步就多 1；30 再走一步就是 31。');
    expect(pathFinding(33, 40)).toBe('從 33 走到 40，每走一步就多 1。');
  });
});

describe('hints', () => {
  it('five levels, from looking to walking together; never just "wrong"', () => {
    const h = predictionHints(4, 3);
    expect(h).toHaveLength(5);
    expect(h[0]).toContain('4');
    expect(h[1]).toBe('從 4 開始，往上數 3 步。');
    expect(h[3]).toContain('5');
    expect(h[4]).toBe('我們一起數：5、6、7。走到 7。');
    for (const line of h) expect(line).not.toMatch(/錯/);
  });
});

describe('pickShoePathLevel', () => {
  const by =
    (m: Record<string, SkillStatus>) =>
    (id: string): SkillStatus =>
      m[id] ?? 'unexplored';
  it('starts at 1–10 and climbs only on independent records', () => {
    expect(pickShoePathLevel(by({}))).toBe(0);
    expect(pickShoePathLevel(by({ B4: 'emerging', B5: 'supported' }))).toBe(0);
    expect(pickShoePathLevel(by({ B4: 'independent' }))).toBe(1);
    expect(pickShoePathLevel(by({ B4: 'independent', B5: 'independent' }))).toBe(2);
  });
});
