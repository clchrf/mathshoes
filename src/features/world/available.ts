// Which activities can run right now. A v2 game shows up in the world only
// once its module is registered (src/features/games/registry.ts), so the
// world never offers a door that leads nowhere while games are being built.
import { ACTIVITIES, type Activity } from '../../world/activities';
import { getGame } from '../games/registry';

export function isAvailable(a: Activity): boolean {
  return a.kind !== 'game' || !!getGame(a.ref);
}

export function availableActivities(): Activity[] {
  return ACTIVITIES.filter(isAvailable);
}
