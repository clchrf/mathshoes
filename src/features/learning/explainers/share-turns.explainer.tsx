import type { ExplainerDef } from '../../../components/motion/Explainer';
import { Item } from '../../../components/math/Item';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { step } from './parts';

// Fair sharing by dealing one at a time: 4 cookies, 2 frogs → 2 each.
const TOTAL = 4;
const C = 34; // cookie size

/** each: cookies each frog has; fresh: how many of those just arrived */
function Scene({ each, fresh = 0, counts = false }: { each: number; fresh?: number; counts?: boolean }) {
  const pile = TOTAL - each * 2;
  const plate = (side: 'left' | 'right') => (
    <div className="exs__frog">
      <FrogMascot size={56} mood={counts ? 'happy' : 'default'} />
      <div className="exs__plate">
        {Array.from({ length: each }, (_, i) => {
          const isNew = i >= each - fresh;
          // new cookies slide over from the pile in the middle
          return (
            <span key={i} className={isNew ? 'ex-move' : ''} style={isNew ? step(side === 'left' ? 0 : 0.7, { dx: side === 'left' ? 90 : -90, dy: -50 }) : undefined}>
              <Item kind="cookie" size={C} />
            </span>
          );
        })}
      </div>
      {counts && (
        <span className="exs__count num ex-pop" style={step(side === 'left' ? 0 : 0.4)}>
          {each}
        </span>
      )}
    </div>
  );
  return (
    <div className="exs">
      {plate('left')}
      <div className="exs__pile">
        {Array.from({ length: pile }, (_, i) => (
          <Item key={i} kind="cookie" size={C} />
        ))}
      </div>
      {plate('right')}
    </div>
  );
}

const def: ExplainerDef = {
  id: 'share-turns',
  title: '輪流一次給一片',
  frames: [
    { caption: '4片餅乾，要平均分給兩隻青蛙。', render: () => <Scene each={0} /> },
    { caption: '一次給一片：左邊一片，右邊一片。', render: () => <Scene each={1} fresh={1} />, hold: 3800 },
    { caption: '再輪一次：左邊一片，右邊一片。', render: () => <Scene each={2} fresh={1} />, hold: 3800 },
    { caption: '分完了。兩隻青蛙都是2片，一樣多。', render: () => <Scene each={2} counts /> },
  ],
};
export default def;
