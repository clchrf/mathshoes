// 花園時鐘 — time (規律花園, host 穿山甲排排). From the parts of a day in
// order, to reading whole hours, half hours, and counting the whole hours
// between two times. Engine and curriculum codes (N-1-6, N-2-13):
// src/engine/math/gardenClock.ts.
//
// Rhythm of one task:
//   look     the picture (ClockBoard: a sky, a row of skies, or a clock) and
//            the question
//   act      set the clock, count the hours: 往回一小時｜往前一小時 — buttons,
//            never dragging or rotating by hand; back on the left, forward on
//            the right; one press = one hour (the minute hand goes round once)
//   answer   select → 確定, 重新選 (上午｜中午｜下午｜晚上 and times in time
//            order, numbers small → large); set: 撥好了 hands the clock over
//   solved   the found line (the math) and 下一個 on the right
// The clock is a math object, never a timer: no countdown, no ticking, no
// second hand, never the device's time. Nothing names the answer before it is
// confirmed: the picture's name and speech, the status line and hints 1–4
// never hold the time read, the part of the day or the number of hours.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Equation } from '../../../components/math/Equation';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  CLOCK_LEVELS,
  CLOCK_PIECE,
  CLOCK_SKILLS,
  RUNG_KINDS,
  answerValue,
  askText,
  clampClockLevel,
  clockHints,
  clockLabel,
  clockOptions,
  clockTask,
  dayLabel,
  findingLine,
  foundEquation,
  foundLine,
  givenText,
  hoursStatus,
  hoursText,
  isClockTask,
  lookLine,
  maxTurns,
  minTurns,
  retryLine,
  setDemoTurns,
  taskKey,
  turnedHour,
  type ClockTask,
} from '../../../engine/math/gardenClock';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { ClockBoard } from './ClockBoard';
import './gardenClock.css';

export type ClockState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: ClockTask;
  selected: string | null;
  /** the last confirmed option, or `turn:<turns>` when 撥好了 was pressed */
  confirmed: string | null;
  correct: boolean | null;
  wrongs: number;
  hint: number;
  /** set / hours: presses of 往前一小時 minus presses of 往回一小時 */
  turns: number;
  /** a piece that has not started: the shell's rung may replace it */
  fresh: boolean;
  /** say the first line on the next mount (after 再一小段) */
  greet: boolean;
};

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, slot: number, prev?: ClockTask): Omit<ClockState, 'done' | 'fresh' | 'greet'> {
  const task = clockTask(level, seed, slot, prev);
  return { v: 1, level, seed, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, turns: 0 };
}

export function newClockPiece(level: number, seed: number, prev?: ClockTask): ClockState {
  return { ...taskState(clampClockLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

const moves = (t: ClockTask): t is Extract<ClockTask, { kind: 'set' | 'hours' }> => t.kind === 'set' || t.kind === 'hours';
const turnKey = (turns: number) => `turn:${turns}`;

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readClockState(raw: Record<string, unknown> | undefined): ClockState | null {
  if (!raw || raw.v !== 1 || !isClockTask(raw.task)) return null;
  const task = raw.task;
  if (!int(raw.level, 0, CLOCK_LEVELS.length - 1) || !RUNG_KINDS[raw.level as number].includes(task.kind)) return null;
  if (!int(raw.done, 0, CLOCK_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (!int(raw.turns, moves(task) ? minTurns(task) : 0, moves(task) ? maxTurns(task) : 0)) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as ClockState;
}

type Focus = 'ask' | 'next' | null;

function GardenClock({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const motion = useMotionAllowed();
  const askId = useId();
  const rung = clampClockLevel(level);
  const [first] = useState(() => newClockPiece(rung, randomSeed()));
  let s = readClockState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newClockPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;

  const commit = (patch: Partial<ClockState>) => setState({ ...latest.current, fresh: false, ...patch });

  // Keyboard focus follows the task when a control appears or goes away.
  const focus = useRef<Focus>(null);
  const askRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = focus.current;
    focus.current = null;
    (f === 'ask' ? askRef : f === 'next' ? nextRef : null)?.current?.focus({ preventScroll: true });
  });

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
  const skills = CLOCK_SKILLS[s.level];
  const hints = clockHints(task);
  const given = givenText(task);
  const ask = askText(task);
  const found = foundLine(task);
  const equation = solved ? foundEquation(task) : null;
  const lastOfPiece = s.done + 1 >= CLOCK_PIECE;
  const turning = moves(task) && !solved;
  const status = task.kind === 'hours' ? hoursStatus(task, s.turns) : null;
  const wrongTurn = task.kind === 'set' && s.correct === false && s.confirmed === turnKey(s.turns);
  const label = task.kind === 'sky' || task.kind === 'strip' ? dayLabel(task) : clockLabel(task, { turns: s.turns, solved });

  const right = () => record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
  const wrong = (confirmed: string, line: string) => {
    if (s.wrongs === 0) record(skills, 'incorrect');
    commit({ confirmed, correct: false, wrongs: s.wrongs + 1 });
    say(line, 'hint');
  };
  const confirmPick = () => {
    if (s.selected === null) return;
    if (s.selected === answerValue(task)) {
      right();
      // the hours: the short hand has made every jump once the count is found
      commit({ confirmed: s.selected, correct: true, turns: task.kind === 'hours' ? task.answer : s.turns });
      say(found, 'happy');
      focus.current = 'next';
    } else wrong(s.selected, retryLine(task, s.selected));
  };
  const confirmSet = () => {
    if (task.kind !== 'set' || s.turns === 0 || wrongTurn) return;
    if (turnedHour(task, s.turns) === task.to) {
      right();
      commit({ confirmed: turnKey(s.turns), correct: true });
      say(found, 'happy');
      focus.current = 'next';
    } else wrong(turnKey(s.turns), retryLine(task, '', s.turns));
  };
  const turn = (by: 1 | -1) => {
    if (!moves(task)) return;
    const turns = s.turns + by;
    if (turns < minTurns(task) || turns > maxTurns(task)) return;
    commit({ turns });
  };
  const next = () => {
    const done = s.done + 1;
    if (done >= CLOCK_PIECE) {
      setState({ ...newClockPiece(s.level, s.seed + 1, task), greet: true });
      finishPiece(findingLine(s.level));
      return;
    }
    const nextTask = taskState(s.level, s.seed + 1, done, task);
    setState({ ...nextTask, done, fresh: false, greet: false });
    say(lookLine(nextTask.task));
    focus.current = 'ask';
  };
  const showHint = (lv: number) => {
    // hint 4 (示範一部分) moves the clock for the child: set — all but the last hour; hours — the first jump
    const demo = lv >= 4 && s.hint < 4 ? (task.kind === 'set' ? { turns: setDemoTurns(task) } : task.kind === 'hours' ? { turns: Math.max(s.turns, 1) } : {}) : {};
    commit({ hint: lv, ...demo });
    speak(hints[lv - 1], 'content');
  };

  return (
    <SpeechScope assessment={!solved}>
      <div className="gc" data-kind={task.kind} data-slot={s.done} data-solved={solved ? 'true' : 'false'}>
        <div className="gc__stage">
          {/* a new task gets a new clock, so the hands never sweep from the last task's time */}
          <ClockBoard key={`${s.done}:${taskKey(task)}`} task={task} hint={solved ? 0 : s.hint} solved={solved} turns={s.turns} animate={motion} label={label} />
          {turning && (
            <div className="gc__tools">
              {task.kind === 'hours' && status && (
                <p className="gc__status" data-at={status} aria-live="polite">
                  <Zh speak>{hoursText(task, status)}</Zh>
                </p>
              )}
              {/* back on the left, forward on the right (CLAUDE.md §5) */}
              <div className="gc__turns" role="group" aria-label="撥時鐘">
                <Button label="往回一小時" display="往回 一小時" icon="arrow-left" size="lg" onClick={() => turn(-1)} disabled={s.turns <= minTurns(task)} />
                <Button label="往前一小時" display="往前 一小時" iconAfter="arrow-right" size="lg" onClick={() => turn(1)} disabled={s.turns >= maxTurns(task)} />
              </div>
            </div>
          )}
        </div>

        {/* the four parts of the day: four across, two rows of two on a phone; times and counts: one row (gardenClock.css) */}
        <section className={`gc__card gc__card--${task.kind === 'sky' || task.kind === 'strip' ? 'parts' : 'times'}`} aria-labelledby={askId}>
          {given && (
            <p className="gc__given">
              <Zh speak>{given}</Zh>
            </p>
          )}
          <h2 id={askId} ref={askRef} tabIndex={-1} className="gc__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          {task.kind !== 'set' && (
            <PickAndConfirm
              legend={ask}
              options={clockOptions(task)}
              selected={s.selected}
              confirmed={s.confirmed}
              correct={s.correct}
              locked={solved}
              onSelect={(v) => commit({ selected: v })}
              onReset={() => commit({ selected: null })}
              onConfirm={confirmPick}
            />
          )}
          {task.kind === 'set' && !solved && (
            <div className="gc__hand">
              {wrongTurn && (
                <p className="gc__mark">
                  <Zh>{'再想想'}</Zh>
                </p>
              )}
              {s.turns === 0 && (
                <p className="gc__note">
                  <Zh speak>{'用「往回一小時」和「往前一小時」撥時鐘。'}</Zh>
                </p>
              )}
              <Button label="撥好了" icon="check" variant="primary" size="lg" receive onClick={confirmSet} disabled={s.turns === 0 || wrongTurn} />
            </div>
          )}
          {solved ? (
            <div className="gc__found game-found">
              {equation && (
                <p className="gc__equation">
                  <Equation text={equation} size="lg" />
                </p>
              )}
              <p className="gc__found-line game-found__line">
                <Zh speak>{found}</Zh>
              </p>
              <Button ref={nextRef} label={lastOfPiece ? '完成這一小段' : '下一個'} iconAfter="arrow-right" variant="primary" size="lg" onClick={next} />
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
  id: 'garden-clock',
  Component: GardenClock,
  levels: CLOCK_LEVELS,
  // G6–G9 are observed only here for now: move up once the rung's skill was
  // answered right twice (with or without a hint), and stay or go back while
  // it needs more practice. One skill per rung, so 半點 is never skipped.
  pickLevel: stepUpLevel(['G6', 'G7', 'G8']),
};
