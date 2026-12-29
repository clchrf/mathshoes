// Saved learning records come back from localStorage, which a half-cleared
// browser, an extension or an older version of the site may have left in any
// shape. Every field is checked here; a part that does not fit is dropped
// (never the whole record), so one bad value can never blank the site.
import type { SkillObservation } from '../../engine/assessment/skillStatus';
import type { ActivityLogEntry, AssessmentAnswer, AssessmentRecord, GameSave, LessonProgress, Progress, RecentItem } from './ProgressContext';
import { DAY_KEY, PRACTICE_DAYS_KEPT } from './practiceDays';

const RESULTS = ['independent', 'supported', 'incorrect', 'skipped'] as const;
const RECENT_KINDS = ['lesson', 'lab', 'play', 'tool', 'explore', 'print', 'town'] as const;
const ASSESSMENT_STATUS = ['skipped', 'in-progress', 'completed'] as const;
/** keys that must never be copied from parsed data into an object */
const UNSAFE = new Set(['__proto__', 'constructor', 'prototype']);

type Obj = Record<string, unknown>;

export const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const time = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
const strings = (v: unknown, max = 500) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, max) : []);
const oneOf = <T extends string>(v: unknown, list: readonly T[]): v is T => typeof v === 'string' && (list as readonly string[]).includes(v);

/** A record keyed by id: keeps only entries whose value `fix` accepts. */
function byId<T>(v: unknown, fix: (x: unknown) => T | null): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isObj(v)) return out;
  for (const [k, x] of Object.entries(v)) {
    if (UNSAFE.has(k)) continue;
    const fixed = fix(x);
    if (fixed !== null) out[k] = fixed;
  }
  return out;
}

function skill(v: unknown): SkillObservation | null {
  if (!isObj(v)) return null;
  const o: SkillObservation = { independent: count(v.independent), supported: count(v.supported), incorrect: count(v.incorrect), skipped: count(v.skipped) };
  if (typeof v.lastAt === 'number' && Number.isFinite(v.lastAt)) o.lastAt = v.lastAt;
  if (Array.isArray(v.indDays)) o.indDays = strings(v.indDays, 12);
  if (Array.isArray(v.indContexts)) o.indContexts = strings(v.indContexts, 12);
  if (typeof v.masteredOn === 'string' && DAY_KEY.test(v.masteredOn)) o.masteredOn = v.masteredOn;
  // right on the first 確定 (the games' step-up counts only these); never more than the right answers
  if (typeof v.firstTry === 'number' && Number.isFinite(v.firstTry)) o.firstTry = Math.min(count(v.firstTry), o.independent + o.supported);
  return o;
}

function lesson(v: unknown): LessonProgress | null {
  if (!isObj(v)) return null;
  const lp: LessonProgress = {
    stepIndex: count(v.stepIndex),
    completed: v.completed === true,
    doneSteps: strings(v.doneSteps),
    widgetState: byId(v.widgetState, (x) => (isObj(x) ? x : null)),
    hintLevels: byId(v.hintLevels, (x) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(5, Math.floor(x))) : null)),
    updatedAt: time(v.updatedAt),
  };
  if (v.atPieceEnd === true) lp.atPieceEnd = true;
  return lp;
}

function answer(v: unknown): AssessmentAnswer | null {
  if (!isObj(v) || typeof v.questionId !== 'string' || !oneOf(v.result, RESULTS)) return null;
  return { questionId: v.questionId, level: count(v.level), skillIds: strings(v.skillIds), result: v.result };
}

function assessment(v: unknown): AssessmentRecord | null {
  if (!isObj(v) || !oneOf(v.status, ASSESSMENT_STATUS)) return null;
  const a: AssessmentRecord = {
    status: v.status,
    answers: Array.isArray(v.answers) ? v.answers.map(answer).filter((x): x is AssessmentAnswer => x !== null) : [],
    recommendedLessonIds: strings(v.recommendedLessonIds),
    updatedAt: time(v.updatedAt),
  };
  if (typeof v.note === 'string') a.note = v.note;
  return a;
}

function recent(v: unknown): RecentItem | null {
  if (!isObj(v) || !oneOf(v.kind, RECENT_KINDS)) return null;
  if (typeof v.id !== 'string' || typeof v.title !== 'string' || typeof v.path !== 'string') return null;
  // only paths inside this site: a stored link can never point somewhere else
  if (!v.path.startsWith('/') || v.path.startsWith('//')) return null;
  return { kind: v.kind, id: v.id, title: v.title, path: v.path, at: time(v.at) };
}

function gameSave(v: unknown): GameSave | null {
  if (!isObj(v)) return null;
  const g: GameSave = { updatedAt: time(v.updatedAt) };
  if (isObj(v.state)) g.state = v.state;
  return g;
}

function logEntry(v: unknown): ActivityLogEntry | null {
  if (!isObj(v)) return null;
  return { pieces: count(v.pieces), lastAt: time(v.lastAt) };
}

/** A list of local day keys (the newest PRACTICE_DAYS_KEPT); anything else in it is dropped. */
function dayList(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  return v.filter((x): x is string => typeof x === 'string' && DAY_KEY.test(x)).slice(-PRACTICE_DAYS_KEPT);
}

/** A Progress the app can always render: unknown or broken parts become empty. */
export function sanitizeProgress(raw: unknown): Progress {
  if (!isObj(raw) || raw.version !== 1) return { version: 1, skills: {}, lessons: {}, assessment: null, recent: [], games: {}, activityLog: {} };
  const p: Progress = {
    version: 1,
    skills: byId(raw.skills, skill),
    lessons: byId(raw.lessons, lesson),
    assessment: assessment(raw.assessment),
    recent: Array.isArray(raw.recent) ? raw.recent.map(recent).filter((x): x is RecentItem => x !== null).slice(0, 8) : [],
    games: byId(raw.games, gameSave),
    activityLog: byId(raw.activityLog, logEntry),
  };
  // only records that keep practice days have them (older ones load as before)
  if (isObj(raw.practiceDays)) p.practiceDays = byId(raw.practiceDays, dayList);
  return p;
}
