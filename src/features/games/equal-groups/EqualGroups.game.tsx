// 一雙一雙 — the first meaning of multiplication (小鎮, host 藍鵲查查): equal
// groups counted by the group size, written as 每份 × 份數, 倍 as copies of
// one amount, and 3 × 4 = 4 × 3 by turning an array round. Engine, curriculum
// codes (N-2-6, R-2-3) and the textbook order of the factors (to be confirmed
// by the owner): src/engine/math/equalGroups.ts.
//
// Rhythm of one task:
//   look     the picture (boxed groups of shoes, eggs or petals; two frogs'
//            jumps; or rows of balls) and its words (3 雙鞋，每雙 2 隻)
//   act      rung 3 only: 轉一轉 turns the rows round (and 轉回來 back) —
//            a button, never a drag
//   answer   select → 確定, 重新選: numbers small → large, equations by value
//            變少｜一樣多｜變多 in one row in a fixed order
//   solved   the found line (the math) and 下一個 on the right
// No timers, no 九九乘法 drill, no speed. Nothing names the answer before it
// is confirmed: the picture's name and speech say what is there (never the
// total), and hints 1–4 and the marks stop before the last group.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  GROUPS_LEVELS,
  GROUPS_PIECE,
  GROUPS_SKILLS,
  answerValue,
  askText,
  clampGroupsLevel,
  findingLine,
  fitsRung,
  foundLine,
  groupsHints,
  groupsOptions,
  groupsTask,
  isGroupsTask,
  lookLine,
  pictureLabel,
  retryLine,
  shownTotals,
  taskKey,
  totalsWords,
  type GroupsTask,
} from '../../../engine/math/equalGroups';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { BallArray, FrogStrips, GroupsPicture } from './GroupsBoard';
import './equalGroups.css';

export type GroupsState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: GroupsTask;
  selected: string | null;
  confirmed: string | null;
  correct: boolean | null;
  wrongs: number;
  hint: number;
  /** rung 3: the array is turned round (C 排、每排 R 顆) */
  turned: boolean;
  /** a piece that has not started: the shell's rung may replace it */
  fresh: boolean;
  /** say the first line on the next mount (after 再一小段) */
  greet: boolean;
};

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, slot: number, prev?: GroupsTask): Omit<GroupsState, 'done' | 'fresh' | 'greet'> {
  const task = groupsTask(level, seed, slot, prev);
  return { v: 1, level, seed, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, turned: false };
}

export function newGroupsPiece(level: number, seed: number, prev?: GroupsTask): GroupsState {
  return { ...taskState(clampGroupsLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readGroupsState(raw: Record<string, unknown> | undefined): GroupsState | null {
  if (!raw || raw.v !== 1 || !isGroupsTask(raw.task)) return null;
  if (!int(raw.level, 0, GROUPS_LEVELS.length - 1) || !fitsRung(raw.task, raw.level as number)) return null;
  if (!int(raw.done, 0, GROUPS_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (typeof raw.turned !== 'boolean' || typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as GroupsState;
}

/** How the answers are laid out: four totals (2 × 2 on a phone), three equations (stacked on a phone), three words, three numbers. */
function layoutOf(t: GroupsTask): 'four' | 'eqs' | 'words' | 'nums' {
  if (t.kind === 'count') return 'four';
  if (t.kind === 'write') return 'eqs';
  if (t.kind === 'turn') return 'words';
  return 'nums';
}

type Focus = 'ask' | 'next' | null;

function EqualGroups({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const motion = useMotionAllowed();
  const askId = useId();
  const rung = clampGroupsLevel(level);
  const [first] = useState(() => newGroupsPiece(rung, randomSeed()));
  let s = readGroupsState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newGroupsPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;
  // the turn plays once, when the child presses 轉一轉 (never on a reload)
  const [spin, setSpin] = useState<'turn' | 'back' | null>(null);

  const commit = (patch: Partial<GroupsState>) => setState({ ...latest.current, fresh: false, ...patch });

  // Keyboard focus follows the task when a control appears or goes away.
  const focus = useRef<Focus>(null);
  const askRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = focus.current;
    const el = f === 'ask' ? askRef.current : f === 'next' ? nextRef.current : null;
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
  const skills = GROUPS_SKILLS[s.level];
  const hints = groupsHints(task);
  const ask = askText(task);
  const found = foundLine(task);
  const lastOfPiece = s.done + 1 >= GROUPS_PIECE;
  const layout = layoutOf(task);
  const label = pictureLabel(task, { turned: s.turned, solved });
  const sr = totalsWords(task, s.hint, solved, s.turned);

  const confirmPick = () => {
    if (s.selected === null) return;
    if (s.selected === answerValue(task)) {
      record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
      commit({ confirmed: s.selected, correct: true });
      say(found, 'happy');
      focus.current = 'next';
    } else {
      if (s.wrongs === 0) record(skills, 'incorrect');
      commit({ confirmed: s.selected, correct: false, wrongs: s.wrongs + 1 });
      say(retryLine(task, s.selected), 'hint');
    }
  };
  const next = () => {
    setSpin(null);
    const done = s.done + 1;
    if (done >= GROUPS_PIECE) {
      setState({ ...newGroupsPiece(s.level, s.seed + 1, task), greet: true });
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
  const turn = () => {
    setSpin(motion ? (s.turned ? 'back' : 'turn') : null);
    commit({ turned: !s.turned });
  };

  let stage;
  if (task.kind === 'count' || task.kind === 'write' || task.kind === 'product') {
    stage = <GroupsPicture g={task.g} totals={shownTotals(task.g.size, task.g.count, s.hint, solved)} label={label} srTotals={sr} />;
  } else if (task.kind === 'times') {
    stage = <FrogStrips small={task.small} times={task.times} hint={s.hint} solved={solved} label={label} srTotals={sr} />;
  } else {
    const [rows, per] = s.turned ? [task.per, task.rows] : [task.rows, task.per];
    stage = (
      <>
        <BallArray rows={rows} per={per} totals={shownTotals(per, rows, s.hint, solved)} label={label} srTotals={sr} spin={spin} turned={s.turned} />
        <div className="eg__turn">
          <Button label={s.turned ? '轉回來' : '轉一轉'} icon="replay" size="lg" onClick={turn} />
        </div>
      </>
    );
  }

  return (
    <SpeechScope assessment={!solved}>
      <div className="eg" data-kind={task.kind} data-slot={s.done} data-solved={solved ? 'true' : 'false'}>
        {/* a new task gets a new picture */}
        <div key={`${s.done}:${taskKey(task)}`} className="eg__stage">
          {stage}
        </div>

        <section className={`eg__card eg__card--${layout}`} aria-labelledby={askId}>
          <h2 id={askId} ref={askRef} tabIndex={-1} className="eg__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          <PickAndConfirm
            key={`${s.done}:${taskKey(task)}`}
            legend={ask}
            options={groupsOptions(task)}
            selected={s.selected}
            confirmed={s.confirmed}
            correct={s.correct}
            locked={solved}
            onSelect={(v) => commit({ selected: v })}
            onReset={() => commit({ selected: null })}
            onConfirm={confirmPick}
          />
          {solved ? (
            <div className="eg__found game-found">
              <p className="eg__found-line game-found__line">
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
  id: 'equal-groups',
  Component: EqualGroups,
  levels: GROUPS_LEVELS,
  // I1–I4 are observed only here: move up once the rung's skill was answered
  // right twice (with or without a hint), and stay or go back while it needs
  // more practice. One skill per rung, so no rung is skipped.
  pickLevel: stepUpLevel(['I1', 'I2', 'I3']),
};
