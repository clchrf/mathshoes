// 大人指定練習: a grown-up's picks come first in 今天的冒險, every day while
// they are set; the day keeps its length and its other rules; 試用中 and
// unknown picks are silently ignored; nothing changes when none are set.
import { describe, expect, it } from 'vitest';
import { ACTIVITIES, ACTIVITY_BY_ID, type Activity } from './activities';
import { MAX_ASSIGNED, canAssign, normalizeAssigned, pickAssigned, purposeLine, sameAssigned } from './assigned';
import { HOME_TASK_BY_ID, DAY_PLAY_STOPS, currentStop, endingFinding, nextSkill, planDay, stopDone, type DayPlan, type JourneyInput } from './journey';
import { SKILL_BY_ID } from '../curriculum/skills/skills';
import type { SkillObservation } from '../engine/assessment/skillStatus';

// a fixed local day: 2026-12-10, 10:00
const NOW = new Date(2026, 11, 10, 10, 0, 0).getTime();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const shown: SkillObservation = { independent: 2, supported: 0, incorrect: 0, skipped: 0 };

function input(patch: Partial<JourneyInput> = {}): JourneyInput {
  return { now: NOW, activities: ACTIVITIES, skills: {}, activityLog: {}, ...patch };
}
const kinds = (plan: DayPlan) => plan.stops.map((s) => s.kind);
const ids = (plan: DayPlan, kind: string) => plan.stops.filter((s) => s.kind === kind).flatMap((s) => s.activityIds);
const all = (plan: DayPlan) => plan.stops.flatMap((s) => s.activityIds);
const playStops = (plan: DayPlan) => plan.stops.filter((s) => s.kind !== 'ending');
/** A trial copy of a real activity (the flag a grade-3 activity ships with). */
const trialOf = (id: string): Activity => ({ ...ACTIVITY_BY_ID[id], id: `${id}-trial`, trial: true });

describe('the saved picks, read defensively', () => {
  it('keeps strings in order, without repeats; at most two count (the child always keeps 你來選)', () => {
    expect(MAX_ASSIGNED).toBe(2);
    expect(normalizeAssigned(['calendar', 'calendar', 7, null, '', 'measure', 'coin-purse', 'big-bills'])).toEqual(['calendar', 'measure', 'coin-purse', 'big-bills']);
    expect(normalizeAssigned('calendar')).toEqual([]);
    expect(normalizeAssigned(undefined)).toEqual([]);
    expect(normalizeAssigned({ ids: ['calendar'] })).toEqual([]);
  });

  it('only reviewed activities that exist count, in the grown-up’s order', () => {
    const picked = pickAssigned(['nope', 'thousands', 'calendar', 'measure', 'calendar', 'coin-purse', 'big-bills'], ACTIVITIES);
    expect(picked.map((a) => a.id)).toEqual(['calendar', 'measure']);
    expect(canAssign(ACTIVITY_BY_ID['thousands'])).toBe(false);
    expect(canAssign(ACTIVITY_BY_ID['calendar'])).toBe(true);
    // an activity that is not in the list given (e.g. a game that is not available) is left out too
    expect(pickAssigned(['calendar', 'number-line-frog'], ACTIVITIES.filter((a) => a.kind !== 'game')).map((a) => a.id)).toEqual(['number-line-frog']);
  });

  it('compares two lists of picks in order (a missing list is none)', () => {
    expect(sameAssigned(undefined, [])).toBe(true);
    expect(sameAssigned(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameAssigned(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(sameAssigned(['a'], undefined)).toBe(false);
  });

  it('the purpose line is the first sentence, without the curriculum codes', () => {
    expect(purposeLine(ACTIVITY_BY_ID['column-add'].purpose)).toBe('直式加法與進位。');
    const clock = purposeLine(ACTIVITY_BY_ID['garden-clock'].purpose);
    expect(clock.startsWith('時間：')).toBe(true);
    expect(clock).not.toContain('課綱');
    for (const a of ACTIVITIES) {
      const line = purposeLine(a.purpose);
      expect(line.length, a.id).toBeGreaterThan(3);
      expect(line, a.id).not.toMatch(/[；]|課綱/);
      expect(line.endsWith('。'), a.id).toBe(true);
    }
  });
});

describe('planDay with nothing assigned is unchanged', () => {
  it('no picks, an empty list and only picks that do not count all plan the same day', () => {
    const base = planDay(input());
    expect(base.assigned).toEqual([]);
    expect(kinds(base)).toEqual(['warmup', 'main', 'choice', 'ending']);
    for (const assigned of [[], ['nope'], ['thousands', 'write-division'], ['nope', 'thousands']]) {
      expect(planDay(input({ assigned }))).toEqual(base);
    }
  });

  it('on many days and records', () => {
    const records: Array<JourneyInput['skills']> = [{}, { A1: shown, A2: shown, A3: shown }, { C6: shown, E4: shown }];
    for (const skills of records) {
      for (let d = 0; d < 7; d++) {
        const now = NOW + d * DAY;
        expect(planDay(input({ now, skills, assigned: ['nope'] }))).toEqual(planDay(input({ now, skills })));
      }
    }
  });
});

describe('planDay with picks: they come first, the day keeps its length', () => {
  it('one pick: the pick, then the main step and the child’s choice', () => {
    const plan = planDay(input({ assigned: ['garden-clock'] }));
    expect(kinds(plan)).toEqual(['assigned', 'main', 'choice', 'ending']);
    expect(plan.stops[0].activityIds).toEqual(['garden-clock']);
    expect(plan.assigned).toEqual(['garden-clock']);
    // the main step still follows the trajectory (the same as without the pick)
    expect(plan.mainSkillId).toBe(planDay(input()).mainSkillId);
    expect(ids(plan, 'main')).toEqual(['firefly-glance']);
    expect(ids(plan, 'choice')).toHaveLength(2);
  });

  it('two picks: the picks in the grown-up’s order, then the child’s choice', () => {
    const plan = planDay(input({ assigned: ['coin-purse', 'garden-clock'] }));
    expect(kinds(plan)).toEqual(['assigned', 'assigned', 'choice', 'ending']);
    expect(ids(plan, 'assigned')).toEqual(['coin-purse', 'garden-clock']);
  });

  it('a third pick (an old list) is left out: the child’s choice always stays', () => {
    const plan = planDay(input({ assigned: ['calendar', 'coin-purse', 'measure'] }));
    expect(kinds(plan)).toEqual(['assigned', 'assigned', 'choice', 'ending']);
    expect(ids(plan, 'assigned')).toEqual(['calendar', 'coin-purse']);
  });

  it('never more play stops than a usual day, never the same activity twice', () => {
    const lists = [[], ['calendar'], ['calendar', 'measure'], ['calendar', 'measure', 'pack-tens'], ['firefly-glance'], ['firefly-glance', 'dot-cards'], ['shoe-path', 'lily-pad', 'number-match']];
    const records: Array<JourneyInput['skills']> = [{}, { A1: shown, A2: shown, A3: shown, A4: shown }, { C6: shown, E4: shown, D1: shown }];
    for (const assigned of lists) {
      for (const skills of records) {
        for (let d = 0; d < 7; d++) {
          const plan = planDay(input({ now: NOW + d * DAY, skills, assigned }));
          expect(playStops(plan).length).toBeLessThanOrEqual(DAY_PLAY_STOPS);
          expect(new Set(all(plan)).size).toBe(all(plan).length);
          // the picks first, in order; then the usual stops in their usual order
          const kept = assigned.slice(0, MAX_ASSIGNED);
          expect(plan.stops.slice(0, kept.length).map((s) => s.activityIds[0])).toEqual(kept);
          expect(kinds(plan)).toContain('choice');
          const rest = kinds(plan).slice(kept.length);
          const order = ['warmup', 'main', 'choice', 'ending'];
          expect(rest.map((k) => order.indexOf(k))).toEqual([...rest.map((k) => order.indexOf(k))].sort((a, b) => a - b));
          expect(rest).not.toContain('assigned');
          expect(plan.stops[plan.stops.length - 1].kind).toBe('ending');
        }
      }
    }
  });

  it('every day while they are set (and the same plan on a reload)', () => {
    const assigned = ['measure', 'calendar'];
    for (let d = 0; d < 14; d++) {
      const plan = planDay(input({ now: NOW + d * DAY, assigned }));
      expect(ids(plan, 'assigned')).toEqual(assigned);
    }
    expect(planDay(input({ assigned }))).toEqual(planDay(input({ now: NOW + 3 * HOUR, assigned })));
  });

  it('試用中, unknown and unavailable picks are silently ignored; the others keep their order', () => {
    const plan = planDay(input({ assigned: ['thousands', 'nope', 'calendar', 'write-division', 'measure'] }));
    expect(ids(plan, 'assigned')).toEqual(['calendar', 'measure']);
    expect(plan.assigned).toEqual(['calendar', 'measure']);
    // a pick that becomes 試用中 later
    const later = planDay({ ...input({ assigned: ['calendar-trial', 'measure'] }), activities: [trialOf('calendar'), ...ACTIVITIES] });
    expect(ids(later, 'assigned')).toEqual(['measure']);
    expect(all(later)).not.toContain('calendar-trial');
    // a game that is not available right now
    const noGames = planDay(input({ activities: ACTIVITIES.filter((a) => a.kind !== 'game'), assigned: ['calendar', 'number-line-frog'] }));
    expect(ids(noGames, 'assigned')).toEqual(['number-line-frog']);
  });

  it('more than three picks: the first three that count', () => {
    const plan = planDay(input({ assigned: ['thousands', 'calendar', 'measure', 'coin-purse', 'big-bills'] }));
    expect(ids(plan, 'assigned')).toEqual(['calendar', 'measure']);
  });

  it('the rest of the day keeps its rules: the main step is not a pick again, the choice goes to other places', () => {
    // 一眼看 is the usual main step on a first day; picked, the main step is another activity for the same skill
    const plan = planDay(input({ assigned: ['firefly-glance'] }));
    expect(plan.mainSkillId).toBe('A1');
    expect(ids(plan, 'main')).toHaveLength(1);
    expect(ids(plan, 'main')).not.toContain('firefly-glance');
    expect(ACTIVITY_BY_ID[ids(plan, 'main')[0]].skillIds).toContain('A1');
    // variety: the choice is from two different places, away from the places the day already visits
    const two = planDay(input({ assigned: ['garden-clock', 'coin-purse'] }));
    const choice = ids(two, 'choice').map((id) => ACTIVITY_BY_ID[id].placeId);
    expect(choice).toHaveLength(2);
    expect(choice[0]).not.toBe(choice[1]);
    expect(choice).not.toContain('garden');
    expect(choice).not.toContain('town');
    // and it still changes from day to day
    const days = Array.from({ length: 5 }, (_, i) => ids(planDay(input({ now: NOW + i * DAY, assigned: ['calendar'] })), 'choice').join(','));
    expect(new Set(days).size).toBeGreaterThan(1);
  });

  it('the next skill on the trajectory does not depend on the picks', () => {
    const skills = { A1: shown, A2: shown, A3: shown };
    expect(nextSkill(input({ skills, assigned: ['calendar', 'measure'] }))).toBe(nextSkill(input({ skills })));
  });

  it('a day of picks ends with what the picks work on, at their place', () => {
    const plan = planDay(input({ assigned: ['calendar', 'coin-purse', 'measure'] }));
    expect(plan.mainSkillId).toMatch(/^G1[4-7]$/);
    expect(plan.endingPlaceId).toBe('garden');
    expect(endingFinding(plan)).toContain(SKILL_BY_ID[plan.mainSkillId!].description);
    expect(HOME_TASK_BY_ID[plan.homeTaskId].strand).toBe('G');
    // a pick that works on the next skill: the day is about that skill
    const onNext = planDay(input({ assigned: ['firefly-glance', 'calendar'] }));
    expect(onNext.mainSkillId).toBe('A1');
    expect(onNext.endingPlaceId).toBe('night');
    // picks with no skills (free play, 如果就) pass the finding on to the next pick
    const free = planDay(input({ assigned: ['lab-oddeven', 'calendar'] }));
    expect(free.mainSkillId).toMatch(/^G1[4-7]$/);
    const none = planDay(input({ assigned: ['lab-oddeven', 'ep-ifthen'] }));
    expect(endingFinding(none)).toBeTruthy();
  });

  it('a pick counts like any other stop: done once it was played today', () => {
    const plan = planDay(input({ assigned: ['calendar', 'measure'] }));
    expect(currentStop(plan, {}, NOW)).toBe(0);
    const log = { calendar: { pieces: 1, lastAt: NOW - HOUR } };
    expect(stopDone(plan.stops[0], log, NOW)).toBe(true);
    expect(currentStop(plan, log, NOW)).toBe(1);
    // played yesterday: not done today
    expect(stopDone(plan.stops[0], { calendar: { pieces: 1, lastAt: NOW - DAY } }, NOW)).toBe(false);
  });
});
