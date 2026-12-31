import { describe, expect, it } from 'vitest';
import { addSame, compare, equals, equalsWhole, isRational, isWhole, rational, reduce, sameForm, subSame, toText, toWords, unit, whole, wholesSpanned } from './rational';
import { toSpeechText } from './speechText';

describe('rational: exact fractions with integers only', () => {
  it('keeps the form it was written in until reduce is asked for', () => {
    expect(rational(2, 4)).toEqual({ n: 2, d: 4 });
    expect(rational(5, 5)).toEqual({ n: 5, d: 5 });
    expect(reduce(rational(2, 4))).toEqual({ n: 1, d: 2 });
    expect(reduce(rational(5, 5))).toEqual({ n: 1, d: 1 });
    expect(reduce(rational(0, 7))).toEqual({ n: 0, d: 1 });
    expect(reduce(rational(6, 4))).toEqual({ n: 3, d: 2 });
    expect(reduce(rational(-6, 4))).toEqual({ n: -3, d: 2 });
  });

  it('moves a sign to the numerator and refuses what is not a fraction', () => {
    expect(rational(1, -2)).toEqual({ n: -1, d: 2 });
    expect(rational(0, -3)).toEqual({ n: 0, d: 3 });
    expect(() => rational(1, 0)).toThrow(RangeError);
    expect(() => rational(0.5, 2)).toThrow(RangeError);
    expect(() => rational(1, 2.5)).toThrow(RangeError);
    expect(() => rational(Number.NaN, 2)).toThrow(RangeError);
    expect(isRational({ n: 2, d: 5 })).toBe(true);
    expect(isRational({ n: 2, d: 0 })).toBe(false);
    expect(isRational({ n: 2, d: -5 })).toBe(false);
    expect(isRational({ n: 0.4, d: 1 })).toBe(false);
    expect(isRational({ n: 2, d: 5, x: 1 })).toBe(false);
    expect(isRational(null)).toBe(false);
  });

  it('compares by value: cross-multiplying integers, never decimals', () => {
    expect(compare(rational(2, 5), rational(3, 5))).toBe(-1);
    expect(compare(rational(3, 5), rational(2, 5))).toBe(1);
    expect(compare(rational(1, 3), rational(1, 5))).toBe(1); // 切成越多份，一份就越小
    expect(compare(rational(1, 10), rational(1, 2))).toBe(-1);
    expect(compare(rational(2, 4), rational(1, 2))).toBe(0);
    expect(equals(rational(2, 4), rational(1, 2))).toBe(true);
    expect(sameForm(rational(2, 4), rational(1, 2))).toBe(false);
    // 1/3 + 1/3 + 1/3 is exactly one, with no 0.999…
    const third = unit(3);
    expect(equalsWhole(addSame(addSame(third, third), third), 1)).toBe(true);
    // values a float would round: 1/49 × 49 and 1/10 + 2/10 = 3/10
    expect(equals(addSame(rational(1, 10), rational(2, 10)), rational(3, 10))).toBe(true);
    expect(equalsWhole(rational(49, 49), 1)).toBe(true);
  });

  it('五分之五 is the whole, 和 1 一樣大', () => {
    expect(whole(1, 5)).toEqual({ n: 5, d: 5 });
    expect(equalsWhole(rational(5, 5), 1)).toBe(true);
    expect(equals(rational(5, 5), whole(1))).toBe(true);
    expect(compare(rational(5, 5), whole(1))).toBe(0);
    expect(compare(rational(4, 5), whole(1))).toBe(-1);
    expect(compare(rational(7, 5), whole(1))).toBe(1);
    expect(isWhole(rational(10, 5))).toBe(true);
    expect(equalsWhole(rational(10, 5), 2)).toBe(true);
    expect(isWhole(rational(7, 5))).toBe(false);
  });

  it('adds and subtracts only with the same denominator, counting unit fractions', () => {
    expect(addSame(rational(2, 5), rational(1, 5))).toEqual({ n: 3, d: 5 }); // not 3/10
    expect(addSame(rational(4, 5), rational(3, 5))).toEqual({ n: 7, d: 5 }); // stays 五分之七
    expect(addSame(rational(2, 5), rational(3, 5))).toEqual({ n: 5, d: 5 });
    expect(subSame(whole(1, 5), rational(2, 5))).toEqual({ n: 3, d: 5 });
    expect(subSame(rational(2, 6), rational(2, 6))).toEqual({ n: 0, d: 6 });
    expect(() => addSame(rational(1, 2), rational(1, 3))).toThrow(RangeError);
    expect(() => subSame(rational(1, 2), rational(1, 4))).toThrow(RangeError);
  });

  it('knows how many wholes a picture needs', () => {
    expect(wholesSpanned(rational(0, 5))).toBe(0);
    expect(wholesSpanned(rational(3, 5))).toBe(1);
    expect(wholesSpanned(rational(5, 5))).toBe(1);
    expect(wholesSpanned(rational(6, 5))).toBe(2);
    expect(wholesSpanned(rational(10, 5))).toBe(2);
  });

  it('writes 2/5 and reads 五分之二, the same words toSpeechText gives', () => {
    expect(toText(rational(2, 5))).toBe('2/5');
    expect(toWords(rational(2, 5))).toBe('五分之二');
    expect(toWords(rational(1, 2))).toBe('二分之一');
    expect(toWords(rational(7, 5))).toBe('五分之七');
    expect(toWords(rational(3, 10))).toBe('十分之三');
    for (const [n, d] of [
      [2, 3],
      [1, 2],
      [5, 5],
      [12, 12],
    ])
      expect(toSpeechText(toText(rational(n, d)))).toBe(toWords(rational(n, d)));
  });
});
