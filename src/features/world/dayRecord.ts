// Today's plan as saved on this device, read without the activity list: the
// pond home only needs "did today's adventure end?" and the day clock, and
// must not download every lesson for that (activities.ts reads the lessons).
// dayStore.ts adds the check that the plan's activities still exist.
import { loadJSON, saveJSON } from '../../engine/persistence/storage';
import { dayKey, type DayPlan } from '../../world/journey';

const PLAN_KEY = 'journey';

export interface JourneyDay {
  plan: DayPlan;
  /** when the child reached the ending today */
  endedAt: number | null;
  /** a grown-up chose 再玩一下 after the daily time */
  capOverride: boolean;
}

/**
 * Today's saved plan, or null (another day, a broken record, or — when
 * `knows` is given — it points at activities that no longer exist).
 */
export function readJourneyDay(now: number, knows: (activityId: string) => boolean = () => true): JourneyDay | null {
  const d = loadJSON<JourneyDay | null>(PLAN_KEY, null);
  if (!d || typeof d !== 'object' || !d.plan || d.plan.date !== dayKey(now) || !Array.isArray(d.plan.stops)) return null;
  if (d.plan.stops.some((s) => !Array.isArray(s.activityIds) || s.activityIds.some((id) => !knows(id)))) return null;
  return { plan: d.plan, endedAt: typeof d.endedAt === 'number' ? d.endedAt : null, capOverride: d.capOverride === true };
}

export function saveJourneyDay(d: JourneyDay): void {
  saveJSON(PLAN_KEY, d);
}

/** The site's day clock (the grown-ups corner's play timer), raw: read it with dayTimeUp(). */
export function loadDayClock(): unknown {
  return loadJSON<unknown>('play-timer', null);
}
