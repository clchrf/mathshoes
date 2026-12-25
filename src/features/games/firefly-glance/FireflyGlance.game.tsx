// 一眼看 — fireflies light up in five / ten structure (BLUEPRINT §6 #3, host
// 石虎點點, mantra 一眼看出來). Rhythm of one task:
//   dark   an empty night sky and one big button: 亮起來
//   lit    the fireflies are on; 有幾隻？ (or 還差幾隻到 10？) with numbers
//          small → large: select → 確定, 重新選. The child may press
//          關燈想一想 to answer from the picture in their head and 再亮一次
//          as often as they like — never automatic, never timed.
//   solved the parts are outlined (the full five, the rest) and 點點 says
//          「5 和 2，是 7！」; 再一群.
// A confirmed number that does not match lights the fireflies again and
// outlines the five (the visible consequence); the child tries again.
// Nothing names the total before a confirm: not the sky's label, not the
// host's line, not hints 1–4 (engine tests check the words).
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import { useMotionAllowed } from '../../settings/SettingsContext';
import {
  FIREFLY_LEVELS,
  FIREFLY_PIECE,
  FIREFLY_SKILLS,
  askLine,
  clampFireflyLevel,
  findingLine,
  fireflyAnswer,
  fireflyHints,
  fireflyTask,
  foundLine,
  guideGroups,
  retryLine,
  structureGroups,
  type FireflyTask,
} from '../../../engine/math/fireflyGlance';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi, GameDef } from '../types';
import { FireflySky, LightGlyph, SkyHills } from './FireflySky';
import './fireflyGlance.css';

export type FireflyPhase = 'dark' | 'lit' | 'off';

export type FireflyState = {
  v: 1;
  level: number;
  seed: number;
  /** tasks solved in this short piece */
  done: number;
  task: FireflyTask;
  phase: FireflyPhase;
  selected: string | null;
  confirmed: string | null;
  correct: boolean | null;
  /** confirmed answers that did not match, this task */
  wrongs: number;
  /** HintHand level, this task */
  hint: number;
  /** a piece that has not started: the shell's rung (from skill records) may replace it */
  fresh: boolean;
  /** say the first line of the task on the next mount (after 再一小段) */
  greet: boolean;
};

const START_LINE = '準備好了，就按亮起來。';
const OFF_LINE = '想一想，剛剛看到的樣子。';

const randomSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

function taskState(level: number, seed: number, prevN?: number): Omit<FireflyState, 'done' | 'fresh' | 'greet'> {
  return {
    v: 1,
    level,
    seed,
    task: fireflyTask(level, seed, prevN),
    phase: 'dark',
    selected: null,
    confirmed: null,
    correct: null,
    wrongs: 0,
    hint: 0,
  };
}

export function newFireflyPiece(level: number, seed: number, prevN?: number): FireflyState {
  return { ...taskState(clampFireflyLevel(level), seed, prevN), done: 0, fresh: true, greet: false };
}

/** A saved state we can resume, or null (unknown shape → start over). */
export function readFireflyState(raw: Record<string, unknown> | undefined): FireflyState | null {
  if (!raw || raw.v !== 1) return null;
  const t = raw.task as FireflyTask | undefined;
  if (!t || typeof t.n !== 'number' || !['dice', 'five', 'ten'].includes(t.layout) || !Array.isArray(t.options)) return null;
  if (!['dark', 'lit', 'off'].includes(raw.phase as string)) return null;
  return raw as FireflyState;
}

function FireflyGlance({ state, setState, level, record, say, finishPiece }: GameApi) {
  const motion = useMotionAllowed();
  const { say: speak } = useSpeech();
  const askId = useId();
  const rung = clampFireflyLevel(level);
  const [first] = useState(() => newFireflyPiece(rung, randomSeed()));
  let s = readFireflyState(state) ?? first;
  // a new piece that has not started follows the shell's rung for this visit
  if (s.fresh && s.level !== rung) s = { ...newFireflyPiece(rung, s.seed + 1, s.task.n), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;
  // the light fades in only when the child presses (not on a resumed screen)
  const [pressed, setPressed] = useState(false);

  // every action of the child starts the piece: from then on it keeps its own rung
  const commit = (patch: Partial<FireflyState>) => setState({ ...latest.current, fresh: false, ...patch });

  useEffect(() => {
    const cur = latest.current;
    if (cur.greet) {
      say(START_LINE);
      setState({ ...cur, greet: false });
    } else if (cur !== state) setState(cur); // keep the first task, so a reload shows the same one
    // once, on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { task } = s;
  const answer = fireflyAnswer(task);
  const solved = s.correct === true;
  const skills = FIREFLY_SKILLS[s.level];
  const hints = fireflyHints(task);
  const showLights = s.phase === 'lit' || solved;
  const groups = solved ? structureGroups(task) : s.wrongs > 0 || s.hint >= 3 ? guideGroups(task) : [];
  const ask = askLine(task);
  const found = foundLine(task);

  const lightUp = () => {
    setPressed(true);
    commit({ phase: 'lit', fresh: false });
    say(s.phase === 'off' ? `再看一次：${ask}` : ask, 'thinking');
  };
  const lightsOff = () => {
    commit({ phase: 'off' });
    say(OFF_LINE, 'thinking');
  };
  const confirm = () => {
    if (s.selected === null) return;
    if (Number(s.selected) === answer) {
      record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
      commit({ phase: 'lit', confirmed: s.selected, correct: true });
      say(found, 'happy');
    } else {
      // one observation per task: the first non-matching confirm
      if (s.wrongs === 0) record(skills, 'incorrect');
      commit({ phase: 'lit', confirmed: s.selected, correct: false, wrongs: s.wrongs + 1 });
      say(retryLine(task), 'hint');
    }
  };
  const next = () => {
    const done = s.done + 1;
    if (done >= FIREFLY_PIECE) {
      setState({ ...newFireflyPiece(s.level, s.seed + 1, task.n), greet: true });
      finishPiece(findingLine(task));
      return;
    }
    setPressed(false);
    setState({ ...taskState(s.level, s.seed + 1, task.n), done, fresh: false, greet: false });
    say(START_LINE);
  };
  const showHint = (lv: number) => {
    commit({ hint: lv });
    speak(hints[lv - 1], 'content');
  };

  const skyLabel = solved ? `螢火蟲：${found}` : s.phase === 'lit' ? '螢火蟲亮了' : s.phase === 'off' ? '關燈了，螢火蟲看不見' : '夜空，螢火蟲還沒亮';
  const lastOfPiece = s.done + 1 >= FIREFLY_PIECE;

  return (
    <SpeechScope assessment={!solved}>
      <div className="ffg" data-phase={solved ? 'solved' : s.phase} data-asked={s.phase !== 'dark' || solved ? 'true' : 'false'}>
        <div className="ffg__sky">
          <SkyHills />
          <FireflySky task={task} lit={showLights} groups={groups} label={skyLabel} speak={solved ? found : undefined} fadeIn={motion && pressed} />
          {!solved && (
            <div className="ffg__light">
              {s.phase === 'lit' ? (
                <LightButton on={false} label="關燈想一想" onClick={lightsOff} />
              ) : (
                <LightButton on label={s.phase === 'off' ? '再亮一次' : '亮起來'} onClick={lightUp} primary />
              )}
            </div>
          )}
        </div>

        {(s.phase !== 'dark' || solved) && (
          <section className="ffg__card" aria-labelledby={askId}>
            <h2 id={askId} className="ffg__ask">
              <Zh speak>{ask}</Zh>
            </h2>
            <PickAndConfirm
              legend={ask}
              options={task.options.map((k) => ({ value: String(k), label: String(k), numeric: true }))}
              selected={s.selected}
              confirmed={s.confirmed}
              correct={s.correct}
              locked={solved}
              columns={task.options.length}
              onSelect={(v) => commit({ selected: v })}
              onReset={() => commit({ selected: null })}
              onConfirm={confirm}
            />
            {solved ? (
              <div className="ffg__found game-found">
                <p className="ffg__found-line game-found__line">
                  <Zh speak>{found.replace('！', '')}</Zh>
                </p>
                <Button label={lastOfPiece ? '完成這一小段' : '再一群'} iconAfter="arrow-right" variant="primary" size="lg" onClick={next} />
              </div>
            ) : (
              <HintHand hints={hints} level={s.hint} onLevel={showHint} />
            )}
          </section>
        )}
      </div>
    </SpeechScope>
  );
}

/** A big light switch with a picture of what will happen (a lit light / a light that is off). */
function LightButton({ on, label, onClick, primary }: { on: boolean; label: string; onClick: () => void; primary?: boolean }) {
  return (
    <button type="button" className={`btn ${primary ? 'btn--primary' : 'btn--secondary'} btn--xl ffg__switch`} data-speak={label} data-speak-kind="ui" onClick={onClick}>
      <LightGlyph on={on} />
      <Zh>{label}</Zh>
    </button>
  );
}

export const game: GameDef = {
  id: 'firefly-glance',
  Component: FireflyGlance,
  levels: FIREFLY_LEVELS,
  pickLevel: (statusOf) => (statusOf('C3') === 'independent' ? 2 : statusOf('A1') === 'independent' ? 1 : 0),
};
