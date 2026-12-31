// 跳到荷葉 (host 小青蛙) — number-line estimation (BLUEPRINT §6 #5).
//
// A bare line with its two ends labelled. 「荷葉在 7」: the child moves the
// frog with big buttons (decrease left, increase right; tapping the line also
// works but is never needed) and confirms. Then the lily pad appears at the
// true spot and the frog hops there; the hop is the gap, said in steps
// (「差 2 步」) — information, not judgement. Far off → one more try at the
// same number; otherwise the next number. From 0–20 on, some tasks turn
// around: a pad is already there, 「這是幾？」 (three numbers small → large).
//
// The marker's number is never shown or spoken before 確定 (that would turn
// estimating into reading), which is why this is not a Stepper.
// Records (honest): close (≤10% of the line) → independent / supported after
// a hint; far (>25%) → incorrect; in between → nothing (not enough to say).
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { LilyPad as LilyPadArt } from '../../../components/manipulatives/LilyPad';
import { useSpeech } from '../../../components/speech/SpeechProvider';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { closeness, describePosition, gapSteps, lilySkills, lineFor, LILY_LEVELS, pickLilyLevel, placeHints, placeObservation, readHints } from '../../../engine/math/lilyPad';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi, GameDef } from '../types';
import { LilyLine } from './LilyLine';
import {
  canRetry,
  confirmPlace,
  confirmRead,
  current,
  finishedPiece,
  hint as hintAt,
  isLastTask,
  move,
  moveTo,
  nextTask,
  readLilyState,
  resetGuess,
  resetRead,
  retry,
  selectRead,
  startLily,
  type LilyState,
} from './lilyPadState';
import './lilyPad.css';

const gapLabel = (a: number, b: number) => (a === b ? '剛剛好！' : `差 ${gapSteps(a, b)} 步`);

/** What the frog says when a task starts. */
function taskLine(s: LilyState): string {
  const t = current(s);
  return t.kind === 'place' ? `荷葉在 ${t.n}。青蛙要跳到哪裡？` : '荷葉在這裡。這是幾？';
}

function LilyPadGame(api: GameApi) {
  const motion = useMotionAllowed();
  const { stop, say: speak } = useSpeech();
  const [boot] = useState(() => (readLilyState(api.state) ? null : startLily(api.state, api.level, Math.random)));
  const s: LilyState = readLilyState(api.state) ?? boot ?? startLily(undefined, api.level, Math.random);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const focusPrimary = useRef(false);

  const { setState, say } = api;
  // once each (the host's setState / say need not be stable functions)
  const booted = useRef(false);
  const greeted = useRef(false);
  useEffect(() => {
    if (!boot || booted.current) return;
    booted.current = true;
    setState(boot as unknown as Record<string, unknown>);
  }, [boot, setState]);
  useEffect(() => {
    if (!boot || greeted.current) return;
    // after the shell's own greeting effect, so the number is what is heard
    const id = setTimeout(() => {
      greeted.current = true;
      say(taskLine(boot));
    }, 0);
    return () => clearTimeout(id);
  }, [boot, say]);

  useEffect(() => {
    if (focusPrimary.current) primaryRef.current?.focus({ preventScroll: true });
    focusPrimary.current = false;
  });

  const save = (next: LilyState) => api.setState(next as unknown as Record<string, unknown>);
  const t = current(s);
  const { max, jumps } = lineFor(s.level);
  const hinted = s.hint > 0;

  const onConfirmPlace = () => {
    const next = confirmPlace(s);
    const band = closeness(s.guess, t.n, max);
    // a second try comes after seeing the answer: practice, not a new observation
    if (s.attempt === 0) {
      const result = placeObservation(band, hinted);
      if (result) api.record(lilySkills('place', s.level), result);
    }
    save(next);
    focusPrimary.current = true;
    if (s.guess === t.n) api.say(`剛剛好在荷葉上！${describePosition(t.n, max)}`, 'happy');
    else if (band === 'far' && s.attempt === 0) api.say(`荷葉在這裡，${gapLabel(s.guess, t.n)}。再試一次！`);
    else api.say(`荷葉在 ${t.n}，${gapLabel(s.guess, t.n)}。`, band === 'close' ? 'happy' : 'default');
  };

  const onConfirmRead = () => {
    if (s.selected === null) return;
    const next = confirmRead(s);
    const matched = s.selected === t.n;
    api.record(lilySkills('read', s.level), matched ? (hinted || s.missed ? 'supported' : 'independent') : 'incorrect');
    save(next);
    if (matched) {
      focusPrimary.current = true;
      api.say(`對，這是 ${t.n}。${describePosition(t.n, max)}`, 'happy');
    } else {
      const line = `${s.selected} 在這裡，和荷葉${gapLabel(s.selected, t.n)}。再看看！`;
      api.say(line, 'thinking');
    }
  };

  const onNext = () => {
    if (isLastTask(s)) {
      const finding = describePosition(t.n, max);
      save(finishedPiece(s));
      api.finishPiece(finding);
      return;
    }
    const next = nextTask(s);
    save(next);
    focusPrimary.current = current(next).kind === 'place';
    api.say(taskLine(next));
  };

  const onRetry = () => {
    save(retry(s));
    focusPrimary.current = true;
    api.say(`荷葉在 ${t.n}。再找一次！`);
  };

  // stage
  const placing = s.phase === 'place';
  const reading = s.phase === 'read';
  const shown = s.phase === 'placed' || s.phase === 'read-done';
  const marks = s.hint >= 5 ? 'all' : s.hint >= 3 ? 'middle' : 'ends';
  let frogAt = s.guess;
  let pad: number | null = null;
  let hop: { from: number; to: number; label: string } | null = null;
  let labels: number[] = [];
  let pointer: number | null = placing ? s.guess : null;
  if (s.phase === 'placed' && s.placed !== null) {
    pad = t.n;
    frogAt = t.n;
    pointer = s.placed;
    hop = s.placed === t.n ? null : { from: s.placed, to: t.n, label: gapLabel(s.placed, t.n) };
    labels = gapSteps(s.placed, t.n) >= max * 0.12 ? [t.n, s.placed] : [t.n];
  }
  if (t.kind === 'read') {
    pad = t.n;
    frogAt = s.phase === 'read-done' ? t.n : (s.tried ?? 0);
    if (s.phase === 'read-done') labels = [t.n];
    else if (s.tried !== null) {
      pointer = s.tried;
      labels = [s.tried];
      hop = { from: s.tried, to: t.n, label: gapLabel(s.tried, t.n) };
    }
  }
  const mood = shown ? 'happy' : s.hint > 0 ? 'hint' : 'thinking';
  const hints = t.kind === 'place' ? placeHints(t.n, max) : readHints(t.n, max);
  const steps = [...jumps].reverse(); // [1] or [1, 10]: inner buttons first

  return (
    <div className={`lp lp--level-${s.level}`} data-phase={s.phase} data-kind={t.kind} data-target={shown ? t.n : undefined} data-index={s.index}>
      <div className="lp__ask" aria-live="polite">
        {t.kind === 'place' ? (
          <p className="lp__target" data-speak={`荷葉在 ${t.n}`} data-speak-kind="content">
            <LilyPadArt frame={false} unit={6} className="lp__target-pad" />
            <Zh>荷葉在</Zh>
            <span className="lp__target-n num">{t.n}</span>
          </p>
        ) : (
          <p className="lp__target" data-speak="這是幾？" data-speak-kind="content">
            <Zh>這是幾？</Zh>
          </p>
        )}
      </div>

      <LilyLine
        max={max}
        frogAt={frogAt}
        frogMood={mood}
        pad={pad}
        marks={marks}
        hop={hop}
        labels={labels}
        pointer={pointer}
        onTap={placing ? (n) => save(moveTo(s, n)) : undefined}
        motion={motion}
        jumped={shown || (reading && s.tried !== null)}
      />

      {placing && (
        <div className="lp__controls">
          <div className="lp__moves" role="group" aria-label="移動青蛙">
            {[...jumps].map((j) => (
              <Button
                key={`l${j}`}
                className="lp-move"
                label={`往左 ${j} 步`}
                icon="arrow-left"
                iconOnly
                extra={
                  <span className="lp-move__n num" aria-hidden="true">
                    {j}
                  </span>
                }
                disabled={s.guess <= 0}
                onClick={() => save(move(s, -j))}
              />
            ))}
            {steps.map((j) => (
              <Button
                key={`r${j}`}
                className="lp-move"
                label={`往右 ${j} 步`}
                iconAfter="arrow-right"
                iconOnly
                extra={
                  <span className="lp-move__n num" aria-hidden="true">
                    {j}
                  </span>
                }
                disabled={s.guess >= max}
                onClick={() => save(move(s, j))}
              />
            ))}
          </div>
          <div className="lp__confirm">
            <Button label="重新選" icon="reselect" variant="ghost" onClick={() => save(resetGuess(s))} />
            <Button ref={primaryRef} label="確定" icon="check" variant="primary" size="xl" speak={false} onClick={onConfirmPlace} />
          </div>
        </div>
      )}

      {reading && t.kind === 'read' && (
        <PickAndConfirm
          legend="這是幾？"
          options={t.options.map((n) => ({
            value: String(n),
            label: String(n),
            numeric: true,
          }))}
          selected={s.selected === null ? null : String(s.selected)}
          confirmed={s.tried === null ? null : String(s.tried)}
          correct={s.tried === null ? null : false}
          onSelect={(v) => save(selectRead(s, Number(v)))}
          onReset={() => save(resetRead(s))}
          onConfirm={onConfirmRead}
        />
      )}

      {(placing || reading) && (
        <HintHand
          hints={hints}
          level={s.hint}
          onLevel={(lv) => {
            save(hintAt(s, lv));
            // read like every other game's hint (the speech preference decides)
            speak(hints[lv - 1], 'content');
          }}
        />
      )}

      {shown && (
        <div className="lp__next">
          {canRetry(s) ? (
            <Button ref={primaryRef} label="再試一次" icon="replay" variant="primary" size="xl" speak={false} onClick={onRetry} />
          ) : (
            <Button
              ref={primaryRef}
              label="下一步"
              iconAfter="arrow-right"
              variant="primary"
              size="xl"
              speak={false}
              onClick={() => {
                stop();
                onNext();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

export const game: GameDef = {
  id: 'lily-pad',
  Component: LilyPadGame,
  levels: LILY_LEVELS,
  pickLevel: pickLilyLevel,
};
