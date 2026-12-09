import type { ExplainerDef } from '../../../components/motion/Explainer';
import { TenRod, UnitCube } from '../../../components/math/BaseTen';
import { Equation } from '../../../components/math/Equation';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { step } from './parts';

// Subtraction with regrouping, 23－8: open one ten into ten ones, then take
// the 8 away from the opened ten (10－8＝2, 2＋3＝5), as the column lesson hints.
// Tens on the LEFT, ones on the RIGHT, like the column board.
const U = 16;

type Stage = 'start' | 'short' | 'open' | 'take' | 'done';

function Scene({ stage }: { stage: Stage }) {
  const opened = stage !== 'start' && stage !== 'short';
  const taking = stage === 'take' || stage === 'done';
  const tens = opened ? 1 : 2;
  const onesLeft = !opened ? 3 : taking ? 5 : 13;
  return (
    <div className="exr">
      <div className="exr__place exr__place--tens">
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
      <div className="exr__place exr__place--ones">
        <span className="exr__head">
          <Zh>個位</Zh>
        </span>
        <div className={`exr__ones ${stage === 'short' ? 'ex-glow' : ''}`} style={step(0)}>
          <div className="exr__group" aria-hidden="true">
            {Array.from({ length: 3 }, (_, i) => (
              <UnitCube key={i} size={U} />
            ))}
          </div>
          {opened && (
            <div className="exr__group exr__group--opened" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => {
                const isTaken = taking && i < 8;
                return (
                  <span key={i} className={`exr__cube ${stage === 'open' ? 'ex-pop' : ''} ${isTaken ? 'is-taken' : ''}`} style={step(stage === 'open' ? i * 0.15 : 0)}>
                    <UnitCube size={U} />
                    {isTaken && <span className={`exr__cross ${stage === 'take' ? 'ex-pop' : ''}`} style={step(i * 0.2)} />}
                  </span>
                );
              })}
            </div>
          )}
        </div>
        <span className="exr__digit num">{onesLeft}</span>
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
    { caption: '個位現在有13個一。從拆開的10個一拿走8個，剩下2個；2個和原本的3個，一共5個。', render: () => <Scene stage="take" />, hold: 5200 },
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
