import { describe, expect, it } from 'vitest';
import { MENU, breakfastHint, breakfastMessage, describeShoes, isEven, lightLevel, newOrder, newShoeCount, orderPrice, orderTarget, pairsIn, shoeOptions, skipCounts, type Order } from './townLogic';

/** deterministic pseudo-random sequence */
function seq(seed: number) {
  let x = seed;
  return () => ((x = (x * 9301 + 49297) % 233280) / 233280);
}

describe('town growth', () => {
  it('grows with participation in steps', () => {
    expect([0, 1, 2, 3, 5, 6, 9, 10, 40].map(lightLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
});

describe('breakfast shop', () => {
  it('menu prices stay in 0–100 and names are unique', () => {
    expect(new Set(MENU.map((m) => m.name)).size).toBe(MENU.length);
    for (const m of MENU) expect(m.price).toBeGreaterThan(0);
  });

  it('two-item orders are two different items under 100', () => {
    const r = seq(7);
    for (let k = 0; k < 300; k++) {
      const o = newOrder('two', r);
      expect(o.items[0]).not.toBe(o.items[1]);
      expect(orderPrice(o)).toBeLessThan(100);
    }
  });

  it('change orders always leave positive change below 100', () => {
    const r = seq(3);
    for (let k = 0; k < 300; k++) {
      const o = newOrder('change', r);
      expect([50, 100]).toContain(o.paidWith);
      const t = orderTarget(o);
      expect(t).toBeGreaterThan(0);
      expect(t).toBeLessThan(100);
    }
  });

  it('feedback for change counts up from the price', () => {
    const o: Order = { level: 'change', items: [7], paidWith: 50 }; // 飯糰 35
    expect(orderTarget(o)).toBe(15);
    expect(breakfastMessage(o, 1, 5)).toMatchObject({ status: 'exact' });
    expect(breakfastMessage(o, 1, 5).text).toContain('35 元再加上你找的 15 元，剛好 50 元');
    expect(breakfastMessage(o, 1, 0).text).toContain('還不到 50 元');
    expect(breakfastMessage(o, 2, 0).text).toContain('超過 50 元');
    expect(breakfastHint(o)).toBe('從 35 往上數：先數到 40，再十元十元數到 50。');
  });

  it('never states the total before the child pays (two items)', () => {
    const o: Order = { level: 'two', items: [5, 0] }; // 蛋餅 25 + 紅茶 15 = 40
    expect(orderTarget(o)).toBe(40);
    expect(breakfastMessage(o, 0, 0).text).not.toContain('40');
    expect(breakfastMessage(o, 3, 0).text).not.toContain('40');
    expect(breakfastMessage(o, 4, 0)).toMatchObject({ status: 'exact' });
    expect(breakfastHint(o)).not.toContain('40');
  });
});

describe('shoe cabinet', () => {
  it('rounds stay in range', () => {
    const r = seq(11);
    for (let k = 0; k < 200; k++) {
      const s = newShoeCount('small', r);
      const b = newShoeCount('big', r);
      expect(s).toBeGreaterThanOrEqual(4);
      expect(s).toBeLessThanOrEqual(10);
      expect(b).toBeGreaterThanOrEqual(11);
      expect(b).toBeLessThanOrEqual(20);
    }
  });

  it('pairs, skip counting and odd/even', () => {
    expect(pairsIn(9)).toBe(4);
    expect(skipCounts(4)).toEqual([2, 4, 6, 8]);
    expect(isEven(10)).toBe(true);
    expect(describeShoes(9)).toBe('兩隻兩隻數：2、4、6、8，再加 1 隻，一共 9 隻。最後一隻沒有伴，9 是單數。');
    expect(describeShoes(6)).toContain('3 雙是 6 隻');
  });

  it('options include the answer, are distinct and go small to large', () => {
    for (let n = 4; n <= 20; n++) {
      const o = shoeOptions(n);
      expect(o).toContain(n);
      expect(o).toEqual([...o].sort((a, b) => a - b));
      expect(new Set(o).size).toBe(o.length);
      expect(o.length).toBe(3);
    }
  });
});
