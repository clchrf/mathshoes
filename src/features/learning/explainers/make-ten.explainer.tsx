import type { CSSProperties } from 'react';
import type { ExplainerDef } from '../../../components/motion/Explainer';
import { Item } from '../../../components/math/Item';
import { Equation } from '../../../components/math/Equation';

// 8＋5 by making ten: 2 of the 5 fill the ten frame, 3 are left → 10＋3＝13.
// The second group uses the ring style (not only colour) to stay distinct.
const A = 8;
const B = 5;
const NEED = 10 - A;
const step = (n: number, extra: Record<string, string> = {}) => ({ '--step': n, ...extra }) as CSSProperties;

function Scene({ moved, glowGap, done }: { moved: boolean; glowGap?: boolean; done?: boolean }) {
  const inFrame = moved ? NEED : 0;
  const left = B - inFrame;
  return (
    <div className="exm">
      <div className="exm__frame-wrap">
        <div className={`exm__frame ${done ? 'ex-glow' : ''}`} style={step(0)}>
          {Array.from({ length: 10 }, (_, i) => {
            const solid = i < A;
            const ring = !solid && i < A + inFrame;
            return (
              <span key={i} className={`exm__cell ${!solid && !ring && glowGap ? 'is-gap ex-glow' : ''}`} style={step(0.4)}>
                {solid && <Item kind="ball" size={34} />}
                {ring && (
                  // slides up from the row below into the empty cell
                  <span className="ex-move" style={step(i - A, { '--dx': `${(i - A) * -48 - 20}px`, '--dy': '96px' })}>
                    <Item kind="ball" variant="ring" size={34} />
                  </span>
                )}
              </span>
            );
          })}
        </div>
        {done && (
          <span className="exm__tag num ex-pop" style={step(1)}>
            10
          </span>
        )}
      </div>
      <div className="exm__row">
        {Array.from({ length: left }, (_, i) => (
          <Item key={i} kind="ball" variant="ring" size={34} />
        ))}
        {done && (
          <span className="exm__tag num ex-pop" style={step(1.4)}>
            {left}
          </span>
        )}
      </div>
    </div>
  );
}

const def: ExplainerDef = {
  id: 'make-ten',
  title: '湊十：8＋5',
  frames: [
    { caption: '8＋5。十格板上有8顆，下面還有5顆。', render: () => <Scene moved={false} /> },
    { caption: '十格板還有2個空格。', render: () => <Scene moved={false} glowGap /> },
    { caption: '從5顆裡拿2顆，把十格板填滿。', render: () => <Scene moved />, hold: 3800 },
    { caption: '十格板滿了是10，下面還剩3顆。', render: () => <Scene moved done /> },
    {
      caption: '10和3合起來是13，所以8＋5＝13。',
      speech: '十和三合起來是十三，所以八加五等於十三。',
      render: () => (
        <div className="exm__eq">
          <span className="ex-pop" style={step(0)}>
            <Equation text="10＋3＝13" size="lg" speak={false} />
          </span>
          <span className="ex-pop" style={step(0.8)}>
            <Equation text="8＋5＝13" size="xl" speak={false} />
          </span>
        </div>
      ),
    },
  ],
};
export default def;
