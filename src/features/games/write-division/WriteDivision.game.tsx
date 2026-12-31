// 寫成除法 — sharing and packing written as division, division worked out
// with multiplication, and 餘數 (小鎮, host 藍鵲查查; grade 3, 試用中). Engine,
// curriculum codes and the notation: src/engine/math/writeDivision.ts. The
// basket, frogs and bags are 裝一裝、分一分's, read only.
//
// Rhythm of one task:
//   look     the basket and the frogs or bags (rungs 0, 1, 3), the equation
//            with a blank (18 ÷ 3 = ?), and the question
//   act      發一圈 deals one round, 裝一袋 packs one bag, 拿回來 takes one
//            step back (back on the left, forward on the right)
//   answer   select → 確定, 重新選: numbers small → large, in one row
//   wrong    the stage shows what the chosen number means: that many bags
//            and 「還能再裝一袋嗎？」, or one bag too many and the last one short
//   solved   the board finishes, the blank fills in, the found line and 下一個
// No timers, no drag. Nothing names the answer before it is confirmed: the
// picture's name says the task, the status line has no counts, hints 1–4
// stop short of it (writeDivision.safeTask checks every task).
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  DIV_LEVELS,
  DIV_PIECE,
  DIV_SKILLS,
  REM_NOTE,
  UNDO_LABEL,
  acts,
  answerValue,
  askText,
  bedRows,
  bedWords,
  clampDivLevel,
  divChoices,
  divHints,
  divTask,
  equationLead,
  equations,
  findingLine,
  fitsRung,
  foundLine,
  hasBasket,
  isDivTask,
  lookLine,
  pictureLabel,
  quotientOf,
  retryLine,
  statusLine,
  stepLabel,
  taskKey,
  wrongBoard,
  type DivTask,
  type LastMove,
} from '../../../engine/math/writeDivision';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { DivisionBed, DivisionPicture, Equations } from './DivisionBoard';
import '../pack-and-share/packShare.css';
import '../times-tables/timesTables.css';
import './writeDivision.css';

export type DivState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: DivTask;
  /** rounds dealt or bags packed */
  steps: number;
  /** after a wrong 確定: one more bag than fits is drawn, short */
  over: boolean;
  /** the last thing that happened on the board, for the status line */
  last: LastMove;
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

/**
 * The found line in pieces, so an equation (with the mark after it) never
 * breaks across lines on a narrow phone.
 */
function sentenceParts(text: string): { text: string; eq: boolean }[] {
  const EQ = /(\d+ [×÷+] \d+ = \d+(?: … \d+)?[，。：]?)/;
  return text
    .split(EQ)
    .filter((p) => p.length > 0)
    .map((p) => ({ text: p, eq: /^\d+ [×÷+] \d+ = \d+/.test(p) }));
}

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, slot: number, prev?: DivTask): Omit<DivState, 'done' | 'fresh' | 'greet'> {
  const task = divTask(level, seed, slot, prev);
  return { v: 1, level, seed, task, steps: 0, over: false, last: null, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0 };
}

export function newDivPiece(level: number, seed: number, prev?: DivTask): DivState {
  return { ...taskState(clampDivLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readDivState(raw: Record<string, unknown> | undefined): DivState | null {
  if (!raw || raw.v !== 1 || !isDivTask(raw.task)) return null;
  if (!int(raw.level, 0, DIV_LEVELS.length - 1) || !fitsRung(raw.task, raw.level as number)) return null;
  if (!int(raw.done, 0, DIV_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!int(raw.steps, 0, quotientOf(raw.task)) || typeof raw.over !== 'boolean' || !(raw.last === null || raw.last === 'step' || raw.last === 'undo' || raw.last === 'shown')) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as DivState;
}

type Focus = 'ask' | 'next' | 'step' | null;

function WriteDivision({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const motion = useMotionAllowed();
  const askId = useId();
  const rung = clampDivLevel(level);
  const [first] = useState(() => newDivPiece(rung, randomSeed()));
  let s = readDivState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newDivPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;
  // things that drop in: those added by the last press (never on a reload; only with motion)
  const [fromStep, setFromStep] = useState<number | null>(null);

  const commit = (patch: Partial<DivState>) => setState({ ...latest.current, fresh: false, ...patch });

  // Keyboard focus follows the task when a control appears or goes away.
  const focus = useRef<Focus>(null);
  const askRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const stepRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = focus.current;
    const el = f === 'ask' ? askRef.current : f === 'next' ? nextRef.current : f === 'step' ? stepRef.current : null;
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
  const max = quotientOf(task);
  const acting = acts(task);
  const skills = DIV_SKILLS[s.level];
  const hints = divHints(task);
  const ask = askText(task);
  const found = foundLine(task);
  const lastOfPiece = s.done + 1 >= DIV_PIECE;
  const label = pictureLabel(task, solved);
  // found: the status line keeps the words it had (hidden), so nothing below moves
  const live = statusLine(task, s.steps, s.last, s.over);
  const [kept, setKept] = useState(live);
  if (!solved && kept !== live) setKept(live);
  const status = solved ? kept : live;
  const bed = s.hint >= 3 ? bedRows(task) : null;
  const eqs = equations(task, solved);
  const pair = task.kind === 'think' || task.kind === 'times' || ((task.kind === 'bags' || task.kind === 'mul') && solved && eqs.length > 1);

  const step = () => {
    if (solved || s.steps >= max) return;
    setFromStep(motion ? s.steps : null);
    commit({ steps: s.steps + 1, last: 'step', over: false });
    // the forward button turns off at the end: go on to the question
    if (s.steps + 1 >= max) focus.current = 'ask';
  };
  const undo = () => {
    if (solved || (s.steps <= 0 && !s.over)) return;
    setFromStep(null);
    // the short bag goes back first
    commit(s.over ? { over: false, last: 'undo' } : { steps: s.steps - 1, last: 'undo' });
    if (!s.over && s.steps - 1 <= 0) focus.current = 'step';
  };
  const confirmPick = () => {
    if (s.selected === null) return;
    if (s.selected === answerValue(task)) {
      record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
      // the board finishes what the child did not deal or pack
      setFromStep(motion && acting && s.steps < max ? s.steps : null);
      commit({ confirmed: s.selected, correct: true, steps: acting ? max : s.steps, over: false });
      say(found, 'happy');
      focus.current = 'next';
    } else {
      if (s.wrongs === 0) record(skills, 'incorrect');
      const board = wrongBoard(task, s.selected);
      setFromStep(null);
      commit({ confirmed: s.selected, correct: false, wrongs: s.wrongs + 1, ...(board ? { steps: board.steps, over: board.over, last: 'shown' as const } : {}) });
      say(retryLine(task, s.selected), 'hint');
    }
  };
  const next = () => {
    setFromStep(null);
    const done = s.done + 1;
    if (done >= DIV_PIECE) {
      setState({ ...newDivPiece(s.level, s.seed + 1, task), greet: true });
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
      <div className="wd" data-kind={task.kind} data-rung={s.level} data-slot={s.done} data-steps={s.steps} data-solved={solved ? 'true' : 'false'}>
        {/* a new task gets a new picture */}
        <div key={`${s.done}:${taskKey(task)}`} className="pk__stage wd__stage">
          {hasBasket(task) && <DivisionPicture t={task} steps={s.steps} over={s.over} hint={s.hint} solved={solved} label={label} fromStep={fromStep} />}
          {bed && <DivisionBed per={bed.per} rows={bed.rows} totals={bed.totals} srText={bedWords(task)} />}
          <Equations lead={equationLead(task, solved)} list={eqs} solved={solved} pair={pair} note={task.kind === 'rem' ? REM_NOTE : undefined} />
          {status && (
            <p className={`pk__status wd__status${solved ? ' is-spent' : ''}`} aria-live="polite" aria-hidden={solved || undefined}>
              <Zh speak>{status}</Zh>
            </p>
          )}
        </div>

        {/* back on the left, forward on the right (CLAUDE.md §5) */}
        {acting && (
          <div className="pk__ops wd__ops">
            <Button label={UNDO_LABEL} icon="undo" size="lg" onClick={undo} disabled={solved || (s.steps <= 0 && !s.over)} />
            <Button ref={stepRef} label={stepLabel(task)} icon={task.kind === 'share' ? 'plus' : 'box'} variant="secondary" size="lg" onClick={step} disabled={solved || s.steps >= max} />
          </div>
        )}

        <section className="pk__card wd__card" aria-labelledby={askId}>
          <h2 id={askId} ref={askRef} tabIndex={-1} className="pk__ask wd__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          <PickAndConfirm
            key={`${s.done}:${taskKey(task)}`}
            legend={ask}
            options={divChoices(task).map((o) => ({ ...o, numeric: task.kind === 'think' || task.kind === 'times' || task.kind === 'rem' }))}
            selected={s.selected}
            confirmed={s.confirmed}
            correct={s.correct}
            locked={solved}
            columns={task.kind === 'story' ? 1 : undefined}
            onSelect={(v) => commit({ selected: v })}
            onReset={() => commit({ selected: null })}
            onConfirm={confirmPick}
          />
          {solved ? (
            <div className="pk__found wd__found game-found">
              <p className="pk__found-line wd__found-line game-found__line" data-speak={found} data-speak-kind="content">
                {sentenceParts(found).map((part, i) =>
                  part.eq ? (
                    <span key={i} className="pk-eq">
                      <Zh>{part.text}</Zh>
                    </span>
                  ) : (
                    <Zh key={i}>{part.text}</Zh>
                  ),
                )}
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
  id: 'write-division',
  Component: WriteDivision,
  levels: DIV_LEVELS,
  // I13–I16 are observed only here: move up once the rung's skill was answered
  // right twice on the first 確定 (with or without a hint), and stay or go back
  // while it needs more practice. One skill per rung, so no rung is skipped.
  pickLevel: stepUpLevel(['I13', 'I14', 'I15']),
};
