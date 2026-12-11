// Where "back" goes from an activity: to 今天的冒險 when the child came from
// the day's route (?from=today), otherwise to the activity's place.
import { useSearchParams } from 'react-router-dom';
import { PLACES, type BackdropId, type PlaceId } from '../../components/scenes/places';
import { WORLD_PLACE_BY_ID } from '../../world/places';
import { activityPath, type Activity } from '../../world/activities';

export const FROM_TODAY = 'today';

/** True when this page was opened from 今天的冒險. */
export function useFromToday(): boolean {
  const [params] = useSearchParams();
  return params.get('from') === FROM_TODAY;
}

/** The link that starts an activity, remembering that it was started from the day's route. */
export function activityHref(a: Activity, fromToday = false): string {
  return fromToday ? `${activityPath(a)}?from=${FROM_TODAY}` : activityPath(a);
}

export interface ExitTarget {
  to: string;
  /** the button label, e.g. 回到熊熊倉庫 */
  label: string;
}

export function exitFor(activity: Activity | undefined, fromToday: boolean): ExitTarget {
  if (fromToday) return { to: '/today', label: '回到今天的冒險' };
  if (!activity) return { to: '/', label: '回到首頁' };
  const place = WORLD_PLACE_BY_ID[activity.placeId];
  return { to: `/place/${activity.placeId}`, label: `回到${place.name}` };
}

/** The backdrop a place uses (the shoe shop sits on the pond's bank). */
export function backdropOf(placeId: PlaceId): BackdropId {
  return PLACES.find((p) => p.id === placeId)?.backdrop ?? 'pond';
}
