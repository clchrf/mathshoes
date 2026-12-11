import { NEUTRAL } from '../../design/palette';
import { DICE_PIPS, r2, svgA11y } from './geometry';

// Dice — a die face, 1–6, seen straight on. Construction (s = size):
//   white rounded square (corner 0.2s), NEUTRAL.grid rim 0.05s (3.3:1)
//   pips: ink discs, diameter 0.19s, on a 3×3 grid at 0.25s / 0.5s / 0.75s
//   Standard nested faces: 3 = 2 + centre, 5 = 4 + centre, 6 = two columns
//   of three. Pips are ink, not yellow: a die is a symbol of a number, not
//   a set of "ones" to add to the units on screen.

export interface DiceProps {
  /** 1–6 */
  value: number;
  /** side length in CSS px (default 64) */
  size?: number;
  title?: string;
  speak?: string;
  className?: string;
}

export function DiceShape({ value, s, ox = 0, oy = 0 }: { value: number; s: number; ox?: number; oy?: number }) {
  const v = Math.min(6, Math.max(1, Math.round(value)));
  const rim = Math.max(1.5, s * 0.05);
  const inset = rim / 2;
  return (
    <g data-dice={v}>
      <rect x={r2(ox + inset)} y={r2(oy + inset)} width={r2(s - rim)} height={r2(s - rim)} rx={r2(s * 0.2)} fill={NEUTRAL.surface} stroke={NEUTRAL.grid} strokeWidth={r2(rim)} />
      {DICE_PIPS[v].map(([c, r], i) => (
        <circle key={i} data-pip="" cx={r2(ox + s * (0.25 + c * 0.25))} cy={r2(oy + s * (0.25 + r * 0.25))} r={r2(s * 0.095)} fill={NEUTRAL.ink} />
      ))}
    </g>
  );
}

export function Dice({ value, size = 64, title, speak, className }: DiceProps) {
  const s = r2(size);
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} className={className} {...svgA11y(title, speak)}>
      <DiceShape value={value} s={size} />
    </svg>
  );
}
