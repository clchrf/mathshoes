import { Button } from '../../../components/accessibility/Button';
import { Stepper } from '../../../components/accessibility/Controls';
import { BaseTenBlocks } from '../../../components/math/BaseTen';
import { Equation } from '../../../components/math/Equation';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { ResetRow, Stage, usePersistentState } from '../activityKit';

export const toolMeta = {
  id: 'baseten',
  title: '十進位積木',
  description: '用十條和一個的積木組成數，10 個一可以換成 1 個十。',
  order: 50,
};

interface BlockState {
  tens: number;
  ones: number;
}
const INITIAL: BlockState = { tens: 2, ones: 3 };

export default function Tool() {
  const [s, setS] = usePersistentState<BlockState>('tool:baseten', INITIAL);
  const value = s.tens * 10 + s.ones;
  const said = `${s.tens} 個十和 ${s.ones} 個一，一共是 ${value}`;
  return (
    <Stage label="十進位積木">
      <div className="tool-canvas">
        <BaseTenBlocks tens={s.tens} ones={s.ones} size={14} label={`${s.tens}個十和${s.ones}個一`} />
      </div>
      <p className="tool-summary" aria-live="polite" data-speak={said} data-speak-kind="content">
        <Zh>{said}</Zh>
      </p>
      <div className="math-card">
        <Equation text={`${s.tens * 10}＋${s.ones}＝${value}`} size="lg" />
      </div>
      <div className="tool-controls tool-controls--pair">
        <Stepper label="十條" value={s.tens} min={0} max={9} onChange={(tens) => setS({ ...s, tens })} decreaseLabel="拿走一條十" increaseLabel="放上一條十" decreaseDisplay="拿走 一條十" increaseDisplay="放上 一條十" size="lg" />
        <Stepper label="一個" value={s.ones} min={0} max={19} onChange={(ones) => setS({ ...s, ones })} decreaseLabel="拿走一個一" increaseLabel="放上一個一" decreaseDisplay="拿走 一個一" increaseDisplay="放上 一個一" size="lg" />
      </div>
      <div className="tool-actions">
        <Button label="1 個十換成 10 個一" icon="unbox" disabled={s.tens < 1 || s.ones > 9} onClick={() => setS({ tens: s.tens - 1, ones: s.ones + 10 })} />
        <Button label="10 個一換成 1 個十" icon="box" variant="primary" disabled={s.ones < 10 || s.tens > 8} onClick={() => setS({ tens: s.tens + 1, ones: s.ones - 10 })} />
      </div>
      <ResetRow onReset={() => setS(INITIAL)} />
    </Stage>
  );
}
