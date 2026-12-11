import { describe, expect, it } from 'vitest';
import {
  LADDER,
  STRATEGIES,
  answerOf,
  findingFor,
  fits,
  hintsFor,
  ideaSteps,
  optionsFor,
  pickHowThinkLevel,
  pieceFinding,
  problemAt,
  questionText,
  skillsFor,
  strategiesFor,
  type HowThinkProblem,
  type StrategyId,
} from './howThink';

const all = LADDER.flat();
const add = (a: number, b: number): HowThinkProblem => ({ a, b, op: '+' });
const sub = (a: number, b: number): HowThinkProblem => ({ a, b, op: '-' });

describe('ladder', () => {
  it('L0: sums 11–14 that cross ten', () => {
    for (const p of LADDER[0]) {
      expect(p.op).toBe('+');
      expect(answerOf(p)).toBeGreaterThanOrEqual(11);
      expect(answerOf(p)).toBeLessThanOrEqual(14);
      expect(p.a).toBeLessThan(10);
      expect(p.b).toBeLessThan(10);
    }
  });
  it('L1: sums 11–18 and includes near doubles', () => {
    for (const p of LADDER[1]) {
      expect(p.op).toBe('+');
      expect(answerOf(p)).toBeGreaterThanOrEqual(11);
      expect(answerOf(p)).toBeLessThanOrEqual(18);
    }
    expect(LADDER[1].some((p) => p.a - p.b === 1)).toBe(true);
  });
  it('L2: teen minus one digit, crossing ten', () => {
    for (const p of LADDER[2]) {
      expect(p.op).toBe('-');
      expect(p.a).toBeGreaterThan(10);
      expect(p.b).toBeGreaterThan(p.a - 10);
      expect(answerOf(p)).toBeLessThan(10);
    }
  });
  it('problemAt wraps and clamps the rung', () => {
    expect(problemAt(0, LADDER[0].length)).toEqual(LADDER[0][0]);
    expect(problemAt(9, 0)).toEqual(LADDER[2][0]);
    expect(problemAt(-3, 1)).toEqual(LADDER[0][1]);
  });
  it('question text uses full-width signs and hides the answer', () => {
    expect(questionText(add(8, 7))).toBe('8＋7＝？');
    expect(questionText(sub(13, 5))).toBe('13－5＝？');
  });
});

describe('only strategies that fit the numbers', () => {
  it('8＋7: make ten, double plus one, count on', () => {
    expect(strategiesFor(add(8, 7))).toEqual(['make-ten', 'double-plus-one', 'count-on']);
  });
  it('9＋3: no doubles', () => {
    expect(strategiesFor(add(9, 3))).toEqual(['make-ten', 'count-on']);
    expect(fits('double-plus-one', add(9, 3))).toBe(false);
  });
  it('13－5: all three subtraction ideas', () => {
    expect(strategiesFor(sub(13, 5))).toEqual(['take-from-ten', 'think-add', 'count-back']);
  });
  it('12－9: counting back 9 steps is not offered', () => {
    expect(strategiesFor(sub(12, 9))).toEqual(['take-from-ten', 'think-add']);
  });
  it('11－3: think-addition is not offered for a small take-away', () => {
    expect(strategiesFor(sub(11, 3))).toEqual(['take-from-ten', 'count-back']);
  });
  it('every problem offers at least two ideas', () => {
    for (const p of all) expect(strategiesFor(p).length, questionText(p)).toBeGreaterThanOrEqual(2);
  });
});

describe('answer options', () => {
  it('four consecutive numbers, small → large, containing the answer', () => {
    for (const p of all) {
      const o = optionsFor(p);
      expect(o).toHaveLength(4);
      expect(o).toContain(answerOf(p));
      for (let i = 1; i < o.length; i++) expect(o[i]).toBe(o[i - 1] + 1);
      expect(o[0]).toBeGreaterThanOrEqual(0);
    }
  });
  it('the answer is not always in the same place', () => {
    const places = new Set(all.map((p) => optionsFor(p).indexOf(answerOf(p))));
    expect(places.size).toBeGreaterThan(2);
  });
  it('is deterministic', () => {
    expect(optionsFor(add(8, 7))).toEqual(optionsFor(add(8, 7)));
  });
});

describe('ideas never reveal the answer', () => {
  for (const p of all) {
    for (const s of strategiesFor(p)) {
      it(`${questionText(p)} ${s}`, () => {
        const steps = ideaSteps(s, p);
        expect(steps).toHaveLength(3);
        const ans = String(answerOf(p));
        for (const st of steps) {
          // the answer may appear only as part of a bigger number (e.g. 15 in "15" is fine
          // only when the answer is not 15): check whole-number tokens
          const tokens = `${st.text} ${st.eq ?? ''}`.match(/\d+/g) ?? [];
          if (p.op === '+') expect(tokens, st.text).not.toContain(ans);
        }
        expect(steps[2].text).toMatch(/呢？$/);
      });
    }
  }
  it('subtraction ideas do not state the difference either', () => {
    // 13－5: 8 must not appear; 5 and 3 do
    for (const s of strategiesFor(sub(13, 5))) {
      const text = ideaSteps(s, sub(13, 5))
        .map((st) => `${st.text} ${st.eq ?? ''}`)
        .join(' ');
      expect(text.match(/\d+/g)).not.toContain('8');
    }
  });
});

describe('the math inside the ideas is right', () => {
  it('make ten: 8＋7 splits 7 into 2 and 5', () => {
    const [s1, s2, s3] = ideaSteps('make-ten', add(8, 7));
    expect(s1.text).toBe('8再2個，就湊成10。');
    expect(s2.eq).toBe('8＋2＝10');
    expect(s3.eq).toBe('10＋5＝？');
  });
  it('double plus one: 8＋7 → 7＋7＝14', () => {
    expect(ideaSteps('double-plus-one', add(8, 7))[1].eq).toBe('7＋7＝14');
  });
  it('count on shows a few hops, never the landing stone', () => {
    const steps = ideaSteps('count-on', add(8, 7));
    expect(steps[1].text).toBe('9、10、11，已經跳了3步。');
    expect(steps[2].text).toBe('再跳4步，會停在哪一格呢？');
    expect(ideaSteps('count-on', add(9, 2))[1].text).toBe('10，已經跳了1步。');
  });
  it('subtraction ideas', () => {
    expect(ideaSteps('take-from-ten', sub(13, 5)).map((s) => s.eq)).toEqual([undefined, '10－5＝5', '5＋3＝？']);
    expect(ideaSteps('think-add', sub(13, 5)).map((s) => s.eq)).toEqual(['5＋？＝13', '5＋5＝10', '5＋3＝？']);
    expect(ideaSteps('count-back', sub(12, 4))[1].text).toBe('11、10、9，已經往回跳了3步。');
  });
});

describe('findings praise the strategy', () => {
  it('make ten', () => expect(findingFor('make-ten', add(8, 7))).toBe('你用湊十的方法：8和2湊成10，再加5。'));
  it('double plus one', () => expect(findingFor('double-plus-one', add(8, 7))).toBe('你用雙倍再加一的方法：7＋7＝14，再加1。'));
  it('own way', () => expect(findingFor('own', add(8, 7))).toContain('自己的方法'));
  it('no praise of the child as a person', () => {
    for (const p of all) for (const s of [...strategiesFor(p), 'own' as const]) expect(findingFor(s, p)).not.toMatch(/聰明|厲害|天才/);
  });
  it('piece finding names the ways used, once each', () => {
    expect(pieceFinding(['make-ten', 'make-ten', 'count-on'])).toBe('同一題可以有很多種想法，你用了「湊十」和「往上數」。');
    expect(pieceFinding(['own'])).toContain('自己的想法');
  });
});

describe('hints', () => {
  it('five levels for every way, the last one complete', () => {
    for (const p of all) {
      for (const w of [...strategiesFor(p), 'own' as const]) {
        const h = hintsFor(w, p);
        expect(h).toHaveLength(5);
        expect(h[4]).toContain(`＝${answerOf(p)}`);
        // levels 1–3 do not give the answer away
        for (const t of h.slice(0, 3)) expect(t.match(/\d+/g) ?? []).not.toContain(String(answerOf(p)));
        expect(h.join('')).not.toMatch(/答錯|錯了/);
      }
    }
  });
});

describe('levels and skills', () => {
  const statuses = (m: Record<string, string>) => (id: string) => m[id] ?? 'unexplored';
  it('starts at L0, moves on only with independent records', () => {
    expect(pickHowThinkLevel(statuses({}))).toBe(0);
    expect(pickHowThinkLevel(statuses({ C6: 'supported' }))).toBe(0);
    expect(pickHowThinkLevel(statuses({ C6: 'independent' }))).toBe(1);
    expect(pickHowThinkLevel(statuses({ C6: 'independent', D6: 'supported' }))).toBe(2);
  });
  it('addition observes C6, subtraction D6', () => {
    expect(skillsFor(add(8, 7))).toEqual(['C6']);
    expect(skillsFor(sub(13, 5))).toEqual(['D6']);
  });
  it('every strategy has a friend and a name', () => {
    for (const s of Object.keys(STRATEGIES) as StrategyId[]) {
      expect(STRATEGIES[s].name.length).toBeGreaterThan(0);
      expect(['bear', 'leopardCat', 'frog']).toContain(STRATEGIES[s].friend);
    }
  });
});
