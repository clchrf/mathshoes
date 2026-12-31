import { describe, expect, it } from 'vitest';
import {
  CAPACITY,
  WEIGHT,
  addCompound,
  amountSpeech,
  amountText,
  canonical,
  compoundKey,
  compoundText,
  equationText,
  fromSmall,
  isCanonical,
  isCompound,
  parseCompoundKey,
  sameAmount,
  smallText,
  subCompound,
  toSmall,
} from './units';

describe('units: 公升 and 毫升 as whole 毫升', () => {
  it('converts both ways with integers only', () => {
    expect(toSmall({ big: 1, small: 300 })).toBe(1300);
    expect(toSmall({ big: 2, small: 0 })).toBe(2000);
    expect(toSmall({ big: 0, small: 50 })).toBe(50);
    expect(fromSmall(1300)).toEqual({ big: 1, small: 300 });
    expect(fromSmall(2000)).toEqual({ big: 2, small: 0 });
    expect(fromSmall(1050)).toEqual({ big: 1, small: 50 });
    expect(fromSmall(999)).toEqual({ big: 0, small: 999 });
    expect(fromSmall(0)).toEqual({ big: 0, small: 0 });
    for (let n = 0; n <= 9999; n += 7) expect(toSmall(fromSmall(n))).toBe(n);
    expect(() => fromSmall(1.5)).toThrow();
    expect(() => fromSmall(-1)).toThrow();
    expect(() => toSmall({ big: 1, small: 0.5 })).toThrow();
  });

  it('knows what a compound is, and its usual form', () => {
    expect(isCompound({ big: 1, small: 300 })).toBe(true);
    expect(isCompound({ big: 2, small: 1200 })).toBe(true);
    expect(isCompound({ big: -1, small: 0 })).toBe(false);
    expect(isCompound({ big: 1, small: 3, extra: 1 })).toBe(false);
    expect(isCompound(null)).toBe(false);
    expect(isCanonical({ big: 1, small: 999 })).toBe(true);
    expect(isCanonical({ big: 2, small: 1200 })).toBe(false);
    expect(canonical({ big: 2, small: 1200 })).toEqual({ big: 3, small: 200 });
    expect(sameAmount({ big: 1, small: 1200 }, { big: 2, small: 200 })).toBe(true);
  });

  it('adds with regrouping across 1000 毫升', () => {
    expect(addCompound({ big: 1, small: 300 }, { big: 0, small: 500 })).toEqual({ sum: { big: 1, small: 800 }, smallSum: 800, regrouped: false });
    expect(addCompound({ big: 1, small: 700 }, { big: 0, small: 500 })).toEqual({ sum: { big: 2, small: 200 }, smallSum: 1200, regrouped: true });
    expect(addCompound({ big: 1, small: 500 }, { big: 1, small: 500 })).toEqual({ sum: { big: 3, small: 0 }, smallSum: 1000, regrouped: true });
    expect(addCompound({ big: 2, small: 0 }, { big: 0, small: 400 }).sum).toEqual({ big: 2, small: 400 });
  });

  it('subtracts with regrouping (opens one 公升), never below 0', () => {
    expect(subCompound({ big: 2, small: 800 }, { big: 0, small: 300 })).toEqual({ difference: { big: 2, small: 500 }, regrouped: false });
    expect(subCompound({ big: 2, small: 200 }, { big: 0, small: 500 })).toEqual({ difference: { big: 1, small: 700 }, regrouped: true });
    expect(subCompound({ big: 3, small: 0 }, { big: 1, small: 400 })).toEqual({ difference: { big: 1, small: 600 }, regrouped: true });
    expect(subCompound({ big: 0, small: 300 }, { big: 0, small: 500 })).toBeNull();
  });

  it('writes amounts one way, and speech reads that writing', () => {
    expect(amountText({ big: 1, small: 300 })).toBe('1 公升 300 毫升');
    expect(amountText({ big: 0, small: 300 })).toBe('300 毫升');
    expect(amountText({ big: 2, small: 0 })).toBe('2 公升');
    expect(amountText({ big: 0, small: 0 })).toBe('0 毫升');
    expect(amountText({ big: 2, small: 1200 })).toBe('2 公升 1200 毫升');
    expect(smallText(1300)).toBe('1300 毫升');
    expect(compoundText(1300)).toBe('1 公升 300 毫升');
    expect(amountSpeech({ big: 1, small: 300 })).toBe('一公升三百毫升');
    expect(amountSpeech({ big: 2, small: 0 })).toBe('兩公升');
    expect(amountSpeech({ big: 0, small: 200 })).toBe('兩百毫升');
    expect(amountSpeech({ big: 2, small: 250 })).toBe('兩公升兩百五十毫升');
    expect(amountSpeech({ big: 1, small: 50 })).toBe('一公升五十毫升');
    expect(amountSpeech({ big: 0, small: 1000 })).toBe('一千毫升');
    expect(equationText({ big: 1, small: 300 }, '+', { big: 0, small: 500 }, { big: 1, small: 800 })).toBe('1 公升 300 毫升 ＋ 500 毫升 ＝ 1 公升 800 毫升');
  });

  it('weight uses the same rules (公斤 and 公克, next batch)', () => {
    expect(amountText(fromSmall(1300, WEIGHT), WEIGHT)).toBe('1 公斤 300 公克');
    expect(amountSpeech({ big: 2, small: 0 }, WEIGHT)).toBe('兩公斤');
    expect(addCompound({ big: 1, small: 700 }, { big: 0, small: 500 }, WEIGHT).sum).toEqual({ big: 2, small: 200 });
    expect(CAPACITY.per).toBe(WEIGHT.per);
  });

  it('turns options into keys and back', () => {
    expect(compoundKey({ big: 2, small: 1200 })).toBe('2:1200');
    expect(parseCompoundKey('2:1200')).toEqual({ big: 2, small: 1200 });
    expect(parseCompoundKey('left')).toBeNull();
  });
});
