import { describe, expect, it } from 'vitest';
import {
  MAX_ONES,
  PACK_LADDER,
  canPack,
  canUnpack,
  checkBuild,
  clampBuilt,
  contrastPair,
  contrastPartner,
  countWord,
  nameOptions,
  numberName,
  pack,
  packSkills,
  packTaskAt,
  partsSentence,
  piecesText,
  splitName,
  splitNumber,
  unpack,
  valueOf,
} from './packTens';
import { toSpeechText } from './speechText';

describe('Chinese number names 11–99', () => {
  it('agree with toSpeechText for every number', () => {
    for (let n = 1; n <= 99; n++) expect(numberName(n)).toBe(toSpeechText(String(n)));
  });
  it('teens are 十X, never 一十X; tens are X十', () => {
    for (let n = 11; n <= 19; n++) {
      expect(numberName(n).startsWith('十')).toBe(true);
      expect(numberName(n)).not.toMatch(/^一十/);
    }
    expect(numberName(13)).toBe('十三');
    expect(numberName(30)).toBe('三十');
    expect(numberName(20)).toBe('二十');
    expect(numberName(42)).toBe('四十二');
    expect(numberName(99)).toBe('九十九');
  });
  it('a counted 2 is 兩', () => {
    expect(countWord(2)).toBe('兩');
    expect(countWord(3)).toBe('三');
  });
});

describe('build and compare', () => {
  it('value, canonical and done', () => {
    expect(valueOf({ tens: 4, ones: 2 })).toBe(42);
    expect(checkBuild({ tens: 4, ones: 2 }, 42)).toEqual({ value: 42, equal: true, canonical: true, done: true });
    expect(checkBuild({ tens: 1, ones: 2 }, 13)).toEqual({ value: 12, equal: false, canonical: true, done: false });
    // the right amount, but ten ones still want packing
    expect(checkBuild({ tens: 0, ones: 13 }, 13)).toEqual({ value: 13, equal: true, canonical: false, done: false });
  });
  it('split and clamp', () => {
    expect(splitNumber(42)).toEqual({ tens: 4, ones: 2 });
    expect(splitNumber(7)).toEqual({ tens: 0, ones: 7 });
    expect(clampBuilt({ tens: 12, ones: -1 })).toEqual({ tens: 9, ones: 0 });
    expect(clampBuilt({ tens: Number.NaN, ones: 30 })).toEqual({ tens: 0, ones: MAX_ONES });
  });
});

describe('exchange', () => {
  it('ten ones pack into one ten, only when there are ten', () => {
    expect(canPack({ tens: 1, ones: 9 })).toBe(false);
    expect(canPack({ tens: 1, ones: 10 })).toBe(true);
    expect(pack({ tens: 1, ones: 13 })).toEqual({ tens: 2, ones: 3 });
    expect(pack({ tens: 1, ones: 4 })).toEqual({ tens: 1, ones: 4 });
    expect(canPack({ tens: 9, ones: 12 })).toBe(false);
  });
  it('a ten unpacks into ten ones', () => {
    expect(canUnpack({ tens: 0, ones: 3 })).toBe(false);
    expect(unpack({ tens: 3, ones: 2 })).toEqual({ tens: 2, ones: 12 });
    expect(canUnpack({ tens: 2, ones: 12 })).toBe(false); // would pass MAX_ONES
  });
  it('packing and unpacking never change the amount', () => {
    for (let t = 0; t <= 9; t++)
      for (let o = 0; o <= MAX_ONES; o++) {
        const b = { tens: t, ones: o };
        expect(valueOf(pack(b))).toBe(valueOf(b));
        expect(valueOf(unpack(b))).toBe(valueOf(b));
      }
  });
});

describe('words', () => {
  it('pieces and findings', () => {
    expect(piecesText({ tens: 4, ones: 2 })).toBe('四包十和兩個一');
    expect(piecesText({ tens: 2, ones: 0 })).toBe('兩包十');
    expect(piecesText({ tens: 0, ones: 0 })).toBe('沒有東西');
    expect(partsSentence(42)).toBe('四十二是四包十和兩個一。');
    expect(partsSentence(13)).toBe('十三是一包十和三個一。');
    expect(partsSentence(20)).toBe('二十是兩包十。');
  });
  it('the name split at 十, for the left and right columns', () => {
    expect(splitName(42)).toEqual(['四十', '二']);
    expect(splitName(13)).toEqual(['十', '三']);
    expect(splitName(30)).toEqual(['三十', '']);
  });
});

describe('traps and options', () => {
  it('contrast partners: 十三↔三十, 二十↔十二, 二十三↔三十二', () => {
    expect(contrastPartner(13)).toBe(30);
    expect(contrastPartner(30)).toBe(13);
    expect(contrastPartner(20)).toBe(12);
    expect(contrastPartner(12)).toBe(20);
    expect(contrastPartner(23)).toBe(32);
    expect(contrastPair(30)).toEqual([13, 30]);
    expect(contrastPair(52)).toEqual([25, 52]);
  });
  it('every number 11–99 has a different partner in range', () => {
    for (let n = 11; n <= 99; n++) {
      const m = contrastPartner(n);
      expect(m).not.toBe(n);
      expect(m >= 1 && m <= 99).toBe(true);
    }
  });
  it('three name options, small → large, with the answer and two traps', () => {
    expect(nameOptions(31)).toEqual([4, 13, 31]);
    expect(nameOptions(20)).toEqual([2, 12, 20]);
    expect(nameOptions(13)).toEqual([4, 13, 30]);
    for (let n = 11; n <= 99; n++) {
      const o = nameOptions(n);
      expect(o).toHaveLength(3);
      expect(new Set(o).size).toBe(3);
      expect(o).toContain(n);
      expect([...o].sort((a, b) => a - b)).toEqual(o);
    }
  });
});

describe('ladder', () => {
  it('L0 builds 11–19, L1 builds 20–99, L2 names and contrasts', () => {
    for (const t of PACK_LADDER[0]) expect(t.kind === 'build' && t.n >= 11 && t.n <= 19).toBe(true);
    for (const t of PACK_LADDER[1]) expect(t.kind === 'build' && t.n >= 20 && t.n <= 99).toBe(true);
    expect(PACK_LADDER[1].some((t) => t.n % 10 === 0)).toBe(true); // 二十, 三十: no ones
    expect(PACK_LADDER[2].some((t) => t.kind === 'name')).toBe(true);
    expect(PACK_LADDER[2].some((t) => t.kind === 'contrast')).toBe(true);
    for (const t of PACK_LADDER[2]) if (t.kind !== 'build') expect(t.options).toContain(t.n);
  });
  it('cycles and clamps', () => {
    expect(packTaskAt(0, PACK_LADDER[0].length + 1)).toEqual(PACK_LADDER[0][1]);
    expect(packTaskAt(7, 0)).toEqual(PACK_LADDER[2][0]);
  });
  it('skills', () => {
    expect(packSkills({ kind: 'build', n: 13 })).toEqual(['E3']);
    expect(packSkills({ kind: 'build', n: 42 })).toEqual(['E3', 'E4']);
    expect(packSkills({ kind: 'name', n: 31, options: [4, 13, 31] })).toEqual(['E4', 'E5']);
    expect(packSkills({ kind: 'contrast', n: 30, options: [13, 30] })).toEqual(['E5']);
  });
});
