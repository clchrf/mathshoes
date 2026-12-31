// 裝一裝、分一分 — sharing equally and packing into equal bags (小鎮, host 藍鵲查查),
// the grade-2 experience before division (N-2-9), linked to multiplication in
// the textbook order 每份 × 份數. Engine, curriculum code and the remainder
// decision: src/engine/math/packShare.ts.
//
// Rhythm of one task:
//   look     the basket and the frogs (or the empty bag area), and the words
//            (12 顆草莓，平分給 3 隻青蛙)
//   act      發一圈 deals one round, 裝一袋 packs one bag, 拿回來 takes one
//            step back (back on the left, forward on the right); at most six
//            presses; a status line says what happened and if there is more
//   answer   select → 確定, 重新選: numbers small → large, in one row
//   solved   the board finishes the dealing or packing, the found line (with
//            the multiplication) and 下一個 on the right
// No timers, no drag, no ÷ and no 除法. Nothing names the answer before it is
// confirmed: the picture's name says the task, the status line has no counts,
// hints 1–4 stop short of it.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  PACK_LEVELS,
  PACK_PIECE,
  PACK_SKILLS,
  UNDO_LABEL,
  answerValue,
  askText,
  bagTags,
  clampPackLevel,
  findingLine,
  fitsRung,
  foundLine,
  fullSteps,
  isPackTask,
  lookLine,
  packChoices,
  packHints,
  packTask,
  pictureLabel,
  retryLine,
  statusLine,
  stepLabel,
  tagsWords,
  taskKey,
  thinkLine,
  type LastMove,
  type PackTask,
} from '../../../engine/math/packShare';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { PackPicture } from './PackBoard';
import './packShare.css';

export type PackState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: PackTask;
  /** rounds dealt or bags packed */
  steps: number;
  /** the last press, for the status line */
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
 * breaks across lines on a narrow phone: 「15 + 2 =」 then 「17。」 is hard to read.
 */
function sentenceParts(text: string): { text: string; eq: boolean }[] {
  return text
    .split(/(\d+ [×+] \d+ = \d+[，。]?)/)
    .filter((p) => p.length > 0)
    .map((p) => ({ text: p, eq: /^\d+ [×+] \d+ = \d+/.test(p) }));
}

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, slot: number, prev?: PackTask): Omit<PackState, 'done' | 'fresh' | 'greet'> {
  const task = packTask(level, seed, slot, prev);
  return { v: 1, level, seed, task, steps: 0, last: null, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0 };
}

export function newPackPiece(level: number, seed: number, prev?: PackTask): PackState {
  return { ...taskState(clampPackLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readPackState(raw: Record<string, unknown> | undefined): PackState | null {
  if (!raw || raw.v !== 1 || !isPackTask(raw.task)) return null;
  if (!int(raw.level, 0, PACK_LEVELS.length - 1) || !fitsRung(raw.task, raw.level as number)) return null;
  if (!int(raw.done, 0, PACK_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!int(raw.steps, 0, fullSteps(raw.task)) || !(raw.last === null || raw.last === 'step' || raw.last === 'undo')) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as PackState;
}

type Focus = 'ask' | 'next' | 'step' | null;

function PackAndShare({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const motion = useMotionAllowed();
  const askId = useId();
  const rung = clampPackLevel(level);
  const [first] = useState(() => newPackPiece(rung, randomSeed()));
  let s = readPackState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newPackPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;
  // things that drop in: those added by the last press (never on a reload; only with motion)
  const [fromStep, setFromStep] = useState<number | null>(null);

  const commit = (patch: Partial<PackState>) => setState({ ...latest.current, fresh: false, ...patch });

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
  const max = fullSteps(task);
  const skills = PACK_SKILLS[s.level];
  const hints = packHints(task);
  const ask = askText(task);
  const think = thinkLine(task);
  const found = foundLine(task);
  const lastOfPiece = s.done + 1 >= PACK_PIECE;
  const label = pictureLabel(task, solved);
  const tags = bagTags(task, s.steps, s.hint, solved);
  // once found the line stays, hidden, so the question below never jumps up
  const status = statusLine(task, s.steps, s.last);

  const step = () => {
    if (solved || s.steps >= max) return;
    setFromStep(motion ? s.steps : null);
    commit({ steps: s.steps + 1, last: 'step' });
    // the forward button turns off at the end: go on to the question
    if (s.steps + 1 >= max) focus.current = 'ask';
  };
  const undo = () => {
    if (solved || s.steps <= 0) return;
    setFromStep(null);
    commit({ steps: s.steps - 1, last: 'undo' });
    if (s.steps - 1 <= 0) focus.current = 'step';
  };
  const confirmPick = () => {
    if (s.selected === null) return;
    if (s.selected === answerValue(task)) {
      record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
      // the board finishes what the child did not deal or pack
      setFromStep(motion && s.steps < max ? s.steps : null);
      commit({ confirmed: s.selected, correct: true, steps: max });
      say(found, 'happy');
      focus.current = 'next';
    } else {
      if (s.wrongs === 0) record(skills, 'incorrect');
      commit({ confirmed: s.selected, correct: false, wrongs: s.wrongs + 1 });
      say(retryLine(task, s.selected), 'hint');
    }
  };
  const next = () => {
    setFromStep(null);
    const done = s.done + 1;
    if (done >= PACK_PIECE) {
      setState({ ...newPackPiece(s.level, s.seed + 1, task), greet: true });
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
      <div className="pk" data-kind={task.kind} data-mode={task.mode} data-ask={task.ask} data-slot={s.done} data-steps={s.steps} data-solved={solved ? 'true' : 'false'}>
        {/* a new task gets a new picture */}
        <div key={`${s.done}:${taskKey(task)}`} className="pk__stage">
          <PackPicture t={task} steps={s.steps} hint={s.hint} solved={solved} label={label} fromStep={fromStep} tags={tags} srTags={tagsWords(task, s.steps, s.hint, solved)} />
          {status && (
            <p className={`pk__status${solved ? ' is-spent' : ''}`} aria-live="polite" aria-hidden={solved || undefined}>
              <Zh speak>{status}</Zh>
            </p>
          )}
        </div>

        {/* back on the left, forward on the right (CLAUDE.md §5) */}
        <div className="pk__ops">
          <Button label={UNDO_LABEL} icon="undo" size="lg" onClick={undo} disabled={solved || s.steps <= 0} />
          <Button ref={stepRef} label={stepLabel(task)} icon={task.mode === 'share' ? 'plus' : 'box'} variant="secondary" size="lg" onClick={step} disabled={solved || s.steps >= max} />
        </div>

        <section className="pk__card" aria-labelledby={askId}>
          <h2 id={askId} ref={askRef} tabIndex={-1} className="pk__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          {think && (
            <p className="pk__think">
              <Zh speak>{`想一想：${think}`}</Zh>
            </p>
          )}
          <PickAndConfirm
            key={`${s.done}:${taskKey(task)}`}
            legend={ask}
            options={packChoices(task)}
            selected={s.selected}
            confirmed={s.confirmed}
            correct={s.correct}
            locked={solved}
            onSelect={(v) => commit({ selected: v })}
            onReset={() => commit({ selected: null })}
            onConfirm={confirmPick}
          />
          {solved ? (
            <div className="pk__found game-found">
              <p className="pk__found-line game-found__line" data-speak={found} data-speak-kind="content">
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
  id: 'pack-and-share',
  Component: PackAndShare,
  levels: PACK_LEVELS,
  // I5–I8 are observed only here: move up once the rung's skill was answered
  // right twice (with or without a hint), and stay or go back while it needs
  // more practice. One skill per rung, so no rung is skipped.
  pickLevel: stepUpLevel(['I5', 'I6', 'I7']),
};
