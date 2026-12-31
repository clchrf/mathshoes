// 試用中 (owner decision 2026-12-25, docs/ROADMAP.md): an activity whose math
// and zhuyin no person has reviewed yet stays playable from its place, but
// 今天的冒險 never picks it and a place lists it after the reviewed ones.
import { describe, expect, it } from 'vitest';
import { ACTIVITIES, ACTIVITY_BY_ID, TRIAL_NOTE, recommendable, type Activity } from './activities';
import type { SkillObservation } from '../engine/assessment/skillStatus';
import { nextSkill, planDay, rankActivities, type JourneyInput } from './journey';

const NOW = new Date(2026, 11, 10, 10, 0, 0).getTime();
const DAY = 86_400_000;
const shown: SkillObservation = { independent: 2, supported: 0, incorrect: 0, skipped: 0 };

/** A trial copy of a real activity: same place and skills, but easier-looking so a planner would love it. */
function trialOf(id: string, patch: Partial<Activity> = {}): Activity {
  return { ...ACTIVITY_BY_ID[id], id: `${id}-trial`, ages: [2, 3], trial: true, ...patch };
}

describe('試用中: data', () => {
  it('the grade-3 activities ship 試用中 (batch 1: 寫成除法, 千的倉庫; batch 2: 切一切, 倒一倒); none of the reviewed ones is', () => {
    // each batch adds its activities with trial: true; the rest of the file still holds
    const trial = ACTIVITIES.filter((a) => a.trial);
    expect(trial.map((a) => a.id).sort()).toEqual(['cut-fractions', 'pour-measure', 'thousands', 'write-division']);
    // 倒一倒 starts with grade-2 capacity (N-2-12: 比容量, 用杯子量), so it opens from 7
    for (const a of trial) expect(a.ages[0], a.id).toBeGreaterThanOrEqual(a.id === 'pour-measure' ? 7 : 8);
  });

  it('recommendable keeps the reviewed ones, in order', () => {
    const list = [ACTIVITY_BY_ID['measure'], trialOf('measure'), ACTIVITY_BY_ID['calendar']];
    expect(recommendable(list).map((a) => a.id)).toEqual(['measure', 'calendar']);
    expect(TRIAL_NOTE).toBe('試用中');
  });
});

describe('試用中: 今天的冒險 never picks it', () => {
  const trials = ['firefly-glance', 'shoe-path', 'garden-patterns', 'shoe-trains', 'how-think', 'measure', 'pack-and-share'].map((id) => trialOf(id));
  const input = (patch: Partial<JourneyInput> = {}): JourneyInput => ({ now: NOW, activities: [...trials, ...ACTIVITIES], skills: {}, activityLog: {}, ...patch });

  it('on a first day, and on many days with different records', () => {
    const records: Array<JourneyInput['skills']> = [{}, { A1: shown, A2: shown, A3: shown }, { C6: shown, E4: shown }, { I5: shown, I8: shown, I12: shown }];
    for (const skills of records) {
      for (let d = 0; d < 14; d++) {
        const plan = planDay(input({ now: NOW + d * DAY, skills }));
        const picked = plan.stops.flatMap((s) => s.activityIds);
        expect(picked.length).toBeGreaterThan(0);
        for (const id of picked) expect(id.endsWith('-trial'), `${id} on day ${d}`).toBe(false);
      }
    }
  });

  it('a skill that only a 試用中 activity observes is not the next skill yet', () => {
    // I13 (平分寫成除法) is ready once I5 and I8 are shown; its only activity here is on trial
    const division = trialOf('pack-and-share', { id: 'write-division', skillIds: ['I13'] });
    const reviewed = { ...division, trial: undefined };
    const skills = { I5: shown, I8: shown };
    expect(nextSkill({ now: NOW, activities: [reviewed], skills, activityLog: {} })).toBe('I13');
    expect(nextSkill({ now: NOW, activities: [division], skills, activityLog: {} })).toBeNull();
    const plan = planDay({ now: NOW, activities: [division, ...ACTIVITIES], skills, activityLog: {} });
    expect(plan.mainSkillId).not.toBe('I13');
    expect(plan.stops.flatMap((s) => s.activityIds)).not.toContain('write-division');
    // the real one, shipped 試用中, is not picked either
    for (let d = 0; d < 14; d++) {
      const day = planDay({ now: NOW + d * DAY, activities: ACTIVITIES, skills: { ...skills, I12: shown, I7: shown }, activityLog: {} });
      expect(day.mainSkillId).not.toMatch(/^I1[3-6]$/);
      expect(day.stops.flatMap((s) => s.activityIds)).not.toContain('write-division');
    }
  });
});

describe('試用中: a place still lists it, after the reviewed ones', () => {
  it('keeps every activity and puts trial ones last', () => {
    const place = [trialOf('measure'), ...ACTIVITIES.filter((a) => a.placeId === 'path')];
    const ranked = rankActivities({ now: NOW, activities: place, skills: {}, activityLog: {} });
    expect(ranked).toHaveLength(place.length);
    expect(ranked[ranked.length - 1].id).toBe('measure-trial');
  });
});
