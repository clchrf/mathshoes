// The frame around every v2 game (ARCHITECTURE_V2 §3). The game owns only
// its stage; the shell owns the rest and provides the GameApi:
//   - the place's backdrop behind everything (fixed to the screen, so its
//     sky and ground keep their proportions however tall the game is);
//   - top band: the place's host and ONE line (spoken; 聽／再聽一次);
//   - the stage: a white card with the game (also on the dark night sky);
//   - the end of a short piece: the host happy, the finding in one
//     sentence, and 休息一下｜動一動｜換一個｜再一小段;
//   - exit at the bottom left (to the place, or to 今天的冒險).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProgress } from '../progress/ProgressContext';
import { skillStatus, type ObservationResult } from '../../engine/assessment/skillStatus';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { SceneBackdrop } from '../../components/scenes/SceneBackdrop';
import { DARK_BACKDROPS } from '../../components/scenes/places';
import type { CharacterMood } from '../../components/characters/types';
import { WORLD_PLACE_BY_ID } from '../../world/places';
import type { Activity } from '../../world/activities';
import type { GameApi, GameDef } from '../games/types';
import { rightAnswers } from '../games/levels';
import { HostFigure, HostLine } from './HostLine';
import { MoveBreak } from '../wellbeing/MoveBreak';
import { backdropOf, exitFor, useFromToday } from './worldNav';
import './world.css';
import './gameShell.css';

export function GameShell({ activity, game }: { activity: Activity; game: GameDef }) {
  const navigate = useNavigate();
  const fromToday = useFromToday();
  const { progress, recordSkills, setGameState, logActivity } = useProgress();
  const place = WORLD_PLACE_BY_ID[activity.placeId];
  const backdrop = backdropOf(activity.placeId);
  const exit = exitFor(activity, fromToday);

  // n changes on every say(), so the same sentence said again is spoken again
  const [line, setLine] = useState<{ text: string; mood: CharacterMood; n: number }>({ text: activity.invite, mood: 'default', n: 0 });
  const [pieceEnd, setPieceEnd] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const endRef = useRef<HTMLHeadingElement>(null);

  // The rung is chosen when a piece starts, not on every record.
  const pickLevel = () => {
    const statusOf = (id: string) => skillStatus(progress.skills[id]);
    // right answers, with or without a hint (owner decision 2026-12-23)
    const rightOf = (id: string) => rightAnswers(progress.skills[id]);
    return Math.max(0, Math.min(game.levels.length - 1, game.pickLevel?.(statusOf, rightOf) ?? 0));
  };
  const [level, setLevel] = useState(pickLevel);

  useEffect(() => {
    if (pieceEnd !== null) endRef.current?.focus();
  }, [pieceEnd]);

  const setState = useCallback((next: Record<string, unknown>) => setGameState(game.id, next), [game.id, setGameState]);
  const say = useCallback((text: string, mood: CharacterMood = 'default') => setLine((l) => ({ text, mood, n: l.n + 1 })), []);
  const finishPiece = useCallback(
    (finding: string) => {
      logActivity(activity.id);
      setPieceEnd(finding);
    },
    [activity.id, logActivity, setPieceEnd],
  );
  const record = useCallback((ids: string[], result: ObservationResult) => recordSkills(ids, result, `game:${game.id}`), [game.id, recordSkills]);
  const api: GameApi = { state: progress.games[game.id]?.state, setState, level, record, say, finishPiece };

  const Game = game.Component;
  const topText = pieceEnd !== null ? '這一小段做完了！' : line.text;
  return (
    <main id="main" className={`game-shell game-shell--${activity.placeId}`} data-place={activity.placeId} data-tone={DARK_BACKDROPS.has(backdrop) ? 'dark' : 'light'}>
      <div className="game-shell__scene" aria-hidden="true">
        <SceneBackdrop scene={backdrop} />
      </div>
      <div className="game-shell__frame">
        <header className="game-shell__top">
          <h1 className="sr-only">{activity.name}</h1>
          <HostLine key={pieceEnd !== null ? 'end' : line.n} host={place.host} text={topText} mood={pieceEnd !== null ? 'happy' : line.mood} size={76} live className="game-shell__host" />
        </header>

        {pieceEnd === null ? (
          <section className="game-shell__stage" aria-label={activity.name}>
            <Game key={round} {...api} />
          </section>
        ) : (
          <section className="game-shell__stage game-shell__end" aria-labelledby="game-end-title">
            <span className="game-shell__end-host" aria-hidden="true">
              <HostFigure host={place.host} mood="happy" pose="jump" size={150} />
            </span>
            <h2 id="game-end-title" ref={endRef} tabIndex={-1} className="game-shell__finding">
              <Zh speak>{pieceEnd ? `剛剛你發現了：${pieceEnd}` : '這一小段做完了'}</Zh>
            </h2>
            <div className="game-shell__choices">
              <Button label="休息一下" icon="pause" size="lg" onClick={() => navigate('/')} />
              <MoveBreak />
              <Button label="換一個" icon="swap" size="lg" onClick={() => navigate(exit.to)} />
              <Button
                label="再一小段"
                iconAfter="arrow-right"
                variant="primary"
                size="lg"
                onClick={() => {
                  setPieceEnd(null);
                  setLevel(pickLevel());
                  setRound((r) => r + 1);
                }}
              />
            </div>
          </section>
        )}

        <footer className="game-shell__bottom">
          <LinkButton to={exit.to} label={exit.label} icon="arrow-left" size="lg" className="game-shell__exit" />
        </footer>
      </div>
    </main>
  );
}
