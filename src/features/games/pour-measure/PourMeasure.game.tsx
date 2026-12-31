// 倒一倒 — capacity (熊熊倉庫, host 黑熊包包; 108 課綱 N-2-12, N-3-15). From
// pouring one container into another, to counting cups, to 公升 and 毫升 on
// the 1 公升 and 3 公升 measuring cups, to writing and adding amounts in 公升
// and 毫升. Engine, rungs and the slips the options stand for:
// src/engine/math/pourMeasure.ts; the pictures: PourBoard.tsx, Vessels.tsx and
// the shared MeasuringCup.
//
// Rhythm of one task (the same as 千的倉庫):
//   look     the containers or the cups, and the question
//   act      buttons, never dragging: 把左邊倒進右邊, 倒一杯, 把瓶子倒進量杯,
//            倒在一起, 倒出 …; what undoes it is on the left (重新裝滿, 倒掉,
//            倒回去); 放大看 shows the scale bigger
//   answer   select → 確定, 重新選 (左邊｜一樣多｜右邊 and 比較少｜一樣多｜比較多
//            fixed; amounts small → large)
//   wrong    the stage shows what the choice means: the pouring done, the
//            cups counted to the chosen number, a cup 「你選的」 filled to the
//            chosen amount; the host says what it is, never 錯, never why
//   solved   the found line (the math) and 下一個
// No timers and nothing counts right answers. The buttons are the activity
// (pouring is how capacity is compared and measured), so an answer after
// them is still independent; hints are "with help". Nothing names the answer
// before it is confirmed: the picture's name says where the water is, never
// the reading, and hints 1–4 never hold it.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import type { ChoiceOption } from '../../../components/accessibility/Controls';
import { ZoomButton } from '../../../components/math/MeasuringCup';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  CHANGE_OPTIONS,
  POUR_LEVELS,
  POUR_PIECE,
  POUR_SKILLS,
  SHAPE_NAME,
  SIDE_OPTIONS,
  answerValue,
  askText,
  boardLabel,
  clampPourLevel,
  cupsOf,
  findingLine,
  foundEquation,
  foundLine,
  isPourTask,
  levelWords,
  lookLine,
  optionLabel,
  pourHints,
  pourResultWords,
  pourTaskFor,
  retryLine,
  secondCup,
  type PourKind,
  type PourTaskAny,
} from '../../../engine/math/pourMeasure';
import { amountText, parseCompoundKey } from '../../../engine/math/units';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { PourColumn, PourPicture } from './PourBoard';
import './pourMeasure.css';

export type PourState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: PourTaskAny;
  selected: string | null;
  /** the last confirmed option */
  confirmed: string | null;
  correct: boolean | null;
  wrongs: number;
  hint: number;
  /** what the task's buttons did: poured or not (0/1), or the cups poured so far (倒一杯) */
  work: number;
  /** 放大看 is on */
  zoom: boolean;
  /** a piece that has not started: the shell's rung may replace it */
  fresh: boolean;
  /** say the first line on the next mount (after 再一小段) */
  greet: boolean;
};

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, slot: number, prev?: PourTaskAny): Omit<PourState, 'done' | 'fresh' | 'greet'> {
  const task = pourTaskFor(level, seed, slot, prev);
  return { v: 1, level, seed, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, work: 0, zoom: false };
}

export function newPourPiece(level: number, seed: number, prev?: PourTaskAny): PourState {
  return { ...taskState(clampPourLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

/** The kinds each rung gives. */
const RUNG_KINDS: PourKind[][] = [['pour'], ['count', 'cups', 'big-cup', 'mixed'], ['read', 'litre'], ['convert', 'add', 'sub']];

/** How far the buttons of a task go: cups to fill it (倒一杯), 1 for one pour, 0 for no buttons. */
export function maxWork(t: PourTaskAny): number {
  if (t.kind === 'count') return t.vessel.cap;
  if (t.kind === 'big-cup') return cupsOf(t.vessel, secondCup(t));
  return t.kind === 'pour' || t.kind === 'mixed' || t.kind === 'litre' || t.kind === 'add' || t.kind === 'sub' ? 1 : 0;
}

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readPourState(raw: Record<string, unknown> | undefined): PourState | null {
  if (!raw || raw.v !== 1 || !isPourTask(raw.task)) return null;
  const task = raw.task;
  if (!int(raw.level, 0, POUR_LEVELS.length - 1) || !RUNG_KINDS[raw.level as number].includes(task.kind)) return null;
  if (!int(raw.done, 0, POUR_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (!int(raw.work, 0, maxWork(task)) || typeof raw.zoom !== 'boolean') return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as PourState;
}

/** The answer cards: 左邊｜一樣多｜右邊, 比較少｜一樣多｜比較多, or amounts small → large. */
function optionsFor(t: PourTaskAny): ChoiceOption[] {
  if (t.kind === 'pour' || t.kind === 'cups' || t.kind === 'mixed') return SIDE_OPTIONS;
  if (t.kind === 'big-cup') return CHANGE_OPTIONS;
  if (t.kind === 'count') return t.options.map((n) => ({ value: String(n), label: `${n} 杯` }));
  return t.options.map((k) => {
    const label = optionLabel(t, k);
    // 「1公升 300毫升」: a narrow card breaks only between the two parts
    return { value: k, label, display: label.replace(/ (?=[公毫])/g, '') };
  });
}
/** Four options, or any amount in 公升/毫升, sit two by two on a phone: three across leaves no room for
 *  「700 毫升」 (毫 and 升 would land on two lines). Still small → large, left → right, then top → bottom. */
function twoByTwo(options: ChoiceOption[]): boolean {
  return options.length === 4 || options.some((o) => /[公毫]升/.test(o.label));
}

/** What the stage looks like once the answer is found: the pouring done. */
const solvedWork = (t: PourTaskAny) => maxWork(t);
/** What a wrong answer does to the stage (the consequence of the choice). */
function wrongWork(t: PourTaskAny, chosen: string, work: number): number {
  switch (t.kind) {
    case 'pour':
    case 'mixed':
    case 'litre':
      return 1;
    case 'count':
      // the chosen number of cups, poured (at most till it is full)
      return Math.min(Number(chosen), t.vessel.cap);
    case 'big-cup':
      return maxWork(t);
    default:
      return work;
  }
}
/** Hint 4 (示範一部分) does part of it: one pour, or the first cups. */
function hintWork(t: PourTaskAny, work: number): number {
  if (t.kind === 'count') return Math.max(work, 2);
  if (t.kind === 'big-cup') return Math.max(work, 1);
  if (t.kind === 'pour' || t.kind === 'mixed' || t.kind === 'litre' || t.kind === 'add' || t.kind === 'sub') return 1;
  return work;
}

/** The two buttons of a task: [undo (left), do (right)], or null. */
interface Tools {
  undo: { label: string; display?: string } | null;
  act: { label: string; display?: string };
  /** said after the button (aria-live) */
  done: (next: number) => string;
  undone: string;
}
function toolsFor(t: PourTaskAny): Tools | null {
  switch (t.kind) {
    case 'pour': {
      const L = SHAPE_NAME[t.left.shape];
      return { undo: { label: '重新裝滿' }, act: { label: '把左邊倒進右邊', display: '把左邊 倒進右邊' }, done: () => `${L}的水倒進${SHAPE_NAME[t.right.shape]}了：${pourResultWords(t)}`, undone: `${L}又裝滿水了。` };
    }
    case 'count':
      return { undo: { label: '倒掉' }, act: { label: '倒一杯' }, done: (n) => (n >= t.vessel.cap ? '倒了一杯。滿了。' : '倒了一杯。'), undone: '倒掉了，空了。' };
    case 'big-cup': {
      const cup = secondCup(t) === 'small' ? '小杯子' : '大杯子';
      return { undo: { label: '倒掉' }, act: { label: `用${cup}倒一杯`, display: `用${cup} 倒一杯` }, done: (n) => (n >= maxWork(t) ? '倒了一杯。滿了。' : '倒了一杯。'), undone: '倒掉了，空了。' };
    }
    case 'mixed': {
      const side = t.bigSide === 'left' ? '左邊' : '右邊';
      return { undo: null, act: { label: `${side}也用小杯子量`, display: `${side}也用 小杯子量` }, done: () => `${side}也用小杯子量了。`, undone: '' };
    }
    case 'litre':
      return { undo: { label: '重新裝滿' }, act: { label: '把瓶子倒進量杯', display: '把瓶子 倒進量杯' }, done: () => `倒好了：${levelWords(1000, 1000)}。`, undone: '瓶子又裝滿水了。' };
    case 'add':
      return { undo: { label: '倒回去' }, act: { label: '倒在一起' }, done: () => '倒在一起了。', undone: '倒回去了。' };
    case 'sub':
      return { undo: { label: '倒回去' }, act: { label: `倒出 ${amountText(t.b)}`, display: `倒出 ${amountText(t.b).replace(/ (?=[公毫])/g, '')}` }, done: () => `倒出 ${amountText(t.b)}了。`, undone: '倒回去了。' };
    default:
      return null;
  }
}

type Focus = 'ask' | 'next' | 'act' | 'undo' | null;

function PourMeasure({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const motion = useMotionAllowed();
  const askId = useId();
  const rung = clampPourLevel(level);
  const [first] = useState(() => newPourPiece(rung, randomSeed()));
  let s = readPourState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newPourPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;
  const [note, setNote] = useState({ text: '', n: 0 });

  const commit = (patch: Partial<PourState>) => setState({ ...latest.current, fresh: false, ...patch });

  // Keyboard focus follows the task when a control appears or goes away.
  const focus = useRef<Focus>(null);
  const askRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const actRef = useRef<HTMLButtonElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = focus.current;
    focus.current = null;
    const el = { ask: askRef, next: nextRef, act: actRef, undo: undoRef }[f ?? 'ask'];
    if (f) el.current?.focus({ preventScroll: true });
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
  const skills = POUR_SKILLS[s.level];
  const hints = pourHints(task);
  const ask = askText(task);
  const lastOfPiece = s.done + 1 >= POUR_PIECE;
  const tools = toolsFor(task);
  const max = maxWork(task);
  // the feedback of the last confirm is still on the screen (the child has not picked again)
  const showWrong = s.correct === false && s.confirmed !== null && s.confirmed === s.selected;
  const chosen = showWrong ? s.confirmed : null;
  const options = optionsFor(task);

  const tell = (text: string) => setNote((n) => ({ text, n: n.n + 1 }));
  const right = () => record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
  const confirmPick = () => {
    if (s.selected === null) return;
    setNote({ text: '', n: note.n + 1 });
    if (s.selected === answerValue(task)) {
      right();
      commit({ confirmed: s.selected, correct: true, work: solvedWork(task) });
      say(foundLine(task), 'happy');
      focus.current = 'next';
      return;
    }
    if (s.wrongs === 0) record(skills, 'incorrect');
    commit({ confirmed: s.selected, correct: false, wrongs: s.wrongs + 1, work: wrongWork(task, s.selected, s.work) });
    say(retryLine(task, s.selected), 'hint');
  };
  const act = () => {
    if (!tools || s.work >= max) return;
    const next = s.work + 1;
    commit({ work: next });
    tell(tools.done(next));
    focus.current = next >= max ? (tools.undo ? 'undo' : 'ask') : null;
  };
  const undo = () => {
    if (!tools?.undo || s.work === 0) return;
    commit({ work: 0 });
    tell(tools.undone);
    focus.current = 'act';
  };
  const next = () => {
    setNote({ text: '', n: 0 });
    const done = s.done + 1;
    if (done >= POUR_PIECE) {
      setState({ ...newPourPiece(s.level, s.seed + 1, task), greet: true });
      finishPiece(findingLine(s.level));
      return;
    }
    // seed + 1 with done + 1: seed − done stays the piece's seed, which keeps the
    // order of its slots (pourTaskFor, pieceSlots), also after a reload
    const nextTask = taskState(s.level, s.seed + 1, done, task);
    setState({ ...nextTask, done, fresh: false, greet: false });
    say(lookLine(nextTask.task));
    focus.current = 'ask';
  };
  const showHint = (lv: number) => {
    const demo: Partial<PourState> = lv >= 4 && s.hint < 4 ? { work: hintWork(task, s.work) } : {};
    commit({ hint: lv, ...demo });
    speak(hints[lv - 1], 'content');
  };

  // ---- the picture
  const hint = solved ? 0 : s.hint;
  const tags = task.kind === 'add' || task.kind === 'sub' || (task.kind === 'convert' && (hint >= 3 || solved));
  const pick = chosen && (task.kind === 'read' || task.kind === 'litre' || task.kind === 'convert' || task.kind === 'add' || task.kind === 'sub') ? parseCompoundKey(chosen) : null;
  const chosenWords = pick ? `旁邊是「你選的」：${amountText(pick)}。` : '';
  const label = `${boardLabel(task, { poured: s.work, tags })}${chosenWords}`;
  const view = { task, work: s.work, hint, solved, chosen: pick ? chosen : null, zoom: s.zoom, animate: motion };
  const found = solved ? foundLine(task) : '';
  const equation = solved ? foundEquation(task) : null;
  const zoomable = task.kind === 'read' || task.kind === 'litre';

  return (
    <SpeechScope assessment={!solved}>
      <div className="pm" data-kind={task.kind} data-slot={s.done} data-solved={solved ? 'true' : 'false'} data-work={s.work}>
        <div className="pm__stage">
          <PourColumn {...view} />
          <div className="pm-board" role="img" aria-label={label} data-speak={label} data-speak-kind="content" data-kind={task.kind}>
            <PourPicture {...view} />
          </div>
          {(tools || zoomable) && (
            <div className="pm__tools">
              {tools && (
                <p className="pm__note" aria-live="polite">
                  {note.text ? (
                    <Zh speak key={note.n}>
                      {note.text}
                    </Zh>
                  ) : (
                    '\u00a0'
                  )}
                </p>
              )}
              <div className="pm__tool-buttons" role="group" aria-label={zoomable && !tools ? '看量杯' : '倒水'}>
                {/* what undoes it on the left, what pours on the right (CLAUDE.md §5) */}
                {tools?.undo && <Button ref={undoRef} label={tools.undo.label} display={tools.undo.display} icon="undo" size="lg" onClick={undo} disabled={solved || s.work === 0} />}
                {tools && <Button ref={actRef} label={tools.act.label} display={tools.act.display} icon="arrow-right" size="lg" onClick={act} disabled={solved || s.work >= max} />}
                {zoomable && <ZoomButton zoom={s.zoom} onToggle={() => commit({ zoom: !s.zoom })} />}
              </div>
            </div>
          )}
        </div>

        <section className={`pm__card${twoByTwo(options) ? ' pm__card--two' : ''}`} aria-labelledby={askId}>
          <h2 id={askId} ref={askRef} tabIndex={-1} className="pm__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          <PickAndConfirm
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
            <div className="pm__found game-found">
              {equation && (
                <p className="pm__equation">
                  <Zh speak>{equation}</Zh>
                </p>
              )}
              <p className="pm__found-line game-found__line">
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
  id: 'pour-measure',
  Component: PourMeasure,
  levels: POUR_LEVELS,
  // K1–K4 are observed only here: move up once the rung's skill was answered
  // right twice on the first 確定 (with or without a hint), and back when it needs more practice.
  pickLevel: stepUpLevel(['K1', 'K2', 'K3']),
};
