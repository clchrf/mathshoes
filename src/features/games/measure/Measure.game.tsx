// 量一量 — length (數鞋步道, host 小青蛙). From comparing two things with the
// left ends lined up, to measuring with copies of one shoe, to steps as a
// shared unit, to 公分 on a ruler (also when the thing does not start at 0).
// Engine and curriculum codes: src/engine/math/measure.ts.
//
// Rhythm of one task:
//   look     the picture (MeasureBoard) and the question
//   act      對齊左邊 (compare, when the left ends differ) or 放一隻鞋｜拿走一隻
//            (用鞋子量): buttons, never dragging; each shoe lands exactly at
//            the end of the last one, so the right way to measure (no gaps,
//            no overlap) is what the button does
//   answer   select → 確定, 重新選 (numbers small → large; 上面｜一樣長｜下面
//            and 比較少｜一樣多｜比較多 in a fixed order)
//   fewer    after the prediction, the child lays the other shoe to check
//   solved   the found line (a math sentence), 下一個 on the right
// No timers and nothing counts right answers. Nothing names the answer
// before it is confirmed: the picture's name and speech never hold a count
// or a length, hints 1–4 never do, and numerals in the picture come only at
// hint 4 (the first one or two) and hint 5.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Equation } from '../../../components/math/Equation';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import { shoeName } from '../../../engine/math/shoeTrains';
import {
  CHANGE_OPTIONS,
  MEASURE_LEVELS,
  MEASURE_PIECE,
  MEASURE_SKILLS,
  answerValue,
  askText,
  boardLabel,
  checkLine,
  clampMeasureLevel,
  compareOptions,
  findingLine,
  foundLine,
  givenText,
  isMeasureTask,
  laneStatus,
  laneText,
  lookLine,
  measureHints,
  measureTask,
  retryLine,
  rulerEquation,
  shoeCount,
  startsApart,
  thingName,
  type MeasureKind,
  type MeasureTask,
} from '../../../engine/math/measure';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi, GameDef } from '../types';
import { MeasureBoard } from './MeasureBoard';
import './measure.css';

export type MeasureState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: MeasureTask;
  selected: string | null;
  confirmed: string | null;
  correct: boolean | null;
  wrongs: number;
  hint: number;
  /** compare: the left ends are lined up */
  aligned: boolean;
  /** shoes the child laid (用鞋子量; the second lane of fewer) */
  placed: number;
  /** a piece that has not started: the shell's rung may replace it */
  fresh: boolean;
  /** say the first line on the next mount (after 再一小段) */
  greet: boolean;
};

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, slot: number, prev?: MeasureTask): Omit<MeasureState, 'done' | 'fresh' | 'greet'> {
  const task = measureTask(level, seed, slot, prev);
  return { v: 1, level, seed, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, aligned: !startsApart(task), placed: 0 };
}

export function newMeasurePiece(level: number, seed: number, prev?: MeasureTask): MeasureState {
  return { ...taskState(clampMeasureLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

/** The kinds each rung gives. */
const RUNG_KINDS: MeasureKind[][] = [['compare'], ['shoes', 'fewer'], ['steps', 'shoe-steps', 'same-steps'], ['ruler']];

/** Shoes the child may lay: up to one past the end, so "too long" can be seen. */
export function maxPlaced(t: MeasureTask): number {
  if (t.kind === 'shoes') return t.answer + 1;
  if (t.kind === 'fewer') return shoeCount(t.bar.length, t.second) + 1;
  return 0;
}

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readMeasureState(raw: Record<string, unknown> | undefined): MeasureState | null {
  if (!raw || raw.v !== 1 || !isMeasureTask(raw.task)) return null;
  const task = raw.task;
  if (!int(raw.level, 0, MEASURE_LEVELS.length - 1) || !RUNG_KINDS[raw.level as number].includes(task.kind)) return null;
  if (!int(raw.done, 0, MEASURE_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (typeof raw.aligned !== 'boolean' || (!raw.aligned && !startsApart(task)) || !int(raw.placed, 0, maxPlaced(task))) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as MeasureState;
}

function optionsFor(t: MeasureTask) {
  if (t.kind === 'compare') return compareOptions(t.ask);
  if (t.kind === 'fewer') return CHANGE_OPTIONS;
  return t.options.map((k) => ({ value: String(k), label: String(k), numeric: true }));
}

type Focus = 'ask' | 'next' | 'add' | null;

function Measure({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const motion = useMotionAllowed();
  const askId = useId();
  const rung = clampMeasureLevel(level);
  const [first] = useState(() => newMeasurePiece(rung, randomSeed()));
  let s = readMeasureState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newMeasurePiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;

  const commit = (patch: Partial<MeasureState>) => setState({ ...latest.current, fresh: false, ...patch });

  // Keyboard focus follows the task when a control appears or goes away.
  const focus = useRef<Focus>(null);
  const askRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = focus.current;
    focus.current = null;
    (f === 'ask' ? askRef : f === 'next' ? nextRef : f === 'add' ? addRef : null)?.current?.focus();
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
  const correct = s.correct === true;
  const checking = task.kind === 'fewer' && correct;
  const laneShoe = task.kind === 'shoes' ? task.shoe : task.kind === 'fewer' ? task.second : 0;
  const laneLength = task.kind === 'shoes' || task.kind === 'fewer' ? task.bar.length : 0;
  const lane = laneStatus(s.placed * laneShoe, laneLength, s.placed);
  const solved = task.kind === 'fewer' ? correct && lane === 'exact' : correct;
  const needsAlign = task.kind === 'compare' && !s.aligned;
  const laneTools = !solved && (task.kind === 'shoes' || checking);
  const skills = MEASURE_SKILLS[s.level];
  const hints = measureHints(task);
  const given = givenText(task);
  const ask = askText(task);
  const found = foundLine(task);
  const equation = rulerEquation(task);
  const lastOfPiece = s.done + 1 >= MEASURE_PIECE;

  const align = () => {
    commit({ aligned: true });
    say(ask);
    focus.current = 'ask';
  };
  const addShoe = () => {
    if (s.placed >= maxPlaced(task)) return;
    const placed = s.placed + 1;
    if (checking && task.kind === 'fewer' && placed * task.second === task.bar.length) {
      commit({ placed });
      say(found, 'happy');
      focus.current = 'next';
      return;
    }
    commit({ placed });
  };
  const removeShoe = () => {
    if (s.placed > 0) commit({ placed: s.placed - 1 });
  };
  const confirm = () => {
    if (s.selected === null) return;
    if (s.selected === answerValue(task)) {
      record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
      if (task.kind === 'fewer') {
        commit({ confirmed: s.selected, correct: true, placed: 0 });
        say(checkLine(task), 'happy');
        focus.current = 'add';
        return;
      }
      // the shoes lie exactly along the thing once the count is found
      commit({ confirmed: s.selected, correct: true, placed: task.kind === 'shoes' ? task.answer : s.placed });
      say(found, 'happy');
      focus.current = 'next';
    } else {
      if (s.wrongs === 0) record(skills, 'incorrect');
      commit({ confirmed: s.selected, correct: false, wrongs: s.wrongs + 1 });
      say(retryLine(task, s.selected, lane), 'hint');
    }
  };
  const next = () => {
    const done = s.done + 1;
    if (done >= MEASURE_PIECE) {
      setState({ ...newMeasurePiece(s.level, s.seed + 1, task), greet: true });
      finishPiece(findingLine(s.level));
      return;
    }
    const nextTask = taskState(s.level, s.seed + 1, done, task);
    setState({ ...nextTask, done, fresh: false, greet: false });
    say(lookLine(nextTask.task));
    focus.current = 'ask';
  };
  const showHint = (lv: number) => {
    commit({ hint: lv });
    speak(hints[lv - 1], 'content');
  };

  return (
    <SpeechScope assessment={!solved}>
      <div className="msr" data-kind={task.kind} data-slot={s.done} data-solved={solved ? 'true' : 'false'}>
        <div className="msr__stage">
          <MeasureBoard task={task} aligned={s.aligned} placed={s.placed} checking={checking} hint={solved ? 0 : s.hint} solved={solved} animate={motion} label={boardLabel(task, s.aligned)} />
          {needsAlign && (
            <div className="msr__tools msr__tools--align">
              <p className="msr__note">
                <Zh speak>{'兩個的左邊沒有對齊。'}</Zh>
              </p>
              <Button label="對齊左邊" icon="arrow-left" variant="primary" size="lg" onClick={align} />
            </div>
          )}
          {laneTools && (task.kind === 'shoes' || task.kind === 'fewer') && (
            <div className="msr__tools">
              <p className="msr__status" data-lane={lane} aria-live="polite">
                <Zh speak>{laneText(lane, task.bar)}</Zh>
              </p>
              {/* 減少在左，增加在右 (CLAUDE.md §5). Not a Stepper: its number would say how many shoes — the answer. */}
              <div className="msr__lane-buttons" role="group" aria-label={`用${shoeName(laneShoe)}量`}>
                <Button label="拿走一隻" icon="minus" size="lg" onClick={removeShoe} disabled={s.placed === 0} />
                <Button ref={addRef} label="放一隻鞋" icon="plus" size="lg" onClick={addShoe} disabled={s.placed >= maxPlaced(task)} />
              </div>
            </div>
          )}
        </div>

        <section className={`msr__card${task.kind === 'compare' ? ' msr__card--compare' : ''}`} aria-labelledby={askId}>
          {given && (
            <p className="msr__given">
              <Zh speak>{given}</Zh>
            </p>
          )}
          <h2 id={askId} ref={askRef} tabIndex={-1} className="msr__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          {!needsAlign && (
            <PickAndConfirm
              legend={ask}
              options={optionsFor(task)}
              selected={s.selected}
              confirmed={s.confirmed}
              correct={s.correct}
              locked={correct}
              columns={task.kind === 'compare' ? undefined : 3}
              onSelect={(v) => commit({ selected: v })}
              onReset={() => commit({ selected: null })}
              onConfirm={confirm}
            />
          )}
          {solved ? (
            <div className="msr__found">
              {equation && (
                <p className="msr__equation">
                  <Equation text={equation} size="lg" />
                </p>
              )}
              <p className="msr__found-line">
                <Zh speak>{found}</Zh>
              </p>
              <Button ref={nextRef} label={lastOfPiece ? '完成這一小段' : '下一個'} iconAfter="arrow-right" variant="primary" size="lg" onClick={next} />
            </div>
          ) : checking && task.kind === 'fewer' ? (
            <p className="msr__note">
              <Zh speak>{`按「放一隻鞋」，用${shoeName(task.second)}排到${thingName(task.bar)}的右邊。`}</Zh>
            </p>
          ) : (
            !needsAlign && <HintHand hints={hints} level={s.hint} onLevel={showHint} />
          )}
        </section>
      </div>
    </SpeechScope>
  );
}

/** Right answers with no math hint needed before the next rung (owner decision 2026-12-22). */
export const MEASURE_STEP_UP = 2;

export const game: GameDef = {
  id: 'measure',
  Component: Measure,
  levels: MEASURE_LEVELS,
  // B7–B9 are observed only here for now, so "independent" (two days AND two
  // activities) cannot happen yet: move up once the rung's skill was answered
  // right twice with no math hint, and back when it needs more practice.
  pickLevel: (statusOf, independentOf) => {
    const ready = (id: string) => (independentOf?.(id) ?? 0) >= MEASURE_STEP_UP && statusOf(id) !== 'practice';
    return ready('B9') ? 3 : ready('B8') ? 2 : ready('B7') ? 1 : 0;
  },
};
