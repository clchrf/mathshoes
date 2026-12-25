import { describe, expect, it } from 'vitest';
import { ACTIVITIES, ACTIVITY_BY_ID } from './activities';
import { SKILLS } from '../curriculum/skills/skills';
import type { SkillObservation } from '../engine/assessment/skillStatus';
import {
  HOME_TASKS,
  TRAJECTORY,
  currentStop,
  dailyCap,
  dayKey,
  dayTimeUp,
  endingFinding,
  revisitRank,
  homeTaskFor,
  metSkills,
  nextSkill,
  planDay,
  startOfDay,
  stopDone,
  type JourneyInput,
} from './journey';

// a fixed local day: 2026-12-10, 10:00
const NOW = new Date(2026, 11, 10, 10, 0, 0).getTime();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const shown: SkillObservation = { independent: 2, supported: 0, incorrect: 0, skipped: 0 };
const once: SkillObservation = { independent: 1, supported: 0, incorrect: 0, skipped: 0 };

function input(patch: Partial<JourneyInput> = {}): JourneyInput {
  return { now: NOW, activities: ACTIVITIES, skills: {}, activityLog: {}, ...patch };
}
const ids = (plan: ReturnType<typeof planDay>, kind: string) => plan.stops.find((s) => s.kind === kind)?.activityIds ?? [];

describe('days', () => {
  it('uses the local calendar day', () => {
    expect(dayKey(NOW)).toBe('2026-12-10');
    expect(startOfDay(NOW)).toBe(new Date(2026, 11, 10).getTime());
    expect(dayKey(startOfDay(NOW) - 1)).toBe('2026-12-09');
  });
});

describe('the learning trajectory', () => {
  it('lists every skill once, each after its prerequisites', () => {
    expect([...TRAJECTORY].sort()).toEqual(SKILLS.map((s) => s.id).sort());
    for (const s of SKILLS) for (const p of s.prerequisites) expect(TRAJECTORY.indexOf(p)).toBeLessThan(TRAJECTORY.indexOf(s.id));
  });

  it('starts with the roots: seeing small amounts, one-to-one, counting order', () => {
    expect(TRAJECTORY.slice(0, 3)).toEqual(['A1', 'A2', 'A3']);
  });

  it('weaves patterns and space in early, after the first number steps', () => {
    expect(TRAJECTORY.indexOf('G1')).toBeGreaterThan(TRAJECTORY.indexOf('A4'));
    expect(TRAJECTORY.indexOf('G1')).toBeLessThan(TRAJECTORY.indexOf('C1'));
  });

  it('counts the prerequisites under a skill the child shows as met (one record is enough to plan, not mastery)', () => {
    const met = metSkills({ C3: once });
    for (const id of ['C3', 'A1', 'C1', 'A4', 'A2', 'A3']) expect(met.has(id)).toBe(true);
    expect(met.has('C4')).toBe(false);
  });

  it('does not count wrong answers or skips as showing a skill', () => {
    const met = metSkills({ A1: { independent: 0, supported: 0, incorrect: 3, skipped: 0 }, A2: { independent: 0, supported: 0, incorrect: 0, skipped: 4 } });
    expect(met.size).toBe(0);
  });
});

describe('planDay', () => {
  it('a first day: warm-up, main, a choice of two, ending — in that order', () => {
    const plan = planDay(input());
    expect(plan.date).toBe('2026-12-10');
    expect(plan.stops.map((s) => s.kind)).toEqual(['warmup', 'main', 'choice', 'ending']);
    expect(plan.mainSkillId).toBe('A1');
    // v2 games first: they adapt their own level
    expect(ids(plan, 'main')).toEqual(['firefly-glance']);
    expect(plan.endingPlaceId).toBe('night');
  });

  it('never uses the same activity twice in a day', () => {
    const plan = planDay(input());
    const all = plan.stops.flatMap((s) => s.activityIds);
    expect(new Set(all).size).toBe(all.length);
  });

  it('offers the choice from two different places, both away from the main place', () => {
    const plan = planDay(input());
    const choice = ids(plan, 'choice').map((id) => ACTIVITY_BY_ID[id].placeId);
    expect(choice).toHaveLength(2);
    expect(choice[0]).not.toBe(choice[1]);
    expect(choice).not.toContain(ACTIVITY_BY_ID[ids(plan, 'main')[0]].placeId);
  });

  it('main = the next skill whose prerequisites are met and that has no independent record', () => {
    const skills = { A1: shown, A2: shown, A3: shown };
    expect(nextSkill(input({ skills }))).toBe('A4');
    // a skill shown once already counts (it goes to warm-up instead)
    expect(nextSkill(input({ skills: { A1: once, A2: once, A3: once, A4: once, B2: once, B4: once } }))).toBe('G1');
    // never a skill whose prerequisites are not met
    const plan = planDay(input());
    expect(plan.mainSkillId).not.toBe('C5');
  });

  it('keeps practising a skill that has only hints or mismatches so far', () => {
    const skills = { A1: { independent: 0, supported: 2, incorrect: 1, skipped: 0 } };
    expect(nextSkill(input({ skills }))).toBe('A1');
  });

  it('moves on from a skill whose activities were all played before without any record', () => {
    const skills = { A1: shown, A2: shown, A3: shown, A4: shown, B2: shown, B4: shown };
    expect(nextSkill(input({ skills }))).toBe('G1');
    const activityLog = { 'ep-steps': { pieces: 1, lastAt: NOW - 2 * DAY } };
    expect(nextSkill(input({ skills, activityLog }))).toBe('G2');
  });

  it('warm-up: something the child already shows, not played today, the one played longest ago first', () => {
    const skills = { A1: shown, A2: shown, A3: shown, A4: shown, A5: shown, A6: shown, B3: shown, B2: shown, C3: shown, C4: shown, C1: shown };
    const activityLog = {
      'balls-explore': { pieces: 2, lastAt: NOW - 1 * DAY },
      'dot-cards': { pieces: 1, lastAt: NOW - 5 * DAY },
    };
    expect(ids(planDay(input({ skills, activityLog })), 'warmup')).toEqual(['dot-cards']);
    // played today → not the warm-up
    const today = { ...activityLog, 'dot-cards': { pieces: 2, lastAt: NOW - HOUR } };
    expect(ids(planDay(input({ skills, activityLog: today })), 'warmup')).toEqual(['balls-explore']);
  });

  it('warm-up prefers an activity last played 2–7 days ago over yesterday or a month ago', () => {
    const skills = { A1: shown, A2: shown, A3: shown, A4: shown, A5: shown, A6: shown, B3: shown, B2: shown, C3: shown, C4: shown, C1: shown };
    const base = { 'dot-cards': { pieces: 1, lastAt: NOW - 30 * DAY } };
    expect(revisitRank(NOW - 1 * DAY, NOW)).toBe(2);
    expect(revisitRank(NOW - 2 * DAY, NOW)).toBe(0);
    expect(revisitRank(NOW - 7 * DAY, NOW)).toBe(0);
    expect(revisitRank(NOW - 8 * DAY, NOW)).toBe(1);
    // a month ago beats yesterday, but 3 days ago beats both
    const withYesterday = { ...base, 'balls-explore': { pieces: 1, lastAt: NOW - 1 * DAY } };
    expect(ids(planDay(input({ skills, activityLog: withYesterday })), 'warmup')).toEqual(['dot-cards']);
    // 3 days ago beats a month ago (by oldest-first alone, the month-old one would win)
    const withThree = { 'dot-cards': { pieces: 1, lastAt: NOW - 3 * DAY }, 'balls-explore': { pieces: 1, lastAt: NOW - 30 * DAY } };
    expect(ids(planDay(input({ skills, activityLog: withThree })), 'warmup')).toEqual(['dot-cards']);
  });

  it('only plans activities it is given (e.g. games that are not ready yet are left out)', () => {
    const noGames = ACTIVITIES.filter((a) => a.kind !== 'game');
    const plan = planDay(input({ activities: noGames }));
    const all = plan.stops.flatMap((s) => s.activityIds);
    expect(all.every((id) => ACTIVITY_BY_ID[id].kind !== 'game')).toBe(true);
    expect(ids(plan, 'main')).toEqual(['dot-cards']);
  });

  it('is the same for the same day and records (a reload keeps the plan)', () => {
    expect(planDay(input())).toEqual(planDay(input({ now: NOW + 3 * HOUR })));
  });

  it('varies the choice from day to day without randomness', () => {
    const days = Array.from({ length: 5 }, (_, i) => ids(planDay(input({ now: NOW + i * DAY })), 'choice').join(','));
    expect(new Set(days).size).toBeGreaterThan(1);
  });

  it('still ends the day when nothing is available', () => {
    const plan = planDay(input({ activities: [] }));
    expect(plan.stops.map((s) => s.kind)).toEqual(['ending']);
  });
});

describe('stops through the day', () => {
  const plan = planDay(input());
  const [warm, main] = plan.stops;

  it('a stop is done when one of its activities was played today, not yesterday', () => {
    expect(stopDone(warm, { [warm.activityIds[0]]: { pieces: 1, lastAt: NOW - HOUR } }, NOW)).toBe(true);
    expect(stopDone(warm, { [warm.activityIds[0]]: { pieces: 1, lastAt: NOW - DAY } }, NOW)).toBe(false);
  });

  it('the frog stands on the first stop not done, the ending last', () => {
    expect(currentStop(plan, {}, NOW)).toBe(0);
    const log = { [warm.activityIds[0]]: { pieces: 1, lastAt: NOW - HOUR } };
    expect(currentStop(plan, log, NOW)).toBe(1);
    const choiceId = ids(plan, 'choice')[1];
    const all = { ...log, [main.activityIds[0]]: { pieces: 1, lastAt: NOW - 1000 }, [choiceId]: { pieces: 1, lastAt: NOW - 500 } };
    expect(currentStop(plan, all, NOW)).toBe(3);
    expect(stopDone(plan.stops[3], all, NOW, NOW - 10)).toBe(true);
    expect(currentStop(plan, all, NOW, NOW - 10)).toBe(3);
  });

  it('the ending names the math of the main skill', () => {
    expect(endingFinding(plan)).toContain('不用一個一個數');
    expect(endingFinding({ ...plan, mainSkillId: null })).toBeTruthy();
  });
});

describe('daily time (reminds, never locks)', () => {
  it('reads settings.dailyMinutes defensively, default 15', () => {
    expect(dailyCap({})).toBe(15);
    expect(dailyCap({ dailyMinutes: 20 })).toBe(20);
    expect(dailyCap({ dailyMinutes: 'x' })).toBe(15);
    expect(dailyCap({ dailyMinutes: -1 })).toBe(15);
  });

  it('reads the day clock defensively: time up after the daily minutes, after 明天見, not after 再玩一下', () => {
    const today = dayKey(NOW);
    expect(dayTimeUp(null, NOW, 15)).toBe(false);
    expect(dayTimeUp({ day: today, activeMs: 14 * 60_000 }, NOW, 15)).toBe(false);
    expect(dayTimeUp({ day: today, activeMs: 15 * 60_000 }, NOW, 15)).toBe(true);
    expect(dayTimeUp({ day: today, activeMs: 16 * 60_000, remindAtMs: 25 * 60_000 }, NOW, 15)).toBe(false);
    expect(dayTimeUp({ day: today, activeMs: 2 * 60_000, byeAt: NOW - 1000 }, NOW, 15)).toBe(true);
    // yesterday's clock or something unexpected: not today
    expect(dayTimeUp({ day: '2026-12-09', activeMs: 99 * 60_000 }, NOW, 15)).toBe(false);
    expect(dayTimeUp({ activeMs: 'x' }, NOW, 15)).toBe(false);
  });
});

describe('home tasks', () => {
  it('has a task for every strand of the skill map', () => {
    for (const s of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']) expect(HOME_TASKS.some((t) => t.strand === s)).toBe(true);
  });

  it('follows the main skill’s strand and counts shoes when there is nothing yet', () => {
    expect(homeTaskFor('G2', NOW).strand).toBe('G');
    expect(homeTaskFor(null, NOW).strand).toBe('A');
    expect(planDay(input()).homeTaskId).toMatch(/^a-/);
  });

  it('home tasks are short sentences with no score or timer words', () => {
    for (const t of HOME_TASKS) {
      expect(t.text.length).toBeLessThan(30);
      expect(t.text).not.toMatch(/分數|計時|排名|答錯/);
    }
  });
});
