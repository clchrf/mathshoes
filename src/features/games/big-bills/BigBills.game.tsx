// 皮夾 — money up to 1000 元 (小鎮, host 藍鵲查查): 100, 500 and 1000 元
// play bills with the coins of 零錢包. From counting a wallet (bills first:
// 一百、兩百、三百……, then the coins), to exchanging bills and comparing two
// wallets, to paying a price with any money, to giving change by counting up
// from the price. Engine and curriculum codes (N-2-5, N-2-1 百):
// src/engine/math/bigBills.ts. The grade-1 game, 零錢包, stays as it is.
//
// Rhythm of one task (the same as 零錢包, so nothing new to learn):
//   look     the picture (BillBoard) and the question
//   act      換一換 (two wallets: five 100 元 → one 500 元, one press = one
//            exchange) or 拿回來｜放一個十元 … 放一張一千元 (pay, change):
//            buttons, never dragging; taking back on the left, laying on the
//            right; a status line in words (還不夠／剛好／超過了), never a total
//   answer   numbers: select → 確定, 重新選 (small → large; 左邊｜一樣多｜右邊
//            fixed); pay and change: 付錢／找給客人 hands the tray over — any
//            money with the right total is right
//   solved   the found line (the math, with the child's own money) and 下一個
// No timers and nothing counts right answers. Nothing names the answer before
// it is confirmed: the picture's name lists money by kind, hints 1–4 never
// hold it, and running totals in the picture come only from hint 4 (a part).
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Equation } from '../../../components/math/Equation';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  BILL_LEVELS,
  BILL_PIECE,
  BILL_SKILLS,
  SIDE_OPTIONS,
  TRAY_MAX,
  answerValue,
  askText,
  billHints,
  billTask,
  boardLabel,
  clampBillLevel,
  demoMoney,
  exchangeLine,
  exchanged,
  findingLine,
  foundEquation,
  foundLine,
  givenText,
  isBillTask,
  isMoneyList,
  layKinds,
  lookLine,
  maxSwaps,
  moneyName,
  measureWord,
  retryLine,
  trayStatus,
  trayText,
  type BillKind,
  type BillTask,
  type Money,
} from '../../../engine/math/bigBills';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { BillBoard, MoneyPiece } from './BillBoard';
import './bigBills.css';

export type BillState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: BillTask;
  /** an option (count, trade, purses) */
  selected: string | null;
  /** the last confirmed option, or the tray's money when 付錢／找給客人 was pressed */
  confirmed: string | null;
  correct: boolean | null;
  wrongs: number;
  hint: number;
  /** purses: presses of 換一換 */
  swaps: number;
  /** pay / change: the money laid, in order */
  tray: Money[];
  /** a piece that has not started: the shell's rung may replace it */
  fresh: boolean;
  /** say the first line on the next mount (after 再一小段) */
  greet: boolean;
};

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, slot: number, prev?: BillTask): Omit<BillState, 'done' | 'fresh' | 'greet'> {
  const task = billTask(level, seed, slot, prev);
  return { v: 1, level, seed, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, swaps: 0, tray: [] };
}

export function newBillPiece(level: number, seed: number, prev?: BillTask): BillState {
  return { ...taskState(clampBillLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

/** The kinds each rung gives. */
const RUNG_KINDS: BillKind[][] = [['count'], ['trade', 'purses'], ['pay'], ['change']];
const usesTray = (t: BillTask): t is Extract<BillTask, { kind: 'pay' | 'change' }> => t.kind === 'pay' || t.kind === 'change';
const trayKey = (tray: readonly number[]) => `tray:${tray.join(',')}`;

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readBillState(raw: Record<string, unknown> | undefined): BillState | null {
  if (!raw || raw.v !== 1 || !isBillTask(raw.task)) return null;
  const task = raw.task;
  if (!int(raw.level, 0, BILL_LEVELS.length - 1) || !RUNG_KINDS[raw.level as number].includes(task.kind)) return null;
  if (!int(raw.done, 0, BILL_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (!int(raw.swaps, 0, task.kind === 'purses' ? maxSwaps(task) : 0)) return null;
  if (!isMoneyList(raw.tray, usesTray(task) ? TRAY_MAX : 0)) return null;
  if (usesTray(task) && !(raw.tray as Money[]).every((k) => layKinds(task).includes(k))) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as BillState;
}

function optionsFor(t: BillTask) {
  if (t.kind === 'purses') return SIDE_OPTIONS;
  if (t.kind === 'count' || t.kind === 'trade') {
    const unit = t.kind === 'count' ? '元' : measureWord(t.to);
    return t.options.map((k) => ({ value: String(k), label: String(k), numeric: true, speak: `${k} ${unit}` }));
  }
  return [];
}

/** 放一張一百元 · 放一個十元 */
const putLabel = (k: Money) => `放一${measureWord(k)}${moneyName(k)}`;

type Focus = 'ask' | 'next' | 'swap' | null;

function BigBills({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const motion = useMotionAllowed();
  const askId = useId();
  const rung = clampBillLevel(level);
  const [first] = useState(() => newBillPiece(rung, randomSeed()));
  let s = readBillState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newBillPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;

  const commit = (patch: Partial<BillState>) => setState({ ...latest.current, fresh: false, ...patch });

  // Keyboard focus follows the task when a control appears or goes away.
  const focus = useRef<Focus>(null);
  const askRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const swapRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = focus.current;
    focus.current = null;
    (f === 'ask' ? askRef : f === 'next' ? nextRef : f === 'swap' ? swapRef : null)?.current?.focus({ preventScroll: true });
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
  const tray = usesTray(task);
  const status = tray ? trayStatus(task, s.tray) : null;
  const swapped = task.kind === 'purses' ? exchanged(task, s.swaps) : null;
  const skills = BILL_SKILLS[s.level];
  const hints = billHints(task);
  const given = givenText(task);
  const ask = askText(task);
  const found = solved ? foundLine(task, s.tray) : '';
  const equation = solved ? foundEquation(task) : null;
  const lastOfPiece = s.done + 1 >= BILL_PIECE;
  const full = s.tray.length >= TRAY_MAX;

  // 換一換 does the exchange for the child (the math C11 asks about), so an
  // answer after it is "with help", like a hint (as in 零錢包); it still
  // counts as right, and toward the next rung (levels.ts).
  const right = () => {
    record(skills, s.wrongs > 0 || s.hint > 0 || s.swaps > 0 ? 'supported' : 'independent');
  };
  const confirmPick = () => {
    if (s.selected === null) return;
    if (s.selected === answerValue(task)) {
      right();
      commit({ confirmed: s.selected, correct: true });
      say(foundLine(task), 'happy');
      focus.current = 'next';
    } else {
      if (s.wrongs === 0) record(skills, 'incorrect');
      commit({ confirmed: s.selected, correct: false, wrongs: s.wrongs + 1 });
      say(retryLine(task, s.selected), 'hint');
    }
  };
  const confirmTray = () => {
    if (!tray || s.tray.length === 0) return;
    if (status === 'exact') {
      right();
      commit({ confirmed: trayKey(s.tray), correct: true });
      say(foundLine(task, s.tray), 'happy');
      focus.current = 'next';
    } else {
      if (s.wrongs === 0) record(skills, 'incorrect');
      commit({ confirmed: trayKey(s.tray), correct: false, wrongs: s.wrongs + 1 });
      say(retryLine(task, '', s.tray), 'hint');
    }
  };
  const put = (k: Money) => {
    if (!full) commit({ tray: [...s.tray, k] });
  };
  const takeOne = () => {
    if (s.tray.length) commit({ tray: s.tray.slice(0, -1) });
  };
  const takeAll = () => commit({ tray: [] });
  const swap = () => {
    if (!swapped?.more) return;
    commit({ swaps: s.swaps + 1 });
    // stay on 換一換 while it can do more; else go back to the question
    focus.current = task.kind === 'purses' && exchanged(task, s.swaps + 1).more ? 'swap' : 'ask';
  };
  const next = () => {
    const done = s.done + 1;
    if (done >= BILL_PIECE) {
      setState({ ...newBillPiece(s.level, s.seed + 1, task), greet: true });
      finishPiece(findingLine(s.level));
      return;
    }
    const nextTask = taskState(s.level, s.seed + 1, done, task);
    setState({ ...nextTask, done, fresh: false, greet: false });
    say(lookLine(nextTask.task));
    focus.current = 'ask';
  };
  const showHint = (lv: number) => {
    // hint 4 (示範一部分) lays the first money on the tray for the child
    const demo = tray && lv >= 4 && s.hint < 4 ? { tray: demoMoney(task) } : {};
    commit({ hint: lv, ...demo });
    speak(hints[lv - 1], 'content');
  };

  const swapNote = swapped?.last ? exchangeLine(swapped.last) : swapped?.more ? '按「換一換」，可以把小的錢換成大的。' : '';
  const wrongTray = tray && s.correct === false && s.confirmed === trayKey(s.tray);
  // what lies on the picture's tray (trade: one piece at hint 4, all of them once found)
  const pictureTray: Money[] = task.kind !== 'trade' ? s.tray : solved ? Array.from({ length: task.answer }, () => task.to) : s.hint >= 4 ? [task.to] : [];

  return (
    <SpeechScope assessment={!solved}>
      <div className="bb" data-kind={task.kind} data-slot={s.done} data-solved={solved ? 'true' : 'false'}>
        <div className="bb__stage">
          <BillBoard task={task} hint={solved ? 0 : s.hint} solved={solved} swaps={s.swaps} tray={s.tray} animate={motion} label={boardLabel(task, { swaps: s.swaps, tray: pictureTray })} />
          {/* stays once found (switched off), so the question below never jumps up */}
          {task.kind === 'purses' && swapped && (swapped.more || swapped.last) && (
            <div className="bb__tools bb__tools--swap">
              <p className="bb__note" aria-live="polite">
                <Zh speak>{swapNote}</Zh>
              </p>
              <Button ref={swapRef} label="換一換" icon="swap" size="lg" onClick={swap} disabled={solved || !swapped.more} />
            </div>
          )}
          {/* the tray stays once found (its buttons off), so the question below never jumps up */}
          {tray && status && (
            <div className="bb__tools">
              <p className="bb__status" data-tray={status} aria-live="polite">
                <Zh speak>{trayText(task, status)}</Zh>
              </p>
              {/* taking back on the left, laying on the right (CLAUDE.md §5); money small → large, left → right */}
              <div className="bb__tray-buttons">
                <div className="bb__take" role="group" aria-label="拿回來">
                  <Button label="拿回來" icon="minus" size="lg" onClick={takeOne} disabled={solved || s.tray.length === 0} />
                  <Button label="全部拿回來" icon="undo" variant="ghost" size="lg" onClick={takeAll} disabled={solved || s.tray.length < 2} />
                </div>
                <div className={`bb__put bb__put--${layKinds(task).length}`} role="group" aria-label="放錢">
                  {layKinds(task).map((k) => (
                    <Button
                      key={k}
                      label={putLabel(k)}
                      display={`放一${measureWord(k)} ${moneyName(k)}`}
                      size="lg"
                      className="bb__put-btn"
                      extra={
                        <span className="bb__put-money" aria-hidden="true">
                          <MoneyPiece value={k} size="small" />
                        </span>
                      }
                      onClick={() => put(k)}
                      disabled={solved || full}
                    />
                  ))}
                </div>
              </div>
              {full && (
                <p className="bb__note">
                  <Zh speak>{'盤子放滿了。拿回來一些，或換成大一點的錢。'}</Zh>
                </p>
              )}
            </div>
          )}
        </div>

        <section className={`bb__card${task.kind === 'purses' ? ' bb__card--sides' : task.kind === 'count' ? ' bb__card--four' : ''}`} aria-labelledby={askId}>
          {given && (
            <p className="bb__given">
              <Zh speak>{given}</Zh>
            </p>
          )}
          <h2 id={askId} ref={askRef} tabIndex={-1} className="bb__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          {!tray && (
            <PickAndConfirm
              legend={ask}
              options={optionsFor(task)}
              selected={s.selected}
              confirmed={s.confirmed}
              correct={s.correct}
              locked={solved}
              // one row, small → large (four on 數大錢: two by two on a phone); 左邊｜一樣多｜右邊 as one row (bigBills.css)
              onSelect={(v) => commit({ selected: v })}
              onReset={() => commit({ selected: null })}
              onConfirm={confirmPick}
            />
          )}
          {tray && !solved && (
            <div className="bb__hand">
              {wrongTray && (
                <p className="bb__mark">
                  <Zh>{'再想想'}</Zh>
                </p>
              )}
              <Button label={task.kind === 'pay' ? '付錢' : '找給客人'} icon="check" variant="primary" size="lg" receive onClick={confirmTray} disabled={s.tray.length === 0 || wrongTray} />
            </div>
          )}
          {solved ? (
            <div className="bb__found game-found">
              {equation && (
                <p className="bb__equation">
                  {/* a long sum (100＋100＋100＋100＋100＝500) may wrap after a ＋ on a phone; it is read without the breaks */}
                  <Equation text={equation.replace(/([＋＝])/g, '\u200b$1')} speak={equation} size="lg" />
                </p>
              )}
              <p className="bb__found-line game-found__line">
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
  id: 'big-bills',
  Component: BigBills,
  levels: BILL_LEVELS,
  // C10–C12 are observed only here: move up once the rung's skill was answered
  // right twice (with or without a hint), and back when it needs more practice.
  pickLevel: stepUpLevel(['C10', 'C11', 'C12']),
};
