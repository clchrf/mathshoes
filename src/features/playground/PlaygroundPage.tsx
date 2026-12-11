import { useParams } from 'react-router-dom';
import { activityFor } from '../../world/activities';
import { ActivityHeader, ItemNotFound, useRecordRecent } from '../toolbox/activityKit';
import { DoneBar } from '../world/DoneBar';
import { exitFor, useFromToday } from '../world/worldNav';
import { GAMES } from './games';
import './playground.css';

/**
 * /play/:gameId — the older games whose play IS the math, now doors inside
 * the world's places. No timers, lives, scores or prizes — the reward is the
 * math outcome itself ("剛好 10！"). Back goes to the game's place (or
 * 今天的冒險); 「我玩好了」 ends the visit.
 */
export function PlaygroundPage() {
  const { gameId = '' } = useParams();
  const fromToday = useFromToday();
  const game = GAMES.find((g) => g.id === gameId);
  const activity = game ? activityFor('classic', game.id) : undefined;
  const exit = exitFor(activity, fromToday);
  useRecordRecent('play', game?.id, game?.title, `/play/${gameId}`);

  return (
    <main id="main" className="page activity activity--play">
      {game ? (
        <>
          <ActivityHeader backTo={exit.to} backLabel={exit.label} title={game.title} purpose={game.purpose} foldPurpose />
          <game.Component key={game.id} />
          <DoneBar activity={activity} />
        </>
      ) : (
        <ItemNotFound backTo={exit.to} backLabel={exit.label} />
      )}
    </main>
  );
}
