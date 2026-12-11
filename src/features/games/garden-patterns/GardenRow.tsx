// The garden bed of 接著種花 and its three plants.
// Construction (one plant cell = 100 × 200 viewBox units, soil top at y 170):
//   round 圓  white six-petal flower, cream centre, on a stem with one leaf
//   tulip 尖  lavender cup with three pointed tips, two blade leaves
//   leaf  葉  a sprout of three almond leaves (no flower)
// The three differ by SHAPE first (round / pointed cup / fan of leaves) and by
// colour second (white / lavender / green), scene colours only — never a MATH
// colour, so no plant can be read as a number. Every plant has a darker rim
// (≥ 3:1 on white) so it is seen on the white card.
// Empty places: a hole in the soil and a dashed plot; the plot the child is
// planting now is the green "go" wash. Parts that repeat are outlined with an
// ink frame (dashed when the part does not match the first one); small ink
// arrows point at places to compare. No text in the drawing.
import { FROG, NEUTRAL } from '../../../design/palette';
import { TONE } from '../../../components/scenes';
import type { PlantKind } from '../../../engine/math/gardenPatterns';

/** Plant rims: one shade darker than the scene colours they outline. */
export const GARDEN_RIM = {
  petal: NEUTRAL.grid, // white petals: 3.3:1 on white
  bloom: '#6F58A8', // lavender tulip: 5.6:1 on white
  leaf: '#5E9139', // leaves and stems: 4.1:1 on white
} as const;

const CELL = 100;
const SOIL = 170;

function Stem({ cx, top, leaf }: { cx: number; top: number; leaf?: 'left' | 'right' }) {
  const s = leaf === 'left' ? -1 : 1;
  return (
    <g>
      <rect x={cx - 4} y={top} width={8} height={SOIL + 4 - top} rx={4} fill={GARDEN_RIM.leaf} />
      {leaf && (
        <ellipse
          cx={cx + s * 20}
          cy={132}
          rx={19}
          ry={9}
          transform={`rotate(${s * -32} ${cx + s * 20} 132)`}
          fill={TONE.leaf}
          stroke={GARDEN_RIM.leaf}
          strokeWidth={3.5}
        />
      )}
    </g>
  );
}

function RoundPlant({ cx }: { cx: number }) {
  const cy = 66;
  const r = 36;
  const petals = Array.from({ length: 6 }, (_, i) => {
    const a = ((i * 60 - 90) * Math.PI) / 180;
    return { x: cx + r * 0.6 * Math.cos(a), y: cy + r * 0.6 * Math.sin(a) };
  });
  return (
    <g data-plant="round">
      <Stem cx={cx} top={cy} leaf="right" />
      {petals.map((p, i) => (
        <circle key={`o${i}`} cx={p.x} cy={p.y} r={r * 0.46 + 3.5} fill={GARDEN_RIM.petal} />
      ))}
      {petals.map((p, i) => (
        <circle key={`p${i}`} cx={p.x} cy={p.y} r={r * 0.46} fill={NEUTRAL.surface} />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.36} fill={FROG.belly} stroke={GARDEN_RIM.petal} strokeWidth={3} />
    </g>
  );
}

function TulipPlant({ cx }: { cx: number }) {
  const w = 60;
  const top = 34;
  const base = 80;
  const cup = [
    `M${cx - w / 2} ${top}`,
    `L${cx - w / 2} ${base}`,
    `A${w / 2} ${w / 2} 0 0 0 ${cx + w / 2} ${base}`,
    `L${cx + w / 2} ${top}`,
    `L${cx + w / 4} ${top + 20}`,
    `L${cx} ${top - 2}`,
    `L${cx - w / 4} ${top + 20}Z`,
  ].join('');
  return (
    <g data-plant="tulip">
      <Stem cx={cx} top={base + 10} />
      <path d={`M${cx - 4} ${SOIL}C${cx - 30} ${SOIL - 20} ${cx - 34} ${SOIL - 50} ${cx - 30} ${SOIL - 70}C${cx - 18} ${SOIL - 50} ${cx - 8} ${SOIL - 30} ${cx - 2} ${SOIL}Z`} fill={TONE.leaf} stroke={GARDEN_RIM.leaf} strokeWidth={3.5} strokeLinejoin="round" />
      <path d={`M${cx + 4} ${SOIL}C${cx + 30} ${SOIL - 20} ${cx + 34} ${SOIL - 50} ${cx + 30} ${SOIL - 70}C${cx + 18} ${SOIL - 50} ${cx + 8} ${SOIL - 30} ${cx + 2} ${SOIL}Z`} fill={TONE.leaf} stroke={GARDEN_RIM.leaf} strokeWidth={3.5} strokeLinejoin="round" />
      <path d={cup} fill={TONE.bloom} stroke={GARDEN_RIM.bloom} strokeWidth={4.5} strokeLinejoin="round" />
    </g>
  );
}

/** An almond leaf from the base point, `len` long, turned `deg` from straight up. */
function Leaf({ cx, by, len, deg, wide }: { cx: number; by: number; len: number; deg: number; wide: number }) {
  const d = `M0 0C${wide} ${-len * 0.3} ${wide} ${-len * 0.7} 0 ${-len}C${-wide} ${-len * 0.7} ${-wide} ${-len * 0.3} 0 0Z`;
  return (
    <g transform={`translate(${cx} ${by}) rotate(${deg})`}>
      <path d={d} fill={TONE.leaf} stroke={GARDEN_RIM.leaf} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M0 -6L0 ${-len + 12}`} stroke={GARDEN_RIM.leaf} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

function LeafPlant({ cx }: { cx: number }) {
  return (
    <g data-plant="leaf">
      <rect x={cx - 4} y={128} width={8} height={SOIL + 4 - 128} rx={4} fill={GARDEN_RIM.leaf} />
      <Leaf cx={cx - 2} by={136} len={64} deg={-36} wide={17} />
      <Leaf cx={cx + 2} by={136} len={64} deg={36} wide={17} />
      <Leaf cx={cx} by={132} len={98} deg={0} wide={22} />
    </g>
  );
}

export function PlantShape({ kind, cx }: { kind: PlantKind; cx: number }) {
  if (kind === 'round') return <RoundPlant cx={cx} />;
  if (kind === 'tulip') return <TulipPlant cx={cx} />;
  return <LeafPlant cx={cx} />;
}

/** One plant with a little soil, for a plant button. */
export function PlantPicture({ kind, height = 72 }: { kind: PlantKind; height?: number }) {
  return (
    <svg className="gp-pic" viewBox="0 0 100 196" height={height} width={(height * 100) / 196} aria-hidden="true" focusable="false">
      <rect x={6} y={SOIL - 2} width={88} height={22} rx={11} fill={TONE.woodDeep} />
      <PlantShape kind={kind} cx={50} />
    </svg>
  );
}

/** A short run of plants (a part of the row), for the 哪一段 buttons. */
export function PlantRun({ kinds, height = 64 }: { kinds: PlantKind[]; height?: number }) {
  const w = kinds.length * CELL;
  return (
    <svg className="gp-pic" viewBox={`0 0 ${w} 196`} height={height} width={(height * w) / 196} aria-hidden="true" focusable="false">
      <rect x={4} y={SOIL - 2} width={w - 8} height={22} rx={11} fill={TONE.woodDeep} />
      {kinds.map((k, i) => (
        <PlantShape key={i} kind={k} cx={i * CELL + 50} />
      ))}
    </svg>
  );
}

export interface RowFrame {
  from: number;
  /** last cell, inclusive */
  to: number;
  dashed?: boolean;
}

export function GardenRow({
  cells,
  active,
  wrong,
  frames = [],
  arrows = [],
  label,
}: {
  /** the row on the stage; null = an empty place */
  cells: (PlantKind | null)[];
  /** the empty place being planted now */
  active?: number;
  /** a plant that does not fit, standing in its place until 重新選 */
  wrong?: { index: number; kind: PlantKind };
  frames?: RowFrame[];
  /** cells to point at (compare these) */
  arrows?: number[];
  label: string;
}) {
  const w = cells.length * CELL;
  return (
    <svg className="gp-row" viewBox={`-14 -34 ${w + 28} 238`} role="img" aria-label={label} data-cells={cells.length}>
      <rect x={-8} y={SOIL - 4} width={w + 16} height={30} rx={15} fill={TONE.woodDeep} />
      {cells.map((k, i) => {
        const cx = i * CELL + 50;
        if (wrong && wrong.index === i)
          return (
            <g key={i} data-cell={i} data-state="wrong">
              <PlantShape kind={wrong.kind} cx={cx} />
              <rect x={i * CELL + 6} y={22} width={CELL - 12} height={150} rx={22} fill="none" stroke={NEUTRAL.ink} strokeWidth={4} strokeDasharray="10 8" strokeLinecap="round" />
            </g>
          );
        if (k) return <g key={i} data-cell={i} data-state="plant"><PlantShape kind={k} cx={cx} /></g>;
        const now = i === active;
        return (
          <g key={i} data-cell={i} data-state={now ? 'active' : 'empty'}>
            <rect x={i * CELL + 12} y={30} width={CELL - 24} height={132} rx={20} fill={now ? FROG.soft : NEUTRAL.surface} stroke={now ? FROG.rim : NEUTRAL.grid} strokeWidth={now ? 4 : 3} strokeDasharray="9 7" strokeLinecap="round" />
            <ellipse cx={cx} cy={SOIL + 4} rx={26} ry={7} fill={TONE.woodDark} />
          </g>
        );
      })}
      {frames.map((f, k) => (
        <rect
          key={`f${k}`}
          data-frame={f.dashed ? 'dashed' : 'solid'}
          x={f.from * CELL + 4}
          y={14}
          width={(f.to - f.from + 1) * CELL - 8}
          height={186}
          rx={26}
          fill="none"
          stroke={NEUTRAL.ink}
          strokeWidth={5}
          strokeDasharray={f.dashed ? '12 10' : undefined}
          strokeLinecap="round"
        />
      ))}
      {arrows.map((i) => (
        <path key={`a${i}`} data-arrow={i} d={`M${i * CELL + 36} -30H${i * CELL + 64}L${i * CELL + 50} -8Z`} fill={NEUTRAL.ink} stroke={NEUTRAL.ink} strokeWidth={4} strokeLinejoin="round" />
      ))}
    </svg>
  );
}
