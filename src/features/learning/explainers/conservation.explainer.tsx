import type { ExplainerDef } from '../../../components/motion/Explainer';
import { PairLine, SvgBall, SvgNum, step } from './parts';

// Number conservation: spreading a row out does not change how many.
const N = 5;
const xs = (spread: boolean) => Array.from({ length: N }, (_, i) => (spread ? 20 + 75 * i : 80 + 50 * i));
// Each row's count is written at the right end of that row (x 372).
const TOP_Y = 50;
const BOT_Y = 160;

function Scene({ spread, moving = false, lines = false, drawLines = false, counts = false }: { spread: boolean; moving?: boolean; lines?: boolean; drawLines?: boolean; counts?: boolean }) {
  const top = xs(false);
  const bottom = xs(spread);
  const near = xs(false);
  return (
    <svg className="ex-svg" viewBox="0 0 400 210" role="img" aria-label={spread ? '上面一排五顆，下面一排五顆拉開了' : '上面一排五顆，下面一排五顆'}>
      {lines && top.map((x, i) => <PairLine key={i} x1={x} y1={TOP_Y + 16} x2={bottom[i]} y2={BOT_Y - 16} n={drawLines ? i * 0.5 : -1} />)}
      {top.map((x, i) => (
        <SvgBall key={i} cx={x} cy={TOP_Y} r={16} />
      ))}
      {bottom.map((x, i) => (
        // slides from where it was in the short row to its new place
        <g key={i} className={moving ? 'ex-move' : ''} style={moving ? step(0.2, { dx: near[i] - x }) : undefined}>
          <SvgBall cx={x} cy={BOT_Y} r={16} ring />
        </g>
      ))}
      {counts && (
        <>
          <SvgNum x={372} y={TOP_Y} n={0} size={26}>
            {N}
          </SvgNum>
          <SvgNum x={372} y={BOT_Y} n={0.5} size={26}>
            {N}
          </SvgNum>
        </>
      )}
    </svg>
  );
}

const def: ExplainerDef = {
  id: 'conservation',
  title: '拉開了，有沒有變多？',
  frames: [
    { caption: '上面一排、下面一排，一個對一個，一樣多。', render: () => <Scene spread={false} lines /> },
    { caption: '把下面這一排拉開，排得比較長。', render: () => <Scene spread moving />, hold: 3800 },
    { caption: '圓球有沒有變多？再一個對一個連起來看看。', render: () => <Scene spread lines drawLines />, hold: 4200 },
    { caption: '每一顆都配到了，還是一樣多。只是排法變了，數量沒有變。', render: () => <Scene spread lines counts /> },
  ],
};
export default def;
