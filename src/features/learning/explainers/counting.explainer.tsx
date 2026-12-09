import type { CSSProperties } from 'react';
import type { ExplainerDef } from '../../../components/motion/Explainer';
import { Item } from '../../../components/math/Item';

// Reference explainer: one-to-one counting and "the last number tells how many".
const N = 5;
const step = (n: number) => ({ '--step': n }) as CSSProperties;

/** numbered: how many balls carry a number; counting: animate them in one by one */
function Row({ numbered, counting, total }: { numbered: number; counting?: boolean; total?: boolean }) {
  return (
    <div className="exc-row">
      <div className={`exc-balls ${total ? 'ex-glow' : ''}`} style={step(0)}>
        {Array.from({ length: N }, (_, i) => (
          <span key={i} className="exc-ball">
            <Item kind="ball" size={44} />
            {i < numbered && (
              <span className={`exc-num num ${counting ? 'ex-pop' : ''}`} style={step(i * 0.6)}>
                {i + 1}
              </span>
            )}
          </span>
        ))}
      </div>
      {total && (
        <span className="exc-total num ex-pop" style={step(1)}>
          {N}
        </span>
      )}
    </div>
  );
}

const def: ExplainerDef = {
  id: 'counting',
  title: '一個一個數',
  frames: [
    { caption: '這裡有一些圓球。我們一個一個數。', render: () => <Row numbered={0} /> },
    { caption: '指著一顆，說一個數：一。', render: () => <Row numbered={1} counting /> },
    { caption: '每一顆只數一次：一、二、三、四、五。', render: () => <Row numbered={N} counting />, hold: 4600 },
    { caption: '最後數到五，所以一共有五顆。', render: () => <Row numbered={N} total /> },
  ],
};
export default def;
