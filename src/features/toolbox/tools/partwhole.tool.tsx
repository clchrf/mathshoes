import { Stepper, Switch } from '../../../components/accessibility/Controls';
import { BallGroup } from '../../../components/math/BallGroup';
import { Equation } from '../../../components/math/Equation';
import { clamp } from '../../../engine/math/numbers';
import { ResetRow, Stage, usePersistentState } from '../activityKit';

export const toolMeta = {
  id: 'partwhole',
  title: '數字組合圖',
  description: '一個數可以分成兩個部分，兩個部分合起來就是原來的數。',
  order: 70,
};

interface PartWholeState {
  whole: number;
  /** left part; the right part is always whole − left */
  left: number;
  showBalls: boolean;
}
const INITIAL: PartWholeState = { whole: 7, left: 3, showBalls: true };
const MAX_WHOLE = 20;

/** Keep the diagram consistent: 0 ≤ left ≤ whole, right = whole − left. */
export function partWhole(whole: number, left: number) {
  const w = clamp(whole, 0, MAX_WHOLE);
  const l = clamp(left, 0, w);
  return { whole: w, left: l, right: w - l };
}

export default function Tool() {
  const [s, setS] = usePersistentState<PartWholeState>('tool:partwhole', INITIAL);
  const pw = partWhole(s.whole, s.left);
  const said = `${pw.whole} 可以分成 ${pw.left} 和 ${pw.right}`;

  return (
    <Stage label="數字組合圖">
      <div className="pw-diagram" role="img" aria-label={said} data-speak={said} data-speak-kind="content">
        <div className="pw-box pw-box--whole num">{pw.whole}</div>
        <svg className="pw-lines" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
          <path d="M50 0 L25 24 M50 0 L75 24" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" fill="none" />
        </svg>
        <div className="pw-parts">
          <div className="pw-box num">{pw.left}</div>
          <div className="pw-box pw-box--ring num">{pw.right}</div>
        </div>
      </div>
      {s.showBalls && pw.whole > 0 && (
        <div className="tool-canvas">
          <BallGroup count={pw.whole} ringCount={pw.right} arrangement="frame" size={30} groupLabel={`${pw.left} 顆實心圓球和 ${pw.right} 顆空心圓球`} />
        </div>
      )}
      <div className="math-card pw-equations">
        <Equation text={`${pw.left}＋${pw.right}＝${pw.whole}`} size="lg" />
        <Equation text={`${pw.whole}－${pw.left}＝${pw.right}`} size="md" />
      </div>
      <div className="tool-controls">
        <Stepper label="全部" value={pw.whole} min={0} max={MAX_WHOLE} onChange={(whole) => setS({ ...s, ...partWhole(whole, s.left) })} decreaseLabel="全部少一" increaseLabel="全部多一" size="lg" />
      </div>
      <div className="tool-controls tool-controls--pair">
        <Stepper label="左邊的部分" value={pw.left} min={0} max={pw.whole} onChange={(left) => setS({ ...s, ...partWhole(pw.whole, left) })} decreaseLabel="左邊少一" increaseLabel="左邊多一" />
        <Stepper label="右邊的部分" value={pw.right} min={0} max={pw.whole} onChange={(right) => setS({ ...s, ...partWhole(pw.whole, pw.whole - right) })} decreaseLabel="右邊少一" increaseLabel="右邊多一" />
      </div>
      <Switch label="顯示圓球" checked={s.showBalls} onChange={(showBalls) => setS({ ...s, showBalls })} />
      <ResetRow onReset={() => setS(INITIAL)} />
    </Stage>
  );
}
