// 小鎮故事題 — short everyday stories (便利商店、公車站、夜市撈魚……) built
// on the four problem structures: 加入, 拿走, 部分和整體, 比一比, with the
// unknown at the end, the change or the start. Rhythm:
//   ask     the story card (聽故事 reads it), the question, 3 numbers
//           (small → large, left → right): select → 確定, 重新選
//   solved  the equation written out (and its 加減互相還原 twin) + the found
//           line; 下一個, or 完成這一小段 after a piece of 4
// The child meets the story first and the equation only later: hint 3 draws
// the structure as bars (known numbers and a ?), hint 4 writes the equation
// with a ?. No timers and nothing counts right answers.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { SpeakButton } from '../../../components/accessibility/Controls';
import { Equation } from '../../../components/math/Equation';
import { BaseTenNumber, TenFrame } from '../../../components/manipulatives';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { SpeechScope, useSpeech } from '../../../components/speech/SpeechProvider';
import {
  STORY_CONTEXT_BY_ID,
  STORY_KINDS,
  STORY_LEVELS,
  STORY_PIECE,
  answerOf,
  clampStoryLevel,
  equationText,
  findingLine,
  foundLine,
  inverseText,
  lookLine,
  retryLine,
  solvedText,
  storyHints,
  storyLines,
  storyPicture,
  storyQuestion,
  storySkills,
  storyTask,
  storyText,
  type BarPart,
  type StoryTask,
} from '../../../engine/math/storyProblems';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi, GameDef } from '../types';
import './storyProblems.css';

export type StoryState = {
  v: 1;
  level: number;
  seed: number;
  done: number;
  task: StoryTask;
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

function taskState(level: number, seed: number, prev?: StoryTask): Omit<StoryState, 'done' | 'fresh' | 'greet'> {
  return { v: 1, level, seed, task: storyTask(level, seed, prev), selected: null, confirmed: null, correct: null, wrongs: 0, hint: 0 };
}

export function newStoryPiece(level: number, seed: number, prev?: StoryTask): StoryState {
  return { ...taskState(clampStoryLevel(level), seed, prev), done: 0, fresh: true, greet: false };
}

const int = (k: unknown, lo: number, hi: number) => typeof k === 'number' && Number.isInteger(k) && k >= lo && k <= hi;
const pick = (k: unknown) => k === null || typeof k === 'string';

/** A saved state we can resume, or null (unknown shape → start over). */
export function readStoryState(raw: Record<string, unknown> | undefined): StoryState | null {
  if (!raw || raw.v !== 1) return null;
  const t = raw.task as Partial<StoryTask> | undefined;
  if (!t || typeof t !== 'object' || !STORY_KINDS.includes(t.kind as StoryTask['kind']) || !STORY_CONTEXT_BY_ID[t.context as string]) return null;
  if (!int(t.p, 1, 98) || !int(t.q, 1, 98) || t.big !== t.p! + t.q! || t.big! > 99) return null;
  if (t.answer !== answerOf(t.kind!, t.p!, t.q!)) return null;
  const o = t.options;
  if (!Array.isArray(o) || o.length !== 3 || !o.every((k) => int(k, 0, 101)) || o[1] !== o[0] + 1 || o[2] !== o[1] + 1 || !o.includes(t.answer)) return null;
  if (!int(raw.level, 0, STORY_LEVELS.length - 1) || !int(raw.done, 0, STORY_PIECE - 1) || !int(raw.hint, 0, 5) || !int(raw.wrongs, 0, 9999) || typeof raw.seed !== 'number') return null;
  if (!pick(raw.selected) || !pick(raw.confirmed) || !(raw.correct === null || typeof raw.correct === 'boolean')) return null;
  if (typeof raw.fresh !== 'boolean' || typeof raw.greet !== 'boolean') return null;
  return raw as unknown as StoryState;
}

/**
 * A known amount inside a bar, drawn with ONE unit size for the whole
 * picture (so a bigger number always looks bigger): ten-frames while the
 * story stays within 20, tens and ones (base-ten) above that.
 */
function Amount({ k, big }: { k: number; big: number }) {
  if (big > 20) return <BaseTenNumber value={k} unit={6} />;
  const unit = big > 10 ? 9 : 12;
  return k > 10 ? <TenFrame double a={k} unit={unit} /> : <TenFrame a={k} unit={unit} />;
}

function Bar({ parts, big }: { parts: BarPart[]; big: number }) {
  return (
    <div className="stp-bar">
      {parts.map((b, i) => (
        <div
          key={i}
          className={['stp-seg', b.value === null ? 'is-unknown' : '', b.gap ? 'is-gap' : ''].filter(Boolean).join(' ')}
          style={{ flexGrow: b.size }}
        >
          <span className="stp-seg__label">
            <Zh>{b.label}</Zh>
          </span>
          <span className="stp-seg__num num">{b.value ?? '?'}</span>
          {b.value !== null && (
            <span className="stp-seg__pic">
              <Amount k={b.value} big={big} />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** Hint 3 (圖像輔助): the structure as two bars; known numbers and a ?. */
function HintPicture({ task, words }: { task: StoryTask; words: string }) {
  const pic = storyPicture(task);
  return (
    <figure className="stp-picture" data-speak={words} data-speak-kind="content">
      <div className="stp-bars" aria-hidden="true">
        <Bar parts={pic.top} big={task.big} />
        <Bar parts={pic.bottom} big={task.big} />
      </div>
      <figcaption className="sr-only">{words}</figcaption>
    </figure>
  );
}

function StoryProblems({ state, setState, level, record, say, finishPiece }: GameApi) {
  const { say: speak } = useSpeech();
  const storyId = useId();
  const askId = useId();
  const rung = clampStoryLevel(level);
  const [first] = useState(() => newStoryPiece(rung, randomSeed()));
  let s = readStoryState(state) ?? first;
  if (s.fresh && s.level !== rung) s = { ...newStoryPiece(rung, s.seed + 1, s.task), greet: s.greet };
  const latest = useRef(s);
  latest.current = s;

  const commit = (patch: Partial<StoryState>) => setState({ ...latest.current, fresh: false, ...patch });

  useEffect(() => {
    const cur = latest.current;
    if (cur.greet) {
      say(lookLine(cur.task));
      setState({ ...cur, greet: false });
    } else if (cur !== state) setState(cur); // keep the first problem, so a reload shows the same one
    // once, on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { task } = s;
  const solved = s.correct === true;
  const skills = storySkills(task.kind);
  const lines = storyLines(task);
  const question = storyQuestion(task);
  const hints = storyHints(task);
  const found = foundLine(task);
  const inverse = inverseText(task);
  const title = STORY_CONTEXT_BY_ID[task.context].title;

  const confirm = () => {
    if (s.selected === null) return;
    const chosen = Number(s.selected);
    if (chosen === task.answer) {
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
    if (done >= STORY_PIECE) {
      setState({ ...newStoryPiece(s.level, s.seed + 1, task), greet: true });
      finishPiece(findingLine(task));
      return;
    }
    const nextTask = taskState(s.level, s.seed + 1, task);
    setState({ ...nextTask, done, fresh: false, greet: false });
    say(lookLine(nextTask.task));
  };
  const showHint = (lv: number) => {
    commit({ hint: lv });
    speak(hints[lv - 1], 'content');
  };
  const lastOfPiece = s.done + 1 >= STORY_PIECE;

  return (
    <SpeechScope assessment={!solved}>
      <div className="stp" data-kind={task.kind} data-context={task.context} data-solved={solved ? 'true' : 'false'}>
        <section className="stp__story" aria-labelledby={storyId}>
          <div className="stp__story-head">
            <h2 id={storyId} className="stp__title">
              <Zh>{title}</Zh>
            </h2>
            <SpeakButton text={storyText(task)} label="聽故事" />
          </div>
          <div className="stp__lines">
            {lines.map((line, i) => (
              <p key={i} className="stp__line">
                <Zh speak>{line}</Zh>
              </p>
            ))}
          </div>
        </section>

        <section className="stp__card" aria-labelledby={askId}>
          <h2 id={askId} className="stp__ask">
            <Zh speak>{question}</Zh>
          </h2>
          {!solved && s.hint >= 3 && <HintPicture task={task} words={hints[2]} />}
          {!solved && s.hint >= 4 && (
            <p className="stp__model">
              <Equation text={equationText(task)} size="lg" />
            </p>
          )}
          <PickAndConfirm
            legend={question}
            options={task.options.map((k) => ({ value: String(k), label: String(k), numeric: true }))}
            selected={s.selected}
            confirmed={s.confirmed}
            correct={s.correct}
            locked={solved}
            columns={3}
            onSelect={(v) => commit({ selected: v })}
            onReset={() => commit({ selected: null })}
            onConfirm={confirm}
          />
          {solved ? (
            <div className="stp__found game-found">
              <p className="stp__solved">
                <Equation text={solvedText(task)} size="xl" />
              </p>
              {inverse && (
                <p className="stp__inverse">
                  <Zh>{'也可以寫成'}</Zh>
                  <Equation text={inverse} size="lg" />
                </p>
              )}
              <p className="stp__found-line game-found__line">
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
  id: 'story-problems',
  Component: StoryProblems,
  levels: STORY_LEVELS,
  // two-digit stories once both column skills without regrouping are shown;
  // the change / start unknowns once comparing and part-whole are
  pickLevel: (statusOf) =>
    statusOf('F1') === 'independent' && statusOf('F3') === 'independent'
      ? 3
      : statusOf('D4') === 'independent' && statusOf('D5') === 'independent'
        ? 2
        : statusOf('D1') === 'independent' && statusOf('D3') === 'independent'
          ? 1
          : 0,
};
