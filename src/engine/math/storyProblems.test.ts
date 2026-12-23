import { describe, expect, it } from 'vitest';
import { toSpeechText } from './speechText';
import {
  STORY_CONTEXTS,
  STORY_KINDS,
  STORY_LEVELS,
  STORY_PIECE,
  STORY_SHEET_SIZES,
  answerOf,
  answerSentence,
  clampStoryLevel,
  contextsFor,
  equationText,
  equationWords,
  findingLine,
  fitsRung,
  foundLine,
  groupOf,
  inverseText,
  lookLine,
  makeStoryTask,
  noRegrouping,
  retryLine,
  shownNumbers,
  smallestPart,
  solvedText,
  storyHints,
  storyKindsOf,
  storyLines,
  storyOptions,
  storyPicture,
  storyQuestion,
  storyRangeOf,
  storySheet,
  storySkills,
  storyTask,
  storyText,
  storyUnit,
  type StoryKind,
  type StoryTask,
} from './storyProblems';

const LEVELS = STORY_LEVELS.map((_, i) => i);
/** the answer as a whole number in a line (not as part of a bigger number like 13 inside 130) */
const names = (line: string, n: number) => new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(line);
const numbersIn = (line: string) => (line.match(/\d+/g) ?? []).map(Number);

/** Every (p, q) a rung can give in a context of size `max`. */
function pairsFor(level: number, max: number): [number, number][] {
  const out: [number, number][] = [];
  const [lo, hi] = storyRangeOf(level);
  for (let big = lo; big <= Math.min(hi, max); big++) for (let p = 1; p < big; p++) if (fitsRung(level, p, big - p, max)) out.push([p, big - p]);
  return out;
}

/** Every context × kind × a spread of number pairs from every rung (rung 3 thinned out). */
function* everyProblem(): Generator<StoryTask> {
  for (const c of STORY_CONTEXTS) {
    // rungs 1 and 2 share their numbers; every kind is walked for every pair
    for (const level of [0, 1, 3]) {
      const pairs = pairsFor(level, c.max);
      const step = level === 3 ? 23 : 1;
      for (let i = 0; i < pairs.length; i += step) {
        const [p, q] = pairs[i];
        for (const kind of STORY_KINDS) yield makeStoryTask(kind, c.id, p, q, (i % 3) + 0.5);
      }
    }
  }
}

/** Walked once, checked by several tests. */
const PROBLEMS = [...everyProblem()];

/** Collects failures, so a walk over thousands of problems makes one assertion. */
function collector() {
  const bad: string[] = [];
  return { bad, check: (ok: boolean, what: string) => void (ok || bad.length >= 20 || bad.push(what)) };
}

/** Evaluate "a＋b＝c" / "a－b＝c" with the ? filled in. */
function holds(eq: string, answer: number): boolean {
  const m = eq.replace('?', String(answer)).match(/^(\d+)([＋－])(\d+)＝(\d+)$/);
  if (!m) return false;
  const [a, b, c] = [Number(m[1]), Number(m[3]), Number(m[4])];
  return m[2] === '＋' ? a + b === c : a - b === c;
}

describe('故事題 ladder', () => {
  it('has four rungs, clamps levels, and every kind is played somewhere', () => {
    expect(STORY_LEVELS).toHaveLength(4);
    expect(clampStoryLevel(-3)).toBe(0);
    expect(clampStoryLevel(99)).toBe(3);
    expect(clampStoryLevel(Number.NaN)).toBe(0);
    expect(storyKindsOf(0)).toEqual(['join-result', 'separate-result']);
    expect(storyKindsOf(1)).toEqual(['whole', 'part', 'compare-diff']);
    expect([...storyKindsOf(2)].sort()).toEqual(['compare-larger', 'compare-smaller', 'join-change', 'join-start', 'separate-change', 'separate-start']);
    expect(storyKindsOf(3)).toEqual(STORY_KINDS);
    expect(new Set(LEVELS.flatMap(storyKindsOf))).toEqual(new Set(STORY_KINDS));
  });

  it('has about twelve places, each with every structure', () => {
    expect(STORY_CONTEXTS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(STORY_CONTEXTS.map((c) => c.id)).size).toBe(STORY_CONTEXTS.length);
    expect(new Set(STORY_CONTEXTS.map((c) => c.title)).size).toBe(STORY_CONTEXTS.length);
    // rung 3 needs room for two-digit numbers; the smaller places stay on rungs 0–2
    expect(contextsFor(3).length).toBeGreaterThanOrEqual(10);
    expect(contextsFor(3).every((c) => c.max >= 40)).toBe(true);
    expect(contextsFor(0)).toEqual(STORY_CONTEXTS);
  });

  it('observes the skills of each structure', () => {
    for (const kind of STORY_KINDS) {
      const ids = storySkills(kind);
      expect(ids).toContain('F6');
      const g = groupOf(kind);
      if (g === 'join') expect(ids).toContain('D1');
      if (g === 'separate') expect(ids).toContain('D3');
      if (g === 'part-whole') expect(ids).toContain('D5');
      if (g === 'compare') expect(ids).toContain('D4');
      // the change / start / part unknowns are solved by undoing: 加減互相還原
      if (inverseText(makeStoryTask(kind, 'store', 8, 5))) expect(ids).toContain('D6');
    }
  });
});

describe('故事題 problems', () => {
  it('every place × structure: the arithmetic is right and the answer is the unknown, never 0 or negative', () => {
    const { bad, check } = collector();
    for (const t of PROBLEMS) {
      const eq = equationText(t);
      const where = `${t.context} ${t.kind} ${t.p}+${t.q}: ${eq}`;
      check(t.big === t.p + t.q && t.answer > 0 && t.answer === answerOf(t.kind, t.p, t.q), `${where} answer ${t.answer}`);
      check(/^(\d+|\?)[＋－](\d+|\?)＝(\d+|\?)$/.test(eq) && eq.split('?').length === 2, `${where} shape`);
      check(holds(eq, t.answer), `${where} does not hold for ${t.answer}`);
      check(solvedText(t) === eq.replace('?', String(t.answer)), `${where} solved ${solvedText(t)}`);
      // the 加減互相還原 twin is true and ends with the answer
      const inv = inverseText(t);
      if (inv) check(holds(inv, t.answer) && inv.endsWith(`＝${t.answer}`), `${where} twin ${inv}`);
    }
    expect(PROBLEMS.length).toBeGreaterThan(5000);
    expect(bad).toEqual([]);
  });

  it('the story tells exactly the two known numbers, each with the place’s measure word', () => {
    const { bad, check } = collector();
    const byOrder = (a: number, b: number) => a - b;
    for (const t of PROBLEMS) {
      const c = STORY_CONTEXTS.find((x) => x.id === t.context)!;
      const lines = storyLines(t);
      const q = storyQuestion(t);
      const where = `${t.context} ${t.kind}: ${lines.join('')}${q}`;
      check(lines.flatMap(numbersIn).sort(byOrder).join() === shownNumbers(t).sort(byOrder).join(), `${where} tells other numbers`);
      check(numbersIn(q).length === 0, `${where} number in the question`);
      for (const line of lines) {
        check(line.endsWith('。'), `${where} ends`);
        // every number is followed by a space and the measure word
        for (const m of line.matchAll(/\d+/g)) check(line.startsWith(` ${c.unit}`, m.index! + m[0].length), `${where} measure word after ${m[0]}`);
      }
      // one 幾, right before the measure word; the answer fills it in
      check(q.endsWith('？') && q.split('幾').length === 2 && q.includes(`幾${c.unit}`), `${where} question`);
      check(answerSentence(t).includes(` ${t.answer} ${c.unit}`), `${where} answer sentence ${answerSentence(t)}`);
      // the unknown start or change is told without a number (一些, 紅包裡的錢)
      if (/-(change|start)$/.test(t.kind) && groupOf(t.kind) !== 'compare') check(/一些|的錢/.test(lines.join('')), `${where} unknown`);
    }
    expect(bad).toEqual([]);
  });

  it('options are three neighbours, ascending, holding the answer, never negative', () => {
    for (let ans = 1; ans <= 99; ans++) {
      for (const shift of [0, 1, 2, 2.9]) {
        const o = storyOptions(ans, shift);
        expect(o).toHaveLength(3);
        expect(o).toContain(ans);
        expect([o[1] - o[0], o[2] - o[1]]).toEqual([1, 1]);
        expect(o[0]).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('stays in each rung’s numbers: within 10, within 20, then 21–99 without regrouping', () => {
    for (const level of LEVELS) {
      const kinds = new Set<StoryKind>();
      const places = new Set<string>();
      for (let seed = 1; seed <= 600; seed++) {
        const t = storyTask(level, seed);
        const [lo, hi] = storyRangeOf(level);
        const c = STORY_CONTEXTS.find((x) => x.id === t.context)!;
        expect(storyKindsOf(level)).toContain(t.kind);
        expect(t.big).toBeGreaterThanOrEqual(lo);
        expect(t.big).toBeLessThanOrEqual(Math.min(hi, c.max));
        expect(Math.min(t.p, t.q)).toBeGreaterThanOrEqual(smallestPart(level));
        if (level === 3) expect(noRegrouping(t.p, t.q), `${t.p}+${t.q}`).toBe(true);
        expect(t.options).toContain(t.answer);
        kinds.add(t.kind);
        places.add(t.context);
      }
      // consecutive seeds (one piece after another) reach every structure and place of the rung
      expect(kinds).toEqual(new Set(storyKindsOf(level)));
      expect(places).toEqual(new Set(contextsFor(level).map((c) => c.id)));
    }
  });

  it('is the same for the same seed and never repeats the problem (or the place) just played', () => {
    for (const level of LEVELS) {
      for (let seed = 1; seed < 200; seed++) {
        const t = storyTask(level, seed);
        expect(storyTask(level, seed)).toEqual(t);
        const next = storyTask(level, seed + 1, t);
        expect(next.context).not.toBe(t.context);
        expect(next.kind === t.kind && next.p === t.p && next.q === t.q && next.context === t.context).toBe(false);
      }
    }
  });

  it('writes the equations with full-width signs; in words for speech', () => {
    const t = makeStoryTask('join-change', 'store', 8, 5);
    expect(equationText(t)).toBe('8＋?＝13');
    expect(solvedText(t)).toBe('8＋5＝13');
    expect(inverseText(t)).toBe('13－8＝5');
    expect(equationWords('8＋?＝13')).toBe('8 加多少等於 13');
    expect(equationWords('?－5＝8')).toBe('多少減 5 等於 8');
    expect(equationWords('13－5＝?')).toBe('13 減 5 等於多少');
    expect(equationText(makeStoryTask('separate-start', 'bus', 8, 5))).toBe('?－5＝8');
    expect(equationText(makeStoryTask('compare-diff', 'bus', 8, 5))).toBe('13－8＝?');
  });

  it('reads 2 of anything as 兩 (2 本 → 兩本)', () => {
    for (const c of STORY_CONTEXTS) {
      const line = storyLines(makeStoryTask('join-result', c.id, 2, 3))[0];
      expect(toSpeechText(line), line).toContain(`兩${c.unit}`);
    }
  });
});

describe('故事題 words never give the answer away early', () => {
  it('the story, the question, the host line, the picture, hints 1–4 and the retry lines do not name the answer', () => {
    const { bad, check } = collector();
    const byOrder = (a: number, b: number) => a - b;
    for (const t of PROBLEMS) {
      const where = `${t.context} ${t.kind} ${t.p}+${t.q}`;
      const hints = storyHints(t);
      check(hints.length === 5, `${where} has ${hints.length} hints`);
      check(names(hints[4], t.answer) && hints[4].includes(solvedText(t)), `${where} hint 5: ${hints[4]}`);
      check(hints[3].includes(equationWords(equationText(t))), `${where} hint 4: ${hints[3]}`);
      // an answer equal to a number the story tells cannot be hidden by the words
      if (shownNumbers(t).includes(t.answer)) continue;
      for (const line of [...storyLines(t), storyQuestion(t), storyText(t), lookLine(t), ...hints.slice(0, 4)]) check(!names(line, t.answer), `${where}: ${line}`);
      for (const wrong of t.options.filter((k) => k !== t.answer)) check(!names(retryLine(t, wrong), t.answer), `${where}: ${retryLine(t, wrong)}`);
      const pic = storyPicture(t);
      const written = [...pic.top, ...pic.bottom].map((b) => b.value);
      check(written.filter((v) => v === null).length === 1 && !written.includes(t.answer), `${where} picture ${written}`);
      check(written.filter((v): v is number => v !== null).sort(byOrder).join() === shownNumbers(t).sort(byOrder).join(), `${where} picture numbers ${written}`);
    }
    expect(bad).toEqual([]);
  });

  it('text that is spoken has no ? and no ASCII signs (the speech manager reads ＋－＝ and digits)', () => {
    const { bad, check } = collector();
    for (const t of PROBLEMS) {
      for (const line of [...storyLines(t), storyQuestion(t), ...storyHints(t), retryLine(t, t.answer + 1), foundLine(t), findingLine(t), lookLine(t)]) {
        check(!/[?+\-=]/.test(line), line);
      }
    }
    expect(bad).toEqual([]);
  });

  it('the picture: the whole (or the larger) on top, its parts below', () => {
    for (const kind of STORY_KINDS) {
      const t = makeStoryTask(kind, 'pigeons', 8, 5);
      const { top, bottom } = storyPicture(t);
      expect(top.map((b) => b.size)).toEqual([13]);
      expect(bottom.map((b) => b.size)).toEqual([8, 5]);
      expect(bottom[1].gap === true).toBe(groupOf(kind) === 'compare');
      for (const b of [...top, ...bottom]) expect(b.label.length).toBeGreaterThan(0);
    }
  });

  it('after the answer: the found line says it in the story’s words with the equation; the finding is a math idea', () => {
    for (const kind of STORY_KINDS) {
      const t = makeStoryTask(kind, 'library', 8, 5);
      expect(foundLine(t)).toContain(solvedText(t));
      expect(foundLine(t)).toContain(answerSentence(t));
      // the shell shows 「剛剛你發現了：」 before it
      expect(findingLine(t)).not.toMatch(/^剛剛你發現了/);
      expect(findingLine(t)).toMatch(/。$/);
      expect(numbersIn(findingLine(t))).toEqual([]);
    }
    expect(STORY_PIECE).toBe(4);
  });
});

describe('故事題學習單 (the printed sheet)', () => {
  it('asking for a kind the seed would draw anyway changes nothing; a kind from another rung is ignored', () => {
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 100; seed++) {
        const t = storyTask(level, seed);
        expect(storyTask(level, seed, undefined, t.kind)).toEqual(t);
        const other = STORY_KINDS.find((k) => !storyKindsOf(level).includes(k));
        if (other) expect(storyTask(level, seed, undefined, other)).toEqual(t);
        // a wanted kind keeps the seed's place and numbers
        for (const kind of storyKindsOf(level)) {
          const w = storyTask(level, seed, undefined, kind);
          expect(w.kind).toBe(kind);
          expect([w.context, w.p, w.q]).toEqual([t.context, t.p, t.q]);
        }
      }
    }
  });

  it('gives the asked number of right problems in the rung’s numbers, each with its measure word', () => {
    const { bad, check } = collector();
    for (const level of LEVELS) {
      const [lo, hi] = storyRangeOf(level);
      for (const count of STORY_SHEET_SIZES) {
        for (let seed = 1; seed <= 300; seed++) {
          const sheet = storySheet(level, count, seed);
          const where = `rung ${level} ×${count} #${seed}`;
          check(sheet.length === count, `${where} has ${sheet.length}`);
          for (const t of sheet) {
            const c = STORY_CONTEXTS.find((x) => x.id === t.context)!;
            const unit = storyUnit(t);
            check(storyKindsOf(level).includes(t.kind), `${where} kind ${t.kind}`);
            check(t.big === t.p + t.q && t.answer > 0 && t.answer === answerOf(t.kind, t.p, t.q), `${where} answer ${t.answer}`);
            check(holds(equationText(t), t.answer) && solvedText(t) === equationText(t).replace('?', String(t.answer)), `${where} ${equationText(t)}`);
            check(fitsRung(level, t.p, t.q, c.max) && t.big >= lo && t.big <= hi, `${where} numbers ${t.p}+${t.q}`);
            if (level === 3) check(noRegrouping(t.p, t.q), `${where} regroups ${t.p}+${t.q}`);
            check(unit === c.unit && storyQuestion(t).includes(`幾${unit}`), `${where} unit ${unit}: ${storyQuestion(t)}`);
            check(answerSentence(t).includes(` ${t.answer} ${unit}`), `${where} ${answerSentence(t)}`);
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('mixes the rung’s kinds in turn and never puts the same place twice (so never side by side)', () => {
    const { bad, check } = collector();
    for (const level of LEVELS) {
      const kinds = storyKindsOf(level);
      for (const count of STORY_SHEET_SIZES) {
        for (let seed = 1; seed <= 300; seed++) {
          const sheet = storySheet(level, count, seed);
          const where = `rung ${level} ×${count} #${seed}`;
          const places = sheet.map((t) => t.context);
          check(new Set(places).size === count, `${where} places ${places}`);
          check(places.every((p, i) => i === 0 || p !== places[i - 1]), `${where} neighbours ${places}`);
          // as many kinds as fit; no kind more than once more than another
          const tally = new Map<string, number>();
          for (const t of sheet) tally.set(t.kind, (tally.get(t.kind) ?? 0) + 1);
          check(tally.size === Math.min(count, kinds.length), `${where} kinds ${[...tally.keys()]}`);
          check(Math.max(...tally.values()) - Math.min(...tally.values()) <= 1, `${where} uneven ${[...tally.entries()]}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('is the same for the same seed, and the next seed (換一批) gives another sheet', () => {
    for (const level of LEVELS) {
      for (const count of STORY_SHEET_SIZES) {
        const seen = new Set<string>();
        for (let seed = 1; seed <= 200; seed++) {
          const sheet = storySheet(level, count, seed);
          expect(storySheet(level, count, seed)).toEqual(sheet);
          const key = JSON.stringify(sheet);
          expect(key).not.toBe(JSON.stringify(storySheet(level, count, seed + 1)));
          seen.add(key);
        }
        expect(seen.size).toBe(200);
      }
    }
    // the rung and the count are clamped and rounded
    expect(storySheet(9, 4.2, 7)).toEqual(storySheet(3, 4, 7));
    expect(storySheet(0, 0, 7)).toHaveLength(1);
  });
});
