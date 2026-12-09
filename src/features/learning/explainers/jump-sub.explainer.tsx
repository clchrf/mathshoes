import { useEffect, useState } from 'react';
import type { ExplainerDef } from '../../../components/motion/Explainer';
import { NumberLine, type Jump } from '../../../components/math/NumberLine';
import { Equation } from '../../../components/math/Equation';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { step } from './parts';

// 8－3 on the number line: start at 8, jump 3 single steps to the LEFT.
const START = 8;
const SUB = 3;
const MAX = 10;
const backs = (from: number, n: number): Jump[] => Array.from({ length: n }, (_, i) => ({ from: from - i, to: from - i - 1 }));

/** The frog hops back one step at a time; with animation off it is already there. */
function Hopping() {
  const motion = useMotionAllowed();
  const [done, setDone] = useState(motion ? 0 : SUB);
  useEffect(() => {
    if (done >= SUB) return;
    const t = window.setTimeout(() => setDone((d) => d + 1), done === 0 ? 500 : 750);
    return () => window.clearTimeout(t);
  }, [done]);
  return <NumberLine min={0} max={MAX} frogAt={START - done} jumps={backs(START, done)} showJumpSizes label={`數線，小青蛙從${START}往左跳`} />;
}

const def: ExplainerDef = {
  id: 'jump-sub',
  title: '減法：往左跳',
  frames: [
    { caption: '8－3：小青蛙先站在8。', render: () => <NumberLine min={0} max={MAX} frogAt={START} label="數線，小青蛙在8" /> },
    { caption: '減3，就往左跳3格：7、6、5。', render: () => <Hopping />, hold: 4200 },
    {
      caption: '3個一小步，也可以一次跳完：一大步，減3。',
      speech: '三個一小步，也可以一次跳完：一大步，減三。',
      render: () => <NumberLine min={0} max={MAX} frogAt={START - SUB} jumps={[{ from: START, to: START - SUB }]} showJumpSizes label="數線，小青蛙從8跳到5" />,
    },
    {
      caption: '停在5，所以8－3＝5。往左跳，數字變小。',
      render: () => (
        <div className="exn">
          <NumberLine min={0} max={MAX} frogAt={START - SUB} target={START - SUB} jumps={[{ from: START, to: START - SUB }]} showJumpSizes label="數線，小青蛙在5" />
          <span className="ex-pop" style={step(0.3)}>
            <Equation text="8－3＝5" size="xl" speak={false} />
          </span>
        </div>
      ),
    },
  ],
};
export default def;
