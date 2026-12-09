import type { CSSProperties } from 'react';
import type { ExplainerDef } from '../../../components/motion/Explainer';
import { TenRod, UnitCube } from '../../../components/math/BaseTen';
import { Zh } from '../../../components/zhuyin/ZhuyinText';

// Ten ones are exchanged for one ten: 12 = 1 ten and 2 ones.
const U = 18; // unit size in px
const step = (n: number) => ({ '--step': n }) as CSSProperties;

type Stage = 'loose' | 'column' | 'rod' | 'named';

function Scene({ stage }: { stage: Stage }) {
  const rod = stage === 'rod' || stage === 'named';
  return (
    <div className="exb">
      <div className="exb__place">
        <span className={`exb__head ${stage === 'named' ? 'ex-pop' : 'is-hidden'}`} style={step(0)}>
          <Zh>十位</Zh>
        </span>
        <div className={`exb__ten ${stage === 'column' ? 'ex-glow' : ''}`} style={step(1)}>
          {rod ? (
            <span className={stage === 'rod' ? 'ex-pop' : ''} style={step(0)}>
              <TenRod size={U} />
            </span>
          ) : (
            <span className={`exb__stack ${stage === 'loose' ? 'is-loose' : ''}`}>
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} className={stage === 'column' ? 'ex-move' : ''} style={{ ...step(i * 0.15), ['--dx' as string]: `${(i % 3) * 14 - 14}px`, ['--dy' as string]: '0px' }}>
                  <UnitCube size={U} />
                </span>
              ))}
            </span>
          )}
        </div>
        <span className={`exb__digit num ${stage === 'named' ? 'ex-pop' : 'is-hidden'}`} style={step(0.6)}>
          1
        </span>
      </div>
      <div className="exb__place">
        <span className={`exb__head ${stage === 'named' ? 'ex-pop' : 'is-hidden'}`} style={step(0)}>
          <Zh>個位</Zh>
        </span>
        <div className="exb__ones">
          <UnitCube size={U} />
          <UnitCube size={U} />
        </div>
        <span className={`exb__digit num ${stage === 'named' ? 'ex-pop' : 'is-hidden'}`} style={step(0.6)}>
          2
        </span>
      </div>
    </div>
  );
}

const def: ExplainerDef = {
  id: 'exchange-ten',
  title: '十個一換成一個十',
  frames: [
    { caption: '這裡有12個小方塊。', render: () => <Scene stage="loose" /> },
    { caption: '把10個疊成一排，數一數：剛好10個。', render: () => <Scene stage="column" />, hold: 3800 },
    { caption: '10個一，可以換成1條十。數量沒有變。', render: () => <Scene stage="rod" /> },
    { caption: '1個十和2個一，寫成12。十位在左，個位在右。', render: () => <Scene stage="named" />, hold: 4200 },
  ],
};
export default def;
