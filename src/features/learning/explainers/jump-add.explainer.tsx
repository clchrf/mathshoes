import { useEffect, useState, type CSSProperties } from 'react';
import type { ExplainerDef } from '../../../components/motion/Explainer';
import { NumberLine, type Jump } from '../../../components/math/NumberLine';
import { Equation } from '../../../components/math/Equation';
import { useMotionAllowed } from '../../settings/SettingsContext';

// 3＋4 on the number line: start at 3, jump 4 single steps to the right.
const START = 3;
const ADD = 4;
const MAX = 10;
const step = (n: number) => ({ '--step': n }) as CSSProperties;
const ones = (from: number, n: number): Jump[] => Array.from({ length: n }, (_, i) => ({ from: from + i, to: from + i + 1 }));

/** The frog hops one step at a time on its own; with animation off it is already there. */
function Hopping() {
  const motion = useMotionAllowed();
  const [done, setDone] = useState(motion ? 0 : ADD);
  useEffect(() => {
    if (done >= ADD) return;
    const t = window.setTimeout(() => setDone((d) => d + 1), done === 0 ? 500 : 750);
    return () => window.clearTimeout(t);
  }, [done]);
  return <NumberLine min={0} max={MAX} frogAt={START + done} jumps={ones(START, done)} showJumpSizes label={`數線，小青蛙從${START}往右跳`} />;
}

const def: ExplainerDef = {
  id: 'jump-add',
  title: '加法：往右跳',
  frames: [
    {
      caption: '3＋4：小青蛙先站在3。',
      speech: '三加四：小青蛙先站在三。',
      render: () => <NumberLine min={0} max={MAX} frogAt={START} label="數線，小青蛙在3" />,
    },
    {
      caption: '加4，就往右跳4格：4、5、6、7。',
      speech: '加四，就往右跳四格：四、五、六、七。',
      render: () => <Hopping />,
      hold: 4600,
    },
    {
      caption: '4個一步也可以一次跳完：一大步＋4。',
      speech: '四個一步也可以一次跳完：一大步加四。',
      render: () => <NumberLine min={0} max={MAX} frogAt={START + ADD} jumps={[{ from: START, to: START + ADD }]} showJumpSizes label="數線，小青蛙從3跳到7" />,
    },
    {
      caption: '停在7，所以3＋4＝7。',
      speech: '停在七，所以三加四等於七。',
      render: () => (
        <div className="exn">
          <NumberLine min={0} max={MAX} frogAt={START + ADD} target={START + ADD} jumps={[{ from: START, to: START + ADD }]} showJumpSizes label="數線，小青蛙在7" />
          <span className="ex-pop" style={step(0.3)}>
            <Equation text="3＋4＝7" size="xl" speak={false} />
          </span>
        </div>
      ),
    },
  ],
};
export default def;
