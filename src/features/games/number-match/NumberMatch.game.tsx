// 同一個數 — one number, three looks (numeral, ten-frame, number line). The
// frog on 數鞋步道 shows one look; the child picks the card that is the same
// number in another look: select → 確定, 重新選. Rhythm of one task:
//   ask     the shown look + 3–4 cards (small → large, left → right)
//   solved  all three looks of the number side by side; 「都是同一個數！」; 下一個
// A confirmed card that does not match is described (上面一排 5 個，下面 3 個)
// and the child looks again. No timers. Nothing names the hidden answer
// before a confirm (engine tests check the words).
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  NUMBER_MATCH_LEVELS,
  NUMBER_MATCH_PIECE,
  NUMBER_MATCH_SKILLS,
  askLine,
  clampMatchLevel,
  findingLine,
  foundLine,
  frameWords,
  lineWords,
  lookLine,
  matchHints,
  matchTask,
  optionWords,
  retryLine,
  type Look,
  type MatchTask,
} from '../../../engine/math/numberMatch';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi, GameDef } from '../types';
import { MiniFrame, MiniLine } from './Looks';
import './numberMatch.css';

export type MatchState = {
  v: 1;
  level: number;
  seed: number;
  done: number;
  task: MatchTask;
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

function taskState(level: number, seed: number, prevN?: number): Omit<MatchState, 'done' | 'fresh' | 'greet'> {
  return { v: 1, level, seed, task: matchTask(level, seed, prevN), selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0 };
}

export function newMatchPiece(level: number, seed: number, prevN?: number): MatchState {
  return { ...taskState(clampMatchLevel(level), seed, prevN), done: 0, fresh: true, greet: false };
}

const LOOKS: Look[] = ['numeral', 'frame', 'line'];

/** A saved state we can resume, or null (unknown shape → start over). */
export function readMatchState(raw: Record<string, unknown> | undefined): MatchState | null {
  if (!raw || raw.v !== 1) return null;
  const t = raw.task as MatchTask | undefined;
  if (!t || typeof t.n !== 'number' || t.n < 1 || t.n > 10 || !LOOKS.includes(t.from) || !LOOKS.includes(t.to)) return null;
  if (!Array.isArray(t.options) || !t.options.every((k) => typeof k === 'number' && k >= 1 && k <= 10)) return null;
  return raw as MatchState;
}

/** One look of number k, as a picture (or the numeral). */
function LookPicture({ look, k, size, fiveMark }: { look: Look; k: number; size: 'md' | 'lg'; fiveMark?: boolean }) {
  if (look === 'frame') return <MiniFrame k={k} size={size} fiveMark={fiveMark} />;
  if (look === 'line') return <MiniLine k={k} size={size} fiveMark={fiveMark} />;
  return (
    <span className={`nm-numeral nm-numeral--${size} num`} aria-hidden="true">
      {k}
    </span>
  );
}

/** Words for the shown look (screen readers, click-to-speak); never the hidden total. */
function shownWords(task: MatchTask): string {
  if (task.from === 'numeral') return `數字 ${task.n}`;
  if (task.from === 'frame') return `十格板：${frameWords(task.n)}`;
  return `數線：${lineWords(task.n)}`;
}

function NumberMatch({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const askId = useId();
  const rung = clampMatchLevel(level);
  const [first] = useState(() => newMatchPiece(rung, randomSeed()));
  let s = readMatchState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newMatchPiece(rung, s.seed + 1, s.task.n), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;

  const commit = (patch: Partial<MatchState>) => setState({ ...latest.current, fresh: false, ...patch });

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
  const skills = NUMBER_MATCH_SKILLS[s.level];
  const hints = matchHints(task);
  const ask = askLine(task);
  const found = foundLine(task);
  // hint 3 (圖像輔助): outline the full five / thicken the 5 on every picture
  const fiveMark = !solved && s.hint >= 3;

  const confirm = () => {
    if (s.selected === null) return;
    const chosen = Number(s.selected);
    if (chosen === task.n) {
      record(skills, s.wrongs > 0 || s.hint > 0 ? 'supported' : 'independent');
      commit({ confirmed: s.selected, correct: true });
      say(found, 'happy');
    } else {
      if (s.wrongs === 0) record(skills, 'incorrect');
      commit({ confirmed: s.selected, correct: false, wrongs: s.wrongs + 1 });
      say(retryLine(task, chosen), 'hint');
    }
  };
  const next = () => {
    const done = s.done + 1;
    if (done >= NUMBER_MATCH_PIECE) {
      setState({ ...newMatchPiece(s.level, s.seed + 1, task.n), greet: true });
      finishPiece(findingLine(task));
      return;
    }
    const nextTask = taskState(s.level, s.seed + 1, task.n);
    setState({ ...nextTask, done, fresh: false, greet: false });
    say(lookLine(nextTask.task));
  };
  const showHint = (lv: number) => {
    commit({ hint: lv });
    speak(hints[lv - 1], 'content');
  };

  const pictureOptions = task.to !== 'numeral';
  const lastOfPiece = s.done + 1 >= NUMBER_MATCH_PIECE;

  return (
    <SpeechScope assessment={!solved}>
      <div className="nm" data-to={task.to} data-solved={solved ? 'true' : 'false'}>
        <figure className="nm__shown" data-speak={shownWords(task)} data-speak-kind="content">
          <LookPicture look={task.from} k={task.n} size="lg" fiveMark={fiveMark && task.from !== 'numeral'} />
          <figcaption className="sr-only">{shownWords(task)}</figcaption>
        </figure>

        <section className="nm__card" aria-labelledby={askId}>
          <h2 id={askId} className="nm__ask">
            <Zh speak>{ask}</Zh>
          </h2>
          <PickAndConfirm
            legend={ask}
            options={task.options.map((k, i) =>
              pictureOptions
                ? {
                    value: String(k),
                    label: optionWords(task.to, k),
                    // Tapping says only which picture it is (第 1 個十格板) until the answer is found:
                    // the words of a small frame are its count, so they would answer by ear (CLAUDE.md §4).
                    // The words stay the screen-reader name (owner decision, ACCESSIBILITY.md).
                    speak: solved ? optionWords(task.to, k) : `第 ${i + 1} ${task.to === 'line' ? '條數線' : '個十格板'}`,
                    // the picture is the option; its words are for screen readers
                    display: ' ',
                    visual: (
                      <>
                        <LookPicture look={task.to} k={k} size="md" fiveMark={fiveMark} />
                        <span className="sr-only">{optionWords(task.to, k)}</span>
                      </>
                    ),
                  }
                : { value: String(k), label: String(k), numeric: true },
            )}
            selected={s.selected}
            confirmed={s.confirmed}
            correct={s.correct}
            locked={solved}
            columns={task.to === 'line' ? 1 : task.options.length}
            onSelect={(v) => commit({ selected: v })}
            onReset={() => commit({ selected: null })}
            onConfirm={confirm}
          />
          {solved ? (
            <div className="nm__found game-found">
              <ul className="nm__three list-plain" aria-label={found}>
                {LOOKS.map((look) => (
                  <li key={look} className="nm__three-item">
                    <LookPicture look={look} k={task.n} size="md" />
                  </li>
                ))}
              </ul>
              <p className="nm__found-line game-found__line">
                <Zh speak>{found}</Zh>
              </p>
              <Button label={lastOfPiece ? '完成這一小段' : '下一個'} iconAfter="arrow-right" variant="primary" size="lg" onClick={next} />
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
  id: 'number-match',
  Component: NumberMatch,
  levels: NUMBER_MATCH_LEVELS,
  pickLevel: (statusOf) => (statusOf('B5') === 'independent' ? 2 : statusOf('A6') === 'independent' ? 1 : 0),
};
