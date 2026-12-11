import { BallGroup, scatterPositions, type Arrangement } from '../../../components/math/BallGroup';
import { Button } from '../../../components/accessibility/Button';
import type { ItemKind } from '../../../components/math/Item';
import { TenFrame } from '../../../components/math/TenFrame';
import { NumberLine } from '../../../components/math/NumberLine';
import { BaseTenBlocks, TenBox } from '../../../components/math/BaseTen';
import { Equation } from '../../../components/math/Equation';
import type { WidgetProps } from './types';

export const widgetType = 'picture';

/**
 * Non-interactive picture for choice / transfer questions, e.g.
 *   { show: 'balls', count: 6, kind: 'apple', arrangement: 'scatter' }
 *   { show: 'tenframe', solid: 7 }
 *   { show: 'equation', text: '8＋5＝?' }
 *   { show: 'numberline', min: 0, max: 10, frogAt: 4, target: 7 }
 *   { show: 'baseten', tens: 2, ones: 3 }
 *   { show: 'boxes', tens: 2, ones: 3 }  (apple boxes + loose apples)
 * Pictures never speak totals that are the answer to the question:
 * pass groupLabel/label false (or rely on the lesson's choice) as needed.
 */
export interface PictureProps {
  show: 'balls' | 'tenframe' | 'equation' | 'numberline' | 'baseten' | 'boxes' | 'two-groups';
  count?: number;
  kind?: ItemKind;
  arrangement?: Arrangement;
  spacing?: number;
  seed?: number;
  solid?: number;
  ring?: number;
  text?: string;
  min?: number;
  max?: number;
  frogAt?: number;
  target?: number;
  tens?: number;
  ones?: number;
  left?: number;
  right?: number;
  /** speak/announce totals when tapped (default false — avoids revealing answers) */
  revealTotals?: boolean;
  /** offer 「幫我做記號」 from hint level 3 (only where counting one by one is the point) */
  markable?: boolean;
}

/**
 * Item indices in reading order (top row first, left to right), so marks go
 * the way a child reads. Scattered pictures are sorted by their position;
 * other arrangements are already in order.
 */
export function readingOrder(count: number, arrangement: Arrangement, seed = 1): number[] {
  const idx = Array.from({ length: count }, (_, i) => i);
  if (arrangement !== 'scatter') return idx;
  // sort by the grid cell each item sits in (the jittered x/y can cross row lines)
  const pos = scatterPositions(count, seed);
  return idx.sort((a, b) => pos[a].row - pos[b].row || pos[a].col - pos[b].col);
}

export default function PictureWidget({ props, state, setState, hintLevel, mode }: WidgetProps<PictureProps>) {
  const reveal = props.revealTotals ?? false;
  switch (props.show) {
    case 'balls': {
      const count = props.count ?? 0;
      const arrangement = props.arrangement ?? 'scatter';
      // Level-3 help, without fingers: the frog puts a check on one item per press,
      // in reading order, so the child can count along without pointing or losing their place.
      // It never shows or says how many — counting is still the child's.
      const canMark = !!props.markable && hintLevel >= 3 && mode !== 'assessment' && count > 1;
      const marked = Math.max(0, Math.min(count, Number((state as { marked?: number } | undefined)?.marked ?? 0)));
      const counted = canMark ? readingOrder(count, arrangement, props.seed).slice(0, marked) : [];
      return (
        <div className="widget widget-picture">
          <BallGroup count={count} kind={props.kind} arrangement={arrangement} spacing={props.spacing} seed={props.seed} counted={counted} groupLabel={reveal ? undefined : false} />
          {canMark && (
            <p className="sr-only" aria-live="polite">
              {marked === 0 ? '' : marked >= count ? '每一個都打好記號了。' : `打好記號了${marked % 2 ? '。' : '！'}`}
            </p>
          )}
          {canMark && (
            <div className="tool-actions picture-marks">
              <Button label="擦掉一個記號" icon="undo" disabled={marked === 0} onClick={() => setState({ ...state, marked: marked - 1 })} />
              <Button label="幫我做記號" icon="check" variant="primary" disabled={marked >= count} onClick={() => setState({ ...state, marked: marked + 1 })} />
            </div>
          )}
        </div>
      );
    }
    case 'two-groups':
      return (
        <div className="widget widget-picture two-groups">
          <BallGroup count={props.left ?? 0} kind={props.kind} arrangement={props.arrangement ?? 'scatter'} seed={props.seed} groupLabel={reveal ? undefined : false} />
          <BallGroup count={props.right ?? 0} kind={props.kind} arrangement={props.arrangement ?? 'scatter'} seed={(props.seed ?? 1) + 11} groupLabel={reveal ? undefined : false} />
        </div>
      );
    case 'tenframe':
      return (
        <div className="widget widget-picture">
          <TenFrame solid={props.solid ?? 0} ring={props.ring} label={reveal ? undefined : '十格板'} />
        </div>
      );
    case 'equation':
      return (
        <div className="widget widget-picture">
          <Equation text={props.text ?? ''} size="xl" />
        </div>
      );
    case 'numberline':
      return (
        <div className="widget widget-picture">
          <NumberLine min={props.min} max={props.max} frogAt={props.frogAt ?? null} target={props.target ?? null} />
        </div>
      );
    case 'baseten':
      return (
        <div className="widget widget-picture">
          <BaseTenBlocks tens={props.tens ?? 0} ones={props.ones ?? 0} label={reveal ? undefined : '十進位積木'} />
        </div>
      );
    case 'boxes':
      return (
        <div className="widget widget-picture boxes-picture" role="img" aria-label="一箱一箱的蘋果，和一些沒有裝箱的蘋果">
          <div className="row">
            {Array.from({ length: props.tens ?? 0 }, (_, i) => (
              <TenBox key={i} />
            ))}
          </div>
          <BallGroup count={props.ones ?? 0} kind="apple" arrangement="line" groupLabel={false} />
        </div>
      );
  }
}
