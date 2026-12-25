// 乘法花圃 — the multiplication facts 1–10 × 1–10 (規律花園, host 穿山甲排排),
// learned from rows of flowers, from facts the child knows, and from the
// patterns of the 乘法表. Engine, curriculum codes (N-2-7, R-2-3) and the
// textbook order 每份 × 份數: src/engine/math/timesTables.ts.
//
// Rhythm of one task:
//   look     the flower bed (b 排花，每排 a 朵) or a column of the 乘法表, and
//            the question (6 × 4 是多少？)
//   answer   select → 確定, 重新選: numbers small → large, in one row
//   solved   the found line (the math) and 下一個 on the right
// Rung 3 starts each piece by asking which row to practise (2 … 10, small →
// large, or 混在一起) and keeps 換一排 at hand; the four facts of that row then
// come mixed, with the strategy hints, the picture only from hint 3.
// 熟練 without pressure: no timers, no speed, no streaks, no scores, nothing
// that says how many are left, nothing lost. Nothing names the product before
// it is confirmed: the picture's name and speech say what is there, the
// asked cell of the table is 「?」, hints 1–4 stop short of the answer.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  CHOOSE_ASK,
  CHOOSE_LINE,
  MIX_LABEL,
  PRACTICE_ROWS,
  TIMES_LEVELS,
  TIMES_PIECE,
  TIMES_SKILLS,
  answerValue,
  askText,
  clampTimesLevel,
  columnsOf,
  findingLine,
  fitsRung,
  foundLine,
  isTimesTask,
  lookLine,
  pictureLabel,
  pictureStrategy,
  practiceTask,
  retryLine,
  rowName,
  shownTotals,
  taskKey,
  timesHints,
  timesOptions,
  timesTask,
  totalsWords,
  type PracticeRow,
  type TimesTask,
} from '../../../engine/math/timesTables';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { FlowerBed, TimesTable, type TableMark } from './TimesBoard';
import './timesTables.css';

export type TimesState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  /** null only on rung 3 before a row is chosen */
  task: TimesTask | null;
  /** rung 3: the row the child chose (null: not chosen yet) */
  row: PracticeRow | null;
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
const blank = { selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0 };

/** The first task of a slot: rungs 0–2 now; rung 3 once a row is chosen. */
function slotTask(level: number, seed: number, slot: number, row: PracticeRow | null, prev?: TimesTask | null): TimesTask | null {
  if (level < 3) return timesTask(level, seed, slot, prev);
  return row === null ? null : practiceTask(row, seed, slot, prev);
}

export function newTimesPiece(level: number, seed: number, prev?: TimesTask | null): TimesState {
  const rung = clampTimesLevel(level);
  return { v: 1, level: rung, seed, done: 0, task: slotTask(rung, seed, 0, null, prev), row: null, ...blank, fresh: true, greet: false };
}

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';
const isRow = (r: unknown) => r === 'mix' || (typeof r === 'number' && PRACTICE_ROWS.includes(r));

/** A saved state we can resume, or null (unknown shape → start over). */
export function readTimesState(raw: Record<string, unknown> | undefined): TimesState | null {
  if (!raw || raw.v !== 1 || !int(raw.level, 0, TIMES_LEVELS.length - 1)) return null;
  const level = raw.level as number;
  if (level === 3) {
    if (raw.row === null) {
      if (raw.task !== null) return null;
    } else if (!isRow(raw.row) || !isTimesTask(raw.task) || !fitsRung(raw.task, 3)) return null;
    else {
      const t = raw.task as TimesTask;
      if (raw.row !== 'mix' && t.a !== raw.row) return null;
    }
  } else if (raw.row !== null || !isTimesTask(raw.task) || !fitsRung(raw.task, level)) return null;
  if (!int(raw.done, 0, TIMES_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as TimesState;
}

/** The pattern hint 3 draws on a table task. */
const tableMark = (t: TimesTask): TableMark | null => (t.kind === 'step' || t.kind === 'five' || t.kind === 'nine' || t.kind === 'mirror' ? t.kind : null);

/** What a screen reader gets for the hint-3 marks of a table (never the product). */
function tableWords(t: TimesTask, hint: number, solved: boolean): string {
  if (solved || hint < 3) return '';
  switch (t.kind) {
    case 'step':
      return `每兩格中間寫著 + ${t.a}。`;
    case 'five':
      return '每一格的個位都圈起來了。';
    case 'nine':
      return '每一格的十位下面畫了線，個位圈起來了。';
    case 'mirror':
      return `${t.b} × ${t.a} 和 ${t.a} × ${t.b} 這兩格框起來了。`;
    default:
      return '';
  }
}

type Focus = 'ask' | 'next' | 'choose' | null;

function TimesTables({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const askId = useId();
  const rung = clampTimesLevel(level);
  const [first] = useState(() => newTimesPiece(rung, randomSeed()));
  let s = readTimesState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newTimesPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;

  const commit = (patch: Partial<TimesState>) => setState({ ...latest.current, fresh: false, ...patch });

  // Keyboard focus follows the task when a control appears or goes away.
  const focus = useRef<Focus>(null);
  const askRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const chooseRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const f = focus.current;
    const el = f === 'ask' ? askRef.current : f === 'next' ? nextRef.current : f === 'choose' ? chooseRef.current : null;
    if (!el) return;
    focus.current = null;
    el.focus({ preventScroll: true });
  });

  useEffect(() => {
    const cur = latest.current;
    if (cur.greet) {
      say(cur.task ? lookLine(cur.task) : CHOOSE_LINE);
      setState({ ...cur, greet: false });
    } else if (cur !== state) setState(cur); // keep the first task, so a reload shows the same one
    // once, on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const skills = TIMES_SKILLS[s.level];

  // Rung 3, before a row is chosen: 2 … 10 (small → large) and 混在一起.
  if (s.task === null) {
    const choose = (row: PracticeRow) => {
      const task = practiceTask(row, s.seed, s.done);
      commit({ row, task, ...blank });
      say(lookLine(task));
      focus.current = 'ask';
    };
    return (
      <div className="tt tt--choose" data-slot={s.done}>
        <section className="tt__card" aria-labelledby={askId}>
          <h2 id={askId} ref={chooseRef} tabIndex={-1} className="tt__ask">
            <Zh speak>{CHOOSE_ASK}</Zh>
          </h2>
          <div className="tt-rows" role="group" aria-labelledby={askId}>
            {PRACTICE_ROWS.map((r) => (
              <Button key={r} label={String(r)} size="lg" className="tt-rows__row" onClick={() => choose(r)} />
            ))}
          </div>
          <div className="tt-rows__mix">
            <Button label={MIX_LABEL} icon="swap" size="lg" onClick={() => choose('mix')} />
          </div>
        </section>
      </div>
    );
  }

  const task = s.task;
  const solved = s.correct === true;
  const hints = timesHints(task);
  const ask = askText(task);
  const found = foundLine(task);
  const lastOfPiece = s.done + 1 >= TIMES_PIECE;
  const label = pictureLabel(task, solved);
  const marks = solved || s.hint >= 3;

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
    const done = s.done + 1;
    if (done >= TIMES_PIECE) {
      setState({ ...newTimesPiece(s.level, s.seed + 1, task), greet: true });
      finishPiece(findingLine(s.level, s.row));
      return;
    }
    // the seed stays for the whole piece, so the four facts of a row are four different ones
    const nextTask = slotTask(s.level, s.seed, done, s.row, task)!;
    setState({ ...latest.current, done, task: nextTask, ...blank, fresh: false, greet: false });
    say(lookLine(nextTask));
    focus.current = 'ask';
  };
  const showHint = (lv: number) => {
    commit({ hint: lv });
    speak(hints[lv - 1], 'content');
  };
  // rung 3: back to the choice of row (nothing is recorded; the slot stays)
  const changeRow = () => {
    commit({ row: null, task: null, ...blank });
    say(CHOOSE_LINE);
    focus.current = 'choose';
  };

  const bed = (
    <FlowerBed
      a={task.a}
      b={task.b}
      strategy={pictureStrategy(task)}
      marks={marks}
      totals={pictureStrategy(task) === 'skip' ? shownTotals(task.a, task.b, s.hint, solved) : []}
      label={label}
      srText={pictureStrategy(task) === 'skip' ? totalsWords(task.a, task.b, s.hint, solved) : ''}
    />
  );
  let stage;
  if (task.kind === 'skip' || task.kind === 'derive') stage = bed;
  else if (task.kind === 'practice')
    stage = (
      <>
        <div className="tt-practice">
          <p className="tt-practice__row">
            <Zh speak>{rowName(s.row ?? 'mix')}</Zh>
          </p>
          <p className="tt-practice__eq num" data-speak={`${task.a} × ${task.b} 是多少？`} data-speak-kind="content">
            {task.a} × {task.b} = <span className={solved ? 'tt-practice__found' : 'tt-q'}>{solved ? task.a * task.b : '?'}</span>
          </p>
          {!solved && <Button label="換一排" icon="swap" variant="ghost" onClick={changeRow} />}
        </div>
        {marks && bed}
      </>
    );
  else stage = <TimesTable columns={columnsOf(task)} a={task.a} b={task.b} mark={marks && !solved ? tableMark(task) : null} solved={solved} label={label} srText={tableWords(task, s.hint, solved)} />;

  return (
    <SpeechScope assessment={!solved}>
      <div className="tt" data-kind={task.kind} data-slot={s.done} data-solved={solved ? 'true' : 'false'}>
        {/* a new task gets a new picture */}
        <div key={`${s.done}:${taskKey(task)}`} className="tt__stage">
          {stage}
        </div>

        <section className={`tt__card tt__card--${task.options.length === 4 ? 'four' : 'three'}`} aria-labelledby={askId}>
          <h2 id={askId} ref={askRef} tabIndex={-1} className="tt__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          <PickAndConfirm
            key={`${s.done}:${taskKey(task)}`}
            legend={ask}
            options={timesOptions(task)}
            selected={s.selected}
            confirmed={s.confirmed}
            correct={s.correct}
            locked={solved}
            onSelect={(v) => commit({ selected: v })}
            onReset={() => commit({ selected: null })}
            onConfirm={confirmPick}
          />
          {solved ? (
            <div className="tt__found game-found">
              <p className="tt__found-line game-found__line">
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
  id: 'times-tables',
  Component: TimesTables,
  levels: TIMES_LEVELS,
  // I9–I12 are observed only here: move up once the rung's skill was answered
  // right twice (with or without a hint), and stay or go back while it needs
  // more practice. One skill per rung, so no rung is skipped.
  pickLevel: stepUpLevel(['I9', 'I10', 'I11']),
};
