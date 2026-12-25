// 鞋子接龍 — part–whole with number shoes (BLUEPRINT §6 #2; host 黑熊包包).
// Rhythm of one task (BLUEPRINT §4.4):
//   build    the child presses shoes on the shelf (1–9, small → large); each
//            press puts that shoe at the end of the train; 拿掉最後一雙 undoes
//   compare  比比看 lays the train beside the target: short → the gap is
//            boxed and counted (還差一步), long → what sticks out is boxed
//            (多了兩步), equal → the bear names the train and it joins the
//            found list (找到的接法)
//   again    還有別的接法嗎？ … after about four finds the piece ends
// L2 adds the missing part (五號鞋接幾號鞋，和九號鞋一樣長？ select → 確定)
// and three-shoe trains.
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { NumberShoe } from '../../../components/shoes/NumberShoe';
import { ShoeTrain } from '../../../components/shoes/ShoeTrain';
import { useSpeech } from '../../../components/speech/SpeechProvider';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { numberToChinese } from '../../../engine/math/numbers';
import {
  SHELF,
  addFind,
  afterFind,
  allFound,
  compareTrain,
  decompositions,
  missingPart,
  nextUnfound,
  pairsText,
  resultText,
  shoeName,
  shoeSkills,
  shoeTaskAt,
  trainEquation,
  trainKey,
  trainSentence,
  type ShoeTask,
} from '../../../engine/math/shoeTrains';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi } from '../types';
import { TrainTrack } from './TrainTrack';
import { freshTrains, nextTask, readTrains, type TrainsState } from './state';
import './shoeTrains.css';

type Focus = 'shelf' | 'compare' | 'next' | 'reselect' | null;

function promptFor(task: ShoeTask, s: TrainsState): string {
  if (s.justFound || s.solved) return s.finding;
  if (task.kind === 'missing') return `${shoeName(task.known)}接幾號鞋，和${shoeName(task.target)}一樣長？`;
  if (s.found.length > 0) return '還有別的接法嗎？';
  return `用${pairsText(task.parts)}鞋接起來，和${shoeName(task.target)}一樣長！`;
}

function buildHints(task: Extract<ShoeTask, { kind: 'build' }>, s: TrainsState): string[] {
  const demo = nextUnfound(s.found, task.target, task.parts) ?? decompositions(task.target, task.parts)[0];
  return [
    '看看鞋子的最後面：接起來的鞋子，和上面那雙一樣長嗎？',
    s.train.length === 0 ? '先放一雙鞋，再看看還差多長。' : '還差的那一段，要幾號鞋才剛好補滿？',
    '看下面的小格子：一格是一步。數一數，兩邊各有幾步？',
    `我先放一雙${shoeName(demo[0])}，下一雙你來接。`,
    `${trainSentence(demo, task.target)}按「比比看」看看！`,
  ];
}

function missingHints(task: Extract<ShoeTask, { kind: 'missing' }>): string[] {
  const a = missingPart(task.target, task.known) ?? 1;
  const zh = numberToChinese;
  const counting = Array.from({ length: a }, (_, i) => zh(task.known + i + 1)).join('、');
  return [
    `看看缺口：${shoeName(task.known)}後面，還差一段。`,
    '要幾號鞋，才剛好補滿那一段？',
    '看下面的小格子：一格是一步。缺口有幾格？',
    `從${zh(task.known)}接著數：${counting}。`,
    `${trainSentence([task.known, a], task.target)}按「確定」看看！`,
  ];
}

/** A shelf shoe as a picture: its numeral over the shoe itself (length = size). */
function ShoeTile({ n }: { n: number }) {
  return (
    <span className="st-tile" aria-hidden="true">
      <span className="st-tile__num num">{n}</span>
      <NumberShoe n={n} stepPx={13} className="st-tile__shoe" />
    </span>
  );
}

export function ShoeTrainsGame(api: GameApi) {
  const { state, setState, level, record, say, finishPiece } = api;
  const s = useMemo(() => readTrains(state, level), [state, level]);
  const task = shoeTaskAt(s.level, s.index);
  const motion = useMotionAllowed();
  const { say: speak } = useSpeech();

  const save = (next: TrainsState) => setState(next as unknown as Record<string, unknown>);
  const patch = (p: Partial<TrainsState>) => save({ ...s, ...p });

  // Keyboard focus follows the task when a control disappears or disables.
  const focus = useRef<Focus>(null);
  const shelfRef = useRef<HTMLButtonElement>(null);
  const compareRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = focus.current;
    focus.current = null;
    const el: HTMLElement | null | undefined =
      f === 'shelf'
        ? shelfRef.current
        : f === 'compare'
          ? compareRef.current
          : f === 'next'
            ? nextRef.current
            : f === 'reselect'
              ? stageRef.current?.querySelector<HTMLButtonElement>('button[data-speak="重新選"]')
              : null;
    el?.focus({ preventScroll: true });
  });

  // Say the task when the game opens on a saved screen or a new piece. The
  // very first visit to a build task keeps the shell's invitation instead.
  // (A microtask, so the line comes after the shell's own greeting.)
  // Said once per mount; later lines are said by the actions themselves.
  const prompted = useRef(state === undefined && task.kind === 'build' && !s.justFound);
  useEffect(() => {
    if (prompted.current) return;
    let live = true;
    queueMicrotask(() => {
      if (!live || prompted.current) return;
      prompted.current = true;
      say(promptFor(task, s), s.justFound || s.solved ? 'happy' : 'default');
    });
    return () => {
      live = false;
    };
  });

  const skills = shoeSkills(task);

  /** finish the piece, with the next piece ready in state (再一小段 remounts on it) */
  const endPiece = () => {
    save(freshTrains(s.level, s.index + 1, level));
    finishPiece(s.finding);
  };
  const goNextTask = () => {
    const next = nextTask(s);
    save(next);
    say(promptFor(shoeTaskAt(next.level, next.index), next));
    focus.current = 'shelf';
  };

  /* ---------------------------------------------------------- build */
  if (task.kind === 'build') {
    const locked = s.justFound;
    const full = s.train.length >= task.parts;
    const result = s.compared ? compareTrain(s.train, task.target) : null;
    const exhausted = allFound(s.found, task.target, task.parts) || s.found.length >= task.maxFinds;
    const decision = s.justFound ? afterFind(s.units, exhausted) : null;
    const span = Math.max(task.target <= 5 ? 7 : 11, task.target + 2);

    const addShoe = (n: number) => {
      if (locked || full) return;
      const train = [...s.train, n];
      if (train.length >= task.parts) focus.current = 'compare';
      patch({ train, compared: false });
    };
    const removeLast = () => {
      if (locked || s.train.length === 0) return;
      const train = s.train.slice(0, -1);
      if (train.length === 0) focus.current = 'shelf';
      patch({ train, compared: false });
    };
    const compare = () => {
      if (locked || s.train.length === 0) return;
      const r = addFind(s.found, s.train, task.target, task.parts);
      if (r.status === 'new') {
        record(skills, s.hinted ? 'supported' : 'independent');
        const sentence = trainSentence(s.train, task.target);
        const all = allFound(r.found, task.target, task.parts);
        const extra = r.turnedFrom ? '轉過來也一樣長！' : all ? '全部的接法都找到了！' : '';
        say(sentence + extra, 'happy');
        focus.current = 'next';
        save({
          ...s,
          found: r.found,
          turned: r.turnedFrom ? [...s.turned, trainKey(s.train)] : s.turned,
          compared: true,
          justFound: true,
          units: s.units + 1,
          hint: 0,
          hinted: false,
          missed: false,
          finding: sentence,
        });
        return;
      }
      if (r.status === 'again') say('這個接法找到過了！還有別的接法嗎？', 'thinking');
      else if (r.status === 'other-count')
        say(
          s.train.length === 1
            ? `一雙${shoeName(s.train[0])}，本來就和${shoeName(task.target)}一樣長！用${pairsText(task.parts)}鞋接接看？`
            : `${pairsText(s.train.length)}鞋也可以！這次用${pairsText(task.parts)}鞋接接看？`,
          'happy',
        );
      else {
        const more = r.result.kind === 'short' && s.train.length < task.parts ? '再接一雙鞋吧！' : '';
        say(`${resultText(r.result)}。${more}`, 'thinking');
      }
      // a confirmed train of the asked size that does not match: record once
      const miss = r.status === 'not-equal' && s.train.length === task.parts && !s.missed;
      if (miss) record(skills, 'incorrect');
      patch({ compared: true, missed: s.missed || miss });
    };
    const findAnother = () => {
      say('還有別的接法嗎？');
      focus.current = 'shelf';
      patch({ train: [], compared: false, justFound: false });
    };
    const changeShoe = () => (s.units >= 2 ? endPiece() : goNextTask());
    const onHint = (next: number) => {
      const hints = buildHints(task, s);
      speak(hints[next - 1], 'content');
      const demo = nextUnfound(s.found, task.target, task.parts) ?? decompositions(task.target, task.parts)[0];
      const p: Partial<TrainsState> = { hint: next, hinted: true };
      if (next === 4) Object.assign(p, { train: demo.slice(0, 1), compared: false });
      if (next === 5) Object.assign(p, { train: [...demo], compared: false });
      if (next >= 4) focus.current = 'compare';
      patch(p);
    };

    return (
      <div className="st" ref={stageRef} data-level={s.level} data-task="build" data-target={task.target}>
        <TrainTrack target={task.target} train={s.train} result={result} ruler={s.hint >= 3 && !locked} span={span} animate={motion && !locked} />

        {locked ? (
          <div className="st-actions">
            {decision === 'more' ? (
              <>
                <Button label="換一雙鞋" icon="swap" size="lg" onClick={changeShoe} />
                <Button ref={nextRef} label="再找一個" iconAfter="arrow-right" variant="primary" size="lg" onClick={findAnother} />
              </>
            ) : (
              <>
                <span />
                <Button ref={nextRef} label="下一步" iconAfter="arrow-right" variant="primary" size="lg" onClick={decision === 'finish' ? endPiece : goNextTask} />
              </>
            )}
          </div>
        ) : (
          <>
            <Shelf onAdd={addShoe} disabled={full} firstRef={shelfRef} />
            <div className="st-actions">
              <Button label="拿掉最後一雙" icon="undo" size="lg" className="st-undo st-undo--wide" onClick={removeLast} disabled={s.train.length === 0} />
              <Button label="拿掉最後一雙" icon="undo" iconOnly size="lg" className="st-undo st-undo--narrow" onClick={removeLast} disabled={s.train.length === 0} />
              <Button ref={compareRef} label="比比看" icon="check" variant="primary" size="lg" onClick={compare} disabled={s.train.length === 0} />
            </div>
          </>
        )}

        <div className="st-foot">
          {locked ? <span /> : <HintHand hints={buildHints(task, s)} level={s.hint} onLevel={onHint} />}
          <FoundList found={s.found} target={task.target} turned={s.turned} />
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------- missing part */
  const answer = missingPart(task.target, task.known) ?? 1;
  const placed = s.confirmed !== null && s.pick === s.confirmed ? s.confirmed : null;
  const train = placed === null ? [task.known] : [task.known, placed];
  const result = placed === null ? null : compareTrain(train, task.target);

  const select = (v: string) => {
    if (s.solved) return;
    patch({ pick: Number(v) });
  };
  const reselect = () => {
    if (s.solved) return;
    focus.current = 'reselect';
    patch({ pick: null });
  };
  const confirm = () => {
    if (s.solved || s.pick === null) return;
    const r = compareTrain([task.known, s.pick], task.target);
    if (r.kind === 'equal') {
      record(skills, s.hinted ? 'supported' : 'independent');
      const sentence = trainSentence([task.known, s.pick], task.target);
      say(sentence, 'happy');
      focus.current = 'next';
      save({ ...s, confirmed: s.pick, solved: true, units: s.units + 1, hint: 0, hinted: false, missed: false, finding: sentence });
      return;
    }
    if (!s.missed) record(skills, 'incorrect');
    say(`${resultText(r)}。`, 'thinking');
    focus.current = 'reselect';
    patch({ confirmed: s.pick, missed: true });
  };
  const onHint = (next: number) => {
    speak(missingHints(task)[next - 1], 'content');
    const p: Partial<TrainsState> = { hint: next, hinted: true };
    if (next === 5) p.pick = answer;
    patch(p);
  };
  const decision = s.solved ? afterFind(s.units, true) : null;

  return (
    <div className="st" ref={stageRef} data-level={s.level} data-task="missing" data-target={task.target}>
      <TrainTrack target={task.target} train={train} result={result} slot ruler={s.hint >= 3 && !s.solved} countOn={s.hint >= 4 && !s.solved && placed === null} span={11} />
      <div className="st-pick">
        <PickAndConfirm
          legend={`${shoeName(task.known)}接幾號鞋？`}
          options={SHELF.map((n) => ({ value: String(n), label: String(n), numeric: true, speak: shoeName(n), visual: <NumberShoe n={n} stepPx={8} className="st-pick__shoe" /> }))}
          selected={s.pick === null ? null : String(s.pick)}
          confirmed={s.confirmed === null ? null : String(s.confirmed)}
          correct={s.confirmed === null ? null : s.confirmed === answer}
          onSelect={select}
          onConfirm={confirm}
          onReset={reselect}
          locked={s.solved}
        />
      </div>
      {s.solved && (
        <div className="st-actions">
          <span />
          <Button ref={nextRef} label="下一步" iconAfter="arrow-right" variant="primary" size="lg" onClick={decision === 'finish' ? endPiece : goNextTask} />
        </div>
      )}
      <div className="st-foot">
        {!s.solved && <HintHand hints={missingHints(task)} level={s.hint} onLevel={onHint} />}
      </div>
    </div>
  );
}

/** 鞋架: shoes 1–9, small → large, left → right; each press adds that shoe. */
function Shelf({ onAdd, disabled, firstRef }: { onAdd: (n: number) => void; disabled: boolean; firstRef: RefObject<HTMLButtonElement | null> }) {
  return (
    <section className="st-shelf" aria-labelledby="st-shelf-title">
      <h2 id="st-shelf-title" className="st-shelf__title">
        <Zh>鞋架</Zh>
      </h2>
      <div className="st-shelf__grid">
        {SHELF.map((n) => (
          <Button key={n} ref={n === 1 ? firstRef : undefined} label={shoeName(n)} iconOnly className="st-shelf__btn" extra={<ShoeTile n={n} />} onClick={() => onAdd(n)} disabled={disabled} />
        ))}
      </div>
    </section>
  );
}

/** 找到的接法: the trains found for this target, small; 3＋2 under each. */
function FoundList({ found, target, turned }: { found: number[][]; target: number; turned: string[] }) {
  return (
    <section className="st-found" aria-labelledby="st-found-title">
      <h2 id="st-found-title" className="st-found__title">
        <Zh>找到的接法</Zh>
      </h2>
      {found.length === 0 ? (
        <p className="st-found__empty">
          <Zh>還沒有</Zh>
        </p>
      ) : (
        <ol className="st-found__list">
          {found.map((f) => {
            const key = trainKey(f);
            const isTurned = turned.includes(key);
            return (
              <li key={key} className="st-found__item" data-speak={trainSentence(f, target)} data-speak-kind="content">
                <ShoeTrain sizes={f} stepPx={11} className="st-found__train" />
                <span className="st-found__eq num">{trainEquation(f, target)}</span>
                {isTurned && (
                  <span className="st-found__turned">
                    <Zh>轉過來</Zh>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
