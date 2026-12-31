// 千的倉庫 — numbers up to 一萬 (熊熊倉庫, host 黑熊包包; 108 課綱 N-3-1).
// A place-value table 千位｜百位｜十位｜個位 with the site's place-value
// pieces and a new one, the violet thousand-cube (ten hundred-squares, one
// behind the other). Engine, rungs and the slips the options stand for:
// src/engine/math/thousands.ts.
//
// Rhythm of one task (the same as 皮夾 and 聽數字裝箱):
//   look     the table (WarehouseBoard) and the question
//   act      拆開一個千｜裝一箱 (rung 0, rung 3; buttons, never dragging:
//            taking apart on the left, packing on the right), or a stepper
//            per column to build a heard number (減少在左、增加在右)
//   answer   numbers: select → 確定, 重新選 (small → large; 左邊｜一樣大｜右邊
//            fixed); build: 確定 checks the pieces
//   wrong    the stage shows what the chosen number is: its digits in the
//            table under the pieces (a missing 0 lands in the wrong column),
//            or its own pieces (305 is three hundreds, not three thousands)
//   solved   the found line (the math) and 下一個
// No timers and nothing counts right answers. 拆開 and 裝一箱 are the
// activity itself (E7), so an answer after them is still independent; hints
// are "with help". Nothing names the answer before it is confirmed: the
// picture's name lists pieces by kind, hints 1–4 never hold it.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { SpeakButton, Stepper } from '../../../components/accessibility/Controls';
import { Equation } from '../../../components/math/Equation';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  MAX_BUILD,
  MAX_HUNDREDS,
  MAX_NUMBER,
  PIECE_NAME,
  PLACES,
  PLACE_HEAD,
  SIDE_OPTIONS,
  THOU_LEVELS,
  THOU_PIECE,
  THOU_SKILLS,
  answerValue,
  askText,
  boardLabel,
  builtKey,
  canPack,
  canUnpack,
  clampThouLevel,
  countStrip,
  digitsOf,
  findingLine,
  foundEquation,
  foundLine,
  isPieces,
  isThouTask,
  lookLine,
  noPieces,
  numberName,
  packOne,
  piecesOf,
  placeOf,
  retryLine,
  startPieces,
  stepPartPieces,
  stepSign,
  thouHints,
  thouTask,
  unpackOne,
  valueOf,
  type Pieces,
  type Place,
  type ThouKind,
  type ThouTask,
} from '../../../engine/math/thousands';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { BillRows, CountStrip, PieceIcon, PlaceTable, type DigitRow } from './WarehouseBoard';
import './thousands.css';

export type ThouState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: ThouTask;
  /** an option */
  selected: string | null;
  /** the last confirmed option, or builtKey(work) when a build was confirmed */
  confirmed: string | null;
  correct: boolean | null;
  wrongs: number;
  hint: number;
  /** pack / unpack: the pieces after 裝一箱／拆開; build: the child's pieces; null otherwise */
  work: Pieces | null;
  /** a piece that has not started: the shell's rung may replace it */
  fresh: boolean;
  /** say the first line on the next mount (after 再一小段) */
  greet: boolean;
};

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;
const firstWork = (t: ThouTask): Pieces | null => startPieces(t) ?? (t.kind === 'build' ? noPieces() : null);

function taskState(level: number, seed: number, slot: number, prev?: ThouTask): Omit<ThouState, 'done' | 'fresh' | 'greet'> {
  const task = thouTask(level, seed, slot, prev);
  return { v: 1, level, seed, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, work: firstWork(task) };
}

export function newThouPiece(level: number, seed: number, prev?: ThouTask): ThouState {
  return { ...taskState(clampThouLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

/** The kinds each rung gives. */
const RUNG_KINDS: ThouKind[][] = [['unpack', 'pack'], ['read', 'build', 'write'], ['step', 'compare'], ['pack', 'step']];

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** Work that fits the task: packing keeps the value; a build has at most nine of each. */
function workFits(t: ThouTask, w: unknown): boolean {
  const start = startPieces(t);
  if (start) return isPieces(w, { th: 10, h: MAX_HUNDREDS, t: 0, o: 0 }) && valueOf(w) === valueOf(start);
  if (t.kind === 'build') return isPieces(w, { th: MAX_BUILD, h: MAX_BUILD, t: MAX_BUILD, o: MAX_BUILD });
  return w === null;
}

/** A saved state we can resume, or null (unknown shape → start over). */
export function readThouState(raw: Record<string, unknown> | undefined): ThouState | null {
  if (!raw || raw.v !== 1 || !isThouTask(raw.task)) return null;
  const task = raw.task;
  if (!int(raw.level, 0, THOU_LEVELS.length - 1) || !RUNG_KINDS[raw.level as number].includes(task.kind)) return null;
  if (!int(raw.done, 0, THOU_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (!workFits(task, raw.work)) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as ThouState;
}

function optionsFor(t: ThouTask) {
  if (t.kind === 'compare') return SIDE_OPTIONS;
  if (t.kind === 'build') return [];
  const unit = t.kind === 'unpack' ? ' 個百' : t.kind === 'pack' && t.bills ? ' 元' : '';
  return t.options.map((k) => ({ value: String(k), label: String(k), numeric: true, speak: `${k}${unit}` }));
}

const most = (list: Array<Pieces | null>): Pieces => {
  const out = noPieces();
  for (const p of list) if (p) for (const k of PLACES) out[k] = Math.max(out[k], p[k]);
  return out;
};
/** Room each column keeps for the whole task, so nothing below moves when pieces change. */
function reserveFor(t: ThouTask): Pieces {
  switch (t.kind) {
    case 'unpack':
    case 'pack': {
      const s = startPieces(t) ?? noPieces();
      return { th: s.th + Math.floor(s.h / 10), h: Math.min(MAX_HUNDREDS, s.h + 10 * s.th), t: 0, o: 0 };
    }
    case 'build':
      return { th: MAX_BUILD, h: MAX_BUILD, t: MAX_BUILD, o: MAX_BUILD };
    case 'read':
      return digitsOf(t.n);
    case 'write':
      return most([digitsOf(t.n), ...t.options.map(piecesOf)]);
    case 'step':
      return most([piecesOf(t.from), stepPartPieces(t), piecesOf(t.answer)]);
    default:
      return noPieces();
  }
}

/** The name split over the columns: 四千｜｜五十｜ (build hint 3). */
function splitName(n: number): Partial<Record<Place, string>> {
  const d = digitsOf(n);
  const part: Record<Place, string> = { th: '千', h: '百', t: '十', o: '' };
  return Object.fromEntries(PLACES.filter((k) => d[k] > 0).map((k) => [k, `${k === 'th' && d[k] === 2 ? '兩' : numberName(d[k])}${part[k]}`]));
}

type Focus = 'ask' | 'next' | 'pack' | 'unpack' | null;

function Thousands({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const motion = useMotionAllowed();
  const askId = useId();
  const rung = clampThouLevel(level);
  const [first] = useState(() => newThouPiece(rung, randomSeed()));
  let s = readThouState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newThouPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;
  const [note, setNote] = useState('');

  const commit = (patch: Partial<ThouState>) => setState({ ...latest.current, fresh: false, ...patch });

  // Keyboard focus follows the task when a control appears or goes away.
  const focus = useRef<Focus>(null);
  const askRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const packRef = useRef<HTMLButtonElement>(null);
  const unpackRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = focus.current;
    focus.current = null;
    const el = { ask: askRef, next: nextRef, pack: packRef, unpack: unpackRef }[f ?? 'ask'];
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
  const skills = THOU_SKILLS[s.level];
  const hints = thouHints(task);
  const ask = askText(task);
  const lastOfPiece = s.done + 1 >= THOU_PIECE;
  const work = s.work ?? noPieces();
  const tools = !!startPieces(task);
  const building = task.kind === 'build';
  // the feedback of the last confirm is still on the screen (the child has not picked again)
  const showWrong = s.correct === false && s.confirmed !== null && (building ? s.confirmed === builtKey(work) : s.confirmed === s.selected);
  const chosen = showWrong && !building ? Number(s.confirmed) : null;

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
      say(foundLine(task), 'happy');
      focus.current = 'next';
    } else wrong(s.selected, retryLine(task, s.selected));
  };
  const confirmBuild = () => {
    if (task.kind !== 'build' || valueOf(work) === 0) return;
    const key = builtKey(work);
    if (valueOf(work) === task.n) {
      right();
      commit({ confirmed: key, correct: true });
      say(foundLine(task), 'happy');
      focus.current = 'next';
    } else wrong(key, retryLine(task, '', work));
  };
  const doPack = () => {
    if (!canPack(work)) return;
    const next = packOne(work);
    commit({ work: next });
    setNote('十個百裝成一個千。');
    focus.current = canPack(next) ? 'pack' : canUnpack(next) ? 'unpack' : 'ask';
  };
  const doUnpack = () => {
    if (!canUnpack(work)) return;
    const next = unpackOne(work);
    commit({ work: next });
    setNote('一個千拆開，變成十個百。');
    focus.current = canUnpack(next) ? 'unpack' : canPack(next) ? 'pack' : 'ask';
  };
  const setColumn = (k: Place, v: number) => commit({ work: { ...work, [k]: v } });
  const next = () => {
    setNote('');
    const done = s.done + 1;
    if (done >= THOU_PIECE) {
      setState({ ...newThouPiece(s.level, s.seed + 1, task), greet: true });
      finishPiece(findingLine(s.level));
      return;
    }
    const nextTask = taskState(s.level, s.seed + 1, done, task);
    setState({ ...nextTask, done, fresh: false, greet: false });
    say(lookLine(nextTask.task));
    focus.current = 'ask';
  };
  const showHint = (lv: number) => {
    // hint 4 (示範一部分): pack one box for the child; build: put the thousands in
    const demo: Partial<ThouState> = {};
    if (lv >= 4 && s.hint < 4) {
      if (task.kind === 'pack' && !task.bills && canPack(work) && valueOf(work) === valueOf(startPieces(task)!) && work.th === task.start.th) demo.work = packOne(work);
      if (task.kind === 'build' && work.th !== digitsOf(task.n).th) demo.work = { ...work, th: digitsOf(task.n).th };
    }
    commit({ hint: lv, ...demo });
    speak(hints[lv - 1], 'content');
  };

  // ---- what the picture shows
  const hint = solved ? 0 : s.hint;
  let pieces: Pieces | null = null;
  let digits: DigitRow[] = [];
  let digitRoom = 1;
  if (task.kind === 'unpack') {
    pieces = solved ? { ...noPieces(), h: 10 * task.thousands } : work;
    digitRoom = 0;
  } else if (task.kind === 'pack' && !task.bills) pieces = solved ? piecesOf(task.answer) : work;
  else if (task.kind === 'read') pieces = digitsOf(task.n);
  else if (task.kind === 'write') pieces = solved || (hint >= 3 && chosen === null) ? digitsOf(task.n) : chosen !== null ? piecesOf(chosen) : noPieces();
  else if (task.kind === 'build') pieces = work;
  else if (task.kind === 'step') pieces = solved ? piecesOf(task.answer) : hint >= 4 ? stepPartPieces(task) : piecesOf(task.from);
  if (task.kind !== 'compare' && task.kind !== 'unpack') {
    const answer = Number(answerValue(task));
    if (solved && answer < MAX_NUMBER) digits = [{ caption: '', value: answer, kind: 'answer' }];
    else if (showWrong && building) digits = [{ caption: '你裝的', value: valueOf(work), kind: 'chosen' }];
    else if (chosen !== null && chosen < MAX_NUMBER) digits = [{ caption: '你選的', value: chosen, kind: 'chosen' }];
  }
  const showSides = task.kind === 'compare' && (solved || showWrong || hint >= 3);
  // ten thousand-cubes together are 一萬: framed as a ten once found
  const framed: Place[] = solved && pieces?.th === 10 ? ['th'] : task.kind === 'pack' && hint >= 3 ? ['h', 'th'] : task.kind === 'step' && hint >= 4 ? PLACES.filter((k) => stepPartPieces(task)[k] >= 10) : task.kind === 'step' && hint >= 3 && task.from === MAX_NUMBER ? ['th'] : [];
  const ghost = task.kind === 'unpack' && hint >= 3 ? { h: 10 * work.th } : {};
  const label = boardLabel(task, task.kind === 'pack' && task.bills ? null : pieces);
  const found = solved ? foundLine(task) : '';
  const equation = solved ? foundEquation(task) : null;

  return (
    <SpeechScope assessment={!solved}>
      <div className="tw" data-kind={task.kind} data-slot={s.done} data-solved={solved ? 'true' : 'false'}>
        <div className="tw__stage">
          <div className="tw-board" role="img" aria-label={label} data-speak={label} data-speak-kind="content" data-kind={task.kind}>
            {task.kind === 'step' && (
              <p className="tw-sign" data-part="sign">
                <span className="tw-sign__op" aria-hidden="true">
                  {task.dir > 0 ? '＋' : '－'}
                </span>
                <PieceIcon place={placeOf(task.by)} />
                <Zh>{stepSign(task)}</Zh>
              </p>
            )}
            {task.kind === 'step' && hint >= 3 && task.from !== MAX_NUMBER && <CountStrip numbers={countStrip(task)} ask={task.dir > 0 ? 'after' : 'before'} />}
            {task.kind === 'compare' && (
              <div className="tw-sides">
                {(['left', 'right'] as const).map((side) => (
                  <div key={side} className="tw-side" data-side={side}>
                    <span className={`tw-side__number${side === 'right' && task.words ? ' tw-side__number--words' : ' num'}`}>
                      {side === 'left' ? task.left : task.words ? <Zh>{numberName(task.right)}</Zh> : task.right}
                    </span>
                    <span className="tw-side__name">
                      <Zh>{side === 'left' ? '左邊' : '右邊'}</Zh>
                    </span>
                  </div>
                ))}
              </div>
            )}
            {task.kind === 'compare' ? (
              <PlaceTable
                key={`c${s.seed}-${s.done}`}
                pieces={null}
                className={showSides ? 'tw-table--sides' : 'tw-table--sides tw-table--waiting'}
                digits={showSides ? [{ caption: '左邊', value: task.left, kind: 'left' }, { caption: '右邊', value: task.right, kind: 'right' }] : []}
                digitRoom={2}
              />
            ) : task.kind === 'pack' && task.bills ? (
              <BillRows />
            ) : (
              <PlaceTable
                key={`t${s.seed}-${s.done}`}
                pieces={pieces}
                reserve={reserveFor(task)}
                ghost={ghost}
                framed={framed}
                markEmpty={task.kind === 'read' && hint >= 3}
                split={task.kind === 'build' && hint >= 3 ? splitName(task.n) : null}
                digits={digits}
                digitRoom={digitRoom}
                animate={motion}
              />
            )}
          </div>
          {(task.kind === 'write' || task.kind === 'build') && (
            <div className="tw__listen">
              <SpeakButton text={numberName(task.n)} label="聽數字" size="lg" />
            </div>
          )}
          {tools && (
            <div className="tw__tools">
              <p className="tw__note" aria-live="polite">
                {note ? <Zh speak>{note}</Zh> : '\u00a0'}
              </p>
              {/* taking apart on the left, packing on the right (CLAUDE.md §5) */}
              <div className="tw__tool-buttons" role="group" aria-label="裝箱">
                <Button ref={unpackRef} label="拆開一個千" display="拆開 一個千" icon="unbox" size="lg" onClick={doUnpack} disabled={solved || !canUnpack(work)} />
                <Button ref={packRef} label="裝一箱" icon="box" size="lg" onClick={doPack} disabled={solved || !canPack(work)} />
              </div>
            </div>
          )}
          {building && (
            <fieldset className="tw__steppers" disabled={solved}>
              <legend className="sr-only">
                <Zh>{'裝積木'}</Zh>
              </legend>
              {PLACES.map((k) => (
                <Stepper
                  key={k}
                  label={PLACE_HEAD[k]}
                  value={work[k]}
                  min={0}
                  max={MAX_BUILD}
                  onChange={(v) => setColumn(k, v)}
                  decreaseLabel={`拿走一個${PIECE_NAME[k]}`}
                  increaseLabel={`放一個${PIECE_NAME[k]}`}
                />
              ))}
            </fieldset>
          )}
        </div>

        <section className={`tw__card${task.kind === 'compare' ? ' tw__card--sides' : ''}`} aria-labelledby={askId}>
          <h2 id={askId} ref={askRef} tabIndex={-1} className="tw__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          {!building && (
            <PickAndConfirm
              legend={ask}
              options={optionsFor(task)}
              selected={s.selected}
              confirmed={s.confirmed}
              correct={s.correct}
              locked={solved}
              onSelect={(v) => commit({ selected: v })}
              onReset={() => commit({ selected: null })}
              onConfirm={confirmPick}
            />
          )}
          {building && !solved && (
            <div className="tw__hand">
              {/* kept in the row (unseen) until a wrong 確定, so showing it moves nothing */}
              <p className={showWrong ? 'tw__mark' : 'tw__mark tw__mark--off'} aria-hidden={showWrong ? undefined : true}>
                <Zh>{'再想想'}</Zh>
              </p>
              <Button label="全部拿走" icon="undo" variant="ghost" size="lg" onClick={() => commit({ work: noPieces() })} disabled={valueOf(work) === 0} />
              <Button label="確定" icon="check" variant="primary" size="lg" onClick={confirmBuild} disabled={valueOf(work) === 0 || showWrong} />
            </div>
          )}
          {solved ? (
            <div className="tw__found game-found">
              {equation && (
                <p className="tw__equation">
                  <Equation text={equation} size="lg" />
                </p>
              )}
              <p className="tw__found-line game-found__line">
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
  id: 'thousands',
  Component: Thousands,
  levels: THOU_LEVELS,
  // E7–E10 are observed only here: move up once the rung's skill was answered
  // right twice on the first 確定 (with or without a hint), and back when it needs more practice.
  pickLevel: stepUpLevel(['E7', 'E8', 'E9']),
};
