// Which activities can run right now. A v2 game shows up in the world only
// once its module is registered (src/features/games/registry.ts), so the
// world never offers a door that leads nowhere while games are being built.
// (Only the list of game folders is checked; no game file is loaded.)
import { ACTIVITIES, type Activity } from '../../world/activities';
import { hasGame } from '../games/registry';

export function isAvailable(a: Activity): boolean {
  return a.kind !== 'game' || hasGame(a.ref);
}

export function availableActivities(): Activity[] {
  return ACTIVITIES.filter(isAvailable);
}
