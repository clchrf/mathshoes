import { describe, expect, it } from 'vitest';
import { missingReadings } from '../../../components/zhuyin/annotate';
import { CAST_BY_ID } from '../../../components/characters/cast';
import { SKILLS, SKILL_BY_ID, STAGES } from '../../../curriculum/skills/skills';
import { PLAY_IDEAS } from './playIdeas';
import { STORIES, STORY_BY_ID, STORY_LEVELS } from './stories';
import { SKILL_GUIDE, STRAND_GUIDE } from './skillGuide';

const unique = (xs: string[]) => new Set(xs).size === xs.length;

/** Every string the corner shows (all of it goes through <Zh>). */
function allText(): string[] {
  const out: string[] = [];
  for (const s of STORIES) {
    out.push(s.title, s.place, s.text);
    for (const l of STORY_LEVELS) out.push(s.questions[l.id].q, s.questions[l.id].a);
  }
  for (const i of PLAY_IDEAS) out.push(i.title, i.materials, i.say, ...i.steps);
  out.push(...Object.values(SKILL_GUIDE), ...Object.values(STRAND_GUIDE));
  for (const l of STORY_LEVELS) out.push(l.label, l.ages);
  return out;
}

describe('stories', () => {
  it('has at least 14 stories with unique ids', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(14);
    expect(unique(STORIES.map((s) => s.id))).toBe(true);
    expect(Object.keys(STORY_BY_ID)).toHaveLength(STORIES.length);
  });

  it('every story has a 小小, 中等 and 大一點 question, each with an answer', () => {
    expect(STORY_LEVELS.map((l) => l.label)).toEqual(['小小', '中等', '大一點']);
    for (const s of STORIES) {
      expect(Object.keys(s.questions).sort(), s.id).toEqual(['big', 'medium', 'small']);
      for (const l of STORY_LEVELS) {
        expect(s.questions[l.id].q.trim().length, `${s.id} ${l.id} q`).toBeGreaterThan(0);
        expect(s.questions[l.id].a.trim().length, `${s.id} ${l.id} a`).toBeGreaterThan(0);
      }
    }
  });

  it('uses known characters and strands', () => {
    const stages = STAGES.map((s) => s.id);
    for (const s of STORIES) {
      expect(CAST_BY_ID[s.cast], s.id).toBeTruthy();
      expect(s.strands.length, s.id).toBeGreaterThan(0);
      for (const st of s.strands) expect(stages, s.id).toContain(st);
    }
  });
});

describe('play ideas', () => {
  it('has unique ids and two or more ideas for every strand A–H', () => {
    expect(unique(PLAY_IDEAS.map((i) => i.id))).toBe(true);
    for (const stage of STAGES) expect(PLAY_IDEAS.filter((i) => i.strand === stage.id).length, stage.id).toBeGreaterThanOrEqual(2);
  });

  it('links each idea to real skills, at least one in its own strand', () => {
    for (const i of PLAY_IDEAS) {
      expect(i.skillIds.length, i.id).toBeGreaterThan(0);
      for (const id of i.skillIds) expect(SKILL_BY_ID[id], `${i.id} → ${id}`).toBeTruthy();
      expect(i.skillIds.some((id) => SKILL_BY_ID[id].stage === i.strand), i.id).toBe(true);
      expect(i.steps.length, i.id).toBeGreaterThanOrEqual(2);
      expect(i.ages[0], i.id).toBeLessThanOrEqual(i.ages[1]);
    }
  });
});

describe('parent guide', () => {
  it('describes every strand and every skill', () => {
    for (const stage of STAGES) expect(STRAND_GUIDE[stage.id], stage.id).toBeTruthy();
    for (const s of SKILLS) expect(SKILL_GUIDE[s.id], s.id).toBeTruthy();
  });
});

describe('wording', () => {
  it('has a zhuyin reading for every hanzi', () => {
    const missing = new Set(allText().flatMap((t) => missingReadings(t)));
    expect([...missing]).toEqual([]);
  });

  it('never shows scores, rankings or diagnoses', () => {
    const banned = ['分數', '排名', '百分', '落後', '程度差', '過動', 'ADHD', '資優', '贏', '輸'];
    for (const t of allText()) for (const w of banned) expect(t.includes(w), `${w} in ${t}`).toBe(false);
  });
});
