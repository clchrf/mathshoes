import { Hands } from '../../../components/math/Hands';
import { TenFrame } from '../../../components/math/TenFrame';
import { Equation } from '../../../components/math/Equation';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { FINGERS, handsExpression, handsWords, stepFingers } from '../../../engine/math/hands';
import { clamp } from '../../../engine/math/numbers';
import type { WidgetProps } from './types';
import './hands.css';

export const widgetType = 'hands';

export interface HandsWidgetProps {
  /** fingers up at the start (default 0) */
  start?: number;
  /** the count the step is about (used only for the level-4 demo; never shown) */
  hintTo?: number;
  /** show the ten-frame next to the hands (default true) */
  showFrame?: boolean;
  /** say the count in words and as 7＝5＋2 (default true; always off in assessment) */
  showWords?: boolean;
  /** offer the buttons (default true) */
  controls?: boolean;
}

export interface HandsState {
  count: number;
  moved: boolean;
  demoUsed: boolean;
  [k: string]: unknown;
}

/**
 * 兩隻手: ten pictured fingers raised and folded with two big buttons (fold on
 * the LEFT, raise on the RIGHT). Nobody has to move their own fingers. The
 * ten-frame beside it fills in the same order: top row = left hand.
 */
export default function HandsWidget({ props, state, setState, hintLevel }: WidgetProps<HandsWidgetProps>) {
  const { assessment } = useSpeechScope();
  const start = clamp(props.start ?? 0, 0, FINGERS);
  const showFrame = props.showFrame ?? true;
  const showWords = (props.showWords ?? true) && !assessment;
  const controls = props.controls ?? true;
  const s: HandsState = { count: start, moved: false, demoUsed: false, ...(state as Partial<HandsState>) };

  const can = (d: 1 | -1 | 5 | -5) => stepFingers(s.count, d) !== null;
  const change = (d: 1 | -1 | 5 | -5, extra: Partial<HandsState> = {}) => {
    const to = stepFingers(s.count, d);
    if (to !== null) setState({ ...s, count: to, moved: true, ...extra });
  };
  // Level-4 demo: show ONE part — a whole hand when that fits, otherwise one finger.
  const gap = props.hintTo !== undefined ? props.hintTo - s.count : 0;
  const demo: 1 | -1 | 5 | -5 | 0 = gap >= 5 ? 5 : gap <= -5 ? -5 : gap > 0 ? 1 : gap < 0 ? -1 : 0;

  return (
    <div className="widget widget-hands">
      <div className={`hands-board ${showFrame ? 'hands-board--pair' : ''}`}>
        {/* a "how many?" question (words off) must not label or speak the total */}
        <Hands count={s.count} ringLeft={hintLevel >= 3} label={showWords ? undefined : '兩隻手'} />
        {showFrame && (
          <div className="hands-board__frame">
            <TenFrame solid={s.count} size={30} label={showWords ? undefined : '十格板'} />
          </div>
        )}
      </div>
      {hintLevel >= 3 && (
        <p className="hands-hint">
          <Zh>{showFrame ? '虛線圈起來的是一整隻手：5 根手指，就是十格板上面的一整排。' : '虛線圈起來的是一整隻手：5 根手指。'}</Zh>
        </p>
      )}

      {showWords && (
        <div className="hands-words" aria-live="polite" data-speak={`${handsWords(s.count)}，${s.count}`} data-speak-kind="content">
          <p className="widget__status">
            <Zh>{handsWords(s.count)}</Zh>
          </p>
          {s.count > 5 && <Equation text={handsExpression(s.count)} size="md" speak={false} />}
        </div>
      )}

      {controls && (
        <div className="nl-controls" role="group" aria-label="手指">
          <div className="nl-controls__row">
            <Button label="放下一根" display="放下 一根" icon="minus" size="lg" disabled={!can(-1)} onClick={() => change(-1)} />
            <Button label="舉起一根" display="舉起 一根" icon="plus" size="lg" variant="primary" disabled={!can(1)} onClick={() => change(1)} />
          </div>
          <div className="nl-controls__row">
            <Button label="放下一整隻手" display="放下 一整隻手" icon="minus" disabled={!can(-5)} onClick={() => change(-5)} />
            <Button label="舉起一整隻手" display="舉起 一整隻手" icon="plus" variant="primary" disabled={!can(5)} onClick={() => change(5)} />
          </div>
          {hintLevel >= 4 && demo !== 0 && !s.demoUsed && (
            <div className="nl-controls__row nl-controls__row--center">
              <Button label="示範一次" icon="eye" variant="ghost" onClick={() => change(demo, { demoUsed: true })} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
