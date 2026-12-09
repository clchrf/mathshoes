import type { ExplainerDef } from '../../../components/motion/Explainer';
import { TenRod, UnitCube } from '../../../components/math/BaseTen';
import { Equation } from '../../../components/math/Equation';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { step } from './parts';

// Subtraction with regrouping, 23－8: open one ten into ten ones, then take away.
const U = 16;

type Stage = 'start' | 'short' | 'open' | 'take' | 'done';

function Scene({ stage }: { stage: Stage }) {
  const opened = stage !== 'start' && stage !== 'short';
  const tens = opened ? 1 : 2;
  const ones = opened ? 13 : 3;
  const taken = stage === 'take' || stage === 'done' ? 8 : 0;
  return (
    <div className="exr">
      <div className="exr__place">
        <span className="exr__head">
          <Zh>十位</Zh>
        </span>
        <div className="exr__tens">
          {Array.from({ length: tens }, (_, i) => (
            <TenRod key={i} size={U} />
          ))}
        </div>
        <span className="exr__digit num">{tens}</span>
      </div>
      <div className="exr__place">
        <span className="exr__head">
          <Zh>個位</Zh>
        </span>
        <div className={`exr__ones ${stage === 'short' ? 'ex-glow' : ''}`} style={step(0)}>
          {Array.from({ length: ones }, (_, i) => {
            const fromTen = opened && i >= 3; // the ten new ones
            const isTaken = i < taken;
            return (
              <span
                key={i}
                className={`exr__cube ${fromTen && stage === 'open' ? 'ex-pop' : ''} ${isTaken ? 'is-taken' : ''} ${isTaken && stage === 'take' ? 'ex-fade' : ''}`}
                style={step(stage === 'open' ? (i - 3) * 0.2 : i * 0.25)}
              >
                <UnitCube size={U} />
              </span>
            );
          })}
        </div>
        <span className="exr__digit num">{ones - taken}</span>
      </div>
    </div>
  );
}

const def: ExplainerDef = {
  id: 'borrow-ten',
  title: '不夠減：拆一個十',
  frames: [
    { caption: '23－8：23是2個十和3個一。', render: () => <Scene stage="start" /> },
    { caption: '個位只有3個一，要拿走8個，不夠。', render: () => <Scene stage="short" /> },
    { caption: '從十位拆開1個十，變成10個一，放到個位。', render: () => <Scene stage="open" />, hold: 4200 },
    { caption: '個位現在有13個一。拿走8個，剩下5個。', render: () => <Scene stage="take" />, hold: 4600 },
    {
      caption: '十位還有1個十，個位有5個一，所以23－8＝15。',
      render: () => (
        <div className="exn">
          <Scene stage="done" />
          <span className="ex-pop" style={step(0.3)}>
            <Equation text="23－8＝15" size="lg" speak={false} />
          </span>
        </div>
      ),
    },
  ],
};
export default def;
