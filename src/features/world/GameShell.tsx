// The frame around every v2 game (ARCHITECTURE_V2 §3). The game owns only
// its stage; the shell owns the rest and provides the GameApi:
//   - the place's backdrop behind everything (fixed to the screen, so its
//     sky and ground keep their proportions however tall the game is);
//   - top band: the place's host and ONE line (spoken; 聽／再聽一次);
//   - the stage: a white card with the game (also on the dark night sky);
//   - the end of a short piece: the host happy, the finding in one
//     sentence, and 休息一下｜動一動｜換一個｜再一小段;
//   - exit at the bottom left (to the place, or to 今天的冒險).
// It also keeps the screen steady around the game: a new task rises in and
// its question comes into view with focus; the host's line changes softly
// without moving the task below it; the end of a piece rises once into view.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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
import { useMotionAllowed } from '../settings/SettingsContext';
import { playEnter, scrollBehavior } from '../../components/motion/motionTokens';
import { backdropOf, exitFor, useFromToday } from './worldNav';
import { taskKeyOf } from './taskKey';
import { readShell, useKeepShell } from './shellMemory';
import './world.css';
import './gameShell.css';

export function GameShell({ activity, game }: { activity: Activity; game: GameDef }) {
  const navigate = useNavigate();
  const fromToday = useFromToday();
  const { progress, recordSkills, setGameState, logActivity } = useProgress();
  const place = WORLD_PLACE_BY_ID[activity.placeId];
  const backdrop = backdropOf(activity.placeId);
  const exit = exitFor(activity, fromToday);

  // What the host last said and whether the piece's end is showing are kept
  // through a reload of the page (shellMemory.ts), so a reload shows the same
  // screen: the same end card, or the question or hint the host was on.
  const [before] = useState(() => readShell(game.id));
  // n changes on every say(), so the same sentence said again is spoken again
  const [line, setLine] = useState<{ text: string; mood: CharacterMood; n: number }>(() => ({ text: activity.invite, mood: 'default', n: 0, ...before.line }));
  const [pieceEnd, setPieceEnd] = useState<string | null>(before.end);
  useKeepShell(game.id, pieceEnd, line.n === 0 && line.text === activity.invite ? null : { text: line.text, mood: line.mood });
  const [round, setRound] = useState(0);
  const endRef = useRef<HTMLHeadingElement>(null);
  const topRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const motion = useMotionAllowed();

  // The rung is chosen when a piece starts, not on every record.
  const pickLevel = () => {
    const statusOf = (id: string) => skillStatus(progress.skills[id]);
    // right answers on the first 確定, with or without a hint (owner decisions 2026-12-23, 2026-12-25)
    const rightOf = (id: string) => rightAnswers(progress.skills[id]);
    return Math.max(0, Math.min(game.levels.length - 1, game.pickLevel?.(statusOf, rightOf) ?? 0));
  };
  const [level, setLevel] = useState(pickLevel);

  // The end of a piece: the host's happy line and the end card come into view
  // (the card rises once, CSS), and focus goes to the finding without a jump.
  useEffect(() => {
    if (pieceEnd === null) return;
    bringTopIntoView(topRef.current, motion);
    endRef.current?.focus({ preventScroll: true });
    // only when the end appears, not when the motion setting changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pieceEnd]);

  // A new task (the game's saved place moved on after the child pressed
  // 下一個…, or 再一小段 started a new piece): the task rises in, the host's
  // question comes into view, and focus goes to the question when the button
  // that had it is gone. Saving the first task on arrival is not a new task.
  const stateKey = taskKeyOf(progress.games[game.id]?.state);
  const taskKey = `${round}|${stateKey}`;
  const seen = useRef({ key: taskKey, state: stateKey });
  const pressed = useRef(false);
  const changed = useRef(false);
  useLayoutEffect(() => {
    const prev = seen.current;
    if (prev.key === taskKey) return;
    seen.current = { key: taskKey, state: stateKey };
    // (the first save on arrival comes before any press, and from no saved state)
    if (!pressed.current || pieceEnd !== null || prev.key === `${round}|`) return;
    pressed.current = false;
    changed.current = true;
    const top = topRef.current;
    if (top) top.style.minHeight = '';
    bringTopIntoView(top, motion);
    playEnter(stageRef.current?.firstElementChild, 'change');
  });
  useEffect(() => {
    if (!changed.current) return;
    changed.current = false;
    const a = document.activeElement as HTMLElement | null;
    const lost = !a || a === document.body || !a.isConnected || (a as HTMLButtonElement).disabled === true;
    if (lost) focusQuestion(stageRef.current);
  });

  // The host's line changes during a task (feedback after 確定, a hint). The
  // picture, the answers and 確定 stay where the child is looking: when the
  // band grows the page scrolls down by as much, so the bubble grows upward
  // like a chat bubble (its end and 聽 stay in view; wide screens keep room
  // for three lines, so there it rarely grows at all); when it shrinks the
  // page scrolls back up, and only what scrolling cannot take back (the top
  // of the page) is kept as empty room until the next task.
  const band = useRef<{ h: number; n: number; task: string; w: number } | null>(null);
  useLayoutEffect(() => {
    const top = topRef.current;
    if (!top) return;
    const h = top.getBoundingClientRect().height;
    const prev = band.current;
    band.current = { h, n: line.n, task: taskKey, w: window.innerWidth };
    if (!prev || prev.task !== taskKey || prev.w !== window.innerWidth || pieceEnd !== null || prev.n === line.n) return;
    const delta = h - prev.h;
    if (delta >= 1) {
      window.scrollBy?.({ top: delta, behavior: 'instant' as ScrollBehavior });
    } else if (delta <= -1) {
      const up = Math.min(-delta, window.scrollY);
      const keep = -delta - up;
      if (keep >= 1) {
        top.style.minHeight = `${h + keep}px`;
        band.current.h = h + keep;
      }
      if (up >= 1) window.scrollBy?.({ top: -up, behavior: 'instant' as ScrollBehavior });
    }
  });

  const setState = useCallback((next: Record<string, unknown>) => setGameState(game.id, next), [game.id, setGameState]);
  const say = useCallback((text: string, mood: CharacterMood = 'default') => setLine((l) => ({ text, mood, n: l.n + 1 })), []);
  const finishPiece = useCallback(
    (finding: string) => {
      logActivity(activity.id);
      setPieceEnd(finding);
    },
    [activity.id, logActivity, setPieceEnd],
  );
  // Skills that got a wrong 確定 on this task: a right answer after that is
  // recorded as usual but does not count toward the next rung.
  const wrongOnTask = useRef<{ task: string; ids: Set<string> }>({ task: taskKey, ids: new Set() });
  if (wrongOnTask.current.task !== taskKey) wrongOnTask.current = { task: taskKey, ids: new Set() };
  const record = useCallback(
    (ids: string[], result: ObservationResult) => {
      const wrong = wrongOnTask.current.ids;
      if (result === 'incorrect') ids.forEach((id) => wrong.add(id));
      const firstTry = (result === 'independent' || result === 'supported') && !ids.some((id) => wrong.has(id));
      recordSkills(ids, result, `game:${game.id}`, firstTry);
    },
    [game.id, recordSkills],
  );
  const api: GameApi = { state: progress.games[game.id]?.state, setState, level, record, say, finishPiece };

  const Game = game.Component;
  const topText = pieceEnd !== null ? '這一小段做完了！' : line.text;
  return (
    <main
      id="main"
      className={`game-shell game-shell--${activity.placeId}`}
      data-place={activity.placeId}
      data-tone={DARK_BACKDROPS.has(backdrop) ? 'dark' : 'light'}
      // any press or key on the game counts as "the child did something"
      onClickCapture={() => (pressed.current = true)}
    >
      <div className="game-shell__scene" aria-hidden="true">
        <SceneBackdrop scene={backdrop} />
      </div>
      <div className="game-shell__frame">
        <header className="game-shell__top" ref={topRef}>
          <h1 className="sr-only">{activity.name}</h1>
          {/* One host for the whole visit: only the words change (no remount, so the host keeps still). */}
          <HostLine host={place.host} text={topText} lineKey={pieceEnd !== null ? -1 : line.n} mood={pieceEnd !== null ? 'happy' : line.mood} size={76} live className="game-shell__host" />
        </header>

        {pieceEnd === null ? (
          <section className="game-shell__stage" aria-label={activity.name} ref={stageRef}>
            <Game key={round} {...api} />
          </section>
        ) : (
          <section className="game-shell__stage game-shell__end" aria-labelledby="game-end-title" data-settle="leave">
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
                  pressed.current = true;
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

/** How far down the sticky site header reaches (0 when it scrolls away, on phones). */
function stickyHeaderBottom(): number {
  const header = document.querySelector('.site-header');
  if (!header || getComputedStyle(header).position !== 'sticky') return 0;
  return Math.max(0, header.getBoundingClientRect().bottom);
}

/** Bring the host's band (the question) to the top of the screen when it has scrolled away. */
function bringTopIntoView(top: HTMLElement | null, motion: boolean) {
  if (!top) return;
  if (top.getBoundingClientRect().top >= stickyHeaderBottom()) return;
  top.scrollIntoView?.({ block: 'start', behavior: scrollBehavior(motion) });
}

/** Focus the new task's question (its first heading), without scrolling. */
function focusQuestion(stage: HTMLElement | null) {
  const ask = stage?.querySelector<HTMLElement>('[data-task-ask], h2, h3') ?? stage;
  if (!ask) return;
  if (!ask.hasAttribute('tabindex')) ask.setAttribute('tabindex', '-1');
  ask.focus({ preventScroll: true });
}
