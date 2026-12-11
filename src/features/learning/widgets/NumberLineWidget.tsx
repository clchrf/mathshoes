import { NumberLine } from '../../../components/math/NumberLine';
import { Equation } from '../../../components/math/Equation';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { clamp } from '../../../engine/math/numbers';
import { hopPath, jumpFrog, jumpsExpression, type LineJump } from '../../../engine/math/numberSense';
import type { WidgetProps } from './types';
import './numberSense.css';

export const widgetType = 'numberline';

export interface NumberLineWidgetProps {
  min?: number;
  /** 10 or 20 (default 10) */
  max?: number;
  /** where the frog starts (default min) */
  start?: number;
  /** a lily pad to reach (flag on the line) */
  target?: number | null;
  /** jump buttons (default true) */
  controls?: boolean;
  /** also offer 跳兩格 buttons */
  twoSteps?: boolean;
  /** write the jumps as an expression (default true) */
  showExpression?: boolean;
  /** say where the frog is in words (default true; turn off for "where is the frog?" questions) */
  showPosition?: boolean;
  /** hide the numbers on the line except the two ends */
  hideLabels?: boolean;
}

export interface NumberLineState {
  position: number;
  start: number;
  jumps: LineJump[];
  jumpCount: number;
  /** the frog has jumped at least once */
  moved: boolean;
  /** the frog is on the target */
  reached: boolean;
  /** the expression shown, e.g. "3＋4＝7" */
  expression: string;
  demoUsed: boolean;
  [k: string]: unknown;
}

/**
 * 數字小青蛙: a frog on a 0–10 / 0–20 number line (small numbers LEFT, large
 * RIGHT). Big buttons jump back (left) or forward (right); every jump is
 * drawn as an arc and written as an expression (3＋4＝7, 9−2＝7).
 */
export default function NumberLineWidget({ props, state, setState, hintLevel }: WidgetProps<NumberLineWidgetProps>) {
  const { assessment } = useSpeechScope();
  const motion = useMotionAllowed();
  const min = props.min ?? 0;
  const max = Math.max(min + 1, props.max ?? 10);
  const start = clamp(props.start ?? min, min, max);
  const target = props.target ?? null;
  const controls = props.controls ?? true;
  const showExpression = props.showExpression ?? true;
  const showPosition = (props.showPosition ?? true) && !assessment;
  const base: NumberLineState = {
    position: start,
    start,
    jumps: [],
    jumpCount: 0,
    moved: false,
    reached: target === start,
    expression: String(start),
    demoUsed: false,
  };
  const s: NumberLineState = { ...base, ...(state as Partial<NumberLineState>) };

  const commit = (patch: Partial<NumberLineState>) => {
    const next = { ...s, ...patch };
    next.jumpCount = next.jumps.length;
    next.moved = next.jumps.length > 0;
    next.reached = target !== null && next.position === target;
    next.expression = jumpsExpression(next.start, next.jumps);
    setState(next);
  };

  const jump = (steps: number, extra: Partial<NumberLineState> = {}) => {
    const to = jumpFrog(s.position, steps, min, max);
    if (to === null) return;
    commit({ position: to, jumps: [...s.jumps, { from: s.position, to }], ...extra });
  };

  const can = (steps: number) => jumpFrog(s.position, steps, min, max) !== null;
  const towardTarget = target !== null && target !== s.position ? Math.sign(target - s.position) : 0;
  const path = target !== null ? hopPath(s.position, target) : [];

  return (
    <div className="widget widget-numberline">
      <div className={`nl-board ${motion ? '' : 'no-motion'}`}>
        <NumberLine
          min={min}
          max={max}
          frogAt={s.position}
          target={target}
          jumps={s.jumps}
          allLabels={max - min <= 10 || !!props.hideLabels}
          hideLabelsExcept={props.hideLabels ? [min, max] : undefined}
          showJumpSizes={showExpression}
          label={showPosition ? `數線，從${min}到${max}，小青蛙在${s.position}` : `數線，從${min}到${max}`}
        />
      </div>

      {hintLevel >= 3 && path.length > 0 && (
        <ol className="hop-strip" aria-label="小青蛙要經過的格子">
          {path.map((v, i) => (
            <li key={v} className={`hop-strip__cell num ${i === path.length - 1 ? 'is-target' : ''}`} data-speak={String(v)} data-speak-kind="content">
              <span className="hop-strip__arc" aria-hidden="true" />
              {v}
            </li>
          ))}
        </ol>
      )}

      {showPosition && (
        <p className="widget__status" aria-live="polite" data-speak={`小青蛙在${s.position}`} data-speak-kind="content">
          <Zh>{s.reached ? `小青蛙在 ${s.position}，到了！` : `小青蛙在 ${s.position}`}</Zh>
        </p>
      )}

      {showExpression && s.jumps.length > 0 && (
        <div className="math-card ns-equation" aria-live="polite">
          <Equation text={s.expression} size="lg" />
        </div>
      )}

      {controls && (
        <div className="nl-controls">
          <div className="nl-controls__row">
            <Button label="往回跳一格" display="往回跳 一格" icon="arrow-left" size="lg" disabled={!can(-1)} onClick={() => jump(-1)} />
            <Button label="往前跳一格" display="往前跳 一格" iconAfter="arrow-right" size="lg" variant="primary" disabled={!can(1)} onClick={() => jump(1)} />
          </div>
          {props.twoSteps && (
            <div className="nl-controls__row">
              <Button label="往回跳兩格" display="往回跳 兩格" icon="arrow-left" disabled={!can(-2)} onClick={() => jump(-2)} />
              <Button label="往前跳兩格" display="往前跳 兩格" iconAfter="arrow-right" disabled={!can(2)} onClick={() => jump(2)} />
            </div>
          )}
          <div className="nl-controls__row nl-controls__row--center">
            {hintLevel >= 4 && towardTarget !== 0 && !s.demoUsed && (
              <Button label="示範跳一格" icon="eye" variant="ghost" onClick={() => jump(towardTarget, { demoUsed: true })} />
            )}
            <Button label="回到起點" icon="replay" variant="ghost" disabled={s.jumps.length === 0} onClick={() => commit({ position: s.start, jumps: [] })} />
          </div>
        </div>
      )}
    </div>
  );
}
