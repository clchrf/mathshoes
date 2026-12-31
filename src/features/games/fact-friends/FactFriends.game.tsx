// 算式好朋友 — from a fact the child knows, think out the fact next to it.
// The known fact (你知道 5＋5＝10) stays on screen above the new one
// (5＋6＝?); the child picks the answer: select → 確定, 重新選. Rhythm:
//   ask     known fact, new fact, 3 numbers (small → large, left → right)
//   solved  the new fact written out + how the two facts are friends; 下一個
// No timers and nothing counts right answers: the point is thinking from
// what you know, not recalling fast. Hint 3 draws the groups as ten-frames.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Icon } from '../../../components/accessibility/Icon';
import { Equation } from '../../../components/math/Equation';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  FACT_FRIENDS_LEVELS,
  FACT_FRIENDS_PIECE,
  FACT_FRIENDS_SKILLS,
  askText,
  clampFriendLevel,
  findingLine,
  foundLine,
  friendHints,
  friendTask,
  knownText,
  lookLine,
  retryLine,
  solvedText,
  type FriendKind,
  type FriendTask,
} from '../../../engine/math/factFriends';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi, GameDef } from '../types';
import { MiniFrame } from '../number-match/Looks';
import './factFriends.css';

export type FriendState = {
  v: 1;
  level: number;
  seed: number;
  done: number;
  task: FriendTask;
  selected: string | null;
  confirmed: string | null;
  correct: boolean | null;
  wrongs: number;
  hint: number;
  /** a piece that has not started: the shell's rung may replace it */
  fresh: boolean;
  /** say the first line on the next mount (after 再一小段) */
  greet: boolean;
};

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, prev?: FriendTask): Omit<FriendState, 'done' | 'fresh' | 'greet'> {
  return { v: 1, level, seed, task: friendTask(level, seed, prev), selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0 };
}

export function newFriendPiece(level: number, seed: number, prev?: FriendTask): FriendState {
  return { ...taskState(clampFriendLevel(level), seed, prev), done: 0, fresh: true, greet: false };
}

const KINDS: FriendKind[] = ['double-up', 'double-down', 'make-ten', 'undo'];
const small = (k: unknown, max: number) => typeof k === 'number' && Number.isInteger(k) && k >= 0 && k <= max;

/** A saved state we can resume, or null (unknown shape → start over). */
export function readFriendState(raw: Record<string, unknown> | undefined): FriendState | null {
  if (!raw || raw.v !== 1) return null;
  const t = raw.task as FriendTask | undefined;
  if (!t || !KINDS.includes(t.kind) || (t.op !== '+' && t.op !== '-')) return null;
  if (!t.known || !small(t.known.a, 9) || !small(t.known.b, 9) || !small(t.known.sum, 18)) return null;
  if (!small(t.a, 18) || !small(t.b, 9) || !small(t.answer, 18)) return null;
  if (!Array.isArray(t.options) || t.options.length !== 3 || !t.options.every((k) => small(k, 20))) return null;
  return raw as FriendState;
}

/** A number as ten-frames: full frames of ten, then the rest. */
function Frames({ k }: { k: number }) {
  const parts: number[] = [];
  for (let left = k; left > 0; left -= 10) parts.push(Math.min(10, left));
  return (
    <span className="ff__picture-row" aria-hidden="true">
      {parts.map((p, i) => (
        <MiniFrame key={i} k={p} />
      ))}
    </span>
  );
}

/** Hint 3 (圖像輔助): the groups the hint talks about, one row each. */
function HintPicture({ task, words }: { task: FriendTask; words: string }) {
  const rows =
    task.kind === 'undo'
      ? [task.known.sum]
      : task.kind === 'make-ten'
        ? [task.a, task.b]
        : [task.known.b, task.b];
  return (
    <figure className="ff__picture" data-speak={words} data-speak-kind="content">
      {rows.map((k, i) => (
        <Frames key={i} k={k} />
      ))}
      <figcaption className="sr-only">{words}</figcaption>
    </figure>
  );
}

function FactFriends({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const askId = useId();
  const rung = clampFriendLevel(level);
  const [first] = useState(() => newFriendPiece(rung, randomSeed()));
  let s = readFriendState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newFriendPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;

  const commit = (patch: Partial<FriendState>) => setState({ ...latest.current, fresh: false, ...patch });

  useEffect(() => {
    const cur = latest.current;
    if (cur.greet) {
      say(lookLine(cur.task));
      setState({ ...cur, greet: false });
    } else if (cur !== state) setState(cur); // keep the first task, so a reload shows the same one
    // once, on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { task } = s;
  const solved = s.correct === true;
  const skills = FACT_FRIENDS_SKILLS[s.level];
  const hints = friendHints(task);
  const found = foundLine(task);
  const ask = `用你知道的算式想一想：${askText(task).replace('?', '多少')}？`;

  const confirm = () => {
    if (s.selected === null) return;
    const chosen = Number(s.selected);
    if (chosen === task.answer) {
      record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
      commit({ confirmed: s.selected, correct: true });
      say(found, 'happy');
    } else {
      if (s.wrongs === 0) record(skills, 'incorrect');
      commit({ confirmed: s.selected, correct: false, wrongs: s.wrongs + 1 });
      say(retryLine(task, chosen), 'hint');
    }
  };
  const next = () => {
    const done = s.done + 1;
    if (done >= FACT_FRIENDS_PIECE) {
      setState({ ...newFriendPiece(s.level, s.seed + 1, task), greet: true });
      finishPiece(findingLine(task));
      return;
    }
    const nextTask = taskState(s.level, s.seed + 1, task);
    setState({ ...nextTask, done, fresh: false, greet: false });
    say(lookLine(nextTask.task));
  };
  const showHint = (lv: number) => {
    commit({ hint: lv });
    speak(hints[lv - 1], 'content');
  };
  const lastOfPiece = s.done + 1 >= FACT_FRIENDS_PIECE;

  return (
    <SpeechScope assessment={!solved}>
      <div className="ff" data-kind={task.kind} data-solved={solved ? 'true' : 'false'}>
        <div className="ff__facts">
          <p className="ff__fact ff__fact--known">
            <span className="ff__fact-label">
              <Zh>你知道</Zh>
            </span>
            <Equation text={knownText(task)} size="lg" />
          </p>
          <span className="ff__arrow" aria-hidden="true">
            <Icon name="arrow-down" size={32} />
          </span>
          <p className="ff__fact">
            <span className="ff__fact-label">
              <Zh>想一想</Zh>
            </span>
            <Equation text={solved ? solvedText(task) : askText(task)} size="xl" />
          </p>
        </div>

        <section className="ff__card" aria-labelledby={askId}>
          <h2 id={askId} className="ff__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          {!solved && s.hint >= 3 && <HintPicture task={task} words={hints[2]} />}
          <PickAndConfirm
            legend={ask}
            options={task.options.map((k) => ({ value: String(k), label: String(k), numeric: true }))}
            selected={s.selected}
            confirmed={s.confirmed}
            correct={s.correct}
            locked={solved}
            columns={3}
            onSelect={(v) => commit({ selected: v })}
            onReset={() => commit({ selected: null })}
            onConfirm={confirm}
          />
          {solved ? (
            <div className="ff__found game-found">
              <p className="ff__found-line game-found__line">
                <Zh speak>{found}</Zh>
              </p>
              <Button label={lastOfPiece ? '完成這一小段' : '下一個'} iconAfter="arrow-right" variant="primary" size="lg" onClick={next} />
            </div>
          ) : (
            <HintHand hints={hints} level={s.hint} onLevel={showHint} />
          )}
        </section>
      </div>
    </SpeechScope>
  );
}

export const game: GameDef = {
  id: 'fact-friends',
  Component: FactFriends,
  levels: FACT_FRIENDS_LEVELS,
  pickLevel: (statusOf) => (statusOf('C6') === 'independent' ? 3 : statusOf('D2') === 'independent' ? 2 : 0),
};
