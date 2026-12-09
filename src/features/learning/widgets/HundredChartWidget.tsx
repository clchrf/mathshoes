import { HundredChart } from '../../../components/math/HundredChart';
import { Equation } from '../../../components/math/Equation';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { CHART_MAX, CHART_MIN, chartEnd, chartExpression, chartMoveSummary, chartHintCells, chartPlan, chartSummaryText, chartValidMoves, moveOnChart, type ChartMove } from '../../../engine/math/hundredChart';
import { clamp } from '../../../engine/math/numbers';
import type { WidgetProps } from './types';
import './numberSense.css';

export const widgetType = 'hundredchart';

export interface HundredChartWidgetProps {
  /** where the frog starts (default 1) */
  start?: number;
  /** a cell to reach, drawn as a ring (only when reaching it is the task, not the answer) */
  target?: number | null;
  /**
   * The cell the step is about, NOT drawn. Used only for hints (level 3 shows
   * the tens part of the way, level 4 demonstrates one move). Keeps answers hidden.
   */
  hintTo?: number;
  /** offer the ±10 buttons (default true) */
  tens?: boolean;
  /** write the moves as an expression (default true) */
  showExpression?: boolean;
  /** say where the frog is in words (default true; always off in assessment) */
  showPosition?: boolean;
  /**
   * Ask the child to press 我走到了 when they think they are there (select,
   * then confirm), instead of judging the moment the frog passes a cell.
   * The answer is stored as `answer`; moving again clears it.
   */
  confirm?: boolean;
}

export interface HundredChartState {
  position: number;
  start: number;
  moves: ChartMove[];
  moved: boolean;
  /** at least one ±10 move */
  usedTen: boolean;
  reached: boolean;
  expression: string;
  demoUsed: boolean;
  /** where the child said 我走到了 (confirm mode), or null */
  answer: number | null;
  [k: string]: unknown;
}

/**
 * 百數表: one frog piece on 1–100. Big buttons move it 1 or 10 (back on the
 * LEFT, forward on the RIGHT). Every cell it stood on keeps a mark, and the
 * moves are written as an expression (28＋10＋5＝43): going down a row is +10.
 */
export default function HundredChartWidget({ props, state, setState, hintLevel }: WidgetProps<HundredChartWidgetProps>) {
  const { assessment } = useSpeechScope();
  const start = clamp(props.start ?? CHART_MIN, CHART_MIN, CHART_MAX);
  const target = props.target ?? null;
  const tens = props.tens ?? true;
  const showExpression = (props.showExpression ?? true) && !assessment;
  const showPosition = (props.showPosition ?? true) && !assessment;
  const base: HundredChartState = {
    position: start,
    start,
    moves: [],
    moved: false,
    usedTen: false,
    reached: target === start,
    expression: String(start),
    demoUsed: false,
    answer: null,
  };
  const saved = { ...base, ...(state as Partial<HundredChartState>) };
  // Never trust a stored position: always derive it from start + moves, and drop
  // a saved path that would leave the chart (old or damaged data).
  const savedStart = clamp(Number.isInteger(saved.start) ? saved.start : start, CHART_MIN, CHART_MAX);
  const safeMoves = chartValidMoves(savedStart, Array.isArray(saved.moves) ? saved.moves : []);
  const s: HundredChartState = { ...saved, start: savedStart, moves: safeMoves, position: chartEnd(savedStart, safeMoves) };

  const commit = (patch: Partial<HundredChartState>) => {
    const next = { ...s, ...patch };
    next.position = chartEnd(next.start, next.moves);
    next.moved = next.moves.length > 0;
    next.usedTen = next.moves.some((m) => Math.abs(m) === 10);
    next.reached = target !== null && next.position === target;
    next.expression = chartExpression(next.start, next.moves);
    if (patch.moves) next.answer = null;
    setState(next);
  };

  const can = (m: ChartMove) => moveOnChart(s.position, m) !== null;
  const move = (m: ChartMove, extra: Partial<HundredChartState> = {}) => {
    if (!can(m)) return;
    commit({ moves: [...s.moves, m], ...extra });
  };

  const goalCell = target ?? props.hintTo ?? null;
  const plan = goalCell !== null && goalCell !== s.position ? chartPlan(s.position, goalCell) : [];
  const planned = hintLevel >= 3 ? chartHintCells(s.position, plan) : [];
  const dest = (m: ChartMove) => moveOnChart(s.position, m);
  const speakMove = (label: string, m: ChartMove) => (showPosition && dest(m) !== null ? `${label}，現在在${dest(m)}` : label);
  const wrong = props.confirm && s.answer !== null && props.hintTo !== undefined && s.answer !== props.hintTo;
  const { tens: tensMoved, ones: onesMoved } = chartMoveSummary(s.moves);

  return (
    <div className="widget widget-hundredchart">
      <HundredChart
        start={s.start}
        moves={s.moves}
        target={target}
        planned={planned}
        label={showPosition ? `百數表，從 1 到 100，小青蛙在${s.position}` : '百數表，從 1 到 100'}
      />

      {showPosition && (
        <p className="widget__status" aria-live="polite" data-speak={`現在在${s.position}`} data-speak-kind="content">
          <Zh>{s.reached ? `現在在 ${s.position}，到了！` : `現在在 ${s.position}`}</Zh>
        </p>
      )}

      {showExpression && s.moves.length > 0 && (
        <div className="math-card ns-equation" aria-live="polite">
          <Equation text={s.expression} size={s.expression.length > 9 ? 'md' : 'lg'} />
          {(tensMoved !== 0 || onesMoved !== 0) && (
            <p className="hc-summary">
              <Zh>{chartSummaryText(tensMoved, onesMoved)}</Zh>
            </p>
          )}
        </div>
      )}

      {props.confirm && (
        <div className="hc-confirm">
          {s.answer === null ? (
            <Button label="我走到了" icon="check" variant="primary" disabled={!s.moved} onClick={() => setState({ ...s, answer: s.position })} />
          ) : wrong ? (
            <p className="widget__status" aria-live="polite">
              <Zh speak>{'再想想：這一題要走幾個十、幾個一？可以按「收回一步」，或繼續走。'}</Zh>
            </p>
          ) : null}
        </div>
      )}

      <div className="nl-controls" role="group" aria-label="移動小青蛙">
        <div className="nl-controls__row">
          <Button label="往回 1" speak={speakMove('往回 1', -1)} icon="arrow-left" size="lg" disabled={!can(-1)} onClick={() => move(-1)} />
          <Button label="往前 1" speak={speakMove('往前 1', 1)} iconAfter="arrow-right" size="lg" variant="primary" disabled={!can(1)} onClick={() => move(1)} />
        </div>
        {tens && (
          <div className="nl-controls__row">
            <Button label="往回 10" speak={speakMove('往回 10', -10)} icon="arrow-up" size="lg" disabled={!can(-10)} onClick={() => move(-10)} />
            <Button label="往前 10" speak={speakMove('往前 10', 10)} iconAfter="arrow-down" size="lg" variant="primary" disabled={!can(10)} onClick={() => move(10)} />
          </div>
        )}
        <div className="nl-controls__row nl-controls__row--center">
          {hintLevel >= 4 && plan.length > 0 && !s.demoUsed && <Button label="示範走一步" icon="eye" variant="ghost" onClick={() => move(plan[0], { demoUsed: true })} />}
          <Button label="收回一步" icon="undo" variant="ghost" disabled={s.moves.length === 0} onClick={() => commit({ moves: s.moves.slice(0, -1) })} />
          <Button label="回到起點" icon="replay" variant="ghost" disabled={s.moves.length === 0} onClick={() => commit({ moves: [] })} />
        </div>
      </div>
    </div>
  );
}

