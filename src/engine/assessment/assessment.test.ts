import { describe, expect, it } from 'vitest';
import { addObservation, skillStatus, EMPTY_OBSERVATION } from './skillStatus';
import { MAX_TASKS, START_LEVEL, nextLevel, pickQuestion, recommend, type ExploreAnswer } from './explore';
import { EXPLORE_BANK, DEMO_QUESTION } from '../../curriculum/questions/explore';
import { SKILL_BY_ID } from '../../curriculum/skills/skills';

const obs = (independent = 0, supported = 0, incorrect = 0, skipped = 0) => ({ ...EMPTY_OBSERVATION, independent, supported, incorrect, skipped });

describe('skill status is conservative', () => {
  it('no record or only skips = not explored (not enough data)', () => {
    expect(skillStatus(undefined)).toBe('unexplored');
    expect(skillStatus(obs(0, 0, 0, 3))).toBe('unexplored');
  });
  it('one correct answer is only "初步理解", not mastery', () => expect(skillStatus(obs(1))).toBe('emerging'));
  it('one wrong answer after a success does not erase it', () => expect(skillStatus(obs(1, 0, 1))).toBe('emerging'));
  it('several independent successes', () => expect(skillStatus(obs(2))).toBe('independent'));
  it('success after a math hint', () => expect(skillStatus(obs(0, 1))).toBe('supported'));
  it('more mismatches than successes → needs more practice', () => expect(skillStatus(obs(0, 1, 2))).toBe('practice'));
  it('addObservation counts', () => {
    const o = addObservation(addObservation(undefined, 'independent'), 'skipped');
    expect(o).toMatchObject({ independent: 1, skipped: 1 });
  });
});

describe('adaptive exploration', () => {
  it('moves up after success, down after a mismatch or skip, within bounds', () => {
    expect(nextLevel(START_LEVEL, 'independent')).toBe(3);
    expect(nextLevel(START_LEVEL, 'supported')).toBe(3);
    expect(nextLevel(START_LEVEL, 'incorrect')).toBe(1);
    expect(nextLevel(START_LEVEL, 'skipped')).toBe(1);
    expect(nextLevel(1, 'incorrect')).toBe(1);
    expect(nextLevel(6, 'independent')).toBe(6);
  });
  it('picks unused questions, falling back to nearby levels', () => {
    const level1 = EXPLORE_BANK.filter((q) => q.level === 1).map((q) => q.id);
    const q = pickQuestion(EXPLORE_BANK, 1, level1);
    expect(q?.level).toBe(2);
  });
  it('a full run never repeats a question and stops at five', () => {
    let level = START_LEVEL;
    const used: string[] = [];
    for (let i = 0; i < MAX_TASKS; i++) {
      const q = pickQuestion(EXPLORE_BANK, level, used)!;
      expect(used).not.toContain(q.id);
      used.push(q.id);
      level = nextLevel(level, i % 2 ? 'incorrect' : 'independent');
    }
    expect(used).toHaveLength(5);
  });
  it('bank: every question answerable, skills exist, options never shuffled', () => {
    for (const q of EXPLORE_BANK) {
      expect(q.options.map((o) => o.value)).toContain(q.answer);
      q.skillIds.forEach((s) => expect(SKILL_BY_ID[s], s).toBeTruthy());
      const numeric = q.options.filter((o) => o.numeric).map((o) => Number(o.value));
      expect(numeric).toEqual([...numeric].sort((a, b) => a - b));
      if (q.visual.kind === 'compare') expect(q.options.map((o) => o.value)).toEqual(['left', 'same', 'right']);
      // the spoken prompt must not contain the answer
      expect((q.speech ?? q.prompt).includes(q.answer) && q.options.length > 1 && q.answer.length > 1).toBe(false);
    }
    expect(DEMO_QUESTION.skillIds).toEqual([]);
  });
});

describe('recommendation', () => {
  const a = (level: number, result: ExploreAnswer['result']): ExploreAnswer => ({ questionId: `q${level}${result}`, level, skillIds: [], result });
  it('all skipped → start at the beginning, flagged as not enough data', () => {
    const r = recommend([a(2, 'skipped'), a(1, 'skipped')]);
    expect(r.targetLevel).toBe(1);
    expect(r.enoughData).toBe(false);
  });
  it('success up to 4, mismatch at 5 → start at 5 (place value)', () => {
    const r = recommend([a(2, 'independent'), a(3, 'independent'), a(4, 'independent'), a(5, 'incorrect'), a(4, 'independent')]);
    expect(r.targetLevel).toBe(5);
    expect(r.lessonIds[0]).toBe('base-ten');
  });
  it('success everywhere → beyond the explored range', () => {
    const r = recommend([a(2, 'independent'), a(3, 'independent'), a(4, 'supported'), a(5, 'independent'), a(6, 'independent')]);
    expect(r.targetLevel).toBe(7);
  });
  it('a single early mismatch → start there', () => {
    const r = recommend([a(2, 'incorrect'), a(1, 'independent'), a(2, 'independent')]);
    expect(r.targetLevel).toBe(2);
  });
  it('note never mentions scores', () => {
    expect(recommend([a(2, 'independent')]).note).not.toMatch(/分數|成績很|等級/);
  });
});
