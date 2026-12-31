import { describe, expect, it } from 'vitest';
import {
  BIG_CUP_VESSEL,
  MAX_LITRES,
  POUR_LEVELS,
  POUR_PIECE,
  POUR_SKILLS,
  SMALL_CUP,
  addSlips,
  answerAmount,
  answerValue,
  askText,
  boardLabel,
  convertSlips,
  cupsAmount,
  cupList,
  cupsFor,
  findingLine,
  foundEquation,
  foundLine,
  isPourTask,
  levelWords,
  lineBelow,
  lookLine,
  namesAnswer,
  optionLabel,
  pourHints,
  pourTaskFor,
  readSlips,
  resultCups,
  retryLine,
  subSlips,
  taskKey,
  vesselWidth,
  workCups,
  type AddTask,
  type PourTaskAny,
  type SubTask,
} from './pourMeasure';
import { amountText, parseCompoundKey, toSmall } from './units';

const SEEDS = Array.from({ length: 160 }, (_, i) => i + 1);
const all = (level: number) => SEEDS.flatMap((seed) => Array.from({ length: POUR_PIECE }, (_, slot) => pourTaskFor(level, seed, slot)));
const optionsOf = (t: PourTaskAny): string[] => ('options' in t ? t.options.map(String) : t.kind === 'big-cup' ? ['fewer', 'same', 'more'] : ['left', 'same', 'right']);
/** Every text a task can show or say before it is answered (hints 1–4 included). */
const before = (t: PourTaskAny, poured: number) => [askText(t), lookLine(t), boardLabel(t, { poured }), boardLabel(t, { poured, tags: true }), ...pourHints(t).slice(0, 4)];

describe('倒一倒: the ladder', () => {
  it('has four rungs, one skill each, four tasks a piece', () => {
    expect(POUR_LEVELS).toHaveLength(4);
    expect(POUR_SKILLS).toEqual([['K1'], ['K2'], ['K3'], ['K4']]);
    expect(POUR_PIECE).toBe(4);
  });

  it('gives the planned kinds on every rung and slot', () => {
    const kinds = (level: number, slot: number) => [...new Set(SEEDS.map((s) => pourTaskFor(level, s, slot).kind))].sort();
    expect([0, 1, 2, 3].map((s) => kinds(0, s))).toEqual([['pour'], ['pour'], ['pour'], ['pour']]);
    expect([0, 1, 2, 3].map((s) => kinds(1, s))).toEqual([['count'], ['cups'], ['big-cup'], ['mixed']]);
    expect([0, 1, 2, 3].map((s) => kinds(2, s))).toEqual([['read'], ['litre'], ['read'], ['read']]);
    expect([0, 1, 2, 3].map((s) => kinds(3, s))).toEqual([['convert'], ['add'], ['add'], ['sub']]);
  });

  it('every task is valid, the answer is an option, options go small → large', () => {
    for (const level of [0, 1, 2, 3])
      for (const t of all(level)) {
        expect(isPourTask(t), JSON.stringify(t)).toBe(true);
        expect(optionsOf(t)).toContain(answerValue(t));
        if (t.kind === 'count') expect(t.options).toEqual([t.answer - 1, t.answer, t.answer + 1]);
        if ('options' in t && t.kind !== 'count') {
          const values = t.options.map((k) => toSmall(parseCompoundKey(k)!));
          expect(values).toEqual([...values].sort((a, b) => a - b));
          expect(new Set(values).size).toBe(values.length);
          expect(t.options.length).toBeGreaterThanOrEqual(3);
        }
      }
  });

  it('a task is not the same as the one before it', () => {
    for (const level of [0, 1, 3])
      for (const seed of SEEDS.slice(0, 40)) {
        const prev = pourTaskFor(level, seed, 3);
        expect(taskKey(pourTaskFor(level, seed + 1, 3, prev))).not.toBe(taskKey(prev));
      }
  });

  it('rejects saved tasks that do not add up', () => {
    const t = pourTaskFor(3, 5, 1) as AddTask;
    expect(isPourTask(t)).toBe(true);
    expect(isPourTask({ ...t, options: [...t.options].reverse() })).toBe(false);
    expect(isPourTask({ ...t, a: { big: 12, small: 0 } })).toBe(false);
    expect(isPourTask({ kind: 'read', cup: 1000, ml: 1234, options: ['0:1234', '0:1300', '0:1400'] })).toBe(false);
    expect(isPourTask({ kind: 'pour', left: { shape: 'jar', cap: 3, h: 70 }, right: { shape: 'vase', cap: 5, h: 140 }, ask: 'more', answer: 'left' })).toBe(false);
    expect(isPourTask({ kind: 'rob' })).toBe(false);
  });
});

describe('倒一倒: N-2-12 and N-3-15 as written', () => {
  it('rungs 0–1 use no standard unit (N-2-12 備註「本條目教學無常用單位」)', () => {
    for (const level of [0, 1])
      for (const t of all(level).slice(0, 200)) {
        const texts = [...before(t, 0), boardLabel(t, { poured: 1 }), foundLine(t), ...optionsOf(t).filter((v) => v !== answerValue(t)).map((v) => retryLine(t, v)), findingLine(level)];
        for (const s of texts) expect(s, s).not.toMatch(/公升|毫升/);
      }
  });

  it('rung 0 has containers that look different but hold the same (等容量不同形狀), and tall ones that hold less', () => {
    const tasks = all(0).filter((t) => t.kind === 'pour');
    const same = tasks.filter((t) => t.kind === 'pour' && t.left.cap === t.right.cap);
    expect(same.length).toBeGreaterThan(20);
    for (const t of same) if (t.kind === 'pour') expect(t.left.shape).not.toBe(t.right.shape);
    const tallHoldsLess = tasks.filter((t) => t.kind === 'pour' && (t.left.h > t.right.h ? t.left.cap < t.right.cap : t.right.cap < t.left.cap));
    expect(tallHoldsLess.length).toBeGreaterThan(100);
    const tallHoldsMore = tasks.filter((t) => t.kind === 'pour' && (t.left.h > t.right.h ? t.left.cap > t.right.cap : t.right.cap > t.left.cap));
    expect(tallHoldsMore.length).toBeGreaterThan(20);
  });

  it('the drawings are honest: each container is a cylinder holding its cups (w² · h ∝ cap), the big cup two small ones', () => {
    for (const level of [0, 1])
      for (const t of all(level))
        for (const v of 'vessel' in t ? [t.vessel] : 'left' in t ? [t.left, t.right] : []) {
          const w = vesselWidth(v);
          expect((w * w * v.h) / v.cap).toBeGreaterThan(43000);
          expect((w * w * v.h) / v.cap).toBeLessThan(43700);
          expect(w).toBeGreaterThan(20);
          expect(w).toBeLessThan(100);
        }
    const small = vesselWidth(SMALL_CUP) ** 2 * SMALL_CUP.h;
    const big = vesselWidth(BIG_CUP_VESSEL) ** 2 * BIG_CUP_VESSEL.h;
    expect(big / small).toBeGreaterThan(1.98);
    expect(big / small).toBeLessThan(2.02);
  });

  it('公升數 is always a single digit (N-3-15 備註), in tasks and options alike', () => {
    for (const level of [2, 3])
      for (const t of all(level)) {
        const amounts = [answerAmount(t)!, ...('options' in t ? t.options.map((k) => parseCompoundKey(String(k))!) : [])];
        if (t.kind === 'add' || t.kind === 'sub') amounts.push(t.a, t.b);
        if (t.kind === 'convert') amounts.push(t.from);
        for (const c of amounts) expect(c.big, JSON.stringify(t)).toBeLessThanOrEqual(MAX_LITRES);
      }
  });

  it('compound quantities are only added and subtracted (複名數不做乘除)', () => {
    for (const t of all(3)) for (const s of [askText(t), ...pourHints(t), foundEquation(t) ?? '', findingLine(3)]) expect(s).not.toMatch(/[×÷]|乘|除/);
  });

  it('rung 2 reads the 1 公升 cup in 100s, then 50s, and 公升 with 毫升 on the 3 公升 cup', () => {
    const tasks = SEEDS.map((s) => [pourTaskFor(2, s, 0), pourTaskFor(2, s, 2), pourTaskFor(2, s, 3)]);
    for (const [a, b, c] of tasks) {
      if (a.kind !== 'read' || b.kind !== 'read' || c.kind !== 'read') throw new Error('reading tasks');
      expect([a.cup, a.ml % 100]).toEqual([1000, 0]);
      expect([b.cup, b.ml % 100]).toEqual([1000, 50]);
      expect(c.cup).toBe(3000);
      expect(c.ml % 1000).not.toBe(0);
      expect(c.ml).toBeGreaterThan(1000);
    }
  });

  it('rung 3 adds with and without regrouping and subtracts both ways', () => {
    const adds = SEEDS.map((s) => pourTaskFor(3, s, 1) as AddTask);
    expect(adds.every((t) => t.a.small + t.b.small < 1000)).toBe(true);
    const regroup = SEEDS.map((s) => pourTaskFor(3, s, 2) as AddTask);
    expect(regroup.every((t) => t.a.small + t.b.small >= 1000)).toBe(true);
    const subs = SEEDS.map((s) => pourTaskFor(3, s, 3) as SubTask);
    expect(subs.some((t) => t.a.small < t.b.small)).toBe(true);
    expect(subs.some((t) => t.a.small >= t.b.small)).toBe(true);
    const converts = SEEDS.map((s) => pourTaskFor(3, s, 0));
    expect(converts.some((t) => t.kind === 'convert' && t.whole)).toBe(true);
    expect(converts.some((t) => t.kind === 'convert' && !t.whole && t.from.small === 50)).toBe(true);
  });
});

describe('倒一倒: the slips', () => {
  it('reading: the labelled line below or above, one small line off, small lines as 10', () => {
    expect(lineBelow(1000, 400)).toEqual({ below: 300, ticks: 2, tick: 50 });
    expect(lineBelow(1000, 350)).toEqual({ below: 300, ticks: 1, tick: 50 });
    expect(lineBelow(1000, 100)).toEqual({ below: 0, ticks: 2, tick: 50 });
    expect(lineBelow(3000, 1200)).toEqual({ below: 1000, ticks: 2, tick: 100 });
    expect(readSlips(1000, 400).map((c) => amountText(c))).toEqual(['300 毫升', '350 毫升', '500 毫升']);
    expect(readSlips(1000, 350).map((c) => amountText(c))).toEqual(['300 毫升', '310 毫升', '400 毫升']);
    expect(readSlips(3000, 1200).map((c) => amountText(c))).toEqual(['1 公升 100 毫升', '1 公升 20 毫升', '1 公升 300 毫升']);
    expect(levelWords(1000, 400)).toBe('水面在 300 那條線再往上 2 小格');
    expect(levelWords(3000, 1200)).toBe('水面在 1 公升那條線再往上 2 小格');
    expect(levelWords(1000, 100)).toBe('水面在杯底再往上 2 小格');
  });

  it('writing in 毫升: 1 公升 = 100 毫升, the digits pushed together, 公升 added to 毫升, the unit changed', () => {
    expect(convertSlips({ big: 1, small: 300 }).map((c) => amountText(c))).toEqual(['400 毫升', '130 毫升', '301 毫升']);
    expect(convertSlips({ big: 1, small: 50 }).map((c) => amountText(c))).toEqual(['150 毫升', '150 毫升', '51 毫升']);
    expect(convertSlips({ big: 2, small: 0 }).map((c) => amountText(c))).toEqual(['2 毫升', '200 毫升']);
  });

  it('adding: 公升 added to 毫升, 1 公升 = 100 毫升; with regrouping the 1000 毫升 dropped or kept twice', () => {
    expect(addSlips({ big: 1, small: 300 }, { big: 0, small: 500 }).map((c) => amountText(c))).toEqual(['801 毫升', '900 毫升']);
    expect(addSlips({ big: 1, small: 700 }, { big: 0, small: 500 }).map((c) => amountText(c))).toEqual(['1 公升 200 毫升', '2 公升 1200 毫升']);
  });

  it('subtracting: the smaller 毫升 from the bigger, a 公升 opened and kept; without regrouping, the 公升 forgotten', () => {
    expect(subSlips({ big: 2, small: 200 }, { big: 0, small: 500 }).map((c) => amountText(c))).toEqual(['2 公升 300 毫升', '2 公升 700 毫升', '700 毫升']);
    expect(subSlips({ big: 2, small: 800 }, { big: 0, small: 300 }).map((c) => amountText(c))).toEqual(['500 毫升', '700 毫升']);
  });
});

describe('倒一倒: cups you can see', () => {
  it('an amount is full 1 公升 cups and the rest', () => {
    expect(cupsFor({ big: 1, small: 300 })).toEqual([1000, 300]);
    expect(cupsFor({ big: 2, small: 0 })).toEqual([1000, 1000]);
    expect(cupsFor({ big: 0, small: 500 })).toEqual([500]);
    expect(cupsAmount([1000, 1000, 200])).toEqual({ big: 2, small: 200 });
  });

  it('倒在一起 fills the last cup to 1000 and leaves the rest in the other cup', () => {
    const t: AddTask = { kind: 'add', a: { big: 1, small: 700 }, b: { big: 0, small: 500 }, options: [] };
    expect(workCups(t, false)).toEqual({ left: [1000, 700], right: [500] });
    expect(workCups(t, true)).toEqual({ left: [1000, 1000], right: [200] });
    expect(cupsAmount(resultCups(t))).toEqual({ big: 2, small: 200 });
    const noRegroup: AddTask = { kind: 'add', a: { big: 1, small: 300 }, b: { big: 1, small: 500 }, options: [] };
    expect(workCups(noRegroup, true)).toEqual({ left: [1000, 800], right: [1000, 0] });
    expect(cupsAmount(resultCups(noRegroup))).toEqual({ big: 2, small: 800 });
  });

  it('倒出 takes from the cup that is not full first, then opens a full one', () => {
    const t: SubTask = { kind: 'sub', a: { big: 2, small: 200 }, b: { big: 0, small: 500 }, options: [] };
    expect(workCups(t, true)).toEqual({ left: [1000, 700, 0], right: [500] });
    expect(cupsAmount(resultCups(t))).toEqual({ big: 1, small: 700 });
    const whole: SubTask = { kind: 'sub', a: { big: 3, small: 100 }, b: { big: 1, small: 400 }, options: [] };
    expect(cupsAmount(resultCups(whole))).toEqual({ big: 1, small: 700 });
  });

  it('the tags under the cups, said', () => {
    expect(cupList([1000, 1000, 200])).toBe('1000 毫升、1000 毫升、200 毫升');
    expect(cupList([1000, 700, 0])).toBe('1000 毫升、700 毫升，還有 1 個空的量杯');
    const t: AddTask = { kind: 'add', a: { big: 1, small: 700 }, b: { big: 0, small: 500 }, options: [] };
    expect(boardLabel(t, { poured: 1 })).toBe('倒在一起了。量杯裡：1000 毫升、1000 毫升、200 毫升。');
  });

  it('every add and subtract task ends with cups that hold the answer', () => {
    for (const t of all(3)) if (t.kind === 'add' || t.kind === 'sub') expect(cupsAmount(resultCups(t)), JSON.stringify(t)).toEqual(answerAmount(t));
  });
});

describe('倒一倒: nothing names the answer before 確定', () => {
  it('the question, the host, the picture and hints 1–4 never do; hint 5 and the found line do', () => {
    for (const level of [0, 1, 2, 3])
      for (const t of all(level)) {
        for (const poured of [0, 1, 2]) expect(namesAnswer(before(t, poured), t), `${JSON.stringify(t)}\n${before(t, poured).join('\n')}`).toBe(false);
        expect(namesAnswer([pourHints(t)[4]], t), pourHints(t)[4]).toBe(true);
      }
  });

  it('a retry line says what was chosen, never the answer and never 錯', () => {
    for (const level of [0, 1, 2, 3])
      for (const t of all(level).slice(0, 240))
        for (const v of optionsOf(t)) {
          if (v === answerValue(t)) continue;
          const line = retryLine(t, v);
          expect(namesAnswer([line], t), line).toBe(false);
          expect(line).not.toMatch(/錯|不對/);
          expect(line).toContain(optionLabel(t, v));
        }
  });

  it('the findings are math, one per rung', () => {
    expect(findingLine(0)).toMatch(/^高的瓶子不一定裝得多/);
    expect(findingLine(2)).toMatch(/1 公升就是 1000 毫升/);
    expect(new Set([0, 1, 2, 3].map(findingLine)).size).toBe(4);
  });
});
