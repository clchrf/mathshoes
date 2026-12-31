import { describe, expect, it } from 'vitest';
import { sanitizeProgress } from './sanitizeProgress';
import { PRACTICE_DAYS_KEPT, addPracticeDay } from './practiceDays';
import { readTimer, INITIAL_TIMER } from '../wellbeing/playTimer';

const EMPTY = { version: 1, skills: {}, lessons: {}, assessment: null, recent: [], games: {}, activityLog: {} };

describe('saved learning records in any shape never break the site', () => {
  it('anything that is not a v1 record becomes an empty record', () => {
    for (const raw of [null, undefined, 3, 'x', [], { version: 2 }, { skills: {} }]) expect(sanitizeProgress(raw)).toEqual(EMPTY);
  });

  it('keeps the parts that fit and drops the ones that do not', () => {
    const p = sanitizeProgress({
      version: 1,
      skills: { A1: { independent: 2, supported: 'x', incorrect: -3, skipped: 1.7, indDays: ['2026-12-01', 4] }, B1: 'broken' },
      lessons: { 'make-ten': { stepIndex: 2, completed: 'yes', doneSteps: ['a', 1], widgetState: { s1: { n: 3 }, s2: 5 }, hintLevels: { s1: 9 } }, bad: [] },
      assessment: { status: 'nope', answers: [] },
      recent: [
        { kind: 'lesson', id: 'a', title: 'A', path: '/learn/a', at: 1 },
        { kind: 'lesson', id: 'b', title: 'B', path: 'https://example.com', at: 1 },
        { kind: 'lesson', id: 'c', title: 'C', path: '//example.com', at: 1 },
        { kind: 'weird', id: 'd', title: 'D', path: '/x', at: 1 },
      ],
      games: { g: { state: { a: 1 }, updatedAt: 3 }, h: 7 },
      activityLog: { x: { pieces: 2, lastAt: 5 }, y: null },
    });
    expect(p.skills).toEqual({ A1: { independent: 2, supported: 0, incorrect: 0, skipped: 1, indDays: ['2026-12-01'] } });
    expect(p.lessons['make-ten']).toEqual({ stepIndex: 2, completed: false, doneSteps: ['a'], widgetState: { s1: { n: 3 } }, hintLevels: { s1: 5 }, updatedAt: 0 });
    expect(p.lessons.bad).toBeUndefined();
    expect(p.assessment).toBeNull();
    // a stored link can only point inside the site
    expect(p.recent.map((r) => r.id)).toEqual(['a']);
    expect(p.games).toEqual({ g: { state: { a: 1 }, updatedAt: 3 } });
    expect(p.activityLog).toEqual({ x: { pieces: 2, lastAt: 5 } });
  });

  it('a record from before v2 (no games / activityLog) still loads', () => {
    const p = sanitizeProgress({ version: 1, skills: {}, lessons: {}, assessment: null, recent: [] });
    expect(p.games).toEqual({});
    expect(p.activityLog).toEqual({});
  });

  it('keeps practice days and the 學會 day only in their own shape', () => {
    const p = sanitizeProgress({
      version: 1,
      skills: { A1: { independent: 2, supported: 0, incorrect: 0, skipped: 0, masteredOn: '2026-12-03' }, A2: { independent: 1, masteredOn: 'yesterday' } },
      practiceDays: { 'game:lily-pad': ['2026-12-01', 'x', 7, '2026-12-03'], 'shoe-path': 'no', explore: ['2026-12-02'] },
    });
    expect(p.skills.A1.masteredOn).toBe('2026-12-03');
    expect(p.skills.A2.masteredOn).toBeUndefined();
    expect(p.practiceDays).toEqual({ 'game:lily-pad': ['2026-12-01', '2026-12-03'], explore: ['2026-12-02'] });
    // older records have none, and load exactly as before
    expect(sanitizeProgress({ version: 1, skills: {} })).toEqual(EMPTY);
    // never more than the newest days kept
    const many = Array.from({ length: 200 }, (_, i) => `2026-${String(1 + Math.floor(i / 28)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`);
    const q = sanitizeProgress({ version: 1, practiceDays: { a: many } });
    expect(q.practiceDays!.a).toHaveLength(PRACTICE_DAYS_KEPT);
    expect(q.practiceDays!.a.at(-1)).toBe(many.at(-1));
  });

  it('keeps the count of answers right on the first try, so a reload does not change the games’ step-up', () => {
    const p = sanitizeProgress({
      version: 1,
      skills: { A1: { independent: 3, supported: 1, incorrect: 2, skipped: 0, firstTry: 2 }, A2: { independent: 1, supported: 0, firstTry: 9 }, A3: { independent: 2, firstTry: 'x' } },
      lessons: {},
      recent: [],
    });
    expect(p.skills.A1.firstTry).toBe(2);
    // never more than the right answers
    expect(p.skills.A2.firstTry).toBe(1);
    // not a number: left out (old records count every right answer, as before)
    expect(p.skills.A3.firstTry).toBeUndefined();
  });

  it('never copies __proto__ from parsed data', () => {
    const p = sanitizeProgress(JSON.parse('{"version":1,"skills":{"__proto__":{"independent":1}},"games":{"__proto__":{"updatedAt":1}}}'));
    expect(Object.keys(p.skills)).toEqual([]);
    expect(Object.getPrototypeOf(p.skills)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>).independent).toBeUndefined();
  });

  it('the break timer reads any saved shape safely', () => {
    expect(readTimer(null)).toEqual(INITIAL_TIMER);
    expect(readTimer('x')).toEqual(INITIAL_TIMER);
    expect(readTimer({ activeMs: 'a', lastTick: 5, restStartedAt: -1, remindAtMs: 7 })).toEqual({ activeMs: 0, lastTick: 5, restStartedAt: null, remindAtMs: 7 });
  });
});

describe('practice days (for the grown-ups one-page summary)', () => {
  it('adds each local day once per key, newest last, and never an unsafe key', () => {
    const d1 = new Date(2026, 11, 1, 9).getTime();
    const d2 = new Date(2026, 11, 2, 9).getTime();
    let days = addPracticeDay(undefined, 'game:lily-pad', d1);
    days = addPracticeDay(days, 'game:lily-pad', d1 + 3_600_000);
    days = addPracticeDay(days, 'game:lily-pad', d2);
    days = addPracticeDay(days, 'shoe-path', d2);
    expect(days).toEqual({ 'game:lily-pad': ['2026-12-01', '2026-12-02'], 'shoe-path': ['2026-12-02'] });
    expect(addPracticeDay(days, '__proto__', d2)).toBe(days);
    expect(addPracticeDay(days, '', d2)).toBe(days);
    // the same day again changes nothing (same object: no extra save)
    expect(addPracticeDay(days, 'shoe-path', d2 + 60_000)).toBe(days);
  });
});
