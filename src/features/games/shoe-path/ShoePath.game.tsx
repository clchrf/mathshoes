// 走步道 (host 小青蛙) — the linear number board game (BLUEPRINT §6 #1).
//
// The research effect comes from three things, and the game keeps all three:
// a LINEAR board (small left, big right), saying each number on landing, and
// counting on from where you are (Siegler & Ramani 2008, 2009). So:
// - 擲骰子: the die shows its face at once (a ≤300 ms settle only when motion
//   is allowed). The frog says 「從 4 開始，往上數！」.
// - 走一步: ONE stone per press; each landing number is spoken and its stone
//   lights up. A row of yellow dots under the die fills with the numbers
//   said, so "three dots on the die" becomes "5, 6, 7".
// - From the second turn on (and always from 1–20 up) the frog asks
//   「會走到幾？」 before walking: three numbers small → large, select →
//   確定 (重新選). The walk itself is the answer — no buzzer, no 錯了.
// - Only confirmed predictions are recorded (B5 + B4); pressing 走一步 is not.
// - One big green button in one place: 擲骰子 → 走一步 → 擲骰子 …, so the
//   same key keeps working and focus never jumps around.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Dice } from '../../../components/manipulatives/Dice';
import { useSpeech } from '../../../components/speech/SpeechProvider';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { boardFor, countOnLine, pathFinding, pickShoePathLevel, predictionHints, PREDICTION_SKILLS, SHOE_PATH_LEVELS } from '../../../engine/math/shoePath';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { HintHand, PickAndConfirm } from '../kit';
import type { GameApi, GameDef } from '../types';
import { PathBoard } from './PathBoard';
import {
  confirm,
  finishedPiece,
  hint as hintAt,
  landing,
  predictionMatches,
  readState,
  reselect,
  roll as rollOnce,
  select,
  startState,
  step as stepOnce,
  trail,
  walkAll,
  type ShoePathState,
} from './shoePathState';
import './shoePath.css';

/** Width of the stage, for the 1–20 path on narrow screens. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** The frog's sentence when a move ends on `land`. */
function resultLine(s: ShoePathState): string {
  const land = s.pos;
  const board = boardFor(s.level);
  if (land >= board.to) return `${land}！到終點了！`;
  if (s.guess !== null && s.guess === land) return `${land}！你從 ${s.from} 往上數，剛剛好！`;
  return `${land}！從 ${s.from} 走 ${land - s.from} 步，走到 ${land}。`;
}

function ShoePathGame(api: GameApi) {
  const motion = useMotionAllowed();
  const { say: speak } = useSpeech();
  const [boot] = useState(() => (readState(api.state) ? null : startState(api.state, api.level)));
  const s: ShoePathState = readState(api.state) ?? boot ?? startState(undefined, api.level);
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const primaryRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef<'primary' | 'panel' | null>(null);

  // a new piece is saved at once, so a reload resumes the same board
  // (once: the host's setState need not be a stable function)
  const { setState } = api;
  const booted = useRef(false);
  useEffect(() => {
    if (!boot || booted.current) return;
    booted.current = true;
    setState(boot as unknown as Record<string, unknown>);
  }, [boot, setState]);

  useEffect(() => {
    const want = focusNext.current;
    focusNext.current = null;
    if (want === 'primary') primaryRef.current?.focus({ preventScroll: true });
    if (want === 'panel') panelRef.current?.querySelector<HTMLInputElement>('input[type="radio"]')?.focus({ preventScroll: true });
  });

  const save = (next: ShoePathState) => api.setState(next as unknown as Record<string, unknown>);
  const board = boardFor(s.level);
  const land = s.roll !== null ? landing(s) : null;
  // 1–20 on a narrow screen: two rows of ten instead of tiny stones
  const layout = board.layout === 'hundred' || (board.to > 10 && width > 0 && width / (board.to - board.from + 1) < 30) ? 'hundred' : 'row';
  const stepPx = layout === 'row' ? (board.to <= 10 ? 64 : 48) : board.to <= 20 ? 52 : 46;

  const onRoll = () => {
    const next = rollOnce(s, Math.random);
    save(next);
    const r = next.roll ?? 0;
    if (next.phase === 'predict') {
      api.say(`骰子是 ${r}。會走到幾？`, 'thinking');
      focusNext.current = 'panel';
    } else {
      const end = next.from + r > board.to ? `走到 ${board.to} 就到終點。` : '';
      api.say(`骰子是 ${r}。${countOnLine(next.from)}${end}`);
      focusNext.current = 'primary';
    }
  };

  const afterMove = (next: ShoePathState) => {
    save(next);
    const happy = next.phase === 'arrived' || predictionMatches(next);
    api.say(resultLine(next), happy ? 'happy' : 'default');
    focusNext.current = 'primary';
  };

  const onStep = () => {
    const next = stepOnce(s);
    if (next.phase === 'walk') {
      save(next);
      speak(String(next.pos), 'content');
    } else afterMove(next);
  };

  const onWalkAll = () => afterMove(walkAll(s));

  const onConfirm = () => {
    if (s.selected === null) return;
    const matched = predictionMatches(s, s.selected);
    api.record(PREDICTION_SKILLS, matched ? (s.hint > 0 ? 'supported' : 'independent') : 'incorrect');
    const next = confirm(s);
    focusNext.current = 'primary';
    if (next.phase !== 'walk') return afterMove(next);
    save(next);
    // (click-to-speak reads the 確定 label first, in the capture phase, so the frog's line replaces it)
    api.say(countOnLine(next.from));
  };

  const onHint = (level: number) => {
    const next = hintAt(s, level);
    save(next);
    if (next.pos !== s.pos) speak(String(next.pos), 'content');
  };

  const onFinish = () => {
    const finding = pathFinding(s.pieceStart, s.pos);
    save(finishedPiece(s));
    api.finishPiece(finding);
  };

  // what the stage shows
  const walking = s.phase === 'walk';
  const predicting = s.phase === 'predict';
  const movedThisTurn = s.roll !== null && s.pos > s.from;
  const dots: number[] = [];
  if (predicting && s.hint >= 3 && land !== null) for (let v = s.pos + 1; v <= land; v++) dots.push(v);
  const ring = s.guess ?? (predicting ? s.selected : null);
  const mood = s.phase === 'arrived' || (s.phase === 'roll' && movedThisTurn && predictionMatches(s)) ? 'happy' : predicting ? (s.hint > 0 ? 'hint' : 'thinking') : 'default';
  const steps = land !== null ? land - s.from : 0;
  const hints = predicting && s.roll !== null ? predictionHints(s.from, s.roll) : [];

  const primaryLabel = s.phase === 'roll' ? '擲骰子' : s.phase === 'walk' ? '走一步' : s.phase === 'arrived' ? '下一步' : null;
  const onPrimary = () => {
    if (s.phase === 'roll') onRoll();
    else if (s.phase === 'walk') onStep();
    else if (s.phase === 'arrived') onFinish();
  };

  return (
    <div ref={wrapRef} className="sp-wrap">
      <div className={`sp sp--${layout} sp--level-${s.level}`} data-phase={s.phase} data-level={s.level} data-roll={s.roll ?? ''} data-pos={s.pos}>
        <div className="sp__board">
          <PathBoard
            from={board.from}
            to={board.to}
            layout={layout}
            stepPx={stepPx}
            pos={s.pos}
            visited={trail(s)}
            hopFrom={s.roll !== null && s.phase !== 'predict' ? s.from : s.hint >= 4 ? s.from : null}
            dots={dots}
            countDots={s.hint >= 5}
            ring={ring}
            ringStrong={s.guess !== null}
            mood={mood}
            jump={s.phase === 'arrived'}
            motion={motion}
          />
          <p className="sr-only" aria-live="polite">
            <Zh>{`青蛙在 ${s.pos}。`}</Zh>
          </p>
        </div>

        <div className="sp__play">
          <div className="sp__turn">
            <div className="sp__die">
              {s.roll !== null ? (
                <span key={s.rolls} className={motion ? 'sp-die sp-die--settle' : 'sp-die'}>
                  <Dice value={s.roll} size={64} title={`骰子：${s.roll}`} speak={`骰子是 ${s.roll}`} />
                </span>
              ) : (
                <span className="sp-die sp-die--empty" aria-hidden="true" />
              )}
            </div>
            {s.roll !== null && (
              <div
                className="sp-track"
                aria-hidden="true"
                data-speak={walking || predicting ? `從 ${s.from} 開始，走 ${steps} 步` : `從 ${s.from} 走到 ${s.pos}`}
                data-speak-kind="content"
              >
                <span className="sp-track__from num">{s.from}</span>
                {Array.from({ length: steps }, (_, i) => {
                  const v = s.from + i + 1;
                  const done = v <= s.pos;
                  return (
                    <span key={v} className={done ? 'sp-track__dot is-done num' : 'sp-track__dot'} data-done={done || undefined}>
                      {done ? v : ''}
                    </span>
                  );
                })}
              </div>
            )}
            {primaryLabel && (
              <div className="sp__actions">
                {walking && s.level >= 2 && predictionMatches(s) && <Button label="一次走完" size="lg" speak={false} onClick={onWalkAll} />}
                <Button
                  ref={primaryRef}
                  label={primaryLabel}
                  variant="primary"
                  size="xl"
                  speak={false}
                  iconAfter={s.phase === 'roll' ? undefined : 'arrow-right'}
                  extra={s.phase === 'roll' ? <Dice value={5} size={30} className="sp-roll-icon" /> : undefined}
                  onClick={onPrimary}
                />
              </div>
            )}
          </div>

          {predicting && s.options && (
            <div className="sp__ask" ref={panelRef}>
              <PickAndConfirm
                legend="會走到幾？"
                options={s.options.map((n) => ({
                  value: String(n),
                  label: String(n),
                  numeric: true,
                }))}
                selected={s.selected === null ? null : String(s.selected)}
                confirmed={null}
                correct={null}
                onSelect={(v) => save(select(s, Number(v)))}
                onReset={() => save(reselect(s))}
                onConfirm={onConfirm}
              />
              <HintHand hints={hints} level={s.hint} onLevel={onHint} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export const game: GameDef = {
  id: 'shoe-path',
  Component: ShoePathGame,
  levels: SHOE_PATH_LEVELS,
  pickLevel: pickShoePathLevel,
};
