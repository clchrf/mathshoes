import { describe, expect, it } from 'vitest';
import { basketWords, cheaperSide, compareHintAt, compareReason, compareRetryHint, eggCount, eggFeedback, eggHintAt, newEggOrder, newPricePair } from './marketLogic';

const seq = (...xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};

describe('supermarket: eggs in boxes of ten', () => {
  it('orders exactly 11 and 59 at the ends of the range', () => {
    expect(newEggOrder(() => 0)).toBe(11);
    expect(newEggOrder(() => 0.9999)).toBe(59);
  });

  it('orders 11–59 eggs', () => {
    for (let i = 0; i < 200; i++) {
      const n = newEggOrder();
      expect(n).toBeGreaterThanOrEqual(11);
      expect(n).toBeLessThanOrEqual(59);
    }
  });

  it('counts boxes as tens and loose eggs as ones', () => {
    expect(eggCount(2, 3)).toBe(23);
    expect(eggCount(1, 13)).toBe(23);
    expect(basketWords(0, 0)).toBe('籃子裡還沒有雞蛋');
    expect(basketWords(2, 3)).toBe('2 盒和 3 顆');
    expect(basketWords(3, 0)).toBe('3 盒');
  });

  it('gives feedback only about what is in the basket, and accepts a loose ten', () => {
    expect(eggFeedback(23, 2, 3)).toEqual({ status: 'exact', text: '2 盒和 3 顆，剛好 23 顆！2 盒是 20 顆，再 3 顆。' });
    expect(eggFeedback(30, 3, 0).text).toBe('3 盒，剛好 30 顆！3 盒是 30 顆。');
    expect(eggFeedback(23, 1, 13).status).toBe('exact');
    expect(eggFeedback(23, 1, 13).text).toContain('也可以裝成一盒');
    expect(eggFeedback(23, 2, 1)).toEqual({ status: 'short', text: '2 盒和 1 顆是 21 顆，還不到 23 顆。' });
    expect(eggFeedback(23, 3, 0).status).toBe('over');
    expect(eggFeedback(15, 0, 15).text).toBe('15 顆，剛好 15 顆！15 顆裡面有 10 顆，也可以裝成一盒。');
    expect(eggFeedback(7, 0, 7).text).toBe('7 顆，剛好 7 顆！');
  });

  it('has five hint levels; the full explanation comes only at level 5', () => {
    for (let l = 1; l <= 4; l++) expect(eggHintAt(23, l)).not.toContain('拿 2 盒');
    expect(eggHintAt(23, 5)).toBe('23 是 2 個十和 3 個一，所以拿 2 盒和 3 顆。');
    expect(eggHintAt(30, 5)).toBe('30 是 3 個十和 0 個一，所以拿 3 盒。');
  });
});

describe('supermarket: which is cheaper', () => {
  it('makes two different goods with two-digit prices', () => {
    for (let i = 0; i < 300; i++) {
      const p = newPricePair();
      expect(p.left.goods).not.toBe(p.right.goods);
      for (const side of [p.left, p.right]) {
        expect(side.price).toBeGreaterThanOrEqual(10);
        expect(side.price).toBeLessThanOrEqual(99);
      }
    }
  });

  it('can swap digits on purpose (38 vs 83)', () => {
    const p = newPricePair(seq(0, 0, (38 - 12) / 87 + 1e-9, 0.3));
    expect([p.left.price, p.right.price]).toEqual([38, 83]);
  });

  it('finds the cheaper side and explains with tens first', () => {
    const pair = (a: number, b: number) => ({ left: { goods: 0, price: a }, right: { goods: 1, price: b } });
    expect(cheaperSide(pair(48, 52))).toBe('left');
    expect(cheaperSide(pair(83, 38))).toBe('right');
    expect(cheaperSide(pair(40, 40))).toBe('same');
    expect(compareReason(pair(48, 52))).toBe('48 有 4 個十，52 有 5 個十。先比十位，所以 48 元比較便宜。');
    expect(compareReason(pair(46, 43))).toBe('46 和 43 都有 4 個十，再比個位：6 和 3。所以 43 元比較便宜。');
    expect(compareReason(pair(40, 40))).toBe('兩邊都是 40 元，一樣貴。');
  });

  it('nudges to fit the pair after a wrong choice', () => {
    const pair = (a: number, b: number) => ({ left: { goods: 0, price: a }, right: { goods: 1, price: b } });
    expect(compareRetryHint(pair(48, 52))).toContain('先看十位');
    expect(compareRetryHint(pair(46, 43))).toContain('比個位');
    expect(compareRetryHint(pair(40, 40))).toContain('一樣嗎');
    expect(compareHintAt(pair(46, 43), 5)).toBe(compareReason(pair(46, 43)));
  });

  it('often makes pairs with the same tens (to practise comparing ones)', () => {
    let same = 0;
    for (let i = 0; i < 2000; i++) {
      const p = newPricePair();
      if (p.left.price !== p.right.price && Math.floor(p.left.price / 10) === Math.floor(p.right.price / 10)) same++;
    }
    expect(same).toBeGreaterThan(300);
  });
});
