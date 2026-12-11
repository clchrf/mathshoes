import { describe, expect, it } from 'vitest';
import {
  PIECE_UNITS,
  SHELF,
  SHOE_LADDER,
  addFind,
  afterFind,
  allFound,
  clampShoeLevel,
  compareTrain,
  decompositions,
  isTurnedAround,
  missingPart,
  nextUnfound,
  pairsText,
  resultText,
  shoeName,
  shoeSkills,
  shoeTaskAt,
  stepsText,
  trainEquation,
  trainSentence,
  trainTotal,
} from './shoeTrains';
import { toSpeechText } from './speechText';

describe('compare a train with the target shoe', () => {
  it('equal, short (with the gap) and long (with what sticks out)', () => {
    expect(compareTrain([3, 2], 5)).toEqual({ kind: 'equal', diff: 0, total: 5 });
    expect(compareTrain([3], 5)).toEqual({ kind: 'short', diff: 2, total: 3 });
    expect(compareTrain([4, 3], 5)).toEqual({ kind: 'long', diff: 2, total: 7 });
    expect(compareTrain([], 4)).toEqual({ kind: 'short', diff: 4, total: 0 });
    expect(trainTotal([1, 2, 3])).toBe(6);
  });
});

describe('all decompositions', () => {
  it('two shoes: ordered pairs, 2+3 and 3+2 both count', () => {
    expect(decompositions(5, 2)).toEqual([
      [1, 4],
      [2, 3],
      [3, 2],
      [4, 1],
    ]);
    expect(decompositions(2, 2)).toEqual([[1, 1]]);
    expect(decompositions(1, 2)).toEqual([]);
  });
  it('n − 1 ways with two shoes, (n−1)(n−2)/2 with three (shelf goes to 9)', () => {
    for (let n = 2; n <= 10; n++) {
      expect(decompositions(n, 2)).toHaveLength(n - 1);
      if (n >= 3) expect(decompositions(n, 3)).toHaveLength(((n - 1) * (n - 2)) / 2);
    }
    // a single shoe on the shelf never makes ten
    expect(decompositions(10, 1)).toEqual([]);
    expect(decompositions(9, 1)).toEqual([[9]]);
  });
  it('every train adds up to the target and uses only shelf shoes', () => {
    for (const parts of [2, 3]) {
      for (let n = parts; n <= 10; n++) {
        for (const d of decompositions(n, parts)) {
          expect(trainTotal(d)).toBe(n);
          expect(d.every((s) => SHELF.includes(s))).toBe(true);
        }
      }
    }
  });
});

describe('the found list', () => {
  it('adds a new way, notices a repeat and a turned-around pair', () => {
    let r = addFind([], [3, 2], 5, 2);
    expect(r.status).toBe('new');
    expect(r.found).toEqual([[3, 2]]);
    expect(r.turnedFrom).toBeUndefined();
    r = addFind(r.found, [3, 2], 5, 2);
    expect(r.status).toBe('again');
    expect(r.found).toHaveLength(1);
    r = addFind(r.found, [2, 3], 5, 2);
    expect(r.status).toBe('new');
    expect(r.turnedFrom).toEqual([3, 2]);
    expect(isTurnedAround([2, 3], [3, 2])).toBe(true);
    expect(isTurnedAround([2, 3], [2, 3])).toBe(false);
    expect(isTurnedAround([1, 4], [2, 3])).toBe(false);
  });
  it('a train that is not the same length is not added', () => {
    const r = addFind([[1, 4]], [4, 3], 5, 2);
    expect(r.status).toBe('not-equal');
    expect(r.result).toEqual({ kind: 'long', diff: 2, total: 7 });
    expect(r.found).toEqual([[1, 4]]);
  });
  it('equal with another number of shoes is noticed but not added', () => {
    expect(addFind([], [5], 5, 2).status).toBe('other-count');
    expect(addFind([], [2, 4], 6, 3).status).toBe('other-count');
  });
  it('does not change the list it was given', () => {
    const found = [[1, 3]];
    addFind(found, [2, 2], 4, 2);
    expect(found).toEqual([[1, 3]]);
  });
  it('all found and the next one to build together', () => {
    expect(allFound([[1, 2]], 3, 2)).toBe(false);
    expect(nextUnfound([[1, 2]], 3, 2)).toEqual([2, 1]);
    expect(allFound([[2, 1], [1, 2]], 3, 2)).toBe(true);
    expect(nextUnfound([[2, 1], [1, 2]], 3, 2)).toBeUndefined();
  });
});

describe('missing part', () => {
  it('五號鞋接幾號鞋，和九號鞋一樣長？', () => {
    expect(missingPart(9, 5)).toBe(4);
    expect(missingPart(10, 1)).toBe(9);
    expect(missingPart(5, 5)).toBeUndefined();
    expect(missingPart(10, 0)).toBeUndefined();
  });
});

describe('words', () => {
  it('names, steps and pairs (兩 for a counted 2, 二 for a size)', () => {
    expect(shoeName(2)).toBe('二號鞋');
    expect(stepsText(2)).toBe('兩步');
    expect(stepsText(1)).toBe('一步');
    expect(pairsText(2)).toBe('兩雙');
    expect(pairsText(3)).toBe('三雙');
  });
  it('the sentence the bear says for a find', () => {
    expect(trainSentence([3, 2], 5)).toBe('三號鞋接二號鞋，和五號鞋一樣長。');
    expect(trainSentence([1, 2, 3], 6)).toBe('一號鞋、二號鞋接三號鞋，和六號鞋一樣長。');
    expect(trainSentence([4, 6], 10)).toBe('四號鞋接六號鞋，和十號鞋一樣長。');
  });
  it('result words', () => {
    expect(resultText(compareTrain([3, 2], 5))).toBe('一樣長');
    expect(resultText(compareTrain([3], 5))).toBe('還差兩步');
    expect(resultText(compareTrain([4, 2], 5))).toBe('多了一步');
  });
  it('the equation reads as the same sentence of numbers', () => {
    expect(trainEquation([3, 2], 5)).toBe('3＋2＝5');
    expect(toSpeechText(trainEquation([3, 2], 5))).toBe('三加二等於五');
  });
});

describe('ladder and pieces', () => {
  it('L0 targets 2–5 with two shoes; L1 6–10 with two; L2 missing parts and three shoes', () => {
    for (const t of SHOE_LADDER[0]) expect(t.kind === 'build' && t.parts === 2 && t.target >= 2 && t.target <= 5).toBe(true);
    for (const t of SHOE_LADDER[1]) expect(t.kind === 'build' && t.parts === 2 && t.target >= 6 && t.target <= 10).toBe(true);
    const l2 = SHOE_LADDER[2];
    expect(l2.some((t) => t.kind === 'missing')).toBe(true);
    expect(l2.some((t) => t.kind === 'build' && t.parts === 3)).toBe(true);
    for (const t of l2) if (t.kind === 'missing') expect(missingPart(t.target, t.known)).toBeDefined();
    for (const level of SHOE_LADDER) for (const t of level) if (t.kind === 'build') expect(decompositions(t.target, t.parts).length).toBeGreaterThan(0);
  });
  it('tasks cycle and levels clamp', () => {
    expect(shoeTaskAt(0, 0)).toEqual(SHOE_LADDER[0][0]);
    expect(shoeTaskAt(0, SHOE_LADDER[0].length)).toEqual(SHOE_LADDER[0][0]);
    expect(shoeTaskAt(9, 0)).toEqual(SHOE_LADDER[2][0]);
    expect(clampShoeLevel(-3)).toBe(0);
    expect(clampShoeLevel(Number.NaN)).toBe(0);
  });
  it('skills: C1 up to five, C2 up to ten, always D5', () => {
    expect(shoeSkills({ kind: 'build', target: 5, parts: 2, maxFinds: 4 })).toEqual(['C1', 'D5']);
    expect(shoeSkills({ kind: 'missing', target: 9, known: 5 })).toEqual(['C2', 'D5']);
  });
  it('a piece ends after four finds, or when the target is used up after two', () => {
    expect(afterFind(1, false)).toBe('more');
    expect(afterFind(PIECE_UNITS, false)).toBe('finish');
    expect(afterFind(1, true)).toBe('next'); // 二號鞋 has one way only
    expect(afterFind(2, true)).toBe('finish'); // 三號鞋: 1+2 and 2+1
  });
});
