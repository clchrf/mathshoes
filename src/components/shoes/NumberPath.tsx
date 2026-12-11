// 數鞋步道 — the linear number path. A straight row of EQUAL stepping
// stones, smaller numbers on the LEFT and larger on the RIGHT (linear number
// board games: Siegler & Ramani). Each stone is exactly one STEP wide, the
// same unit the number shoes are built on, so an n-shoe placed on the path
// covers exactly n stones and its toe stops on the number it reaches.
//
// Layouts
// - "row" (default 0–10): one straight row. Works up to about 20 stones; by
//   default the path scales down to fit its container (never above stepPx),
//   so the whole line is always visible at once.
// - "hundred" (default 1–100): ten rows of ten, left→right then the next row,
//   like a hundred chart. Each row is exactly one 10-shoe long. When `from`
//   is 0 the 0 stone sits as a round start stone before 1.
//
// Every 5th stone has a thin rim and every 10th a strong ink rim (edge
// weight, not only color), like the longer ticks on a ruler. Visited stones
// get a small footprint below them; the current stone gets a ring.
import type { CharacterMood } from '../characters/types';
import { FROG, NEUTRAL, SCENE } from '../../design/palette';
import { numberToChinese } from '../../engine/math/numbers';
import { FrogMascot } from '../branding/FrogMascot';
import { SHOE_H, STEP } from './NumberShoe';
import { ShoeTrainArt } from './ShoeTrain';

export interface PathJump {
  from: number;
  to: number;
}

export interface PathTrain {
  /** the first stone the heel covers (a 3-shoe at 1 covers 1, 2, 3) */
  start: number;
  sizes: number[];
  /** 0 = standing on the path, 1 = the row above it, … */
  row?: number;
  mood?: CharacterMood;
  packed?: boolean;
}

export interface NumberPathProps {
  from?: number;
  to?: number;
  layout?: 'row' | 'hundred';
  /** CSS px per stone (the maximum size when `fit`) */
  stepPx?: number;
  /** scale down to the container width (default true) */
  fit?: boolean;
  /** highlighted stone */
  current?: number | null;
  /** stones that show a footprint */
  visited?: number[];
  /** frog head standing on this stone (row layout) */
  frogAt?: number | null;
  /** hop arcs above the path, stone center to stone center (row layout) */
  jumps?: PathJump[];
  /** shoes standing on the path, heel-to-toe (row layout) */
  trains?: PathTrain[];
  /** accessible name; defaults to "數鞋步道，從 0 到 10" */
  title?: string;
  className?: string;
}

const GAP = 4; // space between stones
const TILE = STEP - GAP; // stone width
const TILE_H = 38;
const ROW_GAP = 10; // hundred layout: space between rows
const LIFT = 2; // shoes and the frog stand this far above the stones
const TRAIN_GAP = 6;
const SKY = 64; // room for the frog and hop arcs

// Visited stones get a small footprint just below them, pointing right (the
// way the frog travels). Grid grey: a state marker must stay visible (3.3:1).
const PRINT_H = 11;
function Footprint({ cx, y }: { cx: number; y: number }) {
  return (
    <g data-part="footprint" fill={NEUTRAL.grid}>
      <ellipse cx={cx + 2.2} cy={y} rx={4.6} ry={2.7} />
      <circle cx={cx - 5} cy={y} r={2.2} />
    </g>
  );
}

type Mark = 'ten' | 'five' | 'none';
const markOf = (v: number): Mark => (v !== 0 && v % 10 === 0 ? 'ten' : v !== 0 && v % 5 === 0 ? 'five' : 'none');

function Stone({ v, x, y, current, visited, round }: { v: number; x: number; y: number; current: boolean; visited: boolean; round?: boolean }) {
  const mark = markOf(v);
  const stroke = mark === 'ten' ? NEUTRAL.ink : mark === 'five' ? NEUTRAL.grid : undefined;
  const sw = mark === 'ten' ? 2.5 : mark === 'five' ? 2 : 0;
  const digits = String(v).length;
  const fontSize = digits >= 3 ? 14 : 18;
  const cx = x + TILE / 2;
  return (
    <g data-part="stone" data-value={v} data-mark={mark} data-current={current || undefined} data-speak={numberToChinese(v)} data-speak-kind="content">
      {current && (
        <rect x={x - 4} y={y - 4} width={TILE + 8} height={TILE_H + 8} rx={13} fill="none" stroke={FROG.deep} strokeWidth={3} data-part="current-ring" />
      )}
      {round ? (
        <circle cx={cx} cy={y + TILE_H / 2} r={TILE_H / 2 - 0.5} fill={current ? FROG.soft : SCENE.path} stroke={NEUTRAL.grid} strokeWidth={2} strokeDasharray="3 4" />
      ) : (
        <rect
          x={x + sw / 2}
          y={y + sw / 2}
          width={TILE - sw}
          height={TILE_H - sw}
          rx={9}
          fill={current ? FROG.soft : SCENE.path}
          stroke={stroke}
          strokeWidth={sw || undefined}
        />
      )}
      {visited && <Footprint cx={cx} y={y + TILE_H + 5.5} />}
      <text
        x={cx}
        y={y + TILE_H / 2 + fontSize * 0.36}
        textAnchor="middle"
        fontSize={fontSize}
        fontWeight={mark === 'none' ? 700 : 800}
        fill={NEUTRAL.ink}
        style={{ fontFamily: 'var(--font-num)' }}
      >
        {v}
      </text>
    </g>
  );
}

/** arc peak height (units) for a hop spanning `steps` stones */
const arcPeak = (steps: number) => Math.min(SKY - 34, 12 + Math.abs(steps) * 9);

export function NumberPath({
  from,
  to,
  layout = 'row',
  stepPx = 40,
  fit = true,
  current = null,
  visited = [],
  frogAt = null,
  jumps = [],
  trains = [],
  title,
  className,
}: NumberPathProps) {
  const hundred = layout === 'hundred';
  const lo = from ?? (hundred ? 1 : 0);
  const hi = to ?? (hundred ? 100 : 10);
  const label = title ?? `數鞋步道，從${lo}到${hi}`;
  const seen = new Set(visited);
  const k = stepPx / STEP;

  if (hundred) {
    const start = lo <= 0 ? 1 : 0; // a start-stone column before 1
    const first = Math.max(1, lo);
    const rows = Math.ceil(hi / 10);
    const firstRow = Math.floor((first - 1) / 10);
    const W = (10 + start) * STEP;
    const H = (rows - firstRow) * (TILE_H + ROW_GAP) - ROW_GAP + 2 + (visited.length ? PRINT_H - 2 : 0);
    const stones = [];
    if (start) stones.push(<Stone key={0} v={0} x={GAP / 2} y={1} current={current === 0} visited={seen.has(0)} round />);
    for (let v = first; v <= hi; v++) {
      const r = Math.floor((v - 1) / 10) - firstRow;
      const c = ((v - 1) % 10) + start;
      stones.push(<Stone key={v} v={v} x={c * STEP + GAP / 2} y={r * (TILE_H + ROW_GAP) + 1} current={current === v} visited={seen.has(v)} />);
    }
    return (
      <svg
        className={['number-path', 'number-path--hundred', className].filter(Boolean).join(' ')}
        viewBox={`0 0 ${W} ${H}`}
        width={fit ? '100%' : W * k}
        height={fit ? undefined : H * k}
        style={fit ? { maxWidth: W * k, height: 'auto' } : undefined}
        role="img"
        aria-label={label}
        data-layout="hundred"
      >
        {stones}
      </svg>
    );
  }

  const count = hi - lo + 1;
  const W = count * STEP;
  const trainRows = trains.length ? Math.max(...trains.map((t) => t.row ?? 0)) + 1 : 0;
  const trainsH = trainRows * (SHOE_H + TRAIN_GAP);
  const sky = jumps.length || frogAt !== null ? SKY : 0;
  const tilesY = sky + trainsH + LIFT + 1;
  const H = tilesY + TILE_H + 2 + (visited.length ? PRINT_H : 0);
  const cx = (v: number) => (v - lo) * STEP + STEP / 2;
  const ground = tilesY - LIFT - trainsH; // where the frog stands and hops land
  const frogW = STEP * 1.05;
  const frogH = (frogW * 92) / 124;
  return (
    <svg
      className={['number-path', className].filter(Boolean).join(' ')}
      viewBox={`0 0 ${W} ${H}`}
      width={fit ? '100%' : W * k}
      height={fit ? undefined : H * k}
      style={fit ? { maxWidth: W * k, height: 'auto' } : undefined}
      role="img"
      aria-label={label}
      data-layout="row"
    >
      {Array.from({ length: count }, (_, i) => {
        const v = lo + i;
        return <Stone key={v} v={v} x={i * STEP + GAP / 2} y={tilesY} current={current === v} visited={seen.has(v)} />;
      })}
      {trains.map((t, i) => {
        const r = t.row ?? 0;
        const y = tilesY - LIFT - (r + 1) * SHOE_H - r * TRAIN_GAP;
        return (
          <g key={i} transform={`translate(${(t.start - lo) * STEP} ${y})`}>
            <ShoeTrainArt sizes={t.sizes} mood={t.mood} packed={t.packed} />
          </g>
        );
      })}
      {jumps.length > 0 && (
        <g data-part="arcs" fill="none" stroke={NEUTRAL.ink} strokeWidth={2.5} strokeLinecap="round">
          {jumps.map((j, i) => {
            const a = cx(j.from);
            const b = cx(j.to);
            const h = arcPeak(j.to - j.from);
            return <path key={i} d={`M${a} ${ground - 1} Q${(a + b) / 2} ${ground - 1 - h * 2} ${b} ${ground - 1}`} strokeDasharray={j.to < j.from ? '6 5' : undefined} />;
          })}
        </g>
      )}
      {frogAt !== null && (
        <g transform={`translate(${cx(frogAt) - frogW / 2} ${ground - frogH + 1})`}>
          <FrogMascot size={frogW} mood="default" />
        </g>
      )}
    </svg>
  );
}
