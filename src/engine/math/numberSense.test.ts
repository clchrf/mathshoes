import { describe, expect, it } from 'vitest';
import {
  difference,
  dotGroups,
  hopPath,
  jumpFrog,
  jumpsExpression,
  pairUp,
  partsExpression,
  rowExtent,
  rowLayout,
  rowRelation,
  splitByFive,
  stepsBetween,
} from './numberSense';
import { toSpeechText } from './speechText';

describe('splitByFive', () => {
  it('uses five as an anchor', () => {
    expect(splitByFive(0)).toEqual([]);
    expect(splitByFive(3)).toEqual([3]);
    expect(splitByFive(5)).toEqual([5]);
    expect(splitByFive(7)).toEqual([5, 2]);
    expect(splitByFive(10)).toEqual([5, 5]);
    expect(splitByFive(12)).toEqual([5, 5, 2]);
  });
  it('rejects bad input', () => {
    expect(() => splitByFive(-1)).toThrow();
    expect(() => splitByFive(2.5)).toThrow();
  });
});

describe('dotGroups', () => {
  it('dice: one face up to six, then five plus the rest', () => {
    expect(dotGroups(4, 'dice')).toEqual([4]);
    expect(dotGroups(6, 'dice')).toEqual([6]);
    expect(dotGroups(7, 'dice')).toEqual([5, 2]);
    expect(dotGroups(9, 'dice')).toEqual([5, 4]);
  });
  it('frame: rows of five', () => {
    expect(dotGroups(8, 'frame')).toEqual([5, 3]);
    expect(dotGroups(10, 'frame')).toEqual([5, 5]);
  });
  it('pairs: twos', () => {
    expect(dotGroups(5, 'pairs')).toEqual([2, 2, 1]);
    expect(dotGroups(6, 'pairs')).toEqual([2, 2, 2]);
  });
  it('line groups only when asked; scatter never', () => {
    expect(dotGroups(7, 'line')).toEqual([7]);
    expect(dotGroups(7, 'line', true)).toEqual([5, 2]);
    expect(dotGroups(7, 'scatter', true)).toEqual([7]);
    expect(dotGroups(0, 'dice')).toEqual([]);
  });
  it('groups always add up to the total', () => {
    for (const a of ['dice', 'frame', 'line', 'scatter', 'pairs'] as const)
      for (let n = 0; n <= 10; n++) for (const g of [false, true]) expect(dotGroups(n, a, g).reduce((x, y) => x + y, 0)).toBe(n);
  });
});

describe('partsExpression', () => {
  it('writes parts and totals', () => {
    expect(partsExpression([5, 2])).toBe('5＋2');
    expect(partsExpression([5, 2], true)).toBe('7＝5＋2');
    expect(partsExpression([4], true)).toBe('4');
    expect(toSpeechText(partsExpression([5, 2], true))).toBe('七等於五加二');
  });
});

describe('pairUp / difference', () => {
  it('pairs one-to-one and reports the side with leftovers', () => {
    expect(pairUp(6, 7)).toEqual({ pairs: 6, extra: 1, more: 'right' });
    expect(pairUp(8, 6)).toEqual({ pairs: 6, extra: 2, more: 'left' });
    expect(pairUp(5, 5)).toEqual({ pairs: 5, extra: 0, more: 'same' });
    expect(pairUp(0, 3)).toEqual({ pairs: 0, extra: 3, more: 'right' });
    expect(difference(4, 7)).toBe(3);
    expect(difference(7, 4)).toBe(3);
  });
});

describe('rowLayout', () => {
  const base = { arrangement: 'line' as const, spacing: 2, size: 2 };
  it('places one point per ball', () => {
    for (const arrangement of ['line', 'scatter', 'pairs', 'circle'] as const)
      for (const n of [0, 1, 5, 8]) expect(rowLayout(n, { ...base, arrangement }).points).toHaveLength(n);
  });
  it('spreading out makes the row longer without changing the count', () => {
    const tight = rowLayout(5, { ...base, spacing: 1 });
    const wide = rowLayout(5, { ...base, spacing: 4 });
    expect(rowExtent(wide)).toBeGreaterThan(rowExtent(tight));
    expect(wide.points).toHaveLength(tight.points.length);
  });
  it('bigger balls also make the row longer', () => {
    expect(rowExtent(rowLayout(5, { ...base, size: 3 }))).toBeGreaterThan(rowExtent(rowLayout(5, { ...base, size: 1 })));
  });
  it('fewer balls can look longer than more balls', () => {
    const five = rowLayout(5, { ...base, spacing: 4, size: 3 });
    const six = rowLayout(6, { ...base, spacing: 1, size: 1 });
    expect(rowExtent(five)).toBeGreaterThan(rowExtent(six));
  });
  it('balls in a row do not overlap', () => {
    for (const arrangement of ['line', 'scatter', 'pairs', 'circle'] as const) {
      const l = rowLayout(6, { arrangement, spacing: 1, size: 3 }, 3);
      for (let i = 0; i < l.points.length; i++)
        for (let j = i + 1; j < l.points.length; j++) {
          const dx = l.points[i].x - l.points[j].x;
          const dy = l.points[i].y - l.points[j].y;
          expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(l.radius * 2 - 0.001);
        }
    }
  });
  it('is deterministic', () => {
    expect(rowLayout(5, { ...base, arrangement: 'scatter' }, 4)).toEqual(rowLayout(5, { ...base, arrangement: 'scatter' }, 4));
  });
  it('fits inside its own box', () => {
    for (const arrangement of ['line', 'scatter', 'pairs', 'circle'] as const) {
      const l = rowLayout(7, { arrangement, spacing: 3, size: 2 }, 2);
      for (const p of l.points) {
        expect(p.x - l.radius).toBeGreaterThanOrEqual(0);
        expect(p.y - l.radius).toBeGreaterThanOrEqual(0);
        expect(p.x + l.radius).toBeLessThanOrEqual(l.width + 0.001);
        expect(p.y + l.radius).toBeLessThanOrEqual(l.height + 0.001);
      }
    }
  });
});

describe('rowRelation', () => {
  it('compares top and bottom', () => {
    expect(rowRelation(5, 5)).toBe('same');
    expect(rowRelation(6, 5)).toBe('top');
    expect(rowRelation(5, 6)).toBe('bottom');
  });
});

describe('number line', () => {
  it('jumps stay on the line', () => {
    expect(jumpFrog(3, 1, 0, 10)).toBe(4);
    expect(jumpFrog(3, -2, 0, 10)).toBe(1);
    expect(jumpFrog(10, 1, 0, 10)).toBeNull();
    expect(jumpFrog(1, -2, 0, 10)).toBeNull();
    expect(jumpFrog(19, 1, 0, 20)).toBe(20);
  });
  it('counts steps between positions', () => {
    expect(stepsBetween(4, 7)).toBe(3);
    expect(stepsBetween(9, 7)).toBe(-2);
  });
  it('writes jumps as an expression', () => {
    const hops = (start: number, ...steps: number[]) => {
      let p = start;
      return steps.map((s) => ({ from: p, to: (p += s) }));
    };
    expect(jumpsExpression(3, [])).toBe('3');
    expect(jumpsExpression(3, hops(3, 1, 1, 1, 1))).toBe('3＋4＝7');
    expect(jumpsExpression(3, hops(3, 2, 2))).toBe('3＋4＝7');
    expect(jumpsExpression(9, hops(9, -1, -1))).toBe('9−2＝7');
    expect(jumpsExpression(3, hops(3, 1, 1, 1, 1, -1, -1))).toBe('3＋4−2＝5');
    expect(toSpeechText('9−2＝7')).toBe('九減二等於七');
    expect(toSpeechText('3＋4＝7')).toBe('三加四等於七');
  });
  it('lists the hop path', () => {
    expect(hopPath(4, 7)).toEqual([5, 6, 7]);
    expect(hopPath(9, 7)).toEqual([8, 7]);
    expect(hopPath(5, 5)).toEqual([]);
  });
});
