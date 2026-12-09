import { describe, expect, it } from 'vitest';
import {
  allSplitsFound,
  countWord,
  giveEachOne,
  giveTo,
  isMakeTenPair,
  makeTenLines,
  moveBackToSecond,
  moveIntoFirst,
  moveOne,
  nearestMissingSplit,
  neediest,
  packAll,
  packOne,
  recordSplit,
  sharesEvenlyByTwo,
  splitEquation,
  startShare,
  summarizeShare,
  takeBackFrom,
  tensOnesSpeech,
  tensOnesText,
  unpackOne,
  valueOf,
} from './composition';
import { decompositions } from './operations';

describe('part–whole', () => {
  it('moving one ball keeps the whole', () => {
    let s = { left: 3, right: 4 };
    for (const dir of ['left', 'left', 'right', 'left', 'left', 'left', 'left', 'right'] as const) {
      s = moveOne(s, dir);
      expect(s.left + s.right).toBe(7);
      expect(s.left).toBeGreaterThanOrEqual(0);
      expect(s.right).toBeGreaterThanOrEqual(0);
    }
  });
  it('does not move from an empty part', () => {
    expect(moveOne({ left: 7, right: 0 }, 'left')).toEqual({ left: 7, right: 0 });
    expect(moveOne({ left: 0, right: 7 }, 'right')).toEqual({ left: 0, right: 7 });
  });
  it('records splits in order without duplicates', () => {
    let found: number[] = [];
    for (const l of [3, 1, 3, 7, 0]) found = recordSplit(found, l);
    expect(found).toEqual([0, 1, 3, 7]);
    expect(allSplitsFound(found, 7)).toBe(false);
    for (const [a] of decompositions(7)) found = recordSplit(found, a);
    expect(found).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(allSplitsFound(found, 7)).toBe(true);
  });
  it('finds the nearest missing split', () => {
    expect(nearestMissingSplit([0, 1, 3, 7], 7, 3)).toBe(2);
    expect(nearestMissingSplit([0, 1, 2, 3, 4, 5, 6, 7], 7, 3)).toBeNull();
  });
  it('writes the equation whole first', () => {
    expect(splitEquation(7, 3)).toBe('7 = 3 + 4');
  });
});

describe('fair share', () => {
  it('giving and taking back preserves the total', () => {
    let s = startShare(7, 2);
    s = giveTo(s, 0);
    s = giveTo(s, 1);
    s = giveTo(s, 0);
    s = takeBackFrom(s, 0);
    s = giveEachOne(s);
    expect(s.pile + s.shares.reduce((a, b) => a + b, 0)).toBe(7);
    expect(s.shares).toEqual([2, 2]);
  });
  it('cannot give from an empty pile or take back from an empty plate', () => {
    expect(giveTo({ pile: 0, shares: [1, 1] }, 0)).toEqual({ pile: 0, shares: [1, 1] });
    expect(takeBackFrom({ pile: 2, shares: [0, 1] }, 0)).toEqual({ pile: 2, shares: [0, 1] });
    expect(giveEachOne({ pile: 1, shares: [1, 1] })).toEqual({ pile: 1, shares: [1, 1] });
  });
  it('summarizes a finished fair share with leftover', () => {
    let s = startShare(7, 2);
    for (let i = 0; i < 3; i++) s = giveEachOne(s);
    expect(summarizeShare(s)).toEqual({ total: 7, equal: true, fairDone: true, each: 3, leftover: 1 });
    let t = startShare(10, 3);
    for (let i = 0; i < 3; i++) t = giveEachOne(t);
    expect(summarizeShare(t)).toMatchObject({ fairDone: true, each: 3, leftover: 1 });
  });
  it('is not done while the shares differ', () => {
    const s = giveTo(startShare(6, 2), 0);
    expect(summarizeShare(s)).toMatchObject({ equal: false, fairDone: false });
  });
  it('even and odd by sharing with two', () => {
    expect([2, 4, 6, 8, 10].every(sharesEvenlyByTwo)).toBe(true);
    expect([1, 3, 5, 7, 9].some(sharesEvenlyByTwo)).toBe(false);
  });
  it('neediest picks the leftmost smallest share', () => {
    expect(neediest([2, 1, 1])).toBe(1);
    expect(neediest([0, 0])).toBe(0);
  });
});

describe('make ten', () => {
  it('fills the first frame to exactly ten and keeps the sum', () => {
    let f = { first: 8, second: 5 };
    for (let i = 0; i < 6; i++) {
      f = moveIntoFirst(f);
      expect(f.first + f.second).toBe(13);
    }
    expect(f).toEqual({ first: 10, second: 3 });
  });
  it('moves back but never below the original', () => {
    let f = moveIntoFirst({ first: 8, second: 5 });
    f = moveBackToSecond(f, 8);
    expect(f).toEqual({ first: 8, second: 5 });
    expect(moveBackToSecond(f, 8)).toEqual({ first: 8, second: 5 });
  });
  it('lines follow the make-ten plan', () => {
    expect(makeTenLines(8, 5)).toEqual(['8＋5', '8＋2＋3', '10＋3', '13']);
    expect(makeTenLines(9, 4)).toEqual(['9＋4', '9＋1＋3', '10＋3', '13']);
    expect(makeTenLines(3, 4)).toEqual(['3＋4', '7']);
    expect(isMakeTenPair(8, 5)).toBe(true);
    expect(isMakeTenPair(5, 5)).toBe(false);
  });
});

describe('base ten', () => {
  it('packing and unpacking preserve the number', () => {
    const start = { tens: 0, ones: 23 };
    const once = packOne(start);
    expect(once).toEqual({ tens: 1, ones: 13 });
    expect(valueOf(once)).toBe(23);
    const twice = packOne(once);
    expect(twice).toEqual({ tens: 2, ones: 3 });
    expect(packOne(twice)).toEqual(twice);
    const open = unpackOne(twice);
    expect(open).toEqual({ tens: 1, ones: 13 });
    expect(valueOf(open)).toBe(23);
    expect(unpackOne({ tens: 0, ones: 4 })).toEqual({ tens: 0, ones: 4 });
    expect(packAll({ tens: 1, ones: 25 })).toEqual({ tens: 3, ones: 5 });
  });
  it('describes tens and ones', () => {
    expect(tensOnesText({ tens: 2, ones: 3 })).toBe('2個十和3個一');
    expect(tensOnesSpeech({ tens: 2, ones: 3 })).toBe('兩個十和三個一');
    expect(tensOnesSpeech({ tens: 3, ones: 2 })).toBe('三個十和兩個一');
    expect(countWord(12)).toBe('十二');
  });
});
