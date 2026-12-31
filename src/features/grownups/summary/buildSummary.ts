// 給老師、治療師看的一頁 (家長角落 › summary): the child's record on this
// device, put on one printable page for the adults the parent chooses to
// show it to (a teacher, a therapist, a school meeting). Pure: records and
// settings in, sections and their words out; no React, no storage.
//
// Wording rule: these describe the RECORD, never the child. No scores,
// percentages, rankings, comparisons or diagnosis words (CLAUDE.md §1, §7).
// Every word the page prints comes from this file, so the unit test can read
// all of it.
import { MAP_SKILLS, SKILL_BY_ID, STAGES } from '../../../curriculum/skills/skills';
import type { StageId } from '../../../curriculum/types';
import { dayKey, type SkillObservation } from '../../../engine/assessment/skillStatus';
import { ACTIVITIES, ACTIVITY_BY_ID, TRIAL_NOTE, type Activity, type ActivityKind } from '../../../world/activities';
import { DEFAULT_SETTINGS, type Settings } from '../../settings/settingsModel';
import { parentStatus } from '../guide';

/** What the summary reads (a slice of Progress: progress/ProgressContext.tsx). */
export interface SummaryRecords {
  skills: Record<string, SkillObservation | undefined>;
  activityLog?: Record<string, { lastAt: number } | undefined>;
  /** progress/practiceDays.ts: days by activity id or record context */
  practiceDays?: Record<string, string[] | undefined>;
}

/** How many lines each list may take, so the page stays ONE sheet of A4. */
export interface SummaryLimits {
  mastered: number;
  learning: number;
  hints: number;
  activities: number;
}
export const SUMMARY_LIMITS: SummaryLimits = { mastered: 6, learning: 6, hints: 3, activities: 12 };

/** "Often" = at least this many successes after a hint, and no fewer than without one. */
export const OFTEN_HINTS = 2;

export interface SummarySkill {
  id: string;
  name: string;
  /** 學會的 only: when (short date words), if the record knows */
  date?: string;
}
export interface SummaryHint {
  id: string;
  name: string;
  /** 練習的地方：…, or '' when it was practised somewhere not on the list */
  where: string;
}
export interface SummaryActivity {
  id: string;
  /** name, with （試用中） for an activity not reviewed yet */
  name: string;
  trial: boolean;
  /** 「5 天」, or '' when the record does not know the days */
  days: string;
}
export interface SummaryGroup {
  /** the strand letter (A–K), or '' for 其他 */
  strand: StageId | '';
  title: string;
  activities: SummaryActivity[];
}
export interface SummaryList<T> {
  items: T[];
  /** 「還有 3 項」 when the list was cut to fit the page, else '' */
  more: string;
}

export interface LearningSummary {
  /** nothing recorded yet: the page says so and offers no print */
  empty: boolean;
  /** 紀錄期間：… ，有練習的日子：… 天 */
  period: string;
  mastered: SummaryList<SummarySkill>;
  learning: SummaryList<SummarySkill>;
  hints: SummaryList<SummaryHint>;
  activities: { groups: SummaryGroup[]; more: string };
}

/** Fixed words of the page. */
export const SUMMARY_TEXT = {
  title: '數鞋學習摘要',
  subtitle: '給老師、治療師看的一頁',
  child: '孩子',
  date: '日期',
  mastered: '最近學會的',
  masteredNone: '還在累積中。',
  learning: '正在練習的',
  learningNone: '目前沒有正在練習的紀錄。',
  hints: '常用提示的地方',
  hintsLead: '這些地方常用提示，可以多陪一下。',
  hintsNone: '最近沒有特別常用提示的地方。',
  activities: '玩過的活動',
  activitiesLead: `照數鞋的學習路線分，後面是有玩的天數。標「${TRIAL_NOTE}」的是新的活動，數學和注音還在等人審核。`,
  prefs: '使用的偏好',
  prefsLead: '孩子在數鞋上打開的使用方式。這些是偏好，每個人都可以用，也不會改變任何紀錄。',
  prefsNone: '沒有另外打開的偏好。',
  notes: '老師、治療師的觀察',
  footer: [
    '數鞋（mathshoes）是免費的台灣數學學習網站。紀錄只存在家裡的這台裝置，這一頁是家長自己選擇印出來的。',
    '這裡的「學會」是數鞋自己的規則：在兩個不同的日子、兩個不同的活動裡，不用提示就做到。',
    '這一頁不是評量，也不是診斷：不打分數，也不和別人比。答錯一次不代表不懂，答對一次也不代表已經學會。',
  ],
} as const;

const OTHER = '其他';

/** a local day key, not from before the site existed (a clock set wrong, or a test's lastAt: 1) */
const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '2024-01-01';
const dayOf = (at: number | undefined) => (typeof at === 'number' && at > 0 ? dayKey(at) : '');
const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/** 2026 年 12 月 3 日, or 12 月 3 日 */
export function dayText(day: string, withYear = true): string {
  const [y, m, d] = day.split('-').map(Number);
  return withYear ? `${y} 年 ${m} 月 ${d} 日` : `${m} 月 ${d} 日`;
}

export const moreText = (n: number) => (n > 0 ? `還有 ${n} 項` : '');

/** Record contexts (skillStatus addObservation) that belong to one activity kind. */
const CONTEXT_KINDS: Record<string, ActivityKind> = { game: 'game', lesson: 'lesson', theater: 'episode', town: 'town', play: 'classic', lab: 'lab' };

/** The activity a practice key or record context names: an activity id, or lesson:<id>, game:<id>, theater:<id>… */
export function activityOfKey(key: string): Activity | undefined {
  if (has(ACTIVITY_BY_ID, key)) return ACTIVITY_BY_ID[key];
  const i = key.indexOf(':');
  if (i <= 0) return undefined;
  const prefix = key.slice(0, i);
  const ref = key.slice(i + 1);
  if (!has(CONTEXT_KINDS, prefix)) return undefined;
  return ACTIVITIES.find((a) => a.kind === CONTEXT_KINDS[prefix] && a.ref === ref);
}

/** An activity's strand: the strand of its first skill (the one it is mainly about). */
function strandOf(a: Activity): StageId | '' {
  return SKILL_BY_ID[a.skillIds[0]]?.stage ?? '';
}

/**
 * The day a skill reached 學會: kept since masteredOn exists; for an older
 * record, the second day it was done without a hint (the earliest day the
 * two-days rule could be met), when every such day is still on the record.
 */
function masteredDay(o: SkillObservation): string {
  if (isDay(o.masteredOn)) return o.masteredOn;
  const days = o.indDays ?? [];
  if (days.length < 2 || days.length >= 12 || !days.every(isDay)) return '';
  return [...days].sort()[1];
}

function cut<T>(list: T[], max: number): SummaryList<T> {
  return { items: list.slice(0, max), more: moreText(list.length - max) };
}

export function buildSummary(records: SummaryRecords, limits: SummaryLimits = SUMMARY_LIMITS): LearningSummary {
  const skills = records.skills;
  const allDays = new Set<string>();
  const byActivity = new Map<string, Set<string>>();
  /** an activity seen on the record (its day set, to add days to) */
  const seen = (a: Activity | undefined) => {
    if (!a) return null;
    let s = byActivity.get(a.id);
    if (!s) byActivity.set(a.id, (s = new Set()));
    return s;
  };

  for (const [key, days] of Object.entries(records.practiceDays ?? {})) {
    const set = seen(activityOfKey(key));
    for (const d of days ?? []) {
      if (!isDay(d)) continue;
      allDays.add(d);
      set?.add(d);
    }
  }
  for (const [id, entry] of Object.entries(records.activityLog ?? {})) {
    const set = seen(activityOfKey(id));
    const d = dayOf(entry?.lastAt);
    if (!isDay(d)) continue;
    allDays.add(d);
    set?.add(d);
  }
  for (const o of Object.values(skills)) {
    if (!o) continue;
    for (const d of [...(o.indDays ?? []), o.masteredOn, dayOf(o.lastAt)]) if (isDay(d)) allDays.add(d);
    // an activity where it was done without a hint was practised, even if the days are not known
    for (const c of o.indContexts ?? []) seen(activityOfKey(c));
  }

  const status = (id: string) => parentStatus(skills[id]);
  const recent = (a: { id: string }, b: { id: string }) => (skills[b.id]?.lastAt ?? 0) - (skills[a.id]?.lastAt ?? 0);
  const empty = allDays.size === 0 && byActivity.size === 0 && !MAP_SKILLS.some((s) => status(s.id) !== 'none');

  const sorted = [...allDays].sort();
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const thisYear = last?.slice(0, 4);
  const period = sorted.length
    ? `紀錄期間：${first === last ? dayText(first) : `${dayText(first)}～${dayText(last, first.slice(0, 4) !== thisYear)}`}，有練習的日子：${sorted.length} 天`
    : '紀錄期間：日期沒有記下來';

  // 最近學會的: newest first; records that do not know the day go last
  const mastered = MAP_SKILLS.filter((s) => status(s.id) === 'can')
    .map((s) => ({ s, day: masteredDay(skills[s.id]!) }))
    .sort((a, b) => b.day.localeCompare(a.day))
    .map(({ s, day }): SummarySkill => (day ? { id: s.id, name: s.name, date: dayText(day, day.slice(0, 4) !== thisYear) } : { id: s.id, name: s.name }));

  const learning = MAP_SKILLS.filter((s) => status(s.id) === 'learning')
    .sort(recent)
    .map((s): SummarySkill => ({ id: s.id, name: s.name }));

  const practised = ACTIVITIES.filter((a) => byActivity.has(a.id));
  const hints = MAP_SKILLS.filter((s) => {
    const o = skills[s.id];
    return !!o && status(s.id) === 'learning' && o.supported >= OFTEN_HINTS && o.supported >= o.independent;
  })
    .sort(recent)
    .map((s): SummaryHint => {
      const where = practised.filter((a) => a.skillIds.includes(s.id)).map((a) => a.name);
      return { id: s.id, name: s.name, where: where.length ? `練習的地方：${where.slice(0, 3).join('、')}` : '' };
    });

  // 玩過的活動: when there are too many for the page, keep the ones played on most days (then most recently)
  const info = practised.map((a) => {
    const days = [...byActivity.get(a.id)!].sort();
    return { a, n: days.length, last: days[days.length - 1] ?? '' };
  });
  const keep = new Set(
    [...info]
      .sort((x, y) => y.n - x.n || y.last.localeCompare(x.last))
      .slice(0, limits.activities)
      .map((x) => x.a.id),
  );
  const shown = info.filter((x) => keep.has(x.a.id));
  const groups: SummaryGroup[] = [...STAGES.map((st) => ({ strand: st.id as StageId | '', title: st.title })), { strand: '' as const, title: OTHER }]
    .map((g) => ({
      ...g,
      activities: shown
        .filter((x) => strandOf(x.a) === g.strand)
        .map(({ a, n }): SummaryActivity => ({ id: a.id, name: a.trial ? `${a.name}（${TRIAL_NOTE}）` : a.name, trial: !!a.trial, days: n > 0 ? `${n} 天` : '' })),
    }))
    .filter((g) => g.activities.length > 0);

  return {
    empty,
    period,
    mastered: cut(mastered, limits.mastered),
    learning: cut(learning, limits.learning),
    hints: cut(hints, limits.hints),
    activities: { groups, more: moreText(info.length - shown.length) },
  };
}

/**
 * The preferences that are on, in plain words: what the child chose to use,
 * never why. Only the ones that change how the site looks, sounds or is
 * operated; lesson pacing is left out.
 */
export function preferenceLines(s: Settings): string[] {
  const out: string[] = [];
  if (s.zhuyinMode === 'all') out.push('字旁邊有注音');
  if (s.zhuyinMode === 'hard') out.push('比較難的字旁邊有注音');
  if (s.speechMode === 'all') out.push('點一下就念出來');
  if (s.speechMode === 'content') out.push('題目和數學會念出來');
  if (s.speechMode !== 'off' && s.speechRate < DEFAULT_SETTINGS.speechRate - 1e-9) out.push('念得慢一點');
  if (s.textScale > 1 + 1e-9) out.push('字大一點');
  if (s.largeButtons) out.push('大按鈕');
  if (s.buttonSpacing) out.push('按鈕之間空大一點');
  if (s.scanMode === 'keys') out.push('用一兩個按鍵玩（選項一個一個亮起）');
  if (s.scanMode === 'auto') out.push('用一個按鍵玩（選項自己輪流亮起）');
  if (s.tapGuard) out.push('誤觸保護（很快按兩下只算一下）');
  if (s.focusMode) out.push('畫面簡單一點');
  if (s.highContrast) out.push('高對比');
  if (s.motion === 'off') out.push('畫面不動（動畫關掉）');
  if (s.hintStart === 3) out.push('提示先看圖');
  return out;
}

/** Every line the page would print (for the tests: no scores, no percentages, no labels). */
export function summaryLines(summary: LearningSummary, prefs: string[] | null): string[] {
  const t = SUMMARY_TEXT;
  return [
    t.title,
    t.subtitle,
    t.child,
    t.date,
    summary.period,
    t.mastered,
    ...(summary.mastered.items.length ? summary.mastered.items.flatMap((s) => [s.name, s.date ?? '']) : [t.masteredNone]),
    summary.mastered.more,
    t.learning,
    ...(summary.learning.items.length ? summary.learning.items.map((s) => s.name) : [t.learningNone]),
    summary.learning.more,
    t.hints,
    ...(summary.hints.items.length ? [t.hintsLead, ...summary.hints.items.flatMap((h) => [h.name, h.where])] : [t.hintsNone]),
    summary.hints.more,
    t.activities,
    t.activitiesLead,
    ...summary.activities.groups.flatMap((g) => [g.strand, g.title, ...g.activities.flatMap((a) => [a.name, a.days])]),
    summary.activities.more,
    ...(prefs ? [t.prefs, t.prefsLead, ...(prefs.length ? prefs : [t.prefsNone])] : []),
    t.notes,
    ...t.footer,
  ].filter(Boolean);
}
