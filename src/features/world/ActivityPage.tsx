// /go/:activityId — runs a v2 game inside the GameShell.
import { useParams } from 'react-router-dom';
import { ACTIVITY_BY_ID } from '../../world/activities';
import { getGame } from '../games/registry';
import { GameShell } from './GameShell';
import { NotFoundPage } from '../../app/NotFoundPage';

export function ActivityPage() {
  const { activityId = '' } = useParams();
  const activity = ACTIVITY_BY_ID[activityId];
  const game = activity?.kind === 'game' ? getGame(activity.ref) : undefined;
  if (!activity || !game) return <NotFoundPage />;
  return <GameShell key={activity.id} activity={activity} game={game} />;
}
