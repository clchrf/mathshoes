import { FROG, MATH, NEUTRAL } from '../../design/palette';
import { DEFAULT_UNIT, r2, svgA11y, type UnitTone, type UnitVariant } from './geometry';

// UnitDot — one counting ball, or one "one" of place value. Construction
// (d = diameter):
//   solid: a flat disc with a rim 0.075d (3.4:1 or more on white)
//   ring:  group B — a hollow ring (0.11d) on white with a centre dot (0.3d).
//          Differs by SHAPE, not only color.
//   ghost: dashed rim circle, no fill — "a unit used to be here"
//   crossed: the unit plus an ink slash — "this one is being taken away"
//   counted: an ink tick across the unit — counting one by one
// Colour (owner decision 2026-12-25, one meaning per colour):
//   tone 'count' (default): the plain 圓球 for "how many" — brand green
//     (FROG.body, FROG.rim rim; group B ring and dot in FROG.deep)
//   tone 'place': a "one" where place value is the point (ones | tens |
//     hundreds) — MATH.one yellow, beside blue tens and coral hundreds
// Everything is drawn inside a d×d box centred on (cx, cy).

const TONES = {
  count: { fill: FROG.body, rim: FROG.rim, ringFill: NEUTRAL.surface, ring: FROG.deep },
  place: { fill: MATH.one, rim: MATH.oneRim, ringFill: MATH.oneSoft, ring: MATH.oneRim },
} as const;

export interface UnitShapeProps {
  cx: number;
  cy: number;
  /** diameter in px */
  d: number;
  variant?: UnitVariant;
  counted?: boolean;
  crossed?: boolean;
  /** fill-order index, exposed for tests and hit-testing */
  index?: number;
  /** 'count' (default): a green counting ball; 'place': a yellow "one" of place value */
  tone?: UnitTone;
}

export function UnitShape({ cx, cy, d, variant = 'solid', counted, crossed, index, tone = 'count' }: UnitShapeProps) {
  const c = TONES[tone];
  const rimW = Math.max(1.5, d * 0.075);
  const ringW = Math.max(2, d * 0.11);
  const tickW = Math.max(2, d * 0.11);
  const k = d / 2;
  let body;
  if (variant === 'solid') {
    body = <circle cx={r2(cx)} cy={r2(cy)} r={r2(k - rimW / 2)} fill={c.fill} stroke={c.rim} strokeWidth={r2(rimW)} />;
  } else if (variant === 'ring') {
    body = (
      <>
        <circle cx={r2(cx)} cy={r2(cy)} r={r2(k - ringW / 2)} fill={c.ringFill} stroke={c.ring} strokeWidth={r2(ringW)} />
        <circle cx={r2(cx)} cy={r2(cy)} r={r2(d * 0.15)} fill={c.ring} />
      </>
    );
  } else {
    // 12 even dashes regardless of size (pathLength normalises the circle)
    body = (
      <circle
        cx={r2(cx)}
        cy={r2(cy)}
        r={r2(k - rimW / 2)}
        fill="none"
        stroke={c.rim}
        strokeWidth={r2(rimW)}
        pathLength={24}
        strokeDasharray="1 1"
        strokeLinecap="round"
      />
    );
  }
  return (
    <g data-unit={variant} data-tone={tone} data-index={index} data-counted={counted ? '' : undefined} data-crossed={crossed ? '' : undefined}>
      {body}
      {crossed && (
        <path
          d={`M${r2(cx - 0.42 * d)} ${r2(cy + 0.42 * d)}L${r2(cx + 0.42 * d)} ${r2(cy - 0.42 * d)}`}
          stroke={NEUTRAL.ink}
          strokeWidth={r2(tickW)}
          strokeLinecap="round"
          fill="none"
        />
      )}
      {counted && (
        <path
          d={`M${r2(cx - 0.25 * d)} ${r2(cy + 0.02 * d)}L${r2(cx - 0.07 * d)} ${r2(cy + 0.2 * d)}L${r2(cx + 0.27 * d)} ${r2(cy - 0.19 * d)}`}
          stroke={NEUTRAL.ink}
          strokeWidth={r2(tickW)}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
    </g>
  );
}

export interface UnitDotProps {
  variant?: UnitVariant;
  /** diameter in CSS px (default 28) */
  size?: number;
  counted?: boolean;
  crossed?: boolean;
  /** shorthand for variant="ghost" */
  ghost?: boolean;
  title?: string;
  speak?: string;
  className?: string;
  /** 'count' (default): a green counting ball; 'place': a yellow "one" of place value */
  tone?: UnitTone;
}

/** A single counting ball (or, with tone="place", a "one" of place value). */
export function UnitDot({ variant = 'solid', size = DEFAULT_UNIT, counted, crossed, ghost, title, speak, className, tone }: UnitDotProps) {
  // the slash runs corner to corner (±0.42d) so it stays inside the d×d box
  const s = size;
  return (
    <svg width={r2(s)} height={r2(s)} viewBox={`0 0 ${r2(s)} ${r2(s)}`} className={className} {...svgA11y(title, speak)}>
      <UnitShape cx={s / 2} cy={s / 2} d={size} variant={ghost ? 'ghost' : variant} counted={counted} crossed={crossed} index={0} tone={tone} />
    </svg>
  );
}
