import type { ExplainerDef } from '../../../components/motion/Explainer';
import { Item } from '../../../components/math/Item';
import { Equation } from '../../../components/math/Equation';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { step } from './parts';

// Part–whole: 5 balls moved one at a time between two plates; the parts
// change, the whole stays 5.
const TOTAL = 5;

function Scene({ right, moved = false, whole = false }: { right: number; moved?: boolean; whole?: boolean }) {
  const left = TOTAL - right;
  return (
    <div className="exp">
      <span className="ex-fade" key={right}>
        <Equation text={`${TOTAL}＝${left}＋${right}`} size="lg" speak={false} />
      </span>
      <div className={`exp__plates ${whole ? 'ex-glow' : ''}`} style={step(0)}>
        <div className="exp__plate">
          {Array.from({ length: left }, (_, i) => (
            <Item key={i} kind="ball" size={34} />
          ))}
        </div>
        <div className="exp__plate">
          {Array.from({ length: right }, (_, i) => {
            const isNew = moved && i === right - 1;
            return (
              <span key={i} className={isNew ? 'ex-move' : ''} style={isNew ? step(0.2, { dx: -150 }) : undefined}>
                <Item kind="ball" size={34} />
              </span>
            );
          })}
        </div>
      </div>
      {whole && (
        <span className="exp__whole ex-pop" style={step(1)}>
          <Zh>全部還是</Zh> <span className="num">{TOTAL}</span>
        </span>
      )}
    </div>
  );
}

const def: ExplainerDef = {
  id: 'split-five',
  title: '分成兩份：5的組合',
  frames: [
    { caption: '5顆圓球全部在左邊的盤子：5＝5＋0。', render: () => <Scene right={0} /> },
    { caption: '移一顆到右邊：5＝4＋1。', render: () => <Scene right={1} moved />, hold: 3600 },
    { caption: '再移一顆：5＝3＋2。', render: () => <Scene right={2} moved />, hold: 3600 },
    { caption: '圓球只是換盤子，全部還是5顆。兩份變了，全部沒有變。', render: () => <Scene right={2} whole /> },
  ],
};
export default def;
