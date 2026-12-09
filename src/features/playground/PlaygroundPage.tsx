import { useParams } from 'react-router-dom';
import { ActivityHeader, ActivityIndex, ItemNotFound, useRecordRecent } from '../toolbox/activityKit';
import { GAMES } from './games';
import './playground.css';

const BACK = { backTo: '/play', backLabel: '回到遊樂場' };

/**
 * 數學遊樂場: games whose play IS the math. No timers, lives, scores or
 * prizes — the reward is the math outcome itself ("剛好 10！").
 */
export function PlaygroundPage() {
  const { gameId } = useParams();
  const game = gameId ? GAMES.find((g) => g.id === gameId) : undefined;
  useRecordRecent('play', game?.id, game?.title, `/play/${gameId ?? ''}`);

  if (!gameId) {
    return (
      <main id="main" className="page activity activity--play">
        <ActivityIndex
          title="數學遊樂場"
          intro="每個遊戲都在玩數學。不計時，也不計分，慢慢玩。"
          listLabel="數學遊戲"
          entries={GAMES.map((g) => ({ id: g.id, title: g.title, description: g.purpose, tag: g.tag, path: `/play/${g.id}` }))}
        />
      </main>
    );
  }

  return (
    <main id="main" className="page activity activity--play">
      {game ? (
        <>
          <ActivityHeader {...BACK} title={game.title} purpose={game.purpose} />
          <game.Component key={game.id} />
        </>
      ) : (
        <ItemNotFound {...BACK} />
      )}
    </main>
  );
}
