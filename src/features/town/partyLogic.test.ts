import { describe, expect, it } from 'vitest';
import { afterRounds, balloonHelpUpTo, balloonHintAt, balloonOptions, balloonSentence, balloonTotal, canDeal, eachOptions, newBalloons, newShare, shareEach, shareHintAt, shareLeft, shareSentence, skipCount } from './partyLogic';

describe('party: sharing candies', () => {
  it('makes 2–4 friends and leftovers smaller than the number of friends', () => {
    for (let i = 0; i < 500; i++) {
      const t = newShare();
      expect(t.friends).toBeGreaterThanOrEqual(2);
      expect(t.friends).toBeLessThanOrEqual(4);
      expect(t.candies).toBeLessThanOrEqual(20);
      expect(shareLeft(t)).toBeLessThan(t.friends);
      expect(shareEach(t)).toBeGreaterThanOrEqual(2);
    }
  });

  it('deals one round at a time until a round cannot go all the way around', () => {
    const t = { friends: 3, candies: 14 };
    expect(afterRounds(t, 0)).toEqual({ each: 0, bag: 14 });
    expect(afterRounds(t, 2)).toEqual({ each: 2, bag: 8 });
    expect(canDeal(t, 3)).toBe(true);
    expect(canDeal(t, 4)).toBe(false);
    expect(afterRounds(t, 9)).toEqual({ each: 4, bag: 2 });
    expect(shareSentence(t)).toBe('3 個朋友，每人 4 顆，分掉 12 顆，還剩下 2 顆，不夠再分一圈。');
    expect(shareSentence({ friends: 2, candies: 8 })).toBe('2 個朋友，每人 4 顆，分掉 8 顆，剛好分完。');
  });

  it('offers three options smallest first, including the answer', () => {
    expect(eachOptions({ friends: 3, candies: 14 }, () => 0)).toEqual([4, 5, 6]);
    expect(eachOptions({ friends: 3, candies: 14 }, () => 0.5)).toEqual([3, 4, 5]);
    expect(eachOptions({ friends: 3, candies: 14 }, () => 0.9)).toEqual([2, 3, 4]);
    expect(eachOptions({ friends: 2, candies: 4 }, () => 0.9)).toEqual([1, 2, 3]); // never below 1
    const places = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const t = newShare();
      const o = eachOptions(t);
      expect(o).toHaveLength(3);
      expect(o).toContain(shareEach(t));
      expect(o[0]).toBeGreaterThanOrEqual(1);
      places.add(o.indexOf(shareEach(t)));
    }
    expect(places.size).toBe(3); // the answer is not always in the same place
  });
});

describe('party: balloons by twos and fives', () => {
  it('counts in groups', () => {
    expect(skipCount(2, 4)).toEqual([2, 4, 6, 8]);
    expect(skipCount(5, 3)).toEqual([5, 10, 15]);
    expect(balloonTotal({ friends: 6, per: 2 })).toBe(12);
    expect(balloonSentence({ friends: 4, per: 2 })).toBe('兩個兩個數：2、4、6、8。4 個朋友，每人 2 個，一共 8 個氣球。');
  });

  it('options include the total and counting friends instead of balloons', () => {
    expect(balloonOptions({ friends: 6, per: 2 }, () => 0)).toEqual([12, 14, 16]);
    expect(balloonOptions({ friends: 6, per: 2 }, () => 0.5)).toEqual([6, 12, 14]);
    expect(balloonOptions({ friends: 5, per: 5 }, () => 0.9)).toEqual([5, 20, 25]);
    const places = new Set<number>();
    for (let i = 0; i < 300; i++) {
      const t = newBalloons();
      const o = balloonOptions(t);
      expect(o).toHaveLength(3);
      expect(o).toContain(balloonTotal(t));
      expect([...o].sort((a, b) => a - b)).toEqual(o);
      places.add(o.indexOf(balloonTotal(t)));
    }
    expect(places.size).toBe(3);
  });
});

describe('party: hints', () => {
  it('balloon help grows level by level and never shows the last number', () => {
    const t = { friends: 5, per: 2 as const };
    expect(balloonHelpUpTo(t, 2)).toBe(0);
    expect(balloonHelpUpTo(t, 3)).toBe(2);
    expect(balloonHelpUpTo(t, 4)).toBe(4);
    expect(balloonHelpUpTo({ friends: 3, per: 5 }, 5)).toBe(2);
    expect(balloonHintAt(t, 3)).toContain('2、4');
    expect(balloonHintAt(t, 5)).toContain('一共 10 個');
  });

  it('sharing hints follow where the child is', () => {
    const t = { friends: 3, candies: 14 };
    expect(shareHintAt(t, 4, 0)).toContain('小青蛙幫你發一圈');
    expect(shareHintAt(t, 4, 2)).toContain('還有 8 顆');
    expect(shareHintAt(t, 4, 4)).toContain('一個盤子有幾顆');
    expect(shareHintAt(t, 3, 1)).toContain('一圈一圈');
    expect(shareHintAt(t, 3, 4)).toContain('數一數其中一個盤子');
  });

  it('every new sharing task has at least 4 candies', () => {
    for (let i = 0; i < 300; i++) expect(newShare().candies).toBeGreaterThanOrEqual(4);
  });
});
