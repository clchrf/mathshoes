import { describe, expect, it } from 'vitest';
import { toSpeechText } from './speechText';
import {
  MAX_NUMBER,
  THOU_LEVELS,
  THOU_PIECE,
  THOU_SKILLS,
  answerValue,
  askText,
  boardLabel,
  canPack,
  canUnpack,
  countStrip,
  digitsOf,
  expanded,
  findingLine,
  foundEquation,
  foundLine,
  isThouTask,
  lookLine,
  namesNumber,
  noCarry,
  numberName,
  packOne,
  packOptions,
  piecesText,
  retryLine,
  stepPartPieces,
  stepSlips,
  taskPieces,
  thouHints,
  thouTask,
  unpackOne,
  valueOf,
  zeroSlips,
  type ThouTask,
} from './thousands';

const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);
/** Every task the game can give, rung by rung, slot by slot. */
const all = (level: number) => SEEDS.flatMap((seed) => Array.from({ length: THOU_PIECE }, (_, slot) => thouTask(level, seed, slot)));
const ALL = [0, 1, 2, 3].flatMap(all);

/** Write and build give the number in words (that is the task): only its digits would give it away. */
const withoutHeard = (t: ThouTask, lines: string[]) => (t.kind === 'write' || t.kind === 'build' ? lines.map((l) => l.split(numberName(t.n)).join(' ')) : lines);
/** Everything the child can see or hear before answering, hints 1–4 included. */
function quiet(t: ThouTask): string[] {
  const hints = thouHints(t).slice(0, 4);
  const pieces = taskPieces(t);
  const lines = [askText(t), lookLine(t), boardLabel(t, pieces), ...hints];
  if (t.kind === 'step') lines.push(countStrip(t).join(' '), boardLabel(t, stepPartPieces(t)));
  return withoutHeard(t, lines);
}

describe('千的倉庫 (thousands): the ladder', () => {
  it('has four rungs, one skill each (E7–E10)', () => {
    expect(THOU_LEVELS).toHaveLength(4);
    expect(THOU_SKILLS).toEqual([['E7'], ['E8'], ['E9'], ['E10']]);
  });

  it('every task is valid, its options run small → large without repeats, and hold the answer', () => {
    for (const t of ALL) {
      expect(isThouTask(t), JSON.stringify(t)).toBe(true);
      if ('options' in t) {
        expect(t.options.length).toBeGreaterThanOrEqual(3);
        expect(t.options).toEqual([...new Set(t.options)].sort((a, b) => a - b));
        expect(t.options.map(String)).toContain(answerValue(t));
      }
    }
  });

  it('rung by rung: 0 拆開 and 裝一箱, 1 read / build / write, 2 steps and comparisons, 3 up to 一萬', () => {
    expect(new Set(all(0).map((t) => t.kind))).toEqual(new Set(['unpack', 'pack']));
    expect(all(1).map((t) => t.kind).slice(0, 4)).toEqual(['read', 'build', 'write', 'build']);
    expect(new Set(all(2).map((t) => t.kind))).toEqual(new Set(['step', 'compare']));
    expect(new Set(all(3).map((t) => t.kind))).toEqual(new Set(['pack', 'step']));
  });

  it('never goes beyond 一萬: no task, option, hint or line holds a number above 10000', () => {
    for (const t of ALL) {
      const nums = JSON.stringify(t).match(/\d+/g)!.map(Number);
      expect(Math.max(...nums), JSON.stringify(t)).toBeLessThanOrEqual(MAX_NUMBER);
      const lines = [askText(t), lookLine(t), boardLabel(t, taskPieces(t)), ...thouHints(t), foundLine(t), foundEquation(t) ?? ''];
      if ('options' in t) for (const o of t.options) lines.push(retryLine(t, String(o)));
      for (const line of lines) for (const n of line.match(/\d+/g) ?? []) expect(Number(n), line).toBeLessThanOrEqual(MAX_NUMBER);
      expect(lines.join('')).not.toMatch(/萬[一二三四五六七八九]|[二三四五六七八九十百千]萬/);
    }
  });

  it('rung 1: every number has a 0 after its thousands, and the missing-0 slip is an option', () => {
    for (const t of all(1)) {
      if (t.kind !== 'read' && t.kind !== 'write' && t.kind !== 'build') throw new Error('rung 1');
      expect(String(t.n)).toMatch(/^[1-9]\d*0\d*$/);
      expect(String(t.n)).toHaveLength(4);
      if (t.kind !== 'build') expect(t.options.some((o) => o < 1000)).toBe(true);
    }
  });

  it('rung 2: a step of 1, 10 or 100 always crosses a whole thousand; a step of 1000 counts by thousands', () => {
    for (const t of all(2)) {
      if (t.kind !== 'step') continue;
      expect(t.answer).toBeLessThanOrEqual(9999);
      if (t.by < 1000) expect(Math.floor(t.from / 1000), JSON.stringify(t)).not.toBe(Math.floor(t.answer / 1000));
      else expect(t.answer % 1000).toBe(t.from % 1000);
    }
  });

  it('rung 2: comparisons include different lengths (999 和 1000), a whole thousand apart, zeros, and words', () => {
    const cs = all(2).filter((t) => t.kind === 'compare');
    expect(cs.some((t) => t.kind === 'compare' && String(t.left).length !== String(t.right).length)).toBe(true);
    expect(cs.some((t) => t.kind === 'compare' && t.words && t.answer === 'same')).toBe(true);
    expect(new Set(cs.map((t) => (t.kind === 'compare' ? t.answer : '')))).toEqual(new Set(['left', 'same', 'right']));
  });

  it('rung 3: steps land on 一萬 or start from it; ten thousands, as cubes, bills, or nine thousands and ten hundreds', () => {
    for (const t of all(3)) {
      if (t.kind === 'step') expect(t.dir > 0 ? t.answer : t.from).toBe(MAX_NUMBER);
      else if (t.kind === 'pack') expect(t.answer).toBe(MAX_NUMBER);
    }
    expect(all(3).some((t) => t.kind === 'pack' && t.bills)).toBe(true);
    expect(all(3).some((t) => t.kind === 'pack' && t.start.h === 10)).toBe(true);
  });

  it('the same seed gives the same task; the next task is never the same as the one before', () => {
    expect(thouTask(2, 9, 1)).toEqual(thouTask(2, 9, 1));
    for (const level of [0, 1, 2, 3])
      for (const seed of SEEDS.slice(0, 50)) {
        const a = thouTask(level, seed, 1);
        expect(JSON.stringify(thouTask(level, seed + 1, 1, a))).not.toBe(JSON.stringify(a));
      }
  });

  it('a saved task of another shape is refused', () => {
    expect(isThouTask({ kind: 'read', n: 30500, options: [305, 3005, 3050, 30500] })).toBe(false);
    expect(isThouTask({ kind: 'step', from: 9990, by: 100, dir: 1, answer: 10090, options: [9900, 10090, 10990] })).toBe(false);
    expect(isThouTask({ kind: 'pack', start: { th: 0, h: 13, t: 0, o: 0 }, answer: 1200, options: [13, 130, 1200] })).toBe(false);
    expect(isThouTask({ kind: 'compare', left: 999, right: 1000, words: false, answer: 'left' })).toBe(false);
  });
});

describe('千的倉庫: the math', () => {
  it('reads and writes four-digit numbers, with 零 for the zeros inside (speech too)', () => {
    expect(numberName(3005)).toBe('三千零五');
    expect(numberName(3050)).toBe('三千零五十');
    expect(numberName(2010)).toBe('兩千零一十');
    expect(numberName(2000)).toBe('兩千');
    expect(numberName(1200)).toBe('一千二百'); // owner: keep 一千二百
    expect(numberName(10000)).toBe('一萬');
    expect(toSpeechText('3005')).toBe('三千零五');
    expect(toSpeechText('2010')).toBe('兩千零一十');
    expect(toSpeechText('3050')).toBe('三千零五十');
    expect(toSpeechText('10000')).toBe('一萬');
    expect(toSpeechText('2 個千')).toBe('兩個千');
    expect(toSpeechText('9999')).toBe('九千九百九十九');
  });

  it('the zero slips: one 0 left out, and the zeros in other places', () => {
    expect(zeroSlips(3005).sort()).toEqual([305, 3050, 3500].sort());
    expect(zeroSlips(3050).sort()).toEqual([350, 3005, 3500].sort());
    expect(zeroSlips(5600).sort()).toEqual([560, 5006, 5060].sort());
    expect(zeroSlips(2045).sort()).toEqual([245, 2405, 2450].sort());
  });

  it('steps: wrapping a digit without carrying or borrowing, a place too small or big, the other way', () => {
    expect(noCarry(3990, 10, 1)).toBe(3900);
    expect(noCarry(4000, 10, -1)).toBe(4090);
    expect(noCarry(9999, 1, 1)).toBe(9990);
    expect(stepSlips(3990, 10, 1, 9999)).toEqual(expect.arrayContaining([3900, 3991, 4090]));
    // 一萬: written with a 0 missing; nothing above it
    expect(stepSlips(9999, 1, 1, MAX_NUMBER)).toContain(1000);
    expect(stepSlips(MAX_NUMBER, 1, -1, MAX_NUMBER)).toContain(999);
    expect(Math.max(...stepSlips(MAX_NUMBER, 100, -1, MAX_NUMBER))).toBeLessThan(MAX_NUMBER);
  });

  it('裝一箱 and 拆開 keep the value; ten hundreds are a thousand', () => {
    const p = { th: 0, h: 13, t: 0, o: 0 };
    expect(canPack(p)).toBe(true);
    expect(packOne(p)).toEqual({ th: 1, h: 3, t: 0, o: 0 });
    expect(valueOf(packOne(p))).toBe(valueOf(p));
    expect(unpackOne({ th: 1, h: 0, t: 0, o: 0 })).toEqual({ th: 0, h: 10, t: 0, o: 0 });
    expect(canUnpack({ th: 1, h: 12, t: 0, o: 0 })).toBe(false); // the table holds at most 20 hundreds
    expect(packOptions(p)).toEqual([13, 130, 1030, 1300]);
    expect(packOptions({ th: 10, h: 0, t: 0, o: 0 })).toEqual([10, 1000, 10000]);
    expect(packOptions({ th: 10, h: 0, t: 0, o: 0 }, true)).toEqual([10, 1000, 10000]);
  });

  it('pieces are listed by kind and written in expanded form', () => {
    expect(piecesText(digitsOf(3050))).toBe('3 個千、5 個十');
    expect(expanded(3050)).toBe('3000＋50');
    expect(foundEquation(thouTask(1, 3, 0))).toMatch(/＝\d{4}$/);
  });
});

describe('千的倉庫: the words', () => {
  it('nothing names the answer before it is found, at every rung, with hints 1–4 open', () => {
    for (const t of ALL) {
      const parts = quiet(t);
      if (t.kind === 'compare') {
        expect(parts.join('|'), JSON.stringify(t)).not.toMatch(/(左邊|右邊)比較大|一樣大/);
      } else {
        const n = Number(answerValue(t));
        expect(namesNumber(parts, n), `${JSON.stringify(t)}: ${parts.join(' | ')}`).toBe(false);
      }
    }
  });

  it('a wrong answer gets an observation about that number, never the answer, never 答錯', () => {
    for (const t of ALL) {
      if (!('options' in t)) continue;
      const answer = answerValue(t);
      for (const o of t.options.map(String).filter((o) => o !== answer)) {
        const line = retryLine(t, o);
        expect(line).toMatch(new RegExp(`你選(了|的) ${o}`));
        expect(line).not.toMatch(/答錯|錯了/);
        expect(namesNumber(withoutHeard(t, [line]), Number(answer)), line).toBe(false);
      }
    }
  });

  it('a missing 0 is made visible: 305 for 三千零五 is three hundreds and five ones, 三百零五', () => {
    const t: ThouTask = { kind: 'write', n: 3005, options: [305, 3005, 3050, 3500] };
    expect(retryLine(t, '305')).toBe('你選的 305，是 3 個百、5 個一，念成三百零五。我說的是「三千零五」。');
    const r: ThouTask = { kind: 'read', n: 3050, options: [350, 3005, 3050, 3500] };
    expect(retryLine(r, '350')).toBe('你選了 350。寫進位值表，千位沒有寫數，可是千位有 3 個千。');
  });

  it('the found line and hint 5 say the answer; the finding never starts with 剛剛你發現了', () => {
    for (const t of ALL) {
      if (t.kind === 'compare') continue;
      const n = Number(answerValue(t));
      expect(namesNumber([foundLine(t)], n), foundLine(t)).toBe(true);
      expect(namesNumber([thouHints(t)[4]], n), thouHints(t)[4]).toBe(true);
    }
    for (let level = 0; level < 4; level++) expect(findingLine(level)).not.toMatch(/^剛剛你發現了/);
  });
});
