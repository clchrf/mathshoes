import { describe, expect, it } from 'vitest';
import {
  CUT_LEVELS,
  CUT_PIECE,
  FAIR_CUTS,
  MAX_DENOMINATOR,
  MAX_OPTION_DENOMINATOR,
  RUNG_KINDS,
  addOptions,
  answerFrac,
  answerValue,
  askText,
  cutHints,
  cutTask,
  equationText,
  evenAnswer,
  findingLine,
  foundEquations,
  foundLine,
  fracValue,
  isFracTask,
  isRound,
  lookLine,
  namesFraction,
  parseFrac,
  pictureLabel,
  readOptions,
  retryLine,
  spanOf,
  stagePicture,
  subOptions,
  taskKey,
  unitOptions,
  unitsOptions,
  wholesOf,
  type FracTask,
  type View,
} from './cutFractions';
import { compare, rational, toText, toWords, whole, type Rational } from './rational';

const SEEDS = Array.from({ length: 120 }, (_, i) => i + 1);
const all = (fn: (t: FracTask, level: number, slot: number, seed: number) => void) => {
  for (let level = 0; level < CUT_LEVELS.length; level++) for (let slot = 0; slot < CUT_PIECE; slot++) for (const seed of SEEDS) fn(cutTask(level, seed, slot), level, slot, seed);
};
const r = (n: number, d: number) => rational(n, d);
const texts = (list: Rational[]) => list.map(toText);
const VIEW: View = { cuts: 1, shaded: 0, chosen: null, hint: 0, solved: false };

/** Every fraction a task puts on the screen (task values, options, the answer). */
function fractionsOf(t: FracTask): Rational[] {
  const out: Rational[] = [];
  if ('options' in t && t.kind !== 'units') out.push(...(t.options as Rational[]));
  if (t.kind === 'compare') out.push(t.top, t.bottom);
  if (t.kind === 'add' || t.kind === 'sub') out.push(t.a, t.b);
  const a = answerFrac(t);
  if (a) out.push(a);
  return out;
}

/** The denominators a task cuts its food into. */
function cutsOf(t: FracTask): number[] {
  switch (t.kind) {
    case 'even':
      return [t.parts.length];
    case 'compare':
      return [t.top.d, t.bottom.d];
    case 'add':
    case 'sub':
      return [t.a.d];
    default:
      return [t.d];
  }
}

describe('切一切: tasks', () => {
  it('every task is valid, of its rung, integers only, and every fraction is at most 2', () => {
    all((t, level) => {
      expect(isFracTask(t), JSON.stringify(t)).toBe(true);
      expect(RUNG_KINDS[level]).toContain(t.kind);
      for (const f of fractionsOf(t)) {
        expect(Number.isInteger(f.n) && Number.isInteger(f.d), JSON.stringify(t)).toBe(true);
        expect(compare(f, whole(2)), JSON.stringify(t)).toBeLessThanOrEqual(0);
        expect(f.n, JSON.stringify(t)).toBeGreaterThan(0);
      }
    });
  });

  it('rung 0 cuts into 2, 4, 8 first (a round 蔥油餅 only 2 or 4: folding in half), then 3, 5, 6', () => {
    all((t, level, slot) => {
      if (level !== 0) return;
      const d = cutsOf(t)[0];
      if (slot <= 1) expect(isRound(t.food) ? [2, 4] : [2, 4, 8]).toContain(d);
      else if (slot === 2) expect([3, 5, 6]).toContain(d);
      else expect([3, 4, 5, 6]).toContain(d);
    });
  });

  it('rung 1 cuts into at most 10; rungs 2–3 are bars (lengths compared left-aligned)', () => {
    all((t, level) => {
      for (const d of cutsOf(t)) expect(d).toBeLessThanOrEqual(MAX_DENOMINATOR);
      if (level >= 2) expect(isRound(t.food)).toBe(false);
    });
  });

  it('rung 0 asks 「這樣是平分嗎？」 and has cuts that are not fair; a piece of an unfair cut into 4 is never 四分之一', () => {
    const asks = new Set<string>();
    const answers = new Set<string>();
    all((t, level) => {
      if (level !== 0 || t.kind !== 'even') return;
      asks.add(askText(t));
      answers.add(`${t.ask}:${t.answer}`);
    });
    expect(asks).toContain('這樣是平分嗎？');
    expect(asks).toContain('塗色的一份，是四分之一嗎？');
    expect(asks).toContain('塗色的部分，是一條吐司的一半嗎？');
    expect([...answers].sort()).toEqual(['even:no', 'even:yes', 'unit:no', 'unit:yes']);
    for (const [k, cut] of Object.entries(FAIR_CUTS)) {
      const total = cut.equal.reduce((a, b) => a + b, 0);
      for (const parts of cut.unequal) {
        expect(parts).toHaveLength(Number(k));
        expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
        expect(evenAnswer(parts, 'even')).toBe('no');
        // the shaded first piece is not one fair part either
        expect(evenAnswer(parts, 'unit')).toBe('no');
      }
      expect(evenAnswer(cut.equal, 'unit')).toBe('yes');
    }
  });

  it('options: the answer and at least two slips, small → large, no two the same size', () => {
    all((t) => {
      if (t.kind === 'even' || t.kind === 'compare' || t.kind === 'shade') return;
      const values = t.kind === 'units' ? t.options.map(String) : t.options.map(fracValue);
      expect(values, JSON.stringify(t)).toContain(answerValue(t));
      expect(values.length, JSON.stringify(t)).toBeGreaterThanOrEqual(3);
      if (t.kind === 'units') expect([...t.options].sort((a, b) => a - b)).toEqual(t.options);
      else for (let i = 1; i < t.options.length; i++) expect(compare(t.options[i - 1], t.options[i]), JSON.stringify(t)).toBe(-1);
      // a 蔥油餅 is one whole: no option bigger than one
      if (isRound(t.food) && t.kind !== 'units') for (const o of t.options) expect(compare(o, whole(1))).toBeLessThanOrEqual(0);
    });
  });

  it('wrong options are the misconceptions named in the engine', () => {
    // one piece of 4: part-to-part 1/3, the unshaded part 3/4, all the pieces 4/4
    expect(texts(unitOptions(4))).toEqual(['1/4', '1/3', '3/4', '4/4']);
    // 3 of 5 shaded: unshaded 2/5, part-to-part 3/2, upside down 5/3
    expect(texts(readOptions(3, 5))).toEqual(['2/5', '3/5', '3/2', '5/3']);
    // on a 蔥油餅 nothing over one whole is offered
    expect(texts(readOptions(3, 5, true))).toEqual(['2/5', '3/5', '5/5']);
    // all of it shaded: one piece, one piece short
    expect(texts(readOptions(5, 5))).toEqual(['1/5', '4/5', '5/5']);
    // 五分之三 is 3 個五分之一: the slips are the unshaded count and the denominator
    expect(unitsOptions(3, 5)).toEqual([2, 3, 5]);
    // 2/5 + 1/5: subtracted instead 1/5, denominators added 3/10, the part not shaded 2/5
    expect(texts(addOptions(r(2, 5), r(1, 5)))).toEqual(['1/5', '3/10', '2/5', '3/5']);
    // 1/5 + 3/5: 4/10 and 2/5 are the same size, so the part not shaded (1/5) is the third card
    expect(texts(addOptions(r(1, 5), r(3, 5)))).toEqual(['1/5', '4/10', '4/5']);
    // 4/5 + 3/5 = 7/5 (not 一又五分之二): kept to one whole 5/5, denominators added 7/10
    expect(texts(addOptions(r(4, 5), r(3, 5)))).toEqual(['1/5', '7/10', '5/5', '7/5']);
    // 1 − 2/5: the part taken 2/5, added instead 7/5
    expect(texts(subOptions(r(5, 5), r(2, 5)))).toEqual(['2/5', '3/5', '7/5']);
  });

  it('the answer can take any place: misconceptions on each side first, then near fractions', () => {
    // 1/4: first, or after the next unit fractions down
    expect([0, 1, 2, 3].map((at) => texts(unitOptions(4, false, at)))).toEqual([
      ['1/4', '1/3', '3/4', '4/4'],
      ['1/5', '1/4', '1/3', '3/4'],
      ['1/6', '1/5', '1/4', '1/3'],
      ['1/7', '1/6', '1/5', '1/4'],
    ]);
    // 3/5 shaded: unshaded 2/5 and one piece 1/5 below; part-to-part, upside down, all of it above
    expect([0, 1, 2, 3].map((at) => texts(readOptions(3, 5, false, at)))).toEqual([
      ['3/5', '5/5', '3/2', '5/3'],
      ['2/5', '3/5', '3/2', '5/3'],
      ['1/5', '2/5', '3/5', '3/2'],
      // only two cards are smaller than 3/5, so it cannot be the fourth: the misconceptions instead
      ['2/5', '3/5', '3/2', '5/3'],
    ]);
    // a bar all shaded: 五分之五 with 五分之六 above it
    expect(texts(readOptions(5, 5, false, 0))).toEqual(['5/5', '6/5', '7/5']);
    // 五分之三是幾個五分之一: the count 3 last (near counts below)
    expect(unitsOptions(3, 5, 2)).toEqual([1, 2, 3]);
    expect(unitsOptions(3, 5, 0)).toEqual([3, 4, 5]);
    // 1/8 + 2/8 first: the part not shaded 5/8, one piece more 4/8, one whole 8/8
    expect(texts(addOptions(r(1, 8), r(2, 8), 0))).toEqual(['3/8', '4/8', '5/8', '8/8']);
    // 4/5 + 3/5 never first (only 8/5 and 9/5 above it)
    expect(texts(addOptions(r(4, 5), r(3, 5), 1))).toEqual(['7/10', '7/5', '8/5', '9/5']);
    // 1 − 2/5 last: what is gone 2/5 and one piece less 1/5 below
    expect(texts(subOptions(r(5, 5), r(2, 5), 2))).toEqual(['1/5', '2/5', '3/5']);
  });

  it('a slot never repeats the task before it', () => {
    for (let level = 0; level < 4; level++)
      for (let slot = 0; slot < CUT_PIECE; slot++)
        for (const seed of SEEDS.slice(0, 40)) {
          const prev = cutTask(level, seed, slot);
          expect(taskKey(cutTask(level, seed, slot, prev))).not.toBe(taskKey(prev));
        }
  });

  it('a seed gives the same task again (a saved piece resumes the same)', () => {
    all((t, level, slot, seed) => expect(cutTask(level, seed, slot)).toEqual(t));
  });

  it('accepts saved tasks with the cards of the older version and of this one', () => {
    const f = (n: number, d: number) => r(n, d);
    const older: FracTask[] = [
      { kind: 'name', food: 'cake', d: 4, options: [f(1, 4), f(1, 3), f(3, 4), f(4, 4)] },
      { kind: 'cut', food: 'pancake', d: 5, options: [f(1, 5), f(1, 4), f(4, 5), f(5, 5)] },
      { kind: 'read', food: 'toast', d: 5, k: 3, options: [f(2, 5), f(3, 5), f(3, 2), f(5, 3)] },
      { kind: 'read', food: 'pancake', d: 5, k: 3, options: [f(2, 5), f(3, 5), f(5, 5)] },
      { kind: 'read', food: 'pancake', d: 4, k: 4, options: [f(1, 4), f(3, 4), f(4, 4)] },
      { kind: 'read', food: 'toast', d: 10, k: 3, options: [f(3, 10), f(3, 7), f(7, 10), f(10, 10)] },
      { kind: 'units', food: 'pancake', d: 5, k: 3, options: [2, 3, 5] },
      { kind: 'add', food: 'cake', a: f(4, 5), b: f(3, 5), options: [f(1, 5), f(7, 10), f(5, 5), f(7, 5)] },
      { kind: 'add', food: 'cake', a: f(1, 5), b: f(3, 5), options: [f(1, 5), f(4, 10), f(4, 5)] },
      { kind: 'sub', food: 'toast', a: f(5, 5), b: f(2, 5), fromOne: true, options: [f(2, 5), f(3, 5), f(7, 5)] },
    ];
    for (const t of older) expect(isFracTask(t), JSON.stringify(t)).toBe(true);
    const now: FracTask[] = [
      { kind: 'name', food: 'pancake', d: 4, options: unitOptions(4, true, 3) },
      { kind: 'read', food: 'cake', d: 5, k: 5, options: readOptions(5, 5, false, 0) },
      { kind: 'units', food: 'cake', d: 5, k: 3, options: [1, 2, 3] },
      { kind: 'add', food: 'cake', a: f(2, 5), b: f(1, 5), options: addOptions(f(2, 5), f(1, 5), 0) },
    ];
    for (const t of now) expect(isFracTask(t), JSON.stringify(t)).toBe(true);
    // not a card set this task can have: no answer, out of order, a stranger, two of one size, over one 蔥油餅, a count over d
    const name = (options: Rational[], food: FracTask['food'] = 'cake'): FracTask => ({ kind: 'name', food, d: 4, options });
    expect(isFracTask(name([f(1, 3), f(3, 4), f(4, 4)]))).toBe(false);
    expect(isFracTask(name([f(1, 3), f(1, 4), f(3, 4)]))).toBe(false);
    expect(isFracTask(name([f(1, 4), f(1, 3), f(2, 3)]))).toBe(false);
    expect(isFracTask(name([f(1, 4), f(2, 8), f(3, 4)]))).toBe(false);
    expect(isFracTask({ kind: 'read', food: 'pancake', d: 5, k: 3, options: [f(2, 5), f(3, 5), f(3, 2)] })).toBe(false);
    expect(isFracTask({ kind: 'units', food: 'cake', d: 5, k: 3, options: [3, 5, 6] })).toBe(false);
    expect(isFracTask({ kind: 'units', food: 'cake', d: 5, k: 3, options: [5, 3, 2] })).toBe(false);
  });

  it('rejects saved tasks that do not add up', () => {
    const t = cutTask(1, 3, 0);
    expect(isFracTask(t)).toBe(true);
    expect(isFracTask({ ...t, food: 'pizza' })).toBe(false);
    expect(isFracTask({ kind: 'even', food: 'cake', parts: [4, 2, 3, 3], ask: 'even', answer: 'yes' })).toBe(false);
    expect(isFracTask({ kind: 'add', food: 'cake', a: r(4, 5), b: r(2, 3), options: [] })).toBe(false);
    expect(isFracTask({ kind: 'add', food: 'cake', a: r(9, 5), b: r(3, 5), options: addOptions(r(9, 5), r(3, 5)) })).toBe(false);
    expect(isFracTask({ kind: 'compare', food: 'pancake', pair: 'same', top: r(1, 4), bottom: r(3, 4), answer: 'bottom' })).toBe(false);
    expect(isFracTask({ kind: 'name', food: 'cake', d: 4, options: [r(1, 4)] })).toBe(false);
    expect(isFracTask(null)).toBe(false);
  });

  it('compares same denominators first, then with 1 (五分之五 and 1 the same), then unit fractions', () => {
    const pairs = new Set<string>();
    let sameAsOne = false;
    all((t, level, slot) => {
      if (t.kind !== 'compare') return;
      pairs.add(`${slot}:${t.pair}`);
      if (t.pair === 'same') expect(t.top.d).toBe(t.bottom.d);
      if (t.pair === 'unit') {
        expect([t.top.n, t.bottom.n]).toEqual([1, 1]);
        expect(t.top.d).not.toBe(t.bottom.d);
        // 切成越多份，一份就越小
        expect(t.answer).toBe(t.top.d < t.bottom.d ? 'top' : 'bottom');
      }
      if (t.pair === 'whole' && t.answer === 'same') sameAsOne = true;
      expect(level).toBe(2);
    });
    expect([...pairs].sort()).toEqual(['0:same', '1:same', '1:whole', '2:unit', '3:unit']);
    expect(sameAsOne).toBe(true);
  });

  it('adds and subtracts with one denominator: sums of exactly 1 and over 1 (as 五分之七, two bars), 1 shown as 五分之五', () => {
    let one = false;
    let over = false;
    let fromOne = false;
    all((t) => {
      if (t.kind === 'add') {
        expect(t.a.d).toBe(t.b.d);
        const s = answerFrac(t)!;
        if (s.n === s.d) one = true;
        if (s.n > s.d) {
          over = true;
          expect(spanOf(t)).toBe(2);
        }
      }
      if (t.kind === 'sub') {
        expect(t.a.d).toBe(t.b.d);
        if (t.fromOne) {
          fromOne = true;
          expect(t.a.n).toBe(t.a.d);
          expect(equationText(t, false)).toMatch(/^1 − \d+\/\d+ = \?$/);
        }
      }
    });
    expect([one, over, fromOne]).toEqual([true, true, true]);
    expect(equationText({ kind: 'add', food: 'cake', a: r(2, 5), b: r(1, 5), options: addOptions(r(2, 5), r(1, 5)) }, true)).toBe('2/5 + 1/5 = 3/5');
    expect(foundEquations({ kind: 'add', food: 'cake', a: r(2, 5), b: r(3, 5), options: addOptions(r(2, 5), r(3, 5)) })).toEqual(['2/5 + 3/5 = 5/5 = 1']);
    expect(foundEquations({ kind: 'sub', food: 'cake', a: r(5, 5), b: r(2, 5), fromOne: true, options: subOptions(r(5, 5), r(2, 5)) })).toEqual(['1 = 5/5', '1 − 2/5 = 3/5']);
    expect(wholesOf(r(7, 5)).map((w) => w.fills.filter((f) => f !== 'none').length)).toEqual([5, 2]);
  });
});

describe('切一切: where the right card is', () => {
  /** The right card's place among the options ('top' 0 · 'same' 1 · 'bottom' 2; 是 0 · 不是 1), or null (shading has no cards). */
  function placeOf(t: FracTask): number | null {
    switch (t.kind) {
      case 'even':
        return ['yes', 'no'].indexOf(t.answer);
      case 'compare':
        return ['top', 'same', 'bottom'].indexOf(t.answer);
      case 'shade':
        return null;
      case 'units':
        return t.options.indexOf(t.k);
      default:
        return t.options.map(fracValue).indexOf(answerValue(t));
    }
  }
  const MANY = Array.from({ length: 600 }, (_, i) => i + 1);

  it('in every slot of every rung (each kind, bars and circles apart), the right card is not always in the same place, and no place has most of them', () => {
    for (let level = 0; level < CUT_LEVELS.length; level++)
      for (let slot = 0; slot < CUT_PIECE; slot++) {
        const groups = new Map<string, number[]>();
        for (const seed of MANY) {
          const t = cutTask(level, seed, slot);
          const at = placeOf(t);
          if (at === null) continue;
          expect(at, JSON.stringify(t)).toBeGreaterThanOrEqual(0);
          for (const key of [`${t.kind}`, `${t.kind} ${isRound(t.food) ? 'circle' : 'bar'}`]) groups.set(key, [...(groups.get(key) ?? []), at]);
        }
        for (const [key, places] of groups) {
          const where = `rung ${level} slot ${slot} ${key}`;
          const counts = new Map<number, number>();
          for (const p of places) counts.set(p, (counts.get(p) ?? 0) + 1);
          expect(counts.size, `${where}: ${JSON.stringify([...counts])}`).toBeGreaterThanOrEqual(2);
          // (a group of a handful of tasks says little: only groups of 30 or more are held to the share)
          if (places.length >= 30) expect(Math.max(...counts.values()) / places.length, `${where}: ${JSON.stringify([...counts])}`).toBeLessThanOrEqual(0.6);
        }
      }
  });

  it('cards of three or four put the right one in at least three places in each slot (a sum of 1 or more: never first, see the engine)', () => {
    for (let level = 0; level < CUT_LEVELS.length; level++)
      for (let slot = 0; slot < CUT_PIECE; slot++) {
        const places = new Set<number>();
        let cards = 0;
        for (const seed of MANY) {
          const t = cutTask(level, seed, slot);
          if (!('options' in t)) continue;
          cards = Math.max(cards, t.options.length);
          places.add(placeOf(t)!);
        }
        if (cards >= 3) expect(places.size, `rung ${level} slot ${slot}: ${[...places]}`).toBeGreaterThanOrEqual(3);
      }
  });

  it('every card is the answer, a misconception or a near fraction of the same task; equal sizes never sit together; all at most 2 (on a 蔥油餅 at most 1)', () => {
    all((t) => {
      if (!('options' in t) || t.kind === 'units') return;
      for (let i = 1; i < t.options.length; i++) expect(compare(t.options[i - 1], t.options[i]), JSON.stringify(t)).toBe(-1);
      for (const o of t.options) {
        expect(compare(o, isRound(t.food) ? whole(1) : whole(2)), JSON.stringify(t)).toBeLessThanOrEqual(0);
        expect(o.d, JSON.stringify(t)).toBeLessThanOrEqual(MAX_OPTION_DENOMINATOR);
      }
    });
  });
});

describe('切一切: words never give the answer away', () => {
  /** The words that would answer an even/compare task. */
  const sayAnswer = (t: FracTask, s: string) =>
    t.kind === 'even' ? /(?:一樣大|格)，是平分|不是平分。|沒有平分，所以/.test(s) : t.kind === 'compare' ? /(?:上面|下面)比較大|一樣大。/.test(s) : false;
  const leaks = (t: FracTask, parts: string[]) => {
    const a = answerFrac(t);
    // counting in units (3 個五分之一) names the unit, not the answer: only rung 0 asks for the unit itself
    if (a && t.kind !== 'name' && t.kind !== 'cut') parts = parts.map((p) => p.replaceAll(`個${toWords(rational(1, a.d))}`, '個…'));
    if (t.kind === 'units') return parts.some((p) => new RegExp(`(?<![\\d/])${t.k} 個`).test(p));
    if (t.kind === 'shade') return parts.some((p) => new RegExp(`塗 ${t.k} 份`).test(p));
    if (a) return namesFraction(parts, a);
    return parts.some((p) => sayAnswer(t, p));
  };

  it('hints 1–4 never name the answer; hint 5 does', () => {
    all((t) => {
      const h = cutHints(t);
      expect(h).toHaveLength(5);
      for (const line of h.slice(0, 4)) expect(leaks(t, [line]), `${JSON.stringify(t)}\n${line}`).toBe(false);
      expect(leaks(t, [h[4]]), `${JSON.stringify(t)}\n${h[4]}`).toBe(true);
    });
  });

  it('the question, the host and the picture name never hold the answer before it is found', () => {
    all((t) => {
      const views: View[] = [VIEW, { ...VIEW, hint: 3 }, { ...VIEW, hint: 4 }];
      if (t.kind === 'cut') views.push({ ...VIEW, cuts: t.d }, { ...VIEW, cuts: t.d, hint: 3 });
      const parts = [askText(t), lookLine(t), ...views.map((v) => pictureLabel(t, v))];
      // the units question names the fraction it asks about; its answer is a count
      expect(leaks(t, parts), `${JSON.stringify(t)}\n${parts.join('\n')}`).toBe(false);
      for (const v of views) for (const lane of stagePicture(t, v).lanes) if (lane.shown && lane.frac) expect(compare(lane.frac, answerFrac(t) ?? whole(9)), JSON.stringify(t)).not.toBe(0);
    });
  });

  it('a wrong confirm shows what was chosen, and the host says what it is, never the answer', () => {
    all((t) => {
      const wrongs: Array<{ chosen: string; shaded?: number }> =
        t.kind === 'even'
          ? [{ chosen: t.answer === 'yes' ? 'no' : 'yes' }]
          : t.kind === 'compare'
            ? ['top', 'same', 'bottom'].filter((v) => v !== t.answer).map((chosen) => ({ chosen }))
            : t.kind === 'shade'
              ? Array.from({ length: t.d }, (_, i) => i + 1)
                  .filter((n) => n !== t.k)
                  .map((n) => ({ chosen: String(n), shaded: n }))
              : t.kind === 'units'
                ? t.options.filter((k) => k !== t.k).map((k) => ({ chosen: String(k) }))
                : t.options.filter((o) => fracValue(o) !== answerValue(t)).map((o) => ({ chosen: fracValue(o) }));
      for (const w of wrongs) {
        const line = retryLine(t, w.chosen, w.shaded ?? 0);
        expect(line).not.toMatch(/錯/);
        // the host says what was chosen (every slip and near fraction has its line)
        const c = parseFrac(w.chosen);
        if (c) expect(namesFraction([line], c), line).toBe(true);
        if (t.kind === 'units') expect(line).toContain(`你選了 ${w.chosen}：`);
        const view = { ...VIEW, chosen: w.chosen, shaded: w.shaded ?? 0 };
        const label = pictureLabel(t, view);
        // shade says what was asked (the task's own words): its answer is the count
        if (t.kind !== 'shade') expect(leaks(t, [line, label]), `${JSON.stringify(t)} ${w.chosen}\n${line}\n${label}`).toBe(false);
        else expect(line).not.toMatch(new RegExp(`塗 ${t.k} 份`));
        const stage = stagePicture(t, view);
        if (t.kind === 'compare') expect(stage.mark, JSON.stringify(t)).not.toBeNull();
        else if (t.kind === 'shade') expect(stage.lanes[0].caption).toBe('你塗的');
        else {
          const second = stage.lanes.find((l) => l.id === 'second')!;
          expect(second.shown, JSON.stringify(t)).toBe(true);
          if (t.kind !== 'even' && t.kind !== 'units') expect(toText(second.frac!)).toBe(w.chosen);
        }
      }
    });
  });

  it('after the answer: the found line names it; the finding of each rung is a math sentence', () => {
    all((t) => {
      const a = answerFrac(t);
      if (a && t.kind !== 'units' && t.kind !== 'shade') expect(namesFraction([foundLine(t)], a), foundLine(t)).toBe(true);
    });
    expect(findingLine(0)).toContain('平分');
    expect(findingLine(1)).toContain('五分之五就是一整個');
    expect(findingLine(2)).toBe('切成越多份，一份就越小。');
    expect(findingLine(3)).toContain('幾分之一');
    for (let level = 0; level < 4; level++) expect(findingLine(level)).not.toMatch(/棒|厲害|好聰明/);
  });

  it('namesFraction finds digits and words, not longer numbers', () => {
    expect(namesFraction(['是 3/5 嗎'], r(3, 5))).toBe(true);
    expect(namesFraction(['五分之三'], r(3, 5))).toBe(true);
    expect(namesFraction(['十五分之三'], r(3, 5))).toBe(false);
    expect(namesFraction(['13/5'], r(3, 5))).toBe(false);
    expect(namesFraction(['五分之幾'], r(3, 5))).toBe(false);
    expect(toWords(r(3, 5))).toBe('五分之三');
    expect(parseFrac('3/5')).toEqual(r(3, 5));
    expect(parseFrac('yes')).toBeNull();
  });
});
