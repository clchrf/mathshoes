import { describe, expect, it } from 'vitest';
import {
  BIG_CUP_VESSEL,
  MAX_CUPS,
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
  pieceSlots,
  pourHints,
  pourSlotTask,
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
import { amountText, compoundKey, parseCompoundKey, toSmall, type Compound } from './units';

const SEEDS = Array.from({ length: 160 }, (_, i) => i + 1);
/** Every slot's task for each seed. */
const all = (level: number) => SEEDS.flatMap((seed) => Array.from({ length: POUR_PIECE }, (_, slot) => pourSlotTask(level, seed, slot)));
const optionsOf = (t: PourTaskAny): string[] => ('options' in t ? t.options.map(String) : t.kind === 'big-cup' ? ['fewer', 'same', 'more'] : ['left', 'same', 'right']);
/** Where the answer sits among the options (0 = the first, the leftmost / smallest). */
const place = (t: PourTaskAny) => optionsOf(t).indexOf(answerValue(t));
/** Pieces as the game plays them: the task at position k has the seed pieceSeed + k and follows the one before. */
function pieces(level: number, count: number): PourTaskAny[][] {
  return Array.from({ length: count }, (_, i) => {
    const out: PourTaskAny[] = [];
    for (let p = 0; p < POUR_PIECE; p++) out.push(pourTaskFor(level, 10 * i + 1 + p, p, out[p - 1]));
    return out;
  });
}
/** How often each value turns up. */
const tally = <T>(xs: T[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<T, number>());
/** Every text a task can show or say before it is answered (hints 1–4 included). */
const before = (t: PourTaskAny, poured: number) => [askText(t), lookLine(t), boardLabel(t, { poured }), boardLabel(t, { poured, tags: true }), ...pourHints(t).slice(0, 4)];

describe('倒一倒: the ladder', () => {
  it('has four rungs, one skill each, four tasks a piece', () => {
    expect(POUR_LEVELS).toHaveLength(4);
    expect(POUR_SKILLS).toEqual([['K1'], ['K2'], ['K3'], ['K4']]);
    expect(POUR_PIECE).toBe(4);
  });

  it('gives the planned kinds on every rung and slot', () => {
    const kinds = (level: number, slot: number) => [...new Set(SEEDS.map((s) => pourSlotTask(level, s, slot).kind))].sort();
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
        if (t.kind === 'count') {
          const [lo] = t.options;
          expect(t.options).toEqual([lo, lo + 1, lo + 2]);
          expect(lo).toBeGreaterThanOrEqual(1);
          expect(lo + 2).toBeLessThanOrEqual(MAX_CUPS + 1);
        }
        if ('options' in t && t.kind !== 'count') {
          const values = t.options.map((k) => toSmall(parseCompoundKey(k)!));
          expect(values).toEqual([...values].sort((a, b) => a - b));
          expect(new Set(values).size).toBe(values.length);
          expect(t.options.length).toBeGreaterThanOrEqual(3);
          // 「你選的」 is drawn in the same cup: never more than it holds
          if (t.kind === 'read') expect(Math.max(...values)).toBeLessThanOrEqual(t.cup);
          if (t.kind === 'litre') expect(Math.max(...values)).toBeLessThanOrEqual(1000);
        }
      }
  });

  it('a task is not the same as the one before it', () => {
    for (const level of [0, 1, 3])
      for (const seed of SEEDS.slice(0, 40)) {
        const prev = pourSlotTask(level, seed, 3);
        expect(taskKey(pourSlotTask(level, seed + 1, 3, prev))).not.toBe(taskKey(prev));
      }
  });

  it('rejects saved tasks that do not add up', () => {
    const t = pourSlotTask(3, 5, 1) as AddTask;
    expect(isPourTask(t)).toBe(true);
    expect(isPourTask({ ...t, options: [...t.options].reverse() })).toBe(false);
    expect(isPourTask({ ...t, a: { big: 12, small: 0 } })).toBe(false);
    expect(isPourTask({ kind: 'read', cup: 1000, ml: 1234, options: ['0:1234', '0:1300', '0:1400'] })).toBe(false);
    expect(isPourTask({ kind: 'pour', left: { shape: 'jar', cap: 3, h: 70 }, right: { shape: 'vase', cap: 5, h: 140 }, ask: 'more', answer: 'left' })).toBe(false);
    expect(isPourTask({ kind: 'rob' })).toBe(false);
    const count = (options: number[]) => ({ kind: 'count', vessel: { shape: 'kettle', cap: 8, h: 110 }, answer: 8, options });
    expect(isPourTask(count([9, 10, 11]))).toBe(false); // the answer is not there
    expect(isPourTask(count([8, 9, 10]))).toBe(false); // more than MAX_CUPS + 1
    expect(isPourTask(count([6, 8, 9]))).toBe(false); // not in a row
    expect(isPourTask({ ...count([0, 1, 2]), vessel: { shape: 'kettle', cap: 2, h: 110 }, answer: 2 })).toBe(false); // 0 cups
    // 「你選的」 is drawn in the task's cup, so no option holds more than the cup
    expect(isPourTask({ kind: 'read', cup: 1000, ml: 900, options: ['0:800', '0:900', '0:1100'] })).toBe(false);
    expect(isPourTask({ kind: 'litre', options: ['0:900', '0:1000', '0:1100'] })).toBe(false);
  });

  it('still loads tasks saved before the answer moved (the old option sets), and the new ones', () => {
    const old: unknown[] = [
      { kind: 'count', vessel: { shape: 'kettle', cap: 6, h: 110 }, answer: 6, options: [5, 6, 7] },
      { kind: 'count', vessel: { shape: 'kettle', cap: 8, h: 110 }, answer: 8, options: [7, 8, 9] },
      { kind: 'read', cup: 1000, ml: 400, options: ['0:300', '0:350', '0:400', '0:500'] },
      { kind: 'read', cup: 1000, ml: 350, options: ['0:300', '0:310', '0:350', '0:400'] },
      { kind: 'read', cup: 3000, ml: 1200, options: ['1:20', '1:100', '1:200', '1:300'] },
      { kind: 'litre', options: ['0:100', '0:900', '0:1000'] },
      { kind: 'convert', from: { big: 1, small: 300 }, whole: false, options: ['0:130', '0:301', '0:400', '0:1300'] },
      { kind: 'convert', from: { big: 2, small: 0 }, whole: true, options: ['0:2', '0:200', '0:2000'] },
      { kind: 'add', a: { big: 1, small: 300 }, b: { big: 0, small: 500 }, options: ['0:801', '0:900', '1:800'] },
      { kind: 'add', a: { big: 1, small: 700 }, b: { big: 0, small: 500 }, options: ['1:200', '2:200', '2:1200'] },
      { kind: 'sub', a: { big: 2, small: 200 }, b: { big: 0, small: 500 }, options: ['1:700', '2:300', '2:700'] },
    ];
    for (const t of old) expect(isPourTask(t), JSON.stringify(t)).toBe(true);
    const fresh: unknown[] = [
      { kind: 'count', vessel: { shape: 'kettle', cap: 6, h: 110 }, answer: 6, options: [4, 5, 6] },
      { kind: 'count', vessel: { shape: 'kettle', cap: 6, h: 110 }, answer: 6, options: [6, 7, 8] },
      { kind: 'read', cup: 1000, ml: 400, options: ['0:400', '0:450', '0:500', '0:550'] },
      { kind: 'add', a: { big: 1, small: 300 }, b: { big: 0, small: 500 }, options: ['1:800', '1:900', '2:800'] },
    ];
    for (const t of fresh) expect(isPourTask(t), JSON.stringify(t)).toBe(true);
  });
});

describe('倒一倒: the answer is not always in the same place', () => {
  // 400 seeds a slot, 400 pieces a rung
  const MANY = 400;
  const bySlot = (level: number, slot: number) => Array.from({ length: MANY }, (_, i) => pourSlotTask(level, i + 1, slot));
  const most = (xs: unknown[]) => Math.max(...tally(xs).values()) / xs.length;

  it('a piece is slot 0 first, then slots 1–3 once each, in an order that changes from piece to piece and stays for the piece', () => {
    for (const level of [0, 1, 2, 3]) {
      const orders = Array.from({ length: 60 }, (_, i) => pieceSlots(level, i + 1));
      for (const o of orders) expect([o[0], [...o.slice(1)].sort().join()]).toEqual([0, '1,2,3']);
      expect(new Set(orders.map((o) => o.join())).size).toBe(6);
      expect(pieceSlots(level, 17)).toEqual(pieceSlots(level, 17));
      // the game's seed is pieceSeed + position, so every task of a piece sees the same order
      for (let p = 0; p < POUR_PIECE; p++) expect(pourTaskFor(level, 40 + p, p)).toEqual(pourSlotTask(level, 40 + p, pieceSlots(level, 40)[p]));
    }
  });

  it('in every slot the answer is at more than one place, and at no place most of the time; only 1 公升 = 1000 毫升 keeps its place', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3]) {
        const tasks = bySlot(level, slot);
        const places = tasks.map(place);
        const where = `rung ${level} slot ${slot}: ${JSON.stringify([...tally(places)])}`;
        if (level === 2 && slot === 1) {
          // The 1 公升 bottle: 1000 毫升 is the top line of the 1 公升 cup and every option is
          // drawn in that cup, so the answer is always the largest. The question is the same
          // every time, and the slot moves around the piece (next test).
          expect(tasks.every((t) => t.kind === 'litre' && place(t) === optionsOf(t).length - 1), where).toBe(true);
          continue;
        }
        expect(new Set(places).size, where).toBeGreaterThan(1);
        expect(most(places), where).toBeLessThanOrEqual(0.65);
      }
  });

  it('at every position of a piece (after the shuffle) the answer is at more than one place, and so is the kind of task', () => {
    for (const level of [0, 1, 2, 3]) {
      const ps = pieces(level, MANY);
      for (let p = 0; p < POUR_PIECE; p++) {
        const places = ps.map((piece) => place(piece[p]));
        const where = `rung ${level} position ${p}: ${JSON.stringify([...tally(places)])}`;
        expect(new Set(places).size, where).toBeGreaterThan(1);
        expect(most(places), where).toBeLessThanOrEqual(0.6);
        if (p > 0 && level > 0) expect(new Set(ps.map((piece) => piece[p].kind)).size, `rung ${level} position ${p}`).toBeGreaterThan(1);
      }
    }
  });

  it('left and right: neither side is always the answer, in any slot (the tall one is on either side)', () => {
    for (const level of [0, 1])
      for (const slot of [0, 1, 2, 3]) {
        const tasks = bySlot(level, slot).filter((t) => t.kind === 'pour' || t.kind === 'cups' || t.kind === 'mixed' || t.kind === 'big-cup');
        if (!tasks.length) continue;
        const answers = new Set(tasks.map((t) => answerValue(t)));
        const ends = tasks[0].kind === 'big-cup' ? ['fewer', 'more'] : ['left', 'right'];
        for (const end of ends) expect(answers.has(end), `rung ${level} slot ${slot}: ${[...answers]}`).toBe(true);
        if (level === 0) {
          const tallLeft = tasks.map((t) => t.kind === 'pour' && t.left.h > t.right.h);
          expect(new Set(tallLeft).size, `rung 0 slot ${slot}: the tall one on both sides`).toBe(2);
        }
      }
  });

  it('一樣多 is still an answer now and then, at more than one position of a piece, never most of the time', () => {
    for (const level of [0, 1]) {
      const ps = pieces(level, MANY);
      const positions = new Set(ps.flatMap((piece) => piece.flatMap((t, p) => (answerValue(t) === 'same' ? [p] : []))));
      expect(positions.size, `rung ${level}`).toBeGreaterThan(1);
      const same = ps.flat().filter((t) => answerValue(t) === 'same').length / ps.flat().length;
      expect(same).toBeGreaterThan(0.05);
      expect(same).toBeLessThan(0.34);
    }
    // rung 0 slot 1 (等容量不同形狀): the same about half the time, else one cup apart
    const look = bySlot(0, 1).map((t) => answerValue(t));
    expect(tally(look).get('same')! / look.length).toBeGreaterThan(0.35);
    expect(tally(look).get('same')! / look.length).toBeLessThan(0.65);
  });

  it('amounts and cups: the answer is sometimes the smallest option and sometimes the largest (1 公升 = 1000 毫升 aside)', () => {
    for (const [level, slot] of [[1, 0], [2, 0], [2, 2], [2, 3], [3, 0], [3, 1], [3, 2], [3, 3]]) {
      const tasks = bySlot(level, slot);
      expect(tasks.some((t) => place(t) === 0), `rung ${level} slot ${slot}: smallest`).toBe(true);
      expect(tasks.some((t) => place(t) === optionsOf(t).length - 1), `rung ${level} slot ${slot}: largest`).toBe(true);
    }
  });

  it('every wrong amount is a named slip or a near amount that could be the result (no silly ones)', () => {
    const near = (t: PourTaskAny, v: number, answer: number): boolean => {
      const d = Math.abs(v - answer);
      switch (t.kind) {
        case 'read':
          return [1, 2, 3].some((j) => d === j * lineBelow(t.cup, t.ml).tick);
        case 'convert':
          return d === 1000 || (!t.whole && (t.from.small % 100 === 0 ? [100, 200] : [50, 100]).includes(d));
        case 'add':
          return (d === 100 || d === 1000) && v > toSmall(t.a) && v > toSmall(t.b);
        case 'sub':
          return (d === 100 || d === 1000) && v < toSmall(t.a) && v !== toSmall(t.b);
        default:
          return false;
      }
    };
    const slips = (t: PourTaskAny): Compound[] =>
      t.kind === 'read' ? readSlips(t.cup, t.ml) : t.kind === 'convert' ? convertSlips(t.from) : t.kind === 'add' ? addSlips(t.a, t.b) : t.kind === 'sub' ? subSlips(t.a, t.b) : [];
    let nears = 0;
    for (const level of [2, 3])
      for (const t of all(level)) {
        if (t.kind === 'litre' || t.kind === 'count' || !('options' in t)) continue;
        const answer = toSmall(answerAmount(t)!);
        const named = new Set(slips(t).map((c) => compoundKey(c)));
        for (const k of t.options) {
          if (k === answerValue(t)) continue;
          const v = toSmall(parseCompoundKey(k)!);
          const ok = named.has(k) || near(t, v, answer);
          if (!named.has(k)) nears++;
          expect(ok, `${JSON.stringify(t)}: ${k}`).toBe(true);
        }
      }
    expect(nears).toBeGreaterThan(100);
    // counting cups: the two numbers next to the answer, or the one after them
    for (const t of all(1)) if (t.kind === 'count') for (const n of t.options) expect(Math.abs(n - t.answer)).toBeLessThanOrEqual(2);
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
    const tasks = SEEDS.map((s) => [pourSlotTask(2, s, 0), pourSlotTask(2, s, 2), pourSlotTask(2, s, 3)]);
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
    const adds = SEEDS.map((s) => pourSlotTask(3, s, 1) as AddTask);
    expect(adds.every((t) => t.a.small + t.b.small < 1000)).toBe(true);
    const regroup = SEEDS.map((s) => pourSlotTask(3, s, 2) as AddTask);
    expect(regroup.every((t) => t.a.small + t.b.small >= 1000)).toBe(true);
    const subs = SEEDS.map((s) => pourSlotTask(3, s, 3) as SubTask);
    expect(subs.some((t) => t.a.small < t.b.small)).toBe(true);
    expect(subs.some((t) => t.a.small >= t.b.small)).toBe(true);
    const converts = SEEDS.map((s) => pourSlotTask(3, s, 0));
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
    expect(readSlips(3000, 1200).map((c) => amountText(c))).toEqual(['1 公升 100 毫升', '1 公升 20 毫升', '1 公升 300 毫升', '1 公升', '2 公升']);
    expect(readSlips(3000, 2900).map((c) => amountText(c))).toEqual(['2 公升 800 毫升', '2 公升 90 毫升', '3 公升', '2 公升']);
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
