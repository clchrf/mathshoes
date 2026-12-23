import { describe, expect, it } from 'vitest';
import {
  CHANGE_OPTIONS,
  FEWER_PAIRS,
  MAX_STEPS,
  MEASURE_LEVELS,
  MEASURE_PIECE,
  MEASURE_SKILLS,
  RULER_CM,
  SHOE_MEASURES,
  answerLabel,
  askText,
  boardLabel,
  compareAnswer,
  compareOptions,
  findingLine,
  foundLine,
  givenText,
  isMeasureTask,
  laneStatus,
  laneText,
  lookLine,
  measureHints,
  measureTask,
  optionsAround,
  reachesFurther,
  retryLine,
  rulerEquation,
  startsApart,
  taskKey,
  type MeasureTask,
} from './measure';

const SEEDS = Array.from({ length: 400 }, (_, i) => i * 7919 + 13);

/** Every task the game can give: rung × slot × many seeds. */
function everyTask(): Array<{ level: number; slot: number; t: MeasureTask }> {
  const out: Array<{ level: number; slot: number; t: MeasureTask }> = [];
  for (let level = 0; level < MEASURE_LEVELS.length; level++) for (let slot = 0; slot < MEASURE_PIECE; slot++) for (const seed of SEEDS) out.push({ level, slot, t: measureTask(level, seed, slot) });
  return out;
}
const ALL = everyTask();

/** Does `text` name the number `n` (as digits, not inside a longer number)? */
const names = (text: string, n: number) => new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(text);
/**
 * Does `text` single out the answer of `t`: its number, or the words of a
 * comparison answer without the other choices (a question that lists all of
 * 比較少、一樣多，還是比較多 gives nothing away)?
 */
function holdsAnswer(t: MeasureTask, text: string) {
  if (t.kind === 'compare' || t.kind === 'fewer') {
    const labels = (t.kind === 'compare' ? compareOptions(t.ask) : CHANGE_OPTIONS).map((o) => o.label);
    return text.includes(answerLabel(t)) && labels.some((l) => l !== answerLabel(t) && !text.includes(l));
  }
  return names(text, t.answer);
}

describe('measure: rungs and pieces', () => {
  it('has four rungs, each with its skills', () => {
    expect(MEASURE_LEVELS).toHaveLength(4);
    expect(MEASURE_SKILLS).toEqual([['B7'], ['B8'], ['B9'], ['B9']]);
  });

  it('gives the planned kinds in each slot', () => {
    const kinds = (level: number, slot: number) => new Set(ALL.filter((x) => x.level === level && x.slot === slot).map((x) => x.t.kind));
    for (let slot = 0; slot < 4; slot++) expect([...kinds(0, slot)]).toEqual(['compare']);
    for (let slot = 0; slot < 3; slot++) expect([...kinds(1, slot)]).toEqual(['shoes']);
    expect([...kinds(1, 3)]).toEqual(['fewer']);
    expect([...kinds(2, 0)]).toEqual(['steps']);
    expect([...kinds(2, 1)]).toEqual(['shoe-steps']);
    expect([...kinds(2, 2)]).toEqual(['same-steps']);
    expect([...kinds(2, 3)].sort()).toEqual(['shoe-steps', 'steps']);
    for (let slot = 0; slot < 4; slot++) expect([...kinds(3, slot)]).toEqual(['ruler']);
  });

  it('is deterministic for a seed, and never gives the same task twice in a row', () => {
    for (const { level, slot, t } of ALL.slice(0, 600)) {
      const seed = SEEDS[ALL.indexOf(ALL.find((x) => x.t === t)!) % SEEDS.length];
      expect(measureTask(level, seed, slot)).toEqual(measureTask(level, seed, slot));
    }
    for (const { level, slot, t } of ALL) {
      for (const seed of [3, 4, 5]) expect(taskKey(measureTask(level, seed, slot, t))).not.toBe(taskKey(t));
    }
  });

  it('every task is valid and fits the picture', () => {
    for (const { t } of ALL) {
      expect(isMeasureTask(t)).toBe(true);
      if (t.kind === 'compare') {
        expect(t.top.start + t.top.length).toBeLessThanOrEqual(MAX_STEPS);
        expect(t.bottom.start + t.bottom.length).toBeLessThanOrEqual(MAX_STEPS);
      } else if (t.kind === 'ruler') expect(t.bar.start + t.bar.length).toBeLessThanOrEqual(RULER_CM);
      else expect(t.bar.length).toBeLessThanOrEqual(MAX_STEPS);
    }
  });
});

describe('measure: 比長短', () => {
  const compare = ALL.flatMap((x) => (x.t.kind === 'compare' ? [{ ...x, t: x.t }] : []));

  it('the answer follows the lengths, not where the right ends are', () => {
    for (const { t } of compare) {
      const longer = t.top.length === t.bottom.length ? 'same' : t.top.length > t.bottom.length ? 'top' : 'bottom';
      const shorter = longer === 'same' ? 'same' : longer === 'top' ? 'bottom' : 'top';
      expect(t.answer).toBe(t.ask === 'longer' ? longer : shorter);
      expect(compareAnswer(t)).toBe(t.answer);
    }
  });

  it('slots 0 and 2 start lined up (比較長, then 比較短); slots 1 and 3 do not', () => {
    for (const { slot, t } of compare) {
      expect(startsApart(t)).toBe(slot === 1 || slot === 3);
      if (slot === 0) expect(t.ask).toBe('longer');
      if (slot === 2) expect(t.ask).toBe('shorter');
    }
  });

  it('slot 1 is the trick: before lining up, the shorter one reaches further right', () => {
    for (const { slot, t } of compare.filter((x) => x.slot === 1)) {
      expect(slot).toBe(1);
      expect(t.answer).not.toBe('same');
      expect(reachesFurther(t)).not.toBe(t.answer);
    }
  });

  it('slot 3 mixes the trick, 一樣長 and an honest pair', () => {
    const answers = new Set(compare.filter((x) => x.slot === 3).map((x) => (x.t.answer === 'same' ? 'same' : reachesFurther(x.t) === x.t.answer ? 'honest' : 'trick')));
    expect([...answers].sort()).toEqual(['honest', 'same', 'trick']);
  });

  it('options are fixed: 上面｜一樣長｜下面, 一樣長 in the middle', () => {
    expect(compareOptions('longer').map((o) => o.label)).toEqual(['上面比較長', '一樣長', '下面比較長']);
    expect(compareOptions('shorter').map((o) => o.label)).toEqual(['上面比較短', '一樣長', '下面比較短']);
    expect(CHANGE_OPTIONS.map((o) => o.label)).toEqual(['比較少', '一樣多', '比較多']);
  });
});

describe('measure: 用鞋子量 and 步數', () => {
  it('shoes: the shoes fill the thing exactly', () => {
    for (const { t } of ALL) if (t.kind === 'shoes') expect(t.shoe * t.answer).toBe(t.bar.length);
    for (const [shoe, n] of SHOE_MEASURES) expect(shoe * n).toBeLessThanOrEqual(MAX_STEPS);
  });

  it('fewer: a longer shoe needs fewer, a shorter one more', () => {
    for (const { t } of ALL) if (t.kind === 'fewer') expect(t.answer).toBe(t.second > t.first ? 'fewer' : 'more');
    for (const [a, b, L] of FEWER_PAIRS) expect(L % a === 0 && L % b === 0 && L <= MAX_STEPS).toBe(true);
  });

  it('steps: N 號鞋 is N steps, so every way gives the length in steps', () => {
    for (const { t } of ALL) {
      if (t.kind === 'shoe-steps') expect(t.answer).toBe(t.bar.length);
      if (t.kind === 'same-steps') {
        expect(t.answer).toBe(t.bar.length);
        expect(t.shoes.every((n) => t.bar.length % n === 0)).toBe(true);
      }
    }
  });
});

describe('measure: 用尺量', () => {
  const rulers = ALL.flatMap((x) => (x.t.kind === 'ruler' ? [{ ...x, t: x.t }] : []));

  it('slots 0 and 1 start at 0; slots 2 and 3 do not, and the length is end − start', () => {
    for (const { slot, t } of rulers) {
      if (slot < 2) expect(t.bar.start).toBe(0);
      else {
        expect(t.bar.start).toBeGreaterThan(0);
        expect(t.bar.length).not.toBe(t.bar.start); // so end − start ≠ start: no lucky guess
      }
      expect(t.answer).toBe(t.bar.start + t.bar.length - t.bar.start);
    }
  });

  it('a ruler not from 0: often offers the end number (the usual misreading) and says what to count', () => {
    const withEnd = rulers.filter((x) => x.t.bar.start > 0 && x.t.bar.start <= 2);
    expect(withEnd.length).toBeGreaterThan(0);
    for (const { t } of withEnd) {
      const end = t.bar.start + t.bar.length;
      expect(t.options).toContain(end);
      expect(retryLine(t, String(end))).toContain('下面有幾格');
      expect(rulerEquation(t)).toBe(`${end}－${t.bar.start}＝${t.answer}`);
    }
    for (const { t } of rulers.filter((x) => x.t.bar.start === 0)) expect(rulerEquation(t)).toBeNull();
  });

  it('counting the marks (one too many) gets the spaces-not-marks line', () => {
    const t = rulers.find((x) => x.t.bar.start === 0 && x.t.options.includes(x.t.answer + 1))!.t;
    expect(retryLine(t, String(t.answer + 1))).toContain('兩條線中間');
  });
});

describe('measure: options', () => {
  it('optionsAround gives three neighbours, small → large, holding the answer, never below min', () => {
    for (let a = 1; a <= 12; a++)
      for (let shift = 0; shift < 3; shift++) {
        const o = optionsAround(a, shift);
        expect(o).toHaveLength(3);
        expect(o[1] - o[0]).toBe(1);
        expect(o[2] - o[1]).toBe(1);
        expect(o).toContain(a);
        expect(o[0]).toBeGreaterThanOrEqual(1);
      }
  });

  it('every number task has 3 options in order with the answer among them', () => {
    for (const { t } of ALL) {
      if (t.kind === 'compare' || t.kind === 'fewer') continue;
      expect(t.options).toEqual([...t.options].sort((a, b) => a - b));
      expect(t.options).toContain(t.answer);
      expect(t.options[0]).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('measure: words never give the answer away', () => {
  it('hints 1–4 never name the answer; hint 5 does', () => {
    for (const { t } of ALL) {
      const h = measureHints(t);
      expect(h).toHaveLength(5);
      for (const line of h.slice(0, 4)) expect(holdsAnswer(t, line), `${line} (${taskKey(t)})`).toBe(false);
      if (t.kind !== 'compare' && t.kind !== 'fewer') expect(names(h[4], t.answer)).toBe(true);
    }
  });

  it('the question, the given line, the first line, the picture name and the lane never name the answer', () => {
    for (const { t } of ALL) {
      const lines = [askText(t), givenText(t) ?? '', lookLine(t), boardLabel(t, false), boardLabel(t, true)];
      if (t.kind !== 'compare') for (const lane of ['empty', 'short', 'exact', 'over'] as const) lines.push(laneText(lane, t.bar));
      for (const line of lines) expect(holdsAnswer(t, line), `${line} (${taskKey(t)})`).toBe(false);
    }
  });

  it('retry lines never name the answer', () => {
    for (const { t } of ALL) {
      const values = t.kind === 'compare' ? ['top', 'same', 'bottom'] : t.kind === 'fewer' ? ['fewer', 'same', 'more'] : t.options.map(String);
      for (const v of values.filter((v) => v !== String(t.answer)))
        for (const lane of ['empty', 'short', 'exact', 'over'] as const) {
          const line = retryLine(t, v, lane);
          expect(holdsAnswer(t, line), line).toBe(false);
        }
    }
  });

  it('the found line states the result as math', () => {
    for (const { t } of ALL) {
      const line = foundLine(t);
      if (t.kind === 'compare' || t.kind === 'fewer') expect(line).toMatch(/[比樣]/);
      else expect(names(line, t.answer)).toBe(true);
      expect(line).not.toMatch(/好棒|答對|厲害/);
    }
  });

  it('a finding per rung, without the shell’s prefix', () => {
    for (let level = 0; level < 4; level++) {
      expect(findingLine(level).length).toBeGreaterThan(8);
      expect(findingLine(level)).not.toMatch(/^剛剛/);
    }
  });
});

describe('measure: lanes and saved tasks', () => {
  it('lane status compares where the shoes end with the thing', () => {
    expect(laneStatus(0, 6, 0)).toBe('empty');
    expect(laneStatus(4, 6, 2)).toBe('short');
    expect(laneStatus(6, 6, 3)).toBe('exact');
    expect(laneStatus(8, 6, 4)).toBe('over');
  });

  it('rejects a tampered or unknown task', () => {
    const t = measureTask(1, 42, 0) as Extract<MeasureTask, { kind: 'shoes' }>;
    expect(isMeasureTask({ ...t, answer: t.answer + 1 })).toBe(false);
    expect(isMeasureTask({ ...t, bar: { ...t.bar, length: 99 } })).toBe(false);
    expect(isMeasureTask({ ...t, kind: 'weigh' })).toBe(false);
    expect(isMeasureTask({ ...t, options: [1, 3, 5] })).toBe(false);
    const c = measureTask(0, 42, 1);
    expect(isMeasureTask({ ...c, answer: 'same' })).toBe(c.kind === 'compare' && c.answer === 'same');
    expect(isMeasureTask(null)).toBe(false);
    expect(isMeasureTask('ruler')).toBe(false);
  });
});
