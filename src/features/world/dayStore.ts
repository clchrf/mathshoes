// Today's plan, saved on this device only (date-keyed: a reload keeps the
// plan; tomorrow starts a new one), and a read of the site's day clock.
// The plain read is in dayRecord.ts (the pond home uses it without loading
// the activity list); this adds the check that the plan's activities exist.
import { ACTIVITY_BY_ID } from '../../world/activities';
import { readJourneyDay, type JourneyDay } from './dayRecord';

export { loadDayClock, saveJourneyDay, type JourneyDay } from './dayRecord';

/** Today's saved plan, or null (another day, or it points at activities that no longer exist or are 試用中 now). */
export function loadJourneyDay(now: number): JourneyDay | null {
  return readJourneyDay(now, (id) => !!ACTIVITY_BY_ID[id] && !ACTIVITY_BY_ID[id].trial);
}
