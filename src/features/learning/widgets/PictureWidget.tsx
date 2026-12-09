import { BallGroup, type Arrangement } from '../../../components/math/BallGroup';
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
}

export default function PictureWidget({ props }: WidgetProps<PictureProps>) {
  const reveal = props.revealTotals ?? false;
  switch (props.show) {
    case 'balls':
      return (
        <div className="widget widget-picture">
          <BallGroup count={props.count ?? 0} kind={props.kind} arrangement={props.arrangement ?? 'scatter'} spacing={props.spacing} seed={props.seed} groupLabel={reveal ? undefined : false} />
        </div>
      );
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
