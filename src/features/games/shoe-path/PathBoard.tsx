// The stage of 走步道: the number path (NumberPath, unchanged) with an
// overlay in the SAME coordinates for what moves on it — the frog, the hop
// arcs of this move, the die's dots at hint level 3+, and a dashed ring on
// the stone the child predicted. The overlay never takes clicks, so tapping
// a stone still reads its number aloud.
//
// Row layout: the full-body frog in its sneakers stands above its stone.
// Hundred layout (1–100, or 1–20 when the screen is narrow): rows of ten, so
// only the frog's head fits; it peeks over the top edge of its stone without
// covering the number.
import { FrogMascot, type FrogMood } from '../../../components/branding/FrogMascot';
import { NumberPath } from '../../../components/shoes/NumberPath';
import { STEP } from '../../../components/shoes/NumberShoe';
import { MATH, NEUTRAL } from '../../../design/palette';

import { boardGeometry, LIFT, TILE, TILE_H } from './boardGeometry';

// The full-body frog (viewBox 0 -8 200 168): its sneakers' soles end 158
// units down the box (94%), centred at x = 100.
const BODY_W = STEP * 2.1;
const BODY_H = (BODY_W * 168) / 200;
const FEET = 158 / 168;
// The head (viewBox 0 0 124 92): chin at y = 86.
const HEAD_W = 38;
const HEAD_H = (HEAD_W * 92) / 124;
const CHIN = 86 / 92;
/** room above the stones for the frog and its hops */
const HEADROOM = { row: 84, hundred: 20 } as const;

export interface PathBoardProps {
  from: number;
  to: number;
  layout: 'row' | 'hundred';
  /** CSS px per stone, at most */
  stepPx: number;
  pos: number;
  /** footprints */
  visited: number[];
  /** hop arcs of this move: from `hopFrom` up to `pos` (row layout) */
  hopFrom: number | null;
  /** stones to mark with the die's dots (hint level 3+), in order */
  dots: number[];
  /** number the dots 1, 2, 3 … (hint level 5) */
  countDots: boolean;
  /** dashed ring: the confirmed prediction, or the option being chosen */
  ring: number | null;
  ringStrong: boolean;
  mood: FrogMood;
  jump: boolean;
  motion: boolean;
}

export function PathBoard({ from, to, layout, stepPx, pos, visited, hopFrom, dots, countDots, ring, ringStrong, mood, jump, motion }: PathBoardProps) {
  const g = boardGeometry(from, to, layout);
  const head = HEADROOM[layout];
  const k = stepPx / STEP;
  const cx = (v: number) => g.stone(v).x + TILE / 2;
  const top = (v: number) => g.stone(v).y;

  const hops: Array<[number, number]> = [];
  if (layout === 'row' && hopFrom !== null) for (let v = hopFrom; v < pos; v++) hops.push([v, v + 1]);

  const here = g.stone(pos);
  const frog = layout === 'row' ? { x: cx(pos) - BODY_W / 2, y: here.y - LIFT - FEET * BODY_H + 1 } : { x: cx(pos) - HEAD_W / 2, y: here.y + 9 - CHIN * HEAD_H };

  return (
    <div className={`sp-board sp-board--${layout}`} style={{ maxWidth: g.W * k }} data-pos={pos}>
      <div className="sp-board__frame">
        <div className="sp-board__sky" style={{ aspectRatio: `${g.W} / ${head}` }} />
        <NumberPath from={from} to={to} layout={layout} stepPx={stepPx} current={pos} visited={visited} title={`數鞋步道，從 ${from} 到 ${to}`} />
        <svg className="sp-board__overlay" viewBox={`0 ${-head} ${g.W} ${g.H + head}`} aria-hidden="true" focusable="false">
          {ring !== null && (
            <rect
              data-part="ring"
              x={g.stone(ring).x - 6}
              y={g.stone(ring).y - 6}
              width={TILE + 12}
              height={TILE_H + 12}
              rx={14}
              fill="none"
              stroke={ringStrong ? NEUTRAL.ink : NEUTRAL.grid}
              strokeWidth={2.5}
              strokeDasharray="6 5"
            />
          )}
          {hops.length > 0 && (
            <g data-part="hops" fill="none" stroke={NEUTRAL.ink} strokeWidth={2.5} strokeLinecap="round">
              {hops.map(([a, b]) => (
                <path key={a} d={`M${cx(a) + 3} ${top(a) - 4} Q${(cx(a) + cx(b)) / 2} ${top(a) - 34} ${cx(b) - 3} ${top(b) - 4}`} />
              ))}
            </g>
          )}
          {dots.map((v, i) =>
            layout === 'row' ? (
              <g key={v} data-part="die-dot">
                <circle cx={cx(v)} cy={top(v) - 14} r={countDots ? 9.5 : 7.5} fill={MATH.one} stroke={MATH.oneRim} strokeWidth={1.8} />
                {countDots && (
                  <text x={cx(v)} y={top(v) - 10} textAnchor="middle" fontSize={12} fontWeight={800} fill={NEUTRAL.ink} style={{ fontFamily: 'var(--font-num)' }}>
                    {i + 1}
                  </text>
                )}
              </g>
            ) : (
              <circle key={v} data-part="die-dot" cx={g.stone(v).x + TILE - 6.5} cy={top(v) + 6.5} r={4.6} fill={MATH.one} stroke={MATH.oneRim} strokeWidth={1.4} />
            ),
          )}
          <g className={motion ? 'sp-frog sp-frog--moving' : 'sp-frog'} style={{ transform: `translate(${frog.x}px, ${frog.y}px)` }} data-part="frog">
            <g key={motion ? pos : 0} className={motion ? 'sp-frog__hop' : undefined}>
              {layout === 'row' ? <FrogMascot pose={jump ? 'jump' : 'stand'} lively={false} mood={mood} size={BODY_W} /> : <FrogMascot mood={mood} size={HEAD_W} />}
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
