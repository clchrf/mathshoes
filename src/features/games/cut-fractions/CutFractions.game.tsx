// 切一切 — simple fractions of one continuous thing (小鎮, host 藍鵲查查,
// next to 寫成除法: sharing fairly leads into fractions; 108 課綱 N-2-10,
// N-3-9). A 長條蛋糕, a 吐司 or a 蔥油餅 is cut into equal parts; the
// shaded parts are jam with stripes (a second amount chocolate with dots).
// Engine, rungs and the slips the options stand for:
// src/engine/math/cutFractions.ts; exact fractions: src/engine/math/rational.ts.
//
// Rhythm of one task (the same as 千的倉庫 and 寫成除法):
//   look     the picture and the question (2/5 + 1/5 = ? above the picture)
//   act      切成幾份 (減少｜增加) cuts the food (rung 0); 擦一份｜塗一份
//            shades it (rung 1; taking away on the left)
//   answer   select → 確定, 重新選: fractions small → large, 是｜不是 and
//            上面｜一樣大｜下面 fixed; shading: 確定 checks the shaded parts
//   wrong    the stage shows what the chosen thing is: the chosen fraction
//            on a second bar under the first (beside a 蔥油餅), the bar cut
//            fairly next to an unfair one, the dashed line where the chosen
//            bar's shading ends; the host says what it is, never "wrong"
//   solved   the found line (the math), the equation, and 下一個
// No timers and nothing counts right answers. Cutting and shading are the
// activity itself, so an answer after them is still independent; hints are
// "with help". Nothing names the answer before it is confirmed.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Stepper, type ChoiceOption } from '../../../components/accessibility/Controls';
import { Fraction, FractionEquation } from '../../../components/math/Fraction';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  CUT_LEVELS,
  CUT_PIECE,
  CUT_SKILLS,
  MAX_CUTS,
  RUNG_KINDS,
  SIDE_OPTIONS,
  YES_NO_OPTIONS,
  answerValue,
  askText,
  clampCutLevel,
  cutHints,
  cutTask,
  equationText,
  findingLine,
  foundEquations,
  foundLine,
  fracValue,
  fracWords,
  isFracTask,
  lookLine,
  pictureLabel,
  retryLine,
  stagePicture,
  type FracTask,
} from '../../../engine/math/cutFractions';
import { toWords, unit } from '../../../engine/math/rational';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import { stepUpLevel } from '../levels';
import type { GameApi, GameDef } from '../types';
import { FractionStage } from './FractionPics';
import './cutFractions.css';

export type CutState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks finished in this piece (the next task is slot `done`) */
  done: number;
  task: FracTask;
  /** an option */
  selected: string | null;
  /** the last confirmed option, or the shaded count when shading was confirmed */
  confirmed: string | null;
  correct: boolean | null;
  wrongs: number;
  hint: number;
  /** 切成幾份 (cut tasks; 1 = not cut yet) */
  cuts: number;
  /** parts shaded (shade tasks) */
  shaded: number;
  /** a piece that has not started: the shell's rung may replace it */
  fresh: boolean;
  /** say the first line on the next mount (after 再一小段) */
  greet: boolean;
};

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, slot: number, prev?: FracTask): Omit<CutState, 'done' | 'fresh' | 'greet'> {
  const task = cutTask(level, seed, slot, prev);
  return { v: 1, level, seed, task, selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0, cuts: 1, shaded: 0 };
}

export function newCutPiece(level: number, seed: number, prev?: FracTask): CutState {
  return { ...taskState(clampCutLevel(level), seed, 0, prev), done: 0, fresh: true, greet: false };
}

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pickable = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readCutState(raw: Record<string, unknown> | undefined): CutState | null {
  if (!raw || raw.v !== 1 || !isFracTask(raw.task)) return null;
  const task = raw.task;
  if (!int(raw.level, 0, CUT_LEVELS.length - 1) || !RUNG_KINDS[raw.level as number].includes(task.kind)) return null;
  if (!int(raw.done, 0, CUT_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (!pickable(raw.selected) || !pickable(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (!int(raw.cuts, 1, MAX_CUTS) || !int(raw.shaded, 0, task.kind === 'shade' ? task.d : 0)) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as CutState;
}

/** The answer cards. A fraction card shows the fraction as written; its words are for screen readers and 點擊朗讀. */
function optionsFor(t: FracTask): ChoiceOption[] {
  switch (t.kind) {
    case 'even':
      return YES_NO_OPTIONS;
    case 'compare':
      return SIDE_OPTIONS;
    case 'shade':
      return [];
    case 'units':
      return t.options.map((k) => ({ value: String(k), label: String(k), numeric: true, speak: `${k} 個${toWords(unit(t.d))}` }));
    default:
      return t.options.map((r) => {
        const words = fracWords(r);
        return {
          value: fracValue(r),
          label: words,
          speak: words,
          display: ' ',
          visual: (
            <>
              <Fraction n={r.n} d={r.d} size="lg" decorative className="cf-option" />
              <span className="sr-only">{words}</span>
            </>
          ),
        };
      });
  }
}

type Focus = 'ask' | 'next' | 'shade' | 'erase' | null;

function CutFractions({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const motion = useMotionAllowed();
  const askId = useId();
  const rung = clampCutLevel(level);
  const [first] = useState(() => newCutPiece(rung, randomSeed()));
  let s = readCutState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newCutPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;

  const commit = (patch: Partial<CutState>) => setState({ ...latest.current, fresh: false, ...patch });

  // Keyboard focus follows the task when a control appears or goes away.
  const focus = useRef<Focus>(null);
  const askRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const shadeRef = useRef<HTMLButtonElement>(null);
  const eraseRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const f = focus.current;
    focus.current = null;
    const el = { ask: askRef, next: nextRef, shade: shadeRef, erase: eraseRef }[f ?? 'ask'];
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
  const skills = CUT_SKILLS[s.level];
  const hints = cutHints(task);
  const ask = askText(task);
  const lastOfPiece = s.done + 1 >= CUT_PIECE;
  const shading = task.kind === 'shade';
  // the feedback of the last confirm is still on the screen (the child has not picked or shaded again)
  const showWrong = s.correct === false && s.confirmed !== null && (shading ? s.confirmed === String(s.shaded) : s.confirmed === s.selected);

  const right = () => record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
  const wrong = (confirmed: string, line: string) => {
    if (s.wrongs === 0) record(skills, 'incorrect');
    commit({ confirmed, correct: false, wrongs: s.wrongs + 1 });
    say(line, 'hint');
  };
  const found = () => {
    say(foundLine(task), 'happy');
    focus.current = 'next';
  };
  const confirmPick = () => {
    if (s.selected === null) return;
    if (s.selected === answerValue(task)) {
      right();
      commit({ confirmed: s.selected, correct: true });
      found();
    } else wrong(s.selected, retryLine(task, s.selected));
  };
  const confirmShade = () => {
    if (task.kind !== 'shade' || s.shaded === 0) return;
    const key = String(s.shaded);
    if (s.shaded === task.k) {
      right();
      commit({ confirmed: key, correct: true });
      found();
    } else wrong(key, retryLine(task, key, s.shaded));
  };
  const shadeBy = (step: 1 | -1) => {
    if (task.kind !== 'shade') return;
    const n = Math.max(0, Math.min(task.d, s.shaded + step));
    commit({ shaded: n });
    // the pressed button turns off at the end: focus goes to the other one
    if (step > 0 && n >= task.d) focus.current = 'erase';
    if (step < 0 && n <= 0) focus.current = 'shade';
  };
  const next = () => {
    const done = s.done + 1;
    if (done >= CUT_PIECE) {
      setState({ ...newCutPiece(s.level, s.seed + 1, task), greet: true });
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

  // ---- what the picture shows
  const view = { cuts: s.cuts, shaded: s.shaded, chosen: showWrong ? s.confirmed : null, hint: s.hint, solved };
  const stage = stagePicture(task, view);
  const label = pictureLabel(task, view);
  // the equation over the picture already shows the answer: only what it adds (= 1, 1 = 5/5)
  const equations = solved && (task.kind === 'add' || task.kind === 'sub') ? foundEquations(task).filter((eq) => eq !== equationText(task, true)) : [];
  const sides = task.kind === 'compare' || task.kind === 'even';

  return (
    <SpeechScope assessment={!solved}>
      <div className="cf" data-kind={task.kind} data-slot={s.done} data-solved={solved ? 'true' : 'false'}>
        <div className="cf__stage">
          {(task.kind === 'add' || task.kind === 'sub') && (
            <p className="cf__equation" data-part="equation">
              <FractionEquation text={equationText(task, solved)} size="lg" />
            </p>
          )}
          <div className="cf__picture" role="img" aria-label={label} data-speak={label} data-speak-kind="content">
            <FractionStage key={`${s.seed}-${s.done}`} stage={stage} food={task.food} animate={motion} />
          </div>
          {task.kind === 'cut' && (
            <div className="cf__tools">
              <Stepper label="切成幾份" value={solved ? task.d : s.cuts} min={1} max={MAX_CUTS} onChange={(v) => commit({ cuts: v })} size="lg" />
            </div>
          )}
          {shading && (
            <div className="cf__tools">
              {/* taking away on the left, adding on the right (CLAUDE.md §5) */}
              <div className="cf__tool-buttons" role="group" aria-label="塗顏色">
                <Button ref={eraseRef} label="擦一份" icon="minus" size="lg" onClick={() => shadeBy(-1)} disabled={solved || s.shaded <= 0} />
                <Button ref={shadeRef} label="塗一份" icon="plus" size="lg" onClick={() => shadeBy(1)} disabled={solved || s.shaded >= task.d} />
              </div>
            </div>
          )}
        </div>

        <section className={`cf__card${sides ? ' cf__card--sides' : ''}`} aria-labelledby={askId}>
          <h2 id={askId} ref={askRef} tabIndex={-1} className="cf__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          {!shading && (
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
          {shading && !solved && (
            <div className="cf__hand">
              {/* kept in place (unseen until a wrong 確定), so 確定 never moves when it shows */}
              <p className="cf__mark" data-shown={showWrong ? 'true' : 'false'}>
                <Zh>{'再想想'}</Zh>
              </p>
              <Button label="確定" icon="check" variant="primary" size="lg" onClick={confirmShade} disabled={s.shaded === 0 || showWrong} />
            </div>
          )}
          {solved ? (
            <div className="cf__found game-found">
              {equations.map((eq) => (
                <p key={eq} className="cf__found-equation">
                  <FractionEquation text={eq} size="md" />
                </p>
              ))}
              <p className="cf__found-line game-found__line">
                <Zh speak>{foundLine(task)}</Zh>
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
  id: 'cut-fractions',
  Component: CutFractions,
  levels: CUT_LEVELS,
  // J1–J4 are observed only here: move up once the rung's skill was answered
  // right twice on the first 確定 (with or without a hint), and back when it needs more practice.
  pickLevel: stepUpLevel(['J1', 'J2', 'J3']),
};
