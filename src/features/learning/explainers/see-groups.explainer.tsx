import type { ExplainerDef } from '../../../components/motion/Explainer';
import { Equation } from '../../../components/math/Equation';
import { SvgNum, step } from './parts';

// Seeing a long row as groups: 8 = a group of 5 and 3 more.
const N = 8;
const X = (i: number) => 30 + i * 40;
const Y = 90;

function Scene({ five = false, three = false }: { five?: boolean; three?: boolean }) {
  return (
    <svg className="ex-svg" viewBox="0 0 340 170" role="img" aria-label="一排點">
      {Array.from({ length: N }, (_, i) => (
        <circle key={i} cx={X(i)} cy={Y} r={12} fill="#171A16" />
      ))}
      {five && (
        <>
          <rect className="ex-draw" style={step(0)} x={X(0) - 22} y={Y - 24} width={X(4) - X(0) + 44} height={48} rx={24} pathLength={1} fill="none" stroke="#171A16" strokeWidth={3} />
          <SvgNum x={(X(0) + X(4)) / 2} y={Y - 50} n={0.8}>
            5
          </SvgNum>
        </>
      )}
      {three && (
        <>
          <rect className="ex-draw" style={step(0)} x={X(5) - 22} y={Y - 24} width={X(7) - X(5) + 44} height={48} rx={24} pathLength={1} fill="none" stroke="#171A16" strokeWidth={3} strokeDasharray="8 6" />
          <SvgNum x={X(6)} y={Y - 50} n={0.8}>
            3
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
    { caption: '剩下的再圈起來：3個。', render: () => <Scene five three /> },
    {
      caption: '5和3合起來是8。認得5，就不用一個一個數。',
      render: () => (
        <div className="exn">
          <Scene five three />
          <span className="ex-pop" style={step(0.3)}>
            <Equation text="5＋3＝8" size="lg" speak={false} />
          </span>
        </div>
      ),
    },
  ],
};
export default def;
