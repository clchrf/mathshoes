// 接著種花 — repeating patterns in a garden bed (BLUEPRINT §6 #6, host
// 穿山甲排排, mantra 找找規律). Rhythm of one task:
//   ask    the bed shows a row that repeats; 接下去要種什麼？ (rung 0–1),
//          空的地方要種什麼？ or 哪一段一直重複？ (rung 2). Plant buttons show
//          the plant and say its name; select → 確定, 重新選. One action per press.
//   break  a plant that does not fit is planted anyway (outlined, dashed) and
//          排排 reads the row in rhythm up to it — 「圓圓、尖尖、圓圓、尖尖、尖尖？」 — so
//          the child HEARS the break; 重新選 takes it out. A part that does not
//          repeat is outlined part by part (dashed where it differs).
//   solved 排排 reads the row in parts: 「圓圓、尖尖，圓圓、尖尖，圓圓！」; 下一排.
// The last task of a piece on rungs 0–1 is 再種三棵: three places, planted one
// at a time with the same select → 確定. The piece's finding turns the pattern
// into body moves to try at home (拍手、跺腳).
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeech } from '../../../components/speech/SpeechProvider';
import {
  GARDEN_LEVELS,
  GARDEN_PIECE,
  PLANT_KINDS,
  PLANT_DISPLAY,
  PLANT_NAME,
  beats,
  chunkMatches,
  chunks,
  clampGardenLevel,
  gardenAskLine,
  gardenBreakLine,
  gardenFinding,
  gardenFoundLine,
  gardenHints,
  gardenTask,
  shownRow,
  unitBreakLine,
  type GardenTask,
  type PlantKind,
} from '../../../engine/math/gardenPatterns';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi, GameDef } from '../types';
import { GardenRow, PlantPicture, PlantRun, type RowFrame } from './GardenRow';
import './gardenPatterns.css';

export type GardenState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks solved in this short piece */
  done: number;
  task: GardenTask;
  /** which empty place is being planted (再種三棵: 0, 1, 2) */
  step: number;
  selected: string | null;
  confirmed: string | null;
  correct: boolean | null;
  /** confirmed answers that did not fit, this task */
  wrongs: number;
  /** HintHand level, this task */
  hint: number;
  /** a piece that has not started: the shell's rung may replace it */
  fresh: boolean;
  /** say the task's question on the next mount (after 再一小段) */
  greet: boolean;
};

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, done: number, seed: number, prev?: GardenTask): GardenState {
  const lv = clampGardenLevel(level);
  return {
    v: 1,
    level: lv,
    seed,
    done,
    task: gardenTask(lv, done, seed, prev),
    step: 0,
    selected: null,
    confirmed: null,
    correct: null,
    wrongs: 0,
    hint: 0,
    fresh: done === 0,
    greet: false,
  };
}

/** A saved state we can resume, or null (unknown shape → start over). */
export function readGardenState(raw: Record<string, unknown> | undefined): GardenState | null {
  if (!raw || raw.v !== 1) return null;
  const t = raw.task as GardenTask | undefined;
  if (!t || !Array.isArray(t.row) || !Array.isArray(t.unit) || !Array.isArray(t.blanks) || typeof raw.step !== 'number') return null;
  return raw as GardenState;
}

/** Skills a task observes: G2 AB, G3 longer patterns and finding the part, G4 the missing one. */
export function gardenSkills(task: GardenTask): string[] {
  if (task.ask === 'missing') return ['G4'];
  if (task.ask === 'unit') return ['G3'];
  return [task.unit.length === 2 ? 'G2' : 'G3'];
}

function GardenPatterns({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const askId = useId();
  const rung = clampGardenLevel(level);
  const [first] = useState(() => taskState(rung, 0, randomSeed()));
  let s = readGardenState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...taskState(rung, 0, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;
  // every action of the child starts the piece: from then on it keeps its own rung
  const commit = (patch: Partial<GardenState>) => setState({ ...latest.current, fresh: false, ...patch });

  useEffect(() => {
    const cur = latest.current;
    if (cur.greet) {
      say(gardenAskLine(cur.task, cur.step));
      setState({ ...cur, greet: false });
    } else if (cur !== state) setState(cur);
    // once, on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { task, step } = s;
  const isUnit = task.ask === 'unit';
  const u = task.unit.length;
  const lastStep = isUnit ? 0 : task.blanks.length - 1;
  const solved = s.correct === true && step === lastStep;
  const hints = gardenHints(task, step);
  const ask = gardenAskLine(task, step);
  const showingConfirmed = s.confirmed !== null && s.selected === s.confirmed;

  // --- what the bed shows
  const planted = step + (s.correct === true ? 1 : 0);
  const cells = shownRow(task, planted);
  const active = isUnit || solved ? undefined : task.blanks[step];
  const wrong = !isUnit && s.correct === false && showingConfirmed ? { index: task.blanks[step], kind: s.confirmed as PlantKind } : undefined;
  let frames: RowFrame[] = [];
  let arrows: number[] = [];
  const partsOf = (len: number, dashedWhere?: boolean[]) =>
    chunks(cells, len).map((_, k) => ({ from: k * len, to: Math.min(cells.length, (k + 1) * len) - 1, dashed: dashedWhere ? !dashedWhere[k] : false }));
  if (solved) frames = partsOf(u);
  else if (isUnit && s.correct === false && showingConfirmed) {
    const len = Number(s.confirmed);
    frames = partsOf(len, chunkMatches(task.row, len));
  } else if (isUnit) {
    if (s.hint >= 3) arrows = chunks(task.row, u).map((_, k) => k * u).slice(1);
    if (s.hint >= 4) frames = [{ from: 0, to: u - 1 }];
  } else {
    if (s.hint >= 3) frames = partsOf(u);
    if (s.hint >= 4) arrows = [task.blanks[step] % u, task.blanks[step]];
  }

  const rowLabel = `花園裡的一排：${beats(cells)}`;

  // --- actions
  const confirm = () => {
    if (s.selected === null) return;
    const skills = gardenSkills(task);
    const fits = isUnit ? Number(s.selected) === u : task.row[task.blanks[step]] === s.selected;
    if (!fits) {
      if (s.wrongs === 0) record(skills, 'incorrect');
      commit({ confirmed: s.selected, correct: false, wrongs: s.wrongs + 1 });
      say(isUnit ? unitBreakLine(task, Number(s.selected)) : gardenBreakLine(task, step, s.selected as PlantKind), 'thinking');
      return;
    }
    if (step < lastStep) {
      // 再種三棵: this one fits, on to the next place
      commit({ step: step + 1, selected: null, confirmed: null, correct: null });
      say(`${gardenFoundLine(task, step)}${gardenAskLine(task, step + 1)}`, 'happy');
      return;
    }
    record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
    commit({ confirmed: s.selected, correct: true });
    say(gardenFoundLine(task, step), 'happy');
  };
  const next = () => {
    const done = s.done + 1;
    if (done >= GARDEN_PIECE) {
      setState({ ...taskState(s.level, 0, s.seed + 1, task), greet: true });
      finishPiece(gardenFinding(task));
      return;
    }
    const nextState = taskState(s.level, done, s.seed + 1, task);
    setState(nextState);
    say(gardenAskLine(nextState.task, 0));
  };
  const showHint = (lv: number) => {
    commit({ hint: lv });
    speak(hints[lv - 1], 'content');
  };
  const reset = () => commit({ selected: null });

  const options = isUnit
    ? task.unitOptions.map((len) => {
        const part = task.row.slice(0, len);
        return { value: String(len), label: beats(part), visual: <PlantRun kinds={part} /> };
      })
    : PLANT_KINDS.map((k) => ({ value: k, label: PLANT_NAME[k], display: PLANT_DISPLAY[k], visual: <PlantPicture kind={k} /> }));
  const lastOfPiece = s.done + 1 >= GARDEN_PIECE;

  return (
    <div className="gp" data-ask={task.ask} data-solved={solved ? 'true' : 'false'}>
      <div className="gp__bed">
        <GardenRow cells={cells} active={active} wrong={wrong} frames={frames} arrows={arrows} label={rowLabel} />
        {task.ask === 'more3' && !solved && (
          <p className="gp__count" aria-hidden="true">
            {task.blanks.map((_, i) => (
              <span key={i} className={i < step ? 'gp__dot is-done' : i === step ? 'gp__dot is-now' : 'gp__dot'} />
            ))}
          </p>
        )}
      </div>
      <section className={`gp__card${isUnit ? ' gp__card--parts' : ''}`} aria-labelledby={askId}>
        <h2 id={askId} className="gp__ask">
          <Zh speak>{ask}</Zh>
        </h2>
        <PickAndConfirm
          legend={ask}
          options={options}
          selected={s.selected}
          confirmed={s.confirmed}
          correct={s.correct}
          locked={solved}
          columns={options.length}
          onSelect={(v) => commit({ selected: v })}
          onReset={reset}
          onConfirm={confirm}
        />
        {solved ? (
          <div className="gp__found game-found">
            <p className="gp__found-line game-found__line">
              <Zh speak>{gardenFoundLine(task, step)}</Zh>
            </p>
            <Button label={lastOfPiece ? '完成這一小段' : '下一排'} iconAfter="arrow-right" variant="primary" size="lg" onClick={next} />
          </div>
        ) : (
          <HintHand hints={hints} level={s.hint} onLevel={showHint} />
        )}
      </section>
    </div>
  );
}

export const game: GameDef = {
  id: 'garden-patterns',
  Component: GardenPatterns,
  levels: GARDEN_LEVELS,
  pickLevel: (statusOf) => (statusOf('G3') === 'independent' ? 2 : statusOf('G2') === 'independent' ? 1 : 0),
};
