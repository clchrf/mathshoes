// 今天的冒險: how one day is planned (BLUEPRINT §4.3 and §7). Pure functions:
// the page injects `now` and the records, so every rule is unit-tested.
//
//   warm-up  an activity whose skills the child already shows (independent or
//            emerging), not played today; the one played longest ago first
//            (spaced review, an easy start).
//   main     the next skill on the learning trajectory whose prerequisites are
//            met but that has no independent record yet, in ONE activity of
//            ONE place (one new thing at a time).
//   choice   two activities from two other places; the child picks
//            (autonomy is a hypothesis to test, BLUEPRINT §3.9).
//   ending   the host says what we found today and gives one small task to do
//            at home (transfer, a clear end).
//
// A grown-up may choose up to three activities that come first (大人指定練習,
// assigned.ts): they take the warm-up's place, then the main stop's, so the
// day never gets longer; the child's choice stays while there is room.
//
// Conservative like the rest of the site: one right answer is not mastery,
// one wrong answer is not "doesn't understand", a skip is no information.
// Nothing here is a score, and nothing is ever locked.
import type { PlaceId } from '../components/scenes/places';
import { SKILLS, SKILL_BY_ID } from '../curriculum/skills/skills';
import { skillStatus, type SkillObservation } from '../engine/assessment/skillStatus';
import { recommendable, type Activity, type ActivityKind } from './activities';
import { pickAssigned } from './assigned';
import { HOME_PLACES } from './places';

/** assigned: one activity a grown-up chose (大人指定練習); the route calls it 練一練. */
export type StopKind = 'assigned' | 'warmup' | 'main' | 'choice' | 'ending';

export interface JourneyStop {
  kind: StopKind;
  /** assigned / warm-up / main: one activity; choice: two to pick from; ending: none */
  activityIds: string[];
}

export interface DayPlan {
  /** local calendar day, YYYY-MM-DD */
  date: string;
  /**
   * always in the order assigned → warm-up → main → choice → ending (stops
   * that found nothing, or that the assigned ones took the place of, are left out)
   */
  stops: JourneyStop[];
  /**
   * the skill the day is about: the trajectory skill of the main stop, if one
   * was found; on a day the grown-up's picks fill instead, the skill they work on
   */
  mainSkillId: string | null;
  /** where the ending happens (the main stop's place, else the picks'): its host says goodbye */
  endingPlaceId: PlaceId;
  /** HOME_TASKS id */
  homeTaskId: string;
  /**
   * the grown-up's picks the plan was made with (ids, in order; unknown and
   * 試用中 ones left out). A saved plan made with other picks is made again.
   * Missing in plans saved before 大人指定練習 (read as none).
   */
  assigned?: string[];
}

/** What the planner reads from progress.activityLog. */
export interface ActivityLogLike {
  pieces: number;
  lastAt: number;
}

export interface JourneyInput {
  now: number;
  /** the activities that can run right now (e.g. v2 games that are registered) */
  activities: Activity[];
  skills: Record<string, SkillObservation | undefined>;
  activityLog: Record<string, ActivityLogLike | undefined>;
  /**
   * 大人指定練習: activity ids a grown-up chose, in their order. Unknown,
   * unavailable and 試用中 ones are silently ignored (assigned.ts pickAssigned).
   */
  assigned?: readonly string[];
}

/** Play stops in a day (warm-up, main, choice): the grown-up's picks take their places, never add to them. */
export const DAY_PLAY_STOPS = 3;

// ---------------------------------------------------------------- days

const DAY_MS = 86_400_000;

/** Local midnight before `now`. */
export function startOfDay(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(now: number): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** A stable day counter (for gentle day-to-day variety; never random). */
export function dayNumber(now: number): number {
  const d = new Date(now);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
}

/**
 * Warm-up rank by how many calendar days ago an activity was last played:
 * 0 = 2–7 days (a gentle gap, the best time to come back), 1 = longer ago,
 * 2 = yesterday or later (too soon). Spacing helps (EVIDENCE #37, adults —
 * unverified for children), so this only orders the choice; never shown.
 */
export function revisitRank(lastAt: number, now: number): number {
  const gap = Math.round((startOfDay(now) - startOfDay(lastAt)) / DAY_MS);
  if (gap >= 2 && gap <= 7) return 0;
  return gap > 7 ? 1 : 2;
}

export function playedToday(log: ActivityLogLike | undefined, now: number): boolean {
  return !!log && log.lastAt >= startOfDay(now) && log.lastAt <= now + DAY_MS;
}

// ---------------------------------------------------------------- skills

const SKILL_INDEX: Record<string, number> = Object.fromEntries(SKILLS.map((s, i) => [s.id, i]));

/** Length of the longest prerequisite chain under a skill (roots are 0). */
export function skillDepth(id: string, seen: Set<string> = new Set()): number {
  const s = SKILL_BY_ID[id];
  if (!s || seen.has(id)) return 0;
  seen.add(id);
  const d = s.prerequisites.length ? 1 + Math.max(...s.prerequisites.map((p) => skillDepth(p, seen))) : 0;
  seen.delete(id);
  return d;
}

/**
 * The new strands (G patterns and order, H space) join the main number line
 * (BLUEPRINT §7: counting → one-to-one → cardinality → counting on →
 * composing → place value) one level later, so the number line leads.
 */
const STRAND_LAG: Record<string, number> = { G: 1, H: 1 };

/**
 * The learning trajectory: skills by depth (what has to come first), then in
 * skill-map order. Every skill comes after its prerequisites, and the pattern
 * and space strands are woven in early instead of waiting until the end.
 */
export const TRAJECTORY: string[] = [...SKILLS]
  .map((s) => ({ id: s.id, depth: skillDepth(s.id) + (STRAND_LAG[s.stage] ?? 0), index: SKILL_INDEX[s.id] }))
  .sort((a, b) => a.depth - b.depth || a.index - b.index)
  .map((s) => s.id);

/** The child already shows this skill: a record of independent work (emerging or independent). */
export function showsSkill(obs: SkillObservation | undefined): boolean {
  const st = skillStatus(obs);
  return st === 'independent' || st === 'emerging';
}

/**
 * Skills counted as "met" for planning: the ones the child shows, plus every
 * prerequisite under them (a child who composes 7 from 5 and 2 can count to 7).
 */
export function metSkills(skills: JourneyInput['skills']): Set<string> {
  const met = new Set<string>();
  const addUnder = (id: string) => {
    for (const p of SKILL_BY_ID[id]?.prerequisites ?? []) {
      if (met.has(p)) continue;
      met.add(p);
      addUnder(p);
    }
  };
  for (const [id, obs] of Object.entries(skills)) {
    if (!showsSkill(obs)) continue;
    met.add(id);
    addUnder(id);
  }
  return met;
}

const prereqsMet = (id: string, met: Set<string>) => (SKILL_BY_ID[id]?.prerequisites ?? []).every((p) => met.has(p));

/** Share of an activity's skills that are not reachable yet (0 = everything it asks is next or known). */
function unready(a: Activity, met: Set<string>): number {
  if (!a.skillIds.length) return 0;
  return a.skillIds.filter((id) => !met.has(id) && !prereqsMet(id, met)).length / a.skillIds.length;
}

// ---------------------------------------------------------------- ranking

/** v2 games first: they adapt their own level (GameDef.pickLevel). */
const KIND_RANK: Record<ActivityKind, number> = { game: 0, lesson: 1, town: 2, classic: 3, lab: 3, episode: 4 };

type Ranked = { a: Activity; keys: number[] };
const byKeys = (x: Ranked, y: Ranked) => {
  for (let i = 0; i < x.keys.length; i++) if (x.keys[i] !== y.keys[i]) return x.keys[i] - y.keys[i];
  return 0;
};
function best(list: Activity[], keys: (a: Activity, i: number) => number[]): Activity | undefined {
  return list
    .map((a, i) => ({ a, keys: [...keys(a, i), i] }))
    .sort(byKeys)[0]?.a;
}

// ---------------------------------------------------------------- the plan

/**
 * The skill the main stop works on: the first on the trajectory that is next
 * (prerequisites met, not shown yet) and has an activity. A skill is passed
 * over when every activity for it was played on an earlier day and nothing
 * was recorded for it (e.g. a film that only shows the idea): the day moves
 * on instead of offering the same thing forever.
 */
export function nextSkill(raw: JourneyInput): string | null {
  // 試用中 activities are never suggested, so a skill only they observe is not next yet
  const input = { ...raw, activities: recommendable(raw.activities) };
  const met = metSkills(input.skills);
  const dayStart = startOfDay(input.now);
  const triedWithoutRecord = (id: string) => {
    if (input.skills[id]) return false;
    const acts = input.activities.filter((a) => a.skillIds.includes(id));
    return acts.every((a) => {
      const at = input.activityLog[a.id]?.lastAt ?? 0;
      return at > 0 && at < dayStart;
    });
  };
  const observed = new Set(input.activities.flatMap((a) => a.skillIds));
  return TRAJECTORY.find((id) => !met.has(id) && prereqsMet(id, met) && observed.has(id) && !triedWithoutRecord(id)) ?? null;
}

export function planDay(raw: JourneyInput): DayPlan {
  // 試用中 activities stay playable from their place but are never part of a day
  const input = { ...raw, activities: recommendable(raw.activities) };
  const { now, activities, activityLog } = input;
  const met = metSkills(input.skills);
  const today = (a: Activity) => (playedToday(activityLog[a.id], now) ? 1 : 0);
  const lastAt = (a: Activity) => activityLog[a.id]?.lastAt ?? 0;

  // 大人指定練習: the grown-up's picks come first, in their order (unknown,
  // unavailable and 試用中 ones are left out). They take the warm-up's place,
  // then the main stop's, so the day keeps its length. The child's choice
  // never gives way: at most two picks (MAX_ASSIGNED), so 你來選 is always there.
  const assigned = pickAssigned(raw.assigned, activities);
  const room = DAY_PLAY_STOPS - assigned.length;
  const used = new Set<string>(assigned.map((a) => a.id));
  const stops: JourneyStop[] = assigned.map((a) => ({ kind: 'assigned', activityIds: [a.id] }));

  // main first (the reason for the day), then a warm-up that is not the same activity
  // (warm-up: played before, preferably 2–7 days ago, then longer ago, then yesterday)
  const mainSkillId = nextSkill(input);
  const rest = activities.filter((a) => !used.has(a.id));
  const mainActivity =
    room < 2
      ? undefined
      : mainSkillId
        ? best(
            rest.filter((a) => a.skillIds.includes(mainSkillId)),
            (a) => [today(a), KIND_RANK[a.kind], unready(a, met), a.ages[0]],
          )
        : // nothing new is reachable: keep practising whatever was played longest ago
          best(rest, (a) => [today(a), unready(a, met), lastAt(a) || 0, KIND_RANK[a.kind]]);
  if (mainActivity) used.add(mainActivity.id);

  const familiar = activities.filter((a) => !used.has(a.id) && a.skillIds.length > 0 && a.skillIds.every((id) => met.has(id)) && !today(a));
  const warmup =
    room < DAY_PLAY_STOPS
      ? undefined
      : (best(familiar, (a) => [lastAt(a) ? 0 : 1, lastAt(a) ? revisitRank(lastAt(a), now) : 0, lastAt(a), KIND_RANK[a.kind]]) ??
        // a first day: the easiest thing that is ready now
        best(
          activities.filter((a) => !used.has(a.id) && a.placeId !== 'shop'),
          (a) => [today(a), a.ages[0], KIND_RANK[a.kind], unready(a, met)],
        ));
  if (warmup) {
    used.add(warmup.id);
    stops.push({ kind: 'warmup', activityIds: [warmup.id] });
  }
  if (mainActivity) stops.push({ kind: 'main', activityIds: [mainActivity.id] });

  // choice: two other places, rotated by day so the pair changes from day to day
  // (away from the places the day already visits)
  const visited = [...assigned, mainActivity, warmup].map((a) => a?.placeId);
  const avoid = new Set<PlaceId>(visited.filter((p): p is PlaceId => !!p));
  const rotate = (ids: PlaceId[]) => {
    const k = ids.length ? dayNumber(now) % ids.length : 0;
    return [...ids.slice(k), ...ids.slice(0, k)];
  };
  const pickIn = (place: PlaceId) =>
    best(
      activities.filter((a) => a.placeId === place && !used.has(a.id)),
      (a) => [today(a), unready(a, met), lastAt(a), a.ages[0], KIND_RANK[a.kind]],
    );
  const choice: Activity[] = [];
  const places = room < 1 ? [] : [...rotate(HOME_PLACES.filter((p) => !avoid.has(p))), ...rotate(HOME_PLACES.filter((p) => avoid.has(p) && p !== mainActivity?.placeId))];
  for (const place of places) {
    if (choice.length === 2) break;
    const a = pickIn(place);
    if (a) {
      choice.push(a);
      used.add(a.id);
    }
  }
  if (choice.length) stops.push({ kind: 'choice', activityIds: choice.map((a) => a.id) });

  // the ending speaks about the main stop's skill; when there is none, about the picks'
  const focus = assigned.length && !(mainActivity && mainSkillId) ? picksFocus(assigned, mainSkillId, met) : null;
  const daySkillId = focus ? focus.skillId : mainSkillId;
  const endingPlaceId: PlaceId = focus?.placeId ?? mainActivity?.placeId ?? warmup?.placeId ?? 'path';
  stops.push({ kind: 'ending', activityIds: [] });
  return {
    date: dayKey(now),
    stops,
    mainSkillId: daySkillId,
    endingPlaceId,
    homeTaskId: homeTaskFor(daySkillId, now).id,
    assigned: assigned.map((a) => a.id),
  };
}

/**
 * What a day made of the grown-up's picks is about: the next trajectory skill
 * if a pick works on it, else the first pick's skill nearest the child (ready
 * now and not shown yet, then not shown yet, then its first skill). A pick
 * with no skills (a free-play lab item) is passed over; none at all → null.
 */
function picksFocus(picks: Activity[], nextId: string | null, met: Set<string>): { skillId: string | null; placeId: PlaceId } {
  const onNext = nextId ? picks.find((a) => a.skillIds.includes(nextId)) : undefined;
  if (onNext && nextId) return { skillId: nextId, placeId: onNext.placeId };
  for (const a of picks) {
    const skill =
      a.skillIds.find((id) => !met.has(id) && prereqsMet(id, met)) ?? a.skillIds.find((id) => !met.has(id)) ?? a.skillIds[0];
    if (skill) return { skillId: skill, placeId: a.placeId };
  }
  return { skillId: null, placeId: picks[0].placeId };
}

/**
 * A place's activities, best next first: ready for the child (prerequisites
 * met), something new to find in it, not played already today, then the
 * authored order (easiest first); 試用中 activities last. Used to choose
 * which cards come first; every activity stays reachable.
 */
export function rankActivities(input: JourneyInput): Activity[] {
  const met = metSkills(input.skills);
  const hasNext = (a: Activity) => (a.skillIds.some((id) => !met.has(id) && prereqsMet(id, met)) ? 0 : 1);
  // 試用中 activities come after the reviewed ones (still listed, never first)
  return input.activities
    .map((a, i) => ({ a, keys: [a.trial ? 1 : 0, unready(a, met) >= 1 && a.skillIds.length ? 1 : 0, playedToday(input.activityLog[a.id], input.now) ? 1 : 0, hasNext(a), i] }))
    .sort(byKeys)
    .map((r) => r.a);
}

// ---------------------------------------------------------------- progress through the day

/** A play stop is done once any of its activities finished a piece (or was marked 我玩好了) today. */
export function stopDone(stop: JourneyStop, activityLog: JourneyInput['activityLog'], now: number, endedAt?: number | null): boolean {
  if (stop.kind === 'ending') return !!endedAt && endedAt >= startOfDay(now);
  return stop.activityIds.some((id) => playedToday(activityLog[id], now));
}

/** Index of the stop the frog stands on: the first one not done (the ending when all are done). */
export function currentStop(plan: DayPlan, activityLog: JourneyInput['activityLog'], now: number, endedAt?: number | null): number {
  const i = plan.stops.findIndex((s) => !stopDone(s, activityLog, now, endedAt));
  return i === -1 ? plan.stops.length - 1 : i;
}

/** What the host says at the end: the math of the main stop, in one sentence. */
export function endingFinding(plan: DayPlan): string {
  const skill = plan.mainSkillId ? SKILL_BY_ID[plan.mainSkillId] : undefined;
  return skill ? `今天我們發現：${skill.description}` : '今天我們一起動腦想了好多事。';
}

// ---------------------------------------------------------------- daily time

/**
 * The day's play clock as the site keeps it (the grown-ups corner's play
 * timer, key `play-timer`): read defensively, it is another module's data.
 */
interface DayClockLike {
  day?: unknown;
  activeMs?: unknown;
  byeAt?: unknown;
  remindAtMs?: unknown;
}

/**
 * Has today's suggested time been played (BLUEPRINT §4.3)? True after the
 * child said 明天見, or when active play reached the daily minutes (or the
 * later point a 再玩一下 moved it to). It only changes what the frog says;
 * nothing is ever locked.
 */
export function dayTimeUp(clock: unknown, now: number, capMinutes: number): boolean {
  if (!clock || typeof clock !== 'object') return false;
  const c = clock as DayClockLike;
  if (c.day !== dayKey(now)) return false;
  if (typeof c.byeAt === 'number') return true;
  const active = typeof c.activeMs === 'number' ? c.activeMs : 0;
  const due = typeof c.remindAtMs === 'number' ? c.remindAtMs : capMinutes * 60_000;
  return active >= due;
}

/** settings.dailyMinutes, read defensively (the grown-ups corner owns the setting). Default 15. */
export function dailyCap(settings: object): number {
  const v = (settings as { dailyMinutes?: unknown }).dailyMinutes;
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 15;
}

// ---------------------------------------------------------------- home tasks

/** Skill strands of the skill map (A–I). */
export type Strand = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I';

export interface HomeTask {
  id: string;
  strand: Strand;
  /** one short sentence a grown-up can read aloud; real objects at home */
  text: string;
}

/** Small things to do away from the screen, by strand (transfer to real life). */
export const HOME_TASKS: HomeTask[] = [
  { id: 'a-shoes', strand: 'A', text: '數數看，門口有幾雙鞋？' },
  { id: 'a-spoons', strand: 'A', text: '吃飯的時候，一個人放一支湯匙，一共放了幾支？' },
  { id: 'b-socks', strand: 'B', text: '比一比：襪子和鞋子，哪一個比較多？' },
  { id: 'b-line', strand: 'B', text: '把五個小玩具排成一排，再散開，還是一樣多嗎？' },
  { id: 'c-split', strand: 'C', text: '拿七顆小豆子，分成兩堆，有幾種分法？' },
  { id: 'c-hands', strand: 'C', text: '伸出一隻手和兩根手指，這樣是幾根？' },
  { id: 'd-snack', strand: 'D', text: '吃點心的時候說說看：本來有幾個，吃掉幾個，還剩幾個？' },
  { id: 'd-cups', strand: 'D', text: '桌上有三個杯子，再拿兩個來，現在有幾個？' },
  { id: 'e-tens', strand: 'E', text: '把豆子十顆放一堆，數數看有幾堆、還剩幾顆。' },
  { id: 'e-door', strand: 'E', text: '找一找家裡的門牌或電梯，上面的數字有幾個十？' },
  { id: 'f-shop', strand: 'F', text: '買東西的時候，看看價錢是幾個十和幾個一。' },
  { id: 'g-shoes', strand: 'G', text: '把家裡的鞋子，從短排到長。' },
  { id: 'g-pattern', strand: 'G', text: '用湯匙和筷子，排一排會重複的規律。' },
  { id: 'h-hide', strand: 'H', text: '把一個玩具藏起來，說說看它在上面、下面，還是裡面。' },
  { id: 'i-socks', strand: 'I', text: '把襪子一雙一雙配好，兩隻兩隻數，一共有幾隻？' },
  { id: 'i-grapes', strand: 'I', text: '每個盤子放 3 顆葡萄，放了 4 盤，一共幾顆？' },
];

export const HOME_TASK_BY_ID: Record<string, HomeTask> = Object.fromEntries(HOME_TASKS.map((t) => [t.id, t]));

/** The home task for a day: the main skill's strand, varied by day (counting shoes when there is nothing yet). */
export function homeTaskFor(skillId: string | null, now: number): HomeTask {
  const strand = (SKILL_BY_ID[skillId ?? '']?.stage ?? 'A') as Strand;
  const list = HOME_TASKS.filter((t) => t.strand === strand);
  const pool = list.length ? list : HOME_TASKS.filter((t) => t.strand === 'A');
  return pool[dayNumber(now) % pool.length];
}
