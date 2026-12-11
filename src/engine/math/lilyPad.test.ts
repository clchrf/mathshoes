import { describe, expect, it } from 'vitest';
import {
  binOf,
  buildPiece,
  closeness,
  describePosition,
  gapSteps,
  lilySkills,
  lineFor,
  nudge,
  pickLilyLevel,
  pickTargets,
  placeHints,
  placeObservation,
  readHints,
  readOptions,
  startFor,
  TARGET_POOLS,
} from './lilyPad';
import type { SkillStatus } from '../assessment/skillStatus';

/** a small deterministic random source (mulberry32) */
function rngFrom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('lines', () => {
  it('0–10, 0–20, 0–100; tens buttons only on 0–100', () => {
    expect(lineFor(0)).toEqual({ max: 10, jumps: [1] });
    expect(lineFor(1)).toEqual({ max: 20, jumps: [1] });
    expect(lineFor(2)).toEqual({ max: 100, jumps: [10, 1] });
  });
  it('targets never sit on a labelled end', () => {
    TARGET_POOLS.forEach((pool, lv) => {
      for (const n of pool) {
        expect(n).toBeGreaterThan(0);
        expect(n).toBeLessThan(lineFor(lv).max);
      }
    });
  });
});

describe('pickTargets', () => {
  it('spread: a piece of five uses every fifth of the line once', () => {
    for (let seed = 1; seed < 40; seed++) {
      for (const lv of [0, 1, 2]) {
        const t = pickTargets(lv, 5, rngFrom(seed));
        const bins = new Set(t.map((n) => binOf(n, lineFor(lv).max)));
        expect(bins.size, `${lv} ${t}`).toBe(5);
      }
    }
  });
  it('never repeats back-to-back, also across pieces', () => {
    for (let seed = 1; seed < 60; seed++) {
      const rng = rngFrom(seed);
      let last: number | null = null;
      for (let piece = 0; piece < 4; piece++) {
        const t = pickTargets(0, 5, rng, last);
        expect(t[0]).not.toBe(last);
        if (last !== null) expect(binOf(t[0], 10)).not.toBe(binOf(last, 10));
        for (let i = 1; i < t.length; i++) expect(t[i]).not.toBe(t[i - 1]);
        last = t[t.length - 1];
      }
    }
  });
});

describe('marker', () => {
  it('starts inside the line, away from the target', () => {
    for (let seed = 1; seed < 30; seed++) {
      for (const [n, max] of [
        [1, 10],
        [5, 10],
        [9, 10],
        [13, 20],
        [64, 100],
      ]) {
        const s = startFor(n, max, rngFrom(seed));
        expect(s).toBeGreaterThan(0);
        expect(s).toBeLessThan(max);
        expect(Math.abs(s - n)).toBeGreaterThanOrEqual(Math.ceil(max * 0.3));
      }
    }
  });
  it('nudge stays on the line', () => {
    expect(nudge(0, -1, 10)).toBe(0);
    expect(nudge(10, 1, 10)).toBe(10);
    expect(nudge(95, 10, 100)).toBe(100);
    expect(nudge(4, 1, 10)).toBe(5);
  });
});

describe('error and closeness', () => {
  it('gap in steps', () => {
    expect(gapSteps(5, 7)).toBe(2);
    expect(gapSteps(9, 7)).toBe(2);
  });
  it('bands are shares of the whole line', () => {
    expect(closeness(7, 7, 10)).toBe('close');
    expect(closeness(6, 7, 10)).toBe('close');
    expect(closeness(5, 7, 10)).toBe('near');
    expect(closeness(4, 7, 10)).toBe('far');
    expect(closeness(15, 13, 20)).toBe('close');
    expect(closeness(18, 13, 20)).toBe('near');
    expect(closeness(19, 13, 20)).toBe('far');
    expect(closeness(74, 64, 100)).toBe('close');
    expect(closeness(89, 64, 100)).toBe('near');
    expect(closeness(90, 64, 100)).toBe('far');
  });
  it('records honestly: close = done, far = incorrect, in between = nothing', () => {
    expect(placeObservation('close', false)).toBe('independent');
    expect(placeObservation('close', true)).toBe('supported');
    expect(placeObservation('near', false)).toBeNull();
    expect(placeObservation('near', true)).toBeNull();
    expect(placeObservation('far', false)).toBe('incorrect');
  });
  it('skills by task and level', () => {
    expect(lilySkills('place', 0)).toEqual(['B5']);
    expect(lilySkills('place', 2)).toEqual(['B5', 'E6']);
    expect(lilySkills('read', 1)).toEqual(['B5', 'B6']);
    expect(lilySkills('read', 2)).toEqual(['B5', 'B6', 'E6']);
  });
});

describe('reverse task options', () => {
  it('three distinct numbers small → large, the answer included, spread apart', () => {
    for (let seed = 1; seed < 50; seed++) {
      for (const lv of [1, 2]) {
        const max = lineFor(lv).max;
        for (const n of TARGET_POOLS[lv]) {
          const o = readOptions(n, lv, rngFrom(seed + n));
          expect(o).toHaveLength(3);
          expect(new Set(o).size).toBe(3);
          expect(o).toContain(n);
          expect(o).toEqual([...o].sort((a, b) => a - b));
          for (const x of o) if (x !== n) expect(Math.abs(x - n)).toBeGreaterThanOrEqual(Math.round(max * 0.2));
        }
      }
    }
  });
  it('the answer is not always in the middle', () => {
    const places = new Set<number>();
    for (let seed = 1; seed < 40; seed++) places.add(readOptions(10, 1, rngFrom(seed)).indexOf(10));
    expect(places).toEqual(new Set([0, 1, 2]));
  });
});

describe('describePosition', () => {
  it('names the two nearest landmarks and which one is closer (always true)', () => {
    expect(describePosition(7, 10)).toBe('7 在 5 和 10 的中間，比較靠近 5。');
    expect(describePosition(8, 10)).toBe('8 在 5 和 10 的中間，比較靠近 10。');
    expect(describePosition(5, 10)).toBe('5 在 0 和 10 的正中間。');
    expect(describePosition(15, 20)).toBe('15 在 10 和 20 的正中間。');
    expect(describePosition(3, 20)).toBe('3 在 0 和 10 的中間，比較靠近 0。');
    expect(describePosition(64, 100)).toBe('64 在 50 和 100 的中間，比較靠近 50。');
  });
});

describe('hints', () => {
  it('five levels each, never "wrong"', () => {
    for (const h of [placeHints(7, 10), readHints(13, 20), placeHints(5, 10), readHints(50, 100)]) {
      expect(h).toHaveLength(5);
      for (const line of h) expect(line).not.toMatch(/錯/);
    }
    expect(placeHints(7, 10)[2]).toBe('看，正中間是 5。');
    expect(placeHints(7, 10)[3]).toContain('右邊');
    expect(placeHints(3, 10)[3]).toContain('左邊');
  });
});

describe('buildPiece', () => {
  it('L0: five placements; L1+: two of five are 「這是幾？」', () => {
    const a = buildPiece(0, rngFrom(3));
    expect(a.map((t) => t.kind)).toEqual(['place', 'place', 'place', 'place', 'place']);
    const b = buildPiece(1, rngFrom(3));
    expect(b.map((t) => t.kind)).toEqual(['place', 'place', 'read', 'place', 'read']);
    for (const t of b) if (t.kind === 'read') expect(t.options).toContain(t.n);
  });
});

describe('pickLilyLevel', () => {
  const by =
    (m: Record<string, SkillStatus>) =>
    (id: string): SkillStatus =>
      m[id] ?? 'unexplored';
  it('0–10 first; 0–20 after independent placing; 0–100 also needs two-digit numbers', () => {
    expect(pickLilyLevel(by({}))).toBe(0);
    expect(pickLilyLevel(by({ B5: 'emerging' }))).toBe(0);
    expect(pickLilyLevel(by({ B5: 'independent' }))).toBe(1);
    expect(pickLilyLevel(by({ B5: 'independent', E4: 'independent' }))).toBe(2);
    expect(pickLilyLevel(by({ E4: 'independent' }))).toBe(0);
  });
});
