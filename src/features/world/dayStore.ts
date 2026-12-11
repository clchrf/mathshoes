// Today's plan, saved on this device only (date-keyed: a reload keeps the
// plan; tomorrow starts a new one), and a read of the site's day clock.
import { loadJSON, saveJSON } from '../../engine/persistence/storage';
import { ACTIVITY_BY_ID } from '../../world/activities';
import { dayKey, type DayPlan } from '../../world/journey';

const PLAN_KEY = 'journey';

export interface JourneyDay {
  plan: DayPlan;
  /** when the child reached the ending today */
  endedAt: number | null;
  /** a grown-up chose 再玩一下 after the daily time */
  capOverride: boolean;
}

/** Today's saved plan, or null (another day, or it points at activities that no longer exist). */
export function loadJourneyDay(now: number): JourneyDay | null {
  const d = loadJSON<JourneyDay | null>(PLAN_KEY, null);
  if (!d || typeof d !== 'object' || !d.plan || d.plan.date !== dayKey(now) || !Array.isArray(d.plan.stops)) return null;
  if (d.plan.stops.some((s) => !Array.isArray(s.activityIds) || s.activityIds.some((id) => !ACTIVITY_BY_ID[id]))) return null;
  return { plan: d.plan, endedAt: typeof d.endedAt === 'number' ? d.endedAt : null, capOverride: d.capOverride === true };
}

export function saveJourneyDay(d: JourneyDay): void {
  saveJSON(PLAN_KEY, d);
}

/** The site's day clock (the grown-ups corner's play timer), raw: read it with dayTimeUp(). */
export function loadDayClock(): unknown {
  return loadJSON<unknown>('play-timer', null);
}
