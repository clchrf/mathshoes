import { NEUTRAL } from '../../../design/palette';

import type { ExplainerDef } from '../../../components/motion/Explainer';
import { Equation } from '../../../components/math/Equation';
import { SvgNum, step } from './parts';

// Seeing a long row as groups: 7 = a group of 5 and 2 more (same as the
// dot-card lesson's 7 in a row, so it never answers a later question).
const N = 7;
const X = (i: number) => 38 + i * 44;
const Y = 90;
// Group frames hug the dots (12px radius + 4px) so neighbouring frames keep a
// clear gap (44 − 32 − stroke ≈ 9px) instead of touching.

function Scene({ five = false, rest = false }: { five?: boolean; rest?: boolean }) {
  return (
    <svg className="ex-svg" viewBox="0 0 340 170" role="img" aria-label="一排點">
      {Array.from({ length: N }, (_, i) => (
        <circle key={i} cx={X(i)} cy={Y} r={12} fill={NEUTRAL.ink} />
      ))}
      {five && (
        <>
          <rect className="ex-draw" style={step(0)} x={X(0) - 16} y={Y - 22} width={X(4) - X(0) + 32} height={44} rx={22} pathLength={1} fill="none" stroke={NEUTRAL.ink} strokeWidth={3} />
          <SvgNum x={(X(0) + X(4)) / 2} y={Y - 50} n={0.8}>
            5
          </SvgNum>
        </>
      )}
      {rest && (
        <>
          <rect className="ex-draw" style={step(0)} x={X(5) - 16} y={Y - 22} width={X(6) - X(5) + 32} height={44} rx={22} pathLength={1} fill="none" stroke={NEUTRAL.ink} strokeWidth={3} strokeDasharray="8 6" />
          <SvgNum x={(X(5) + X(6)) / 2} y={Y - 50} n={0.8}>
            2
          </SvgNum>
        </>
      )}
    </svg>
  );
}

const def: ExplainerDef = {
  id: 'see-groups',
  title: '分組，一眼看出來',
  frames: [
    { caption: '這一排點很長，一眼很難看出有幾個。', render: () => <Scene /> },
    { caption: '先把5個點圈成一組。', render: () => <Scene five /> },
    { caption: '剩下的再圈起來：2個。', render: () => <Scene five rest /> },
    {
      caption: '5和2合起來是7。認得5，就不用一個一個數。',
      render: () => (
        <div className="exn">
          <Scene five rest />
          <span className="ex-pop" style={step(0.3)}>
            <Equation text="5＋2＝7" size="lg" speak={false} />
          </span>
        </div>
      ),
    },
  ],
};
export default def;
