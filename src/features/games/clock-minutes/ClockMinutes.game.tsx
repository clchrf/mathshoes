// 幾點幾分 — reading and setting hours and minutes (規律花園, host 穿山甲排排),
// next to 花園時鐘 but its own ladder, so a second-grader does not climb the
// whole hours and half hours first. Engine and curriculum code (N-2-13):
// src/engine/math/clockMinutes.ts.
//
// Rhythm of one task:
//   look     the clock (the shared ClockFace, short thick hand and long thin
//            hand) and the question
//   act      set the clock: 往回 5 分｜往前 5 分 above 往回 1 分｜往前 1 分 —
//            buttons, never dragging or rotating by hand; back on the left,
//            forward on the right. The short hand moves on with the minutes.
//   answer   select → 確定, 重新選 (minutes and times in time order, small →
//            large); set: 撥好了 hands the clock over
//   solved   the found line (the math, and the textbook's 2 時 15 分 once) and
//            下一個 on the right
// The clock is a math object, never a timer: no countdown, no ticking, no
// second hand, never the device's time. Nothing names the answer before it is
// confirmed: the clock's name and speech, hints 1–4 and the hint marks never
// hold the minutes (or the hour) to be read.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { ClockFace } from '../../../components/manipulatives';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  MINUTES_LEVELS,
  MINUTES_PIECE,
  MINUTES_SKILLS,
  PRESSES,
  SET_RANGE,
  answerValue,
  askText,
  clampMinutesLevel,
  clockLabel,
  faceOf,
  findingLine,
  fitsRung,
  foundLine,
  isMinutesTask,
  lookLine,
  minutesHints,
  minutesOptions,
  minutesTask,
  pressWord,
  retryLine,
  setDemoTurns,
  taskKey,
  turnedFace,
  turnedTime,
  type MinutesTask,
  type Press,
} from '../../../engine/math/clockMinutes';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { minuteMarks } from './minuteMarks';
import './clockMinutes.css';

export type MinutesState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: MinutesTask;
  selected: string | null;
  /** the last confirmed option, or `turn:<turns>` when 撥好了 was pressed */
  confirmed: string | null;
  correct: boolean | null;
  wrongs: number;
  hint: number;
  /** set: minutes the presses moved the clock (negative: 往回) */
  turns: number;
  /** a piece that has not started: the shell's rung may replace it */
  fresh: boolean;
  /** say the first line on the next mount (after 再一小段) */
  greet: boolean;
};

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, slot: number, prev?: MinutesTask): Omit<MinutesState, 'done' | 'fresh' | 'greet'> {
  const task = minutesTask(level, seed, slot, prev);
  return { v: 1, level, seed, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, turns: 0 };
}

export function newMinutesPiece(level: number, seed: number, prev?: MinutesTask): MinutesState {
  return { ...taskState(clampMinutesLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

const turnKey = (turns: number) => `turn:${turns}`;
const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readMinutesState(raw: Record<string, unknown> | undefined): MinutesState | null {
  if (!raw || raw.v !== 1 || !isMinutesTask(raw.task)) return null;
  const task = raw.task;
  if (!int(raw.level, 0, MINUTES_LEVELS.length - 1) || !fitsRung(task, raw.level as number)) return null;
  if (!int(raw.done, 0, MINUTES_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (!int(raw.turns, task.kind === 'set' ? -SET_RANGE : 0, task.kind === 'set' ? SET_RANGE : 0)) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as MinutesState;
}

type Focus = 'ask' | 'next' | null;

function ClockMinutes({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const motion = useMotionAllowed();
  const askId = useId();
  const rung = clampMinutesLevel(level);
  const [first] = useState(() => newMinutesPiece(rung, randomSeed()));
  let s = readMinutesState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newMinutesPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;

  const commit = (patch: Partial<MinutesState>) => setState({ ...latest.current, fresh: false, ...patch });

  // Keyboard focus follows the task when a control appears or goes away.
  const focus = useRef<Focus>(null);
  const askRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = focus.current;
    const el = f === 'ask' ? askRef.current : f === 'next' ? nextRef.current : null;
    // wait for the render that shows the control (a busy page can render twice)
    if (!el) return;
    focus.current = null;
    el.focus({ preventScroll: true });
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
  const skills = MINUTES_SKILLS[s.level];
  const hints = minutesHints(task);
  const ask = askText(task);
  const found = foundLine(task);
  const lastOfPiece = s.done + 1 >= MINUTES_PIECE;
  const setting = task.kind === 'set';
  const wrongTurn = setting && s.correct === false && s.confirmed === turnKey(s.turns);
  const label = clockLabel(task, { turns: s.turns, solved });
  const face = task.kind === 'set' ? turnedFace(task, s.turns) : faceOf(task.at);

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
      commit({ confirmed: s.selected, correct: true });
      say(found, 'happy');
      focus.current = 'next';
    } else wrong(s.selected, retryLine(task, s.selected));
  };
  const confirmSet = () => {
    if (task.kind !== 'set' || s.turns === 0 || wrongTurn) return;
    if (turnedTime(task, s.turns) === task.to) {
      right();
      commit({ confirmed: turnKey(s.turns), correct: true });
      say(found, 'happy');
      focus.current = 'next';
    } else wrong(turnKey(s.turns), retryLine(task, '', s.turns));
  };
  const press = (p: Press) => {
    const turns = s.turns + p;
    if (task.kind !== 'set' || Math.abs(turns) > SET_RANGE) return;
    commit({ turns });
  };
  const next = () => {
    const done = s.done + 1;
    if (done >= MINUTES_PIECE) {
      setState({ ...newMinutesPiece(s.level, s.seed + 1, task), greet: true });
      finishPiece(findingLine(s.level));
      return;
    }
    const nextTask = taskState(s.level, s.seed + 1, done, task);
    setState({ ...nextTask, done, fresh: false, greet: false });
    say(lookLine(nextTask.task));
    focus.current = 'ask';
  };
  const showHint = (lv: number) => {
    // hint 4 (示範一部分) on set: the clock moved by every press of the plan but the last
    const demo = lv >= 4 && s.hint < 4 && task.kind === 'set' ? { turns: setDemoTurns(task) } : {};
    commit({ hint: lv, ...demo });
    speak(hints[lv - 1], 'content');
  };

  return (
    <SpeechScope assessment={!solved}>
      <div className="cmin" data-kind={task.kind} data-slot={s.done} data-solved={solved ? 'true' : 'false'}>
        <div className="cmin__stage">
          {/* a new task gets a new clock, so the hands never sweep from the last task's time */}
          <div key={`${s.done}:${taskKey(task)}`} className="cmin-board" data-kind={task.kind} role="img" aria-label={label} data-speak={label} data-speak-kind="content">
            <ClockFace minutes={face} outer marks={minuteMarks(task, solved ? 0 : s.hint, solved)} animate={motion} size={330} className="cmin-clock" />
          </div>
          {setting && !solved && (
            // back on the left, forward on the right (CLAUDE.md §5); big steps above small ones
            <div className="cmin__turns" role="group" aria-label="撥時鐘">
              {PRESSES.map((p) => (
                <Button
                  key={p}
                  label={pressWord(p)}
                  icon={p < 0 ? 'arrow-left' : undefined}
                  iconAfter={p > 0 ? 'arrow-right' : undefined}
                  size="lg"
                  onClick={() => press(p)}
                  disabled={Math.abs(s.turns + p) > SET_RANGE}
                />
              ))}
            </div>
          )}
        </div>

        <section className={`cmin__card cmin__card--${task.kind}`} aria-labelledby={askId}>
          <h2 id={askId} ref={askRef} tabIndex={-1} className="cmin__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          {task.kind !== 'set' && (
            <PickAndConfirm
              legend={ask}
              options={minutesOptions(task)}
              selected={s.selected}
              confirmed={s.confirmed}
              correct={s.correct}
              locked={solved}
              onSelect={(v) => commit({ selected: v })}
              onReset={() => commit({ selected: null })}
              onConfirm={confirmPick}
            />
          )}
          {setting && !solved && (
            <div className="cmin__hand">
              {wrongTurn && (
                <p className="cmin__mark">
                  <Zh>{'再想想'}</Zh>
                </p>
              )}
              {s.turns === 0 && (
                <p className="cmin__note">
                  <Zh speak>{'用「往回」和「往前」的按鈕撥時鐘。'}</Zh>
                </p>
              )}
              <Button label="撥好了" icon="check" variant="primary" size="lg" receive onClick={confirmSet} disabled={s.turns === 0 || wrongTurn} />
            </div>
          )}
          {solved ? (
            <div className="cmin__found game-found">
              <p className="cmin__found-line game-found__line">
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
  id: 'clock-minutes',
  Component: ClockMinutes,
  levels: MINUTES_LEVELS,
  // G10–G13 are observed only here: move up once the rung's skill was answered
  // right twice (with or without a hint), and stay or go back while it needs
  // more practice. One skill per rung, so no rung is skipped.
  pickLevel: stepUpLevel(['G10', 'G11', 'G12']),
};
