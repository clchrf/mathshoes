import { describe, expect, it } from 'vitest';
import {
  appleHintAt,
  bestJump,
  shopDemoTens,
  shopHintAt,
  demoJump,
  jumpHintAt,
  jumpPlan,
  canJump,
  checkPacking,
  coinTotal,
  dealRound,
  describePayment,
  describeShare,
  describeTensOnes,
  fewestCoins,
  giveOne,
  isEqualShare,
  jumpExpression,
  jumpPath,
  makesTen,
  newAppleCount,
  newCookieCount,
  newJumpRound,
  packOneBox,
  packingDone,
  pairExpression,
  paymentStatus,
  positionAfter,
  remaining,
  shareFinished,
  takeBackOne,
  tenPairs,
  TEN_CARDS,
  unpackOneBox,
} from './logic';

/** deterministic sequence for random rounds */
function seq(values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

describe('frog jumps', () => {
  it('computes the landing position and the path expression', () => {
    expect(positionAfter(3, [5, 2])).toBe(10);
    expect(jumpExpression(3, [5, 2])).toBe('3＋5＋2＝10');
    expect(jumpExpression(12, [-1])).toBe('12－1＝11');
    expect(jumpExpression(4, [])).toBe('4');
  });

  it('draws one arc per jump', () => {
    expect(jumpPath(3, [5, -1])).toEqual([
      { from: 3, to: 8 },
      { from: 8, to: 7 },
    ]);
  });

  it('keeps the frog on the 0–20 line', () => {
    expect(canJump(0, -1)).toBe(false);
    expect(canJump(18, 2)).toBe(true);
    expect(canJump(18, 5)).toBe(false);
  });

  it('makes reachable rounds inside the line', () => {
    for (const r of [0, 0.3, 0.6, 0.999]) {
      const round = newJumpRound(seq([r, r]));
      expect(round.start).toBeGreaterThanOrEqual(0);
      expect(round.target).toBeLessThanOrEqual(20);
      expect(round.target).toBeGreaterThan(round.start);
    }
  });
});

describe('apple packing', () => {
  it('packs ten at a time and can unpack', () => {
    let s = { boxes: 0, loose: 34 };
    s = packOneBox(s);
    expect(s).toEqual({ boxes: 1, loose: 24 });
    s = packOneBox(packOneBox(s));
    expect(s).toEqual({ boxes: 3, loose: 4 });
    expect(packingDone(s)).toBe(true);
    expect(packOneBox(s)).toBe(s);
    expect(unpackOneBox(s)).toEqual({ boxes: 2, loose: 14 });
  });

  it('checks the answer and describes tens and ones', () => {
    expect(checkPacking(34, 3, 4)).toBe(true);
    expect(checkPacking(34, 4, 3)).toBe(false);
    expect(describeTensOnes(34)).toBe('34 是 3 個十和 4 個一');
    expect(describeTensOnes(40)).toBe('40 是 4 個十和 0 個一');
  });

  it('new rounds have at least one box', () => {
    expect(newAppleCount(seq([0]))).toBe(12);
    expect(newAppleCount(seq([0.9999]))).toBe(59);
  });
});

describe('shop payment', () => {
  it('adds coins and compares with the price', () => {
    expect(coinTotal(2, 7)).toBe(27);
    expect(paymentStatus(27, 2, 7)).toBe('exact');
    expect(paymentStatus(27, 1, 17)).toBe('exact');
    expect(paymentStatus(27, 2, 6)).toBe('short');
    expect(paymentStatus(27, 3, 0)).toBe('over');
  });

  it('describes what was paid', () => {
    expect(describePayment(2, 7)).toBe('2 個十元和 7 個一元，一共 27 元');
    expect(fewestCoins(27)).toEqual({ tens: 2, ones: 7 });
  });
});

describe('fair sharing', () => {
  it('deals one round only when everyone can get one', () => {
    let s = { total: 7, given: [0, 0, 0] };
    s = dealRound(dealRound(s));
    expect(s.given).toEqual([2, 2, 2]);
    expect(remaining(s)).toBe(1);
    expect(dealRound(s)).toBe(s);
    expect(shareFinished(s)).toBe(true);
    expect(describeShare(s)).toBe('每隻青蛙 2 片，剩下 1 片。剩下的不夠每隻再分一片。');
  });

  it('notices unequal shares and allows taking back', () => {
    let s = { total: 6, given: [0, 0] };
    s = giveOne(giveOne(s, 0), 0);
    expect(isEqualShare(s.given)).toBe(false);
    expect(shareFinished(s)).toBe(false);
    s = takeBackOne(s, 0);
    expect(s.given).toEqual([1, 0]);
    expect(takeBackOne(s, 1)).toBe(s);
  });

  it('says when it shares out exactly', () => {
    const s = { total: 6, given: [3, 3] };
    expect(shareFinished(s)).toBe(true);
    expect(describeShare(s)).toBe('剛好分完！每隻青蛙 3 片。');
    expect(giveOne(s, 0)).toBe(s);
  });

  it('new cookie counts stay in range', () => {
    expect(newCookieCount(seq([0]))).toBe(6);
    expect(newCookieCount(seq([0.9999]))).toBe(20);
  });
});

describe('pairs to ten', () => {
  it('recognises pairs that make ten', () => {
    expect(makesTen(3, 7)).toBe(true);
    expect(makesTen(5, 5)).toBe(true);
    expect(makesTen(4, 5)).toBe(false);
    expect(pairExpression(3, 7)).toBe('3＋7＝10');
  });

  it('the deck can be fully paired, cards ordered small to large', () => {
    const pairs = tenPairs();
    expect(pairs).toHaveLength(5);
    const used = pairs.flat();
    expect(new Set(used).size).toBe(TEN_CARDS.length);
    for (const [a, b] of pairs) expect(TEN_CARDS[a] + TEN_CARDS[b]).toBe(10);
    expect([...TEN_CARDS]).toEqual([...TEN_CARDS].sort((a, b) => a - b));
  });
});

describe('蘋果裝箱 hints', () => {
  it('levels 1–4 never give both numbers; level 5 explains', () => {
    for (let l = 1; l <= 4; l++) expect(appleHintAt(34, l)).not.toMatch(/3 個十|4 個一|34/);
    expect(appleHintAt(34, 5)).toContain('34 是 3 個十和 4 個一');
    expect(new Set([1, 2, 3, 4, 5].map((l) => appleHintAt(34, l))).size).toBe(5);
    // one box: no "10、20" that is not on screen; no loose apples: level 4 does not fill anything in
    expect(appleHintAt(15, 3)).not.toContain('20');
    expect(appleHintAt(40, 4)).not.toContain('填好');
    for (let l = 1; l <= 4; l++) expect(appleHintAt(40, l)).not.toMatch(/4 個十|40/);
  });
});

describe('青蛙跳格子 hints', () => {
  it('plans big jumps first and never passes the lily pad', () => {
    expect(jumpPlan(3, 10)).toEqual([5, 2]);
    expect(jumpPlan(0, 13)).toEqual([5, 5, 2, 1]);
    expect(jumpPlan(12, 10)).toEqual([-1, -1]);
    expect(bestJump(9, 10)).toBe(1);
    expect(bestJump(10, 10)).toBe(0);
    // the demonstration never makes the last jump for the child
    expect(demoJump(3, 10)).toBe(5);
    expect(demoJump(8, 10)).toBe(0);
    expect(demoJump(11, 10)).toBe(0);
    expect(jumpHintAt(8, 10, 4)).toContain('要跳幾');
    // near the lily pad, level 2 does not suggest jumping 5
    expect(jumpHintAt(7, 10, 2)).toContain('跳過荷葉');
  });
  it('levels 1–4 do not give the distance; level 5 gives a plan', () => {
    for (let l = 1; l <= 4; l++) expect(jumpHintAt(3, 10, l)).not.toMatch(/7/);
    expect(jumpHintAt(3, 10, 5)).toBe('從 3 到 10，還差 7 格：可以跳 5、再跳 2。');
    expect(jumpHintAt(12, 10, 2)).toContain('往回');
    expect(new Set([1, 2, 3, 4, 5].map((l) => jumpHintAt(3, 10, l))).size).toBe(5);
  });
});

describe('小小商店 hints', () => {
  it('levels 1–4 do not give both coin counts; the demo never pays the whole price', () => {
    for (let l = 1; l <= 4; l++) expect(shopHintAt(27, l)).not.toMatch(/2 個十元|7 個一元/);
    expect(shopHintAt(27, 5)).toBe('27 元是 2 個十元和 7 個一元。');
    expect(shopDemoTens(27)).toBe(2);
    expect(shopDemoTens(30)).toBe(1);
    expect(shopDemoTens(10)).toBe(0);
    expect(shopDemoTens(8)).toBe(0);
    expect(shopHintAt(8, 3)).not.toContain('先放十元');
    expect(shopHintAt(8, 4)).not.toContain('放好十元');
  });
});
