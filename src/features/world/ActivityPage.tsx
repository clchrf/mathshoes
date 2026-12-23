// /go/:activityId — runs a v2 game inside the GameShell. The game's file is
// loaded the first time it is opened (PondShell's Suspense waits for it).
import { useParams } from 'react-router-dom';
import { ACTIVITY_BY_ID } from '../../world/activities';
import { useLazyItem } from '../../app/lazyRegistry';
import { GAME_REGISTRY } from '../games/registry';
import { GameShell } from './GameShell';
import { NotFoundPage } from '../../app/NotFoundPage';

export function ActivityPage() {
  const { activityId = '' } = useParams();
  const activity = ACTIVITY_BY_ID[activityId];
  const game = useLazyItem(GAME_REGISTRY, activity?.kind === 'game' ? activity.ref : '');
  if (!activity || !game) return <NotFoundPage />;
  return <GameShell key={activity.id} activity={activity} game={game} />;
}
