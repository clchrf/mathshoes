// 月曆 — 今天、明天、昨天, 幾月幾日, 星期幾 and the week of 7 days (規律花園,
// host 穿山甲排排, next to 幾點幾分: the days of the week are an order that
// repeats). Engine and curriculum codes (N-1-6, N-2-14): src/engine/math/calendar.ts.
//
// Rhythm of one task:
//   look     a strip of day cards (rung 0) or a sample month page (示範月曆),
//            and the question; a frog sticker marks a pretend 今天
//   answer   select → 確定, 重新選: days and dates small → large, weekdays
//            日 → 六, cards left → right (the cards are the options when the
//            question is 哪一張是明天？)
//   solved   the found line and 下一個 on the right
// Never the device's date (no `new Date()`): the month is a sample, so every
// child gets the same kind of task, nothing is about the child's real day,
// and no child is "wrong about today". No timers. Nothing names the answer
// before it is confirmed: the questions, the page's names and speech, hints
// 1–4 and the marks never say it.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  CALENDAR_LEVELS,
  CALENDAR_PIECE,
  CALENDAR_SKILLS,
  answerValue,
  askText,
  calendarHints,
  calendarOptions,
  calendarTask,
  cardWords,
  clampCalendarLevel,
  findingLine,
  fitsRung,
  foundLine,
  isCalendarTask,
  lookLine,
  pageMarks,
  retryLine,
  stripCards,
  taskKey,
  type CalendarTask,
} from '../../../engine/math/calendar';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { DayStrip, MonthPage, TimeArrow, cardFace } from './CalendarBoard';
import './calendar.css';

export type CalendarState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: CalendarTask;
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

function taskState(level: number, seed: number, slot: number, prev?: CalendarTask): Omit<CalendarState, 'done' | 'fresh' | 'greet'> {
  const task = calendarTask(level, seed, slot, prev);
  return { v: 1, level, seed, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0 };
}

export function newCalendarPiece(level: number, seed: number, prev?: CalendarTask): CalendarState {
  return { ...taskState(clampCalendarLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readCalendarState(raw: Record<string, unknown> | undefined): CalendarState | null {
  if (!raw || raw.v !== 1 || !isCalendarTask(raw.task)) return null;
  if (!int(raw.level, 0, CALENDAR_LEVELS.length - 1) || !fitsRung(raw.task, raw.level as number)) return null;
  if (!int(raw.done, 0, CALENDAR_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as CalendarState;
}

/** How the answers are laid out: four words (2 × 2 on a phone), three dates (stacked on a phone), four cards (one row). */
const layoutOf = (t: CalendarTask) => (t.kind === 'near' && t.ask === 'card' ? 'cards' : t.kind === 'date' || t.kind === 'week' ? 'dates' : 'words');

type Focus = 'ask' | 'next' | null;

function CalendarGame({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const askId = useId();
  const rung = clampCalendarLevel(level);
  const [first] = useState(() => newCalendarPiece(rung, randomSeed()));
  let s = readCalendarState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newCalendarPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;

  const commit = (patch: Partial<CalendarState>) => setState({ ...latest.current, fresh: false, ...patch });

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
  const skills = CALENDAR_SKILLS[s.level];
  const hints = calendarHints(task);
  const ask = askText(task);
  const found = foundLine(task);
  const lastOfPiece = s.done + 1 >= CALENDAR_PIECE;
  const layout = layoutOf(task);
  const arrow = task.kind === 'near' && !solved && s.hint >= 3;

  // The card question: the cards themselves are the options, left → right.
  let options = calendarOptions(task);
  if (task.kind === 'near' && task.ask === 'card') {
    const cards = stripCards(task);
    options = options.map((o, i) => {
      const face = cardFace(cards[i]);
      return {
        ...o,
        // the day as on the strip's cards: a big number and 日 (the name is the whole card)
        label: `${cards[i].day}日`,
        speak: cardWords(cards[i]),
        visual: (
          <>
            {face.top}
            {face.foot}
          </>
        ),
      };
    });
  }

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
    if (done >= CALENDAR_PIECE) {
      setState({ ...newCalendarPiece(s.level, s.seed + 1, task), greet: true });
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

  const stage =
    task.kind === 'near' ? (
      task.ask === 'card' ? null : (
        <DayStrip task={task} solved={solved} />
      )
    ) : (
      <MonthPage cal={task.cal} marks={pageMarks(task, s.hint, solved)} />
    );

  return (
    <SpeechScope assessment={!solved}>
      <div className="cal" data-kind={task.kind} data-ask={task.kind === 'near' ? task.ask : undefined} data-slot={s.done} data-solved={solved ? 'true' : 'false'}>
        {/* a new task gets a new picture */}
        {stage && (
          <div key={`${s.done}:${taskKey(task)}`} className="cal__stage">
            {stage}
            {arrow && <TimeArrow />}
          </div>
        )}

        <section className={`cal__card cal__card--${layout}`} aria-labelledby={askId}>
          <h2 id={askId} ref={askRef} tabIndex={-1} className="cal__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          {layout === 'cards' && arrow && <TimeArrow />}
          <PickAndConfirm
            key={`${s.done}:${taskKey(task)}`}
            legend={ask}
            options={options}
            selected={s.selected}
            confirmed={s.confirmed}
            correct={s.correct}
            locked={solved}
            onSelect={(v) => commit({ selected: v })}
            onReset={() => commit({ selected: null })}
            onConfirm={confirmPick}
          />
          {solved ? (
            <div className="cal__found game-found">
              <p className="cal__found-line game-found__line">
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
  id: 'calendar',
  Component: CalendarGame,
  levels: CALENDAR_LEVELS,
  // G14–G17 are observed only here: move up once the rung's skill was answered
  // right twice (with or without a hint), and stay or go back while it needs
  // more practice. One skill per rung, so no rung is skipped.
  pickLevel: stepUpLevel(['G14', 'G15', 'G16']),
};
