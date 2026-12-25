import { describe, expect, it } from 'vitest';
import {
  GARDEN_PIECE,
  PLANT_NAME,
  answerAt,
  beats,
  chunkMatches,
  chunks,
  fitsAt,
  gardenAskAt,
  gardenBreakLine,
  gardenFinding,
  gardenFoundLine,
  gardenHints,
  gardenTask,
  patternKey,
  readInParts,
  repeatUnit,
  repeatsWith,
  shortestUnit,
  shownRow,
  unitBreakLine,
  unitOf,
  type GardenTask,
} from './gardenPatterns';

const R = 'round' as const;
const T = 'tulip' as const;
const L = 'leaf' as const;

describe('patterns', () => {
  it('units follow their structure', () => {
    expect(unitOf('AB', [R, T])).toEqual([R, T]);
    expect(unitOf('AAB', [T, L])).toEqual([T, T, L]);
    expect(unitOf('ABB', [R, L])).toEqual([R, L, L]);
    expect(unitOf('ABC', [L, T, R])).toEqual([L, T, R]);
    expect(() => unitOf('AB', [R, R])).toThrow();
  });
  it('repeat, check and find the shortest repeating part', () => {
    const row = repeatUnit([R, R, T], 8);
    expect(row).toEqual([R, R, T, R, R, T, R, R]);
    expect(repeatsWith(row, 3)).toBe(true);
    expect(repeatsWith(row, 2)).toBe(false);
    expect(shortestUnit(row)).toBe(3);
    expect(shortestUnit(repeatUnit([R, T], 6))).toBe(2);
  });
  it('chunks and which chunks match the first', () => {
    const row = repeatUnit([R, R, T], 9);
    expect(chunks(row, 4)).toHaveLength(3);
    expect(chunkMatches(row, 3)).toEqual([true, true, true]);
    expect(chunkMatches(row, 2)).toEqual([true, false, false, true, false]);
  });
});

describe('gardenTask', () => {
  it('each rung asks the right things', () => {
    expect([0, 1, 2, 3].map((i) => gardenAskAt(0, i))).toEqual(['next', 'next', 'next', 'more3']);
    expect([0, 1, 2, 3].map((i) => gardenAskAt(1, i))).toEqual(['next', 'next', 'next', 'more3']);
    expect([0, 1, 2, 3].map((i) => gardenAskAt(2, i))).toEqual(['missing', 'unit', 'missing', 'unit']);
    expect(GARDEN_PIECE).toBe(4);
  });
  it('rows really repeat, fit on the stage and have their blanks in the right places', () => {
    for (let level = 0; level <= 2; level++)
      for (let index = 0; index < GARDEN_PIECE; index++)
        for (let seed = 1; seed < 120; seed++) {
          const t = gardenTask(level, index, seed);
          const u = t.unit.length;
          expect(level === 0 ? u : 3).toBe(u === 2 ? 2 : 3);
          expect(repeatsWith(t.row, u)).toBe(true);
          expect(shortestUnit(t.row)).toBe(u);
          expect(t.row.length).toBeLessThanOrEqual(9);
          expect(new Set(t.unit).size).toBe(new Set(Array.from(t.structure)).size);
          if (t.ask === 'next') {
            expect(t.blanks).toEqual([t.row.length - 1]);
            expect(t.blanks[0]).toBeGreaterThanOrEqual(2 * u);
          }
          if (t.ask === 'more3') expect(t.blanks).toEqual([t.row.length - 3, t.row.length - 2, t.row.length - 1]);
          if (t.ask === 'missing') {
            expect(t.blanks[0]).toBeGreaterThanOrEqual(u);
            expect(t.blanks[0]).toBeLessThan(t.row.length - 1);
          }
          if (t.ask === 'unit') {
            expect(t.unitOptions).toContain(u);
            expect([...t.unitOptions].sort((a, b) => a - b)).toEqual(t.unitOptions);
            // no option is another whole number of repeats (that would also "repeat")
            expect(t.unitOptions.filter((len) => len !== u && repeatsWith(t.row, len))).toEqual([]);
          }
        }
  });
  it('the answer to "next" is not always the first plant of the unit', () => {
    const positions = new Set<number>();
    for (let seed = 1; seed < 60; seed++) {
      const t = gardenTask(1, 0, seed);
      positions.add(t.blanks[0] % t.unit.length);
    }
    expect(positions.size).toBe(3);
  });
  it('never the same pattern (or structure on rungs 1–2) twice in a row', () => {
    for (let seed = 1; seed < 200; seed++) {
      const a = gardenTask(0, 0, seed);
      expect(patternKey(gardenTask(0, 1, seed + 1, a))).not.toBe(patternKey(a));
      const b = gardenTask(1, 0, seed);
      expect(gardenTask(1, 1, seed + 1, b).structure).not.toBe(b.structure);
    }
  });
  it('is deterministic', () => {
    expect(gardenTask(2, 1, 7)).toEqual(gardenTask(2, 1, 7));
  });
});

describe('checks and the stage row', () => {
  const t: GardenTask = { ask: 'more3', structure: 'AB', unit: [R, T], row: repeatUnit([R, T], 7), blanks: [4, 5, 6], unitOptions: [] };
  it('fitsAt / answerAt', () => {
    expect(answerAt(t, 0)).toBe(R);
    expect(answerAt(t, 1)).toBe(T);
    expect(fitsAt(t, 5, T)).toBe(true);
    expect(fitsAt(t, 5, R)).toBe(false);
  });
  it('shownRow leaves the open blanks empty', () => {
    expect(shownRow(t, 0)).toEqual([R, T, R, T, null, null, null]);
    expect(shownRow(t, 2)).toEqual([R, T, R, T, R, T, null]);
    const m: GardenTask = { ask: 'missing', structure: 'AAB', unit: [R, R, T], row: repeatUnit([R, R, T], 9), blanks: [4], unitOptions: [] };
    expect(shownRow(m, 0)[4]).toBeNull();
    expect(shownRow(m, 0)).toHaveLength(9);
  });
});

describe('words', () => {
  const next: GardenTask = { ask: 'next', structure: 'AB', unit: [R, T], row: repeatUnit([R, T], 7), blanks: [6], unitOptions: [] };
  it('reads a row in rhythm, and the break when a plant does not fit', () => {
    expect(beats([R, T, null])).toBe('圓圓、尖尖、？');
    expect(readInParts([R, T, R, T, R], 2)).toBe('圓圓、尖尖，圓圓、尖尖，圓圓');
    expect(gardenFoundLine(next)).toBe('圓圓、尖尖，圓圓、尖尖，圓圓、尖尖，圓圓！');
    expect(gardenBreakLine(next, 0, T)).toBe('圓圓、尖尖、圓圓、尖尖、圓圓、尖尖、尖尖？');
    const u: GardenTask = { ask: 'unit', structure: 'AAB', unit: [R, R, T], row: repeatUnit([R, R, T], 9), blanks: [], unitOptions: [2, 3, 4] };
    expect(unitBreakLine(u, 2)).toBe('圓圓、圓圓，尖尖、圓圓，圓圓、尖尖，圓圓、圓圓，尖尖？');
  });
  it('the finding turns the pattern into body moves', () => {
    expect(gardenFinding(next)).toBe('圓圓、尖尖，圓圓、尖尖，一直重複。回家試試看：拍手、跺腳，拍手、跺腳！');
    const abb: GardenTask = { ...next, structure: 'ABB', unit: [L, T, T] };
    expect(gardenFinding(abb)).toBe('綠葉、尖尖、尖尖，綠葉、尖尖、尖尖，一直重複。回家試試看：拍手、跺腳、跺腳，拍手、跺腳、跺腳！');
  });
  it('hints 1–4 never name the plant for the blank; hint 5 does', () => {
    for (let level = 0; level <= 2; level++)
      for (let index = 0; index < GARDEN_PIECE; index++)
        for (let seed = 1; seed < 40; seed++) {
          const t = gardenTask(level, index, seed);
          for (let step = 0; step < Math.max(1, t.blanks.length); step++) {
            const h = gardenHints(t, step);
            expect(h).toHaveLength(5);
            if (t.ask === 'unit') {
              const unitBeats = beats(t.unit);
              h.slice(0, 4).forEach((line) => expect(line.includes(`「${unitBeats}」`)).toBe(false));
              continue;
            }
            const name = PLANT_NAME[answerAt(t, step)];
            h.slice(0, 4).forEach((line) => expect(line.includes(name), line).toBe(false));
            expect(h[4]).toContain(name);
          }
        }
  });
});
