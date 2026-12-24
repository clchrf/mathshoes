import { NEUTRAL } from '../../design/palette';
import { BILL } from './colors';
import { svgA11y } from './geometry';

// PlayBill — a play bill of 100, 500 or 1000 元 (NOT a replica of a real
// banknote): a flat rectangle, a dashed inner frame, a white oval and the
// numeral. No portrait, no artwork, no issuer or bank name, no security
// features, and not the real notes' colours: pale paper tints of our own.
// Values are told apart without colour: the big numeral, and the length (a
// 500 is longer than a 100, a 1000 longer still, as real notes grow with
// their value). The long rectangle tells a bill from the round coins.

export type BillValue = 100 | 500 | 1000;

/** Width ÷ height of each bill. */
const RATIO: Record<BillValue, number> = { 100: 2, 500: 2.2, 1000: 2.4 };

/** Rendered width of a bill `height` px tall. */
export const billWidth = (value: BillValue, height: number) => Math.round(height * RATIO[value]);

export interface PlayBillProps {
  /** 100 (default), 500 or 1000 */
  value?: BillValue;
  /** height in CSS px; the width grows with the value (2×, 2.2×, 2.4× the height) */
  height?: number;
  title?: string;
  speak?: string;
  className?: string;
}

export function PlayBill({ value = 100, height = 48, title, speak, className }: PlayBillProps) {
  const h = height;
  const w = billWidth(value, h);
  const digits = String(value).length;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} data-bill={value} {...svgA11y(title, speak)}>
      <rect x={1.25} y={1.25} width={w - 2.5} height={h - 2.5} rx={6} fill={BILL[value]} stroke={NEUTRAL.ink} strokeWidth={2.5} />
      <rect x={6} y={6} width={w - 12} height={h - 12} rx={3} fill="none" stroke={NEUTRAL.grid} strokeWidth={1.6} strokeDasharray="4 3" />
      <ellipse cx={w / 2} cy={h / 2} rx={w * 0.3} ry={h * 0.3} fill={NEUTRAL.surface} />
      <text
        x={w / 2}
        y={h / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={h * (digits > 3 ? 0.38 : 0.42)}
        fontWeight={800}
        fill={NEUTRAL.ink}
        style={{ fontFamily: 'var(--font-num)', letterSpacing: digits > 3 ? '-0.03em' : undefined }}
      >
        {value}
      </text>
    </svg>
  );
}
