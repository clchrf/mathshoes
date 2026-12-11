// Shared flat-shape helpers for the place badges, the world map and the
// backdrops. Pure geometry: every helper returns a path string or a small
// group of flat-filled shapes. No gradients, filters, masks or text.
import { FROG, MATH, NEUTRAL, SCENE, SHOE } from '../../design/palette';
import { f, lilyPadPath } from './geometry';
import { TONE } from './sceneTones';

/**
 * A stepping stone of the number path, seen slightly from above: the same
 * equal rounded tile as NumberPath (SCENE.path), with a flat darker side and
 * a ring of deeper water. (x, y) is the center of the top face.
 */
export function Stone({ x, y, w, h, ring = true }: { x: number; y: number; w: number; h: number; ring?: boolean }) {
  const side = h * 0.3;
  const r = h * 0.38;
  return (
    <g>
      {ring && <rect x={x - w * 0.57} y={y - h * 0.32} width={w * 1.14} height={h * 1.1 + side} rx={r * 1.4} fill={SCENE.pondDeep} />}
      <rect x={x - w / 2} y={y - h / 2 + side} width={w} height={h} rx={r} fill={TONE.pathDeep} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={r} fill={SCENE.path} />
    </g>
  );
}

/** The bright lily pad at the end of the path (the frog's color = "go"). */
export function GoalPad({ x, y, rx, ry, ring = true }: { x: number; y: number; rx: number; ry: number; ring?: boolean }) {
  const lift = ry * 0.3;
  return (
    <g>
      {ring && <ellipse cx={x} cy={y + lift * 1.6} rx={rx * 1.15} ry={ry * 1.1} fill={SCENE.pondDeep} />}
      <path d={lilyPadPath(x, y + lift, rx, ry)} fill={FROG.rim} />
      <path d={lilyPadPath(x, y, rx, ry)} fill={FROG.body} />
    </g>
  );
}

/** A firefly: a flat ring of light and a yellow unit dot (it is countable). */
export function Firefly({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r * 2} fill={TONE.duskGlow} />
      <circle cx={x} cy={y} r={r} fill={MATH.one} />
    </g>
  );
}

/** A box of ten: pale-blue crate with a blue ten-bar on its side. */
export function TenBox({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const rim = Math.max(1.5, w * 0.07);
  const barH = h * 0.26;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={w * 0.12} fill={MATH.tenSoft} stroke={MATH.tenRim} strokeWidth={rim} />
      <rect x={x + w * 0.18} y={y + h / 2 - barH / 2} width={w * 0.64} height={barH} rx={barH / 2} fill={MATH.ten} />
    </g>
  );
}

/** Round flower (pattern A): six white petals around a cream center. */
export function RoundFlower({ x, y, r }: { x: number; y: number; r: number }) {
  const petals = Array.from({ length: 6 }, (_, i) => {
    const a = (i * 60 * Math.PI) / 180;
    return <circle key={i} cx={f(x + r * 0.62 * Math.cos(a))} cy={f(y + r * 0.62 * Math.sin(a))} r={r * 0.46} fill={NEUTRAL.surface} />;
  });
  return (
    <g>
      {petals}
      <circle cx={x} cy={y} r={r * 0.4} fill={FROG.belly} />
    </g>
  );
}

/** Tulip (pattern B): a lavender cup with three round tips. */
export function Tulip({ x, y, r }: { x: number; y: number; r: number }) {
  const w = r * 1.7;
  const top = y - r * 0.9;
  const d = [
    `M${f(x - w / 2)} ${f(top)}`,
    `L${f(x - w / 2)} ${f(y)}`,
    `A${f(w / 2)} ${f(w / 2)} 0 0 0 ${f(x + w / 2)} ${f(y)}`,
    `L${f(x + w / 2)} ${f(top)}`,
    `L${f(x + w / 4)} ${f(top + r * 0.45)}`,
    `L${f(x)} ${f(top)}`,
    `L${f(x - w / 4)} ${f(top + r * 0.45)}Z`,
  ].join('');
  return <path d={d} fill={TONE.bloom} stroke={TONE.bloom} strokeWidth={r * 0.22} strokeLinejoin="round" />;
}

/** A stem with one leaf, from (x, base) up to (x, top). */
export function Stem({ x, base, top, w, leaf = 'right' }: { x: number; base: number; top: number; w: number; leaf?: 'left' | 'right' }) {
  const mid = (base + top) / 2 + (base - top) * 0.12;
  const s = leaf === 'right' ? 1 : -1;
  const lx = x + s * w * 2;
  return (
    <g fill={TONE.leaf}>
      <rect x={x - w / 2} y={top} width={w} height={base - top} rx={w / 2} />
      <ellipse cx={lx} cy={mid} rx={w * 2.1} ry={w * 0.95} transform={`rotate(${s * -30} ${lx} ${mid})`} />
    </g>
  );
}

/** Rounded-corner polygon helper: a filled path stroked in the same color. */
export function Soft({ d, fill, r }: { d: string; fill: string; r: number }) {
  return <path d={d} fill={fill} stroke={fill} strokeWidth={r} strokeLinejoin="round" />;
}

/** A small shoe for the shop sign / window: white upper, ink outline, green lace. */
export function SignShoe({ x, y, w }: { x: number; y: number; w: number }) {
  // drawn on a 24-unit box like the shoe icon, then scaled
  const s = w / 18;
  return (
    <g transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}>
      <path
        d="M0 11V1.6A1 1 0 0 1 1.3.65L5 1.9l5.6 3.1c.75.4 1.5.7 2.3.9 2 .5 3.6 1.7 3.6 3.3V11a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1z"
        fill={SHOE.upper}
        stroke={SHOE.outline}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <path d="M0 8.6h16.5" stroke={SHOE.outline} strokeWidth={1.4} />
      <path d="M7 3.3l-.9 1.7M9.6 4.7l-.9 1.7" stroke={SHOE.lace} strokeWidth={1.4} strokeLinecap="round" />
    </g>
  );
}
