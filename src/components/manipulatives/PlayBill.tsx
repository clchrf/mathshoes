import { NEUTRAL } from '../../design/palette';
import { svgA11y } from './geometry';

// PlayBill — a play 100 元 bill (NOT a replica of a real banknote): a flat
// rectangle, a dashed inner frame, a white oval and the numeral. No portrait,
// no artwork, no issuer or bank name, and not the real note's colour: a
// paper grey from the shared neutrals. The long rectangle and the numeral
// tell it from the coins (which are round), so meaning is never colour alone.

export interface PlayBillProps {
  /** height in CSS px; the bill is twice as wide */
  height?: number;
  title?: string;
  speak?: string;
  className?: string;
}

export function PlayBill({ height = 48, title, speak, className }: PlayBillProps) {
  const h = height;
  const w = Math.round(h * 2);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} data-bill="100" {...svgA11y(title, speak)}>
      <rect x={1.25} y={1.25} width={w - 2.5} height={h - 2.5} rx={6} fill={NEUTRAL.sunken} stroke={NEUTRAL.ink} strokeWidth={2.5} />
      <rect x={6} y={6} width={w - 12} height={h - 12} rx={3} fill="none" stroke={NEUTRAL.grid} strokeWidth={1.6} strokeDasharray="4 3" />
      <ellipse cx={w / 2} cy={h / 2} rx={w * 0.3} ry={h * 0.3} fill={NEUTRAL.surface} />
      <text x={w / 2} y={h / 2} textAnchor="middle" dominantBaseline="central" fontSize={h * 0.42} fontWeight={800} fill={NEUTRAL.ink} style={{ fontFamily: 'var(--font-num)' }}>
        100
      </text>
    </svg>
  );
}
