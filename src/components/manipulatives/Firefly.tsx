import { MATH, NEUTRAL, SCENE } from '../../design/palette';
import { FIREFLY } from './colors';
import { DEFAULT_UNIT, TEN_GAP, r2, svgA11y } from './geometry';

// Firefly — for night "flash" subitizing games. The LIGHT is the unit:
//   on:  a solid MATH.one disc with the unit rim, the same size as a UnitDot,
//        on a flat warm halo disc 1.56d wide (glow without blur)
//   off: the same disc as an outline only (NEUTRAL.grid, 3.5:1 on dusk)
//   So lit vs off differs by fill AND halo, not by color alone.
// Construction (d = light diameter, origin = light centre), drawn head-up and
// then turned -35° so each firefly fits a square cell:
//   a small beetle: oval wing-case body 0.5d × 0.72d with a centre seam, two
//   spread hind wings, a round head 0.38d (lighter, with two ink eyes) and
//   two curled antennae. Body/wings are low-contrast slate (2.3–2.9:1 on
//   dusk): present, but the lights carry the number.
// FireflyGroup puts the LIGHTS on a five-structure grid (rows of five, top
// row first, cell 2d) — a ten-frame drawn with light.

export interface FireflyShapeProps {
  cx: number;
  cy: number;
  d: number;
  lit: boolean;
  index?: number;
}

const TURN = -35;

export function FireflyShape({ cx, cy, d, lit, index }: FireflyShapeProps) {
  const s = (k: number) => r2(k * d);
  return (
    <g data-firefly="" data-lit={lit ? 'on' : 'off'} data-index={index} transform={`translate(${r2(cx)} ${r2(cy)})`}>
      {lit && <circle r={s(0.78)} fill={FIREFLY.halo} />}
      <g transform={`rotate(${TURN})`}>
        <ellipse cx={s(-0.31)} cy={s(-0.76)} rx={s(0.13)} ry={s(0.31)} transform={`rotate(-48 ${s(-0.31)} ${s(-0.76)})`} fill={FIREFLY.wing} />
        <ellipse cx={s(0.31)} cy={s(-0.76)} rx={s(0.13)} ry={s(0.31)} transform={`rotate(48 ${s(0.31)} ${s(-0.76)})`} fill={FIREFLY.wing} />
        <path d={`M${s(-0.07)} ${s(-1.24)}Q${s(-0.1)} ${s(-1.46)} ${s(-0.3)} ${s(-1.5)}`} fill="none" stroke={FIREFLY.head} strokeWidth={s(0.05)} strokeLinecap="round" />
        <path d={`M${s(0.07)} ${s(-1.24)}Q${s(0.1)} ${s(-1.46)} ${s(0.3)} ${s(-1.5)}`} fill="none" stroke={FIREFLY.head} strokeWidth={s(0.05)} strokeLinecap="round" />
        <ellipse cy={s(-0.7)} rx={s(0.25)} ry={s(0.36)} fill={FIREFLY.body} />
        <line x1={0} y1={s(-0.42)} x2={0} y2={s(-0.98)} stroke={SCENE.dusk} strokeWidth={s(0.035)} strokeLinecap="round" />
        <circle cy={s(-1.1)} r={s(0.19)} fill={FIREFLY.head} />
        <circle cx={s(-0.075)} cy={s(-1.12)} r={s(0.04)} fill={NEUTRAL.ink} />
        <circle cx={s(0.075)} cy={s(-1.12)} r={s(0.04)} fill={NEUTRAL.ink} />
      </g>
      {lit ? (
        <circle data-light="on" r={s(0.5 - 0.0375)} fill={MATH.one} stroke={MATH.oneRim} strokeWidth={s(0.075)} />
      ) : (
        <circle data-light="off" r={s(0.5 - 0.045)} fill={SCENE.dusk} stroke={NEUTRAL.grid} strokeWidth={s(0.09)} />
      )}
    </g>
  );
}

/** Space a firefly needs around its light centre (head reaches up-left). */
const EXTENT = { left: 1.15, right: 0.82, top: 1.45, bottom: 0.82 };

export interface FireflyProps {
  lit?: boolean;
  /** light diameter in CSS px (default 28, same as a unit) */
  size?: number;
  title?: string;
  speak?: string;
  className?: string;
}

export function Firefly({ lit = true, size = DEFAULT_UNIT, title, speak, className }: FireflyProps) {
  const w = r2((EXTENT.left + EXTENT.right) * size);
  const h = r2((EXTENT.top + EXTENT.bottom) * size);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} {...svgA11y(title, speak)}>
      <FireflyShape cx={EXTENT.left * size} cy={EXTENT.top * size} d={size} lit={lit} index={0} />
    </svg>
  );
}

export interface FireflyGroupProps {
  /** how many lights are on (filled in five-structure order) */
  lit: number;
  /** how many fireflies in all (default 10) */
  total?: number;
  /** or exactly which ones are on (fill-order indices); overrides `lit` */
  litIndices?: readonly number[];
  /** light diameter in CSS px (default 28) */
  unit?: number;
  /** draw the dusk night panel behind (default false: the page provides it) */
  night?: boolean;
  title?: string;
  speak?: string;
  className?: string;
}

/** Cell pitch between firefly lights, as a multiple of the light diameter. */
export const FIREFLY_PITCH = 2;

export function fireflyCenter(i: number, d: number) {
  const P = FIREFLY_PITCH * d;
  const ten = Math.floor(i / 10);
  const w = i % 10;
  return {
    x: EXTENT.left * d + ten * (5 + TEN_GAP) * P + (w % 5) * P,
    y: EXTENT.top * d + Math.floor(w / 5) * P,
  };
}

export function FireflyGroup({ lit, total = 10, litIndices, unit = DEFAULT_UNIT, night, title, speak, className }: FireflyGroupProps) {
  const d = unit;
  const P = FIREFLY_PITCH * d;
  const tens = Math.max(1, Math.ceil(total / 10));
  const rows = total > 5 || tens > 1 ? 2 : 1;
  const cols = tens > 1 ? 5 : Math.min(5, total);
  const m = night ? 0.4 * d : 0;
  const width = (EXTENT.left + EXTENT.right) * d + (tens - 1) * (5 + TEN_GAP) * P + (cols - 1) * P + m * 2;
  const height = (EXTENT.top + EXTENT.bottom) * d + (rows - 1) * P + m * 2;
  const on = new Set(litIndices ?? Array.from({ length: Math.max(0, Math.min(total, lit)) }, (_, i) => i));
  const w = r2(width);
  const h = r2(height);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} {...svgA11y(title, speak)}>
      {night && <rect width={w} height={h} rx={r2(d * 0.6)} fill={SCENE.dusk} />}
      {Array.from({ length: total }, (_, i) => {
        const c = fireflyCenter(i, d);
        return <FireflyShape key={i} index={i} cx={c.x + m} cy={c.y + m} d={d} lit={on.has(i)} />;
      })}
    </svg>
  );
}
