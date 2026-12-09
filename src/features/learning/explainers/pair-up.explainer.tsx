import type { ExplainerDef } from '../../../components/motion/Explainer';
import { MarkRing, PairLine, SvgBall, SvgNum } from './parts';

// Compare by pairing one to one: 4 big, spread-out balls vs 5 small, packed
// balls. Size and length do not decide "more"; the unpaired ball does.
const TOP = [40, 133, 226, 320].map((x) => ({ x, y: 50 }));
const BOTTOM = [116, 148, 180, 212, 244].map((x) => ({ x, y: 160 }));

function Scene({ lines = false, drawLines = false, odd = false, counts = false }: { lines?: boolean; drawLines?: boolean; odd?: boolean; counts?: boolean }) {
  return (
    <svg className="ex-svg" viewBox="0 0 360 210" role="img" aria-label="上面四顆大圓球，下面五顆小圓球">
      {lines && TOP.map((t, i) => <PairLine key={i} x1={t.x} y1={t.y + 18} x2={BOTTOM[i].x} y2={BOTTOM[i].y - 10} n={drawLines ? i * 0.6 : -1} />)}
      {TOP.map((t, i) => (
        <SvgBall key={i} cx={t.x} cy={t.y} r={18} />
      ))}
      {BOTTOM.map((b, i) => (
        <SvgBall key={i} cx={b.x} cy={b.y} r={10} ring />
      ))}
      {odd && <MarkRing cx={BOTTOM[4].x} cy={BOTTOM[4].y} r={19} />}
      {counts && (
        <>
          <SvgNum x={350} y={92} n={0.2} size={26}>
            4
          </SvgNum>
          <SvgNum x={290} y={160} n={0.6} size={26}>
            5
          </SvgNum>
        </>
      )}
    </svg>
  );
}

const def: ExplainerDef = {
  id: 'pair-up',
  title: '一個對一個配對',
  frames: [
    { caption: '上面的圓球很大、離很遠；下面的圓球很小、擠在一起。哪邊比較多？', render: () => <Scene /> },
    { caption: '一個對一個，把上面和下面用線連起來。', render: () => <Scene lines drawLines />, hold: 4200 },
    { caption: '下面有一顆沒有配到，所以下面比較多。', render: () => <Scene lines odd /> },
    { caption: '上面4顆，下面5顆。比多少要看數量，不是看圓球大小或排多長。', render: () => <Scene lines odd counts />, hold: 4200 },
  ],
};
export default def;
