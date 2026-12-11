import { NEUTRAL } from '../../design/palette';
import { COIN } from './colors';
import { r2, svgA11y } from './geometry';

// Coin — play-money New Taiwan dollar coins (NOT replicas of real artwork).
// Construction (D = size of the 50, the largest):
//   relative diameters follow the real coins (20 / 22 / 26 / 28 mm), so a
//   child's sense of "bigger coin" matches the real thing:
//     1 → 0.714D copper   5 → 0.786D silver   10 → 0.929D silver   50 → D gold
//   face: flat metal disc; rim 0.07d in the darker metal tone; one inner ring
//   at 0.78 radius (a minted-edge cue; no portraits, no flowers, no reeding
//   dots — dots would be counted by children).
//   numeral: centred, var(--font-num), extra-bold, ink (≥ 6:1 on every metal).
// Meaning is never metal color alone: the size and the numeral differ too.

export type CoinValue = 1 | 5 | 10 | 50;

const SPEC: Record<CoinValue, { ratio: number; face: string; rim: string }> = {
  1: { ratio: 20 / 28, face: COIN.copper, rim: COIN.copperRim },
  5: { ratio: 22 / 28, face: COIN.silver, rim: COIN.silverRim },
  10: { ratio: 26 / 28, face: COIN.silver, rim: COIN.silverRim },
  50: { ratio: 1, face: COIN.gold, rim: COIN.goldRim },
};

export const COIN_VALUES: CoinValue[] = [1, 5, 10, 50];

/** Rendered diameter of a coin when the 50-dollar coin is `size` px. */
export const coinDiameter = (value: CoinValue, size: number) => size * SPEC[value].ratio;

export interface CoinProps {
  value: CoinValue;
  /** diameter of the LARGEST coin (50) in CSS px, default 72; others scale
   *  down from it so coins drawn with the same size keep true proportions */
  size?: number;
  title?: string;
  speak?: string;
  className?: string;
}

export function CoinShape({ value, d, cx, cy }: { value: CoinValue; d: number; cx: number; cy: number }) {
  const { face, rim } = SPEC[value];
  const rimW = Math.max(2, d * 0.07);
  const R = d / 2;
  const digits = String(value).length;
  const fontSize = digits === 1 ? d * 0.5 : d * 0.4;
  return (
    <g data-coin={value}>
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(R - rimW / 2)} fill={face} stroke={rim} strokeWidth={r2(rimW)} />
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(R * 0.76)} fill="none" stroke={rim} strokeWidth={r2(Math.max(1.25, d * 0.025))} />
      <text
        x={r2(cx)}
        y={r2(cy)}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={r2(fontSize)}
        fontWeight={800}
        fill={NEUTRAL.ink}
        style={{ fontFamily: 'var(--font-num)', letterSpacing: digits > 1 ? '-0.04em' : undefined }}
      >
        {value}
      </text>
    </g>
  );
}

export function Coin({ value, size = 72, title, speak, className }: CoinProps) {
  const d = coinDiameter(value, size);
  const s = r2(d);
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} className={className} {...svgA11y(title, speak)}>
      <CoinShape value={value} d={d} cx={d / 2} cy={d / 2} />
    </svg>
  );
}
