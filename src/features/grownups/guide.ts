// Pure helpers for the grown-ups corner: parent-facing skill status, what is
// being learned now, what usually comes next, this week's play ideas and
// tonight's story. No React, no storage; unit tested in guide.test.ts.
//
// Wording rule: these describe the RECORD, never the child. No scores,
// percents, levels or comparisons (CLAUDE.md §1, §7).
// suggestions and 接下來通常是 leave out planned skills (skills.ts MAP_SKILLS)
import { MAP_SKILLS as SKILLS, SKILL_BY_ID, STAGES } from '../../curriculum/skills/skills';
import type { Skill, StageId } from '../../curriculum/types';
import { skillStatus, type SkillObservation } from '../../engine/assessment/skillStatus';
import { ACTIVITIES, type Activity } from '../../world/activities';
import { PLAY_IDEAS, type PlayIdea } from './content/playIdeas';
import { STORIES, type Story } from './content/stories';

type Records = Record<string, SkillObservation | undefined>;

/** Three parent-facing states (the record, not the child). */
export type ParentStatus = 'none' | 'learning' | 'can';

export const PARENT_STATUS_LABELS: Record<ParentStatus, string> = {
  none: '還沒玩到',
  learning: '正在學',
  can: '已經能自己做',
};

export function parentStatus(obs: SkillObservation | undefined): ParentStatus {
  const s = skillStatus(obs);
  if (s === 'unexplored') return 'none';
  if (s === 'independent') return 'can';
  return 'learning';
}

/** One short line under 正在學 / 已經能自己做, still describing the record. */
export function statusDetail(obs: SkillObservation | undefined): string | null {
  switch (skillStatus(obs)) {
    case 'emerging':
      return '自己做到過一次';
    case 'supported':
      return '有提示的時候做到過';
    case 'practice':
      return '還在多試幾次';
    case 'independent':
      return '好幾次自己做到';
    default:
      return null;
  }
}

/** Skills that usually come right after this one (it is their prerequisite). */
export function comesNext(skillId: string): Skill[] {
  return SKILLS.filter((s) => s.prerequisites.includes(skillId));
}

/** Skills that usually come first. */
export function comesBefore(skillId: string): Skill[] {
  return (SKILL_BY_ID[skillId]?.prerequisites ?? []).map((id) => SKILL_BY_ID[id]).filter(Boolean);
}

/** Activities in the child's world that practise a skill, in world order. */
export function activitiesFor(skillId: string): Activity[] {
  return ACTIVITIES.filter((a) => a.skillIds.includes(skillId));
}

/** True when nothing has been recorded yet (fresh install or cleared). */
export function hasRecords(records: Records): boolean {
  return SKILLS.some((s) => parentStatus(records[s.id]) !== 'none');
}

/** 正在學: skills with some record but not yet 已經能自己做, most recent first. */
export function learningNow(records: Records, limit = 4): Skill[] {
  return SKILLS.filter((s) => parentStatus(records[s.id]) === 'learning')
    .sort((a, b) => (records[b.id]?.lastAt ?? 0) - (records[a.id]?.lastAt ?? 0))
    .slice(0, limit);
}

/**
 * 接下來可以試: not yet played, and everything that usually comes first is
 * already 已經能自己做 (skills without prerequisites are always ready).
 * Kept in strand order A→I, so the earlier steps of each path come first.
 */
export function readyNext(records: Records, limit = 4): Skill[] {
  return SKILLS.filter((s) => parentStatus(records[s.id]) === 'none' && s.prerequisites.every((p) => parentStatus(records[p]) === 'can')).slice(0, limit);
}

/** Strands to start with when there is no record yet: counting, patterns, taking apart (core ages 4–6). */
export const DEFAULT_STRANDS: StageId[] = ['A', 'G', 'C', 'B', 'H', 'D', 'E', 'F', 'I'];

/** The strands this week's ideas should follow: what is being learned, then what comes next, then defaults. */
export function focusStrands(records: Records): StageId[] {
  const out: StageId[] = [];
  const add = (id: StageId) => {
    if (!out.includes(id)) out.push(id);
  };
  learningNow(records, SKILLS.length).forEach((s) => add(s.stage));
  if (hasRecords(records)) readyNext(records, SKILLS.length).forEach((s) => add(s.stage));
  DEFAULT_STRANDS.forEach(add);
  return out;
}

const DAY_MS = 86_400_000;
/** Whole local days since 1970-01-01 (stable through the day, changes at local midnight). */
export function localDayNumber(now: number): number {
  const d = new Date(now);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
}
/** Week number that changes on Monday (1970-01-01 was a Thursday). */
export function localWeekNumber(now: number): number {
  return Math.floor((localDayNumber(now) + 3) / 7);
}

export function ideasIn(strand: StageId): PlayIdea[] {
  return PLAY_IDEAS.filter((i) => i.strand === strand);
}

/** 這週一起玩: three ideas from three different strands; they change every Monday. */
export function weeklyIdeas(records: Records, now: number, count = 3): PlayIdea[] {
  const week = localWeekNumber(now);
  return focusStrands(records)
    .slice(0, count)
    .map((strand, i) => {
      const ideas = ideasIn(strand);
      return ideas[(week + i) % ideas.length];
    })
    .filter(Boolean);
}

/** 今晚的數學故事: one story a day, going round all of them. */
export function storyFor(now: number): Story {
  return STORIES[localDayNumber(now) % STORIES.length];
}

export function strandTitle(id: StageId): string {
  return STAGES.find((s) => s.id === id)?.title ?? id;
}
