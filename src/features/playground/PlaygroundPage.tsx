import { Navigate, useParams } from 'react-router-dom';
import { ActivityExit, ActivityHeader, ItemNotFound, useRecordRecent } from '../toolbox/activityKit';
import { activityFor } from '../../world/activities';
import { exitFor, useFromToday } from '../world/worldNav';
import { DoneBar } from '../world/DoneBar';
import { GAMES } from './games';
import './playground.css';

/**
 * A 數學遊樂場 game. Every game now sits in a place on the pond map, so /play
 * redirects home and 返回 goes back to the game's place (or to 今天的冒險).
 * No timers, lives, scores or prizes — the reward is the math outcome itself.
 */
export function PlaygroundPage() {
  const { gameId } = useParams();
  const game = gameId ? GAMES.find((g) => g.id === gameId) : undefined;
  const back = exitFor(activityFor('classic', gameId ?? ''), useFromToday());
  useRecordRecent('play', game?.id, game?.title, `/play/${gameId ?? ''}`);

  if (!gameId) return <Navigate to="/" replace />;
  return (
    <main id="main" className="page activity activity--play">
      {game ? (
        <>
          <ActivityHeader title={game.title} purpose={game.purpose} done={<DoneBar activity={activityFor('classic', game.id)} />} />
          {/* its own file, loaded on first use: the whole page waits for it (app/Layout.tsx), so nothing jumps */}
          <game.Component key={game.id} />
          <ActivityExit backTo={back.to} backLabel={back.label} />
        </>
      ) : (
        <ItemNotFound backTo={back.to} backLabel={back.label} />
      )}
    </main>
  );
}
