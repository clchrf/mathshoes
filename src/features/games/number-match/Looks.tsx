// The three looks of one number for 同一個數: a numeral, a ten-frame of
// yellow units (MATH.one, round = a unit), and a 0–10 number line with the
// frog standing on one spot. Drawn as SVG with fixed proportions so a card
// can be small; every picture is aria-hidden — the option / caption around
// it carries the words (frameWords / lineWords), never the total.
import { FROG, NEUTRAL } from '../../../design/palette';
import { TenFrame } from '../../../components/manipulatives';

/** Ten-frame of k units (the shared manipulative). `fiveMark` outlines the top row of five (hint 3). */
export function MiniFrame({ k, size = 'md', fiveMark = false }: { k: number; size?: 'md' | 'lg'; fiveMark?: boolean }) {
  return (
    <span className={`nm-frame nm-frame--${size}${fiveMark ? ' is-five' : ''}`} aria-hidden="true">
      <TenFrame a={k} unit={size === 'lg' ? 40 : 22} />
    </span>
  );
}

/** A 0–10 number line, 0, 5 and 10 written; the frog's head marks spot k. `fiveMark` thickens the 5 tick (hint 3). */
export function MiniLine({ k, size = 'md', fiveMark = false }: { k: number; size?: 'md' | 'lg'; fiveMark?: boolean }) {
  const left = 14;
  const step = 22;
  const w = left * 2 + step * 10;
  const axisY = 38;
  const x = (v: number) => left + v * step;
  return (
    <svg className={`nm-line nm-line--${size}`} viewBox={`0 0 ${w} 64`} aria-hidden="true" focusable="false">
      <line x1={x(0)} y1={axisY} x2={x(10)} y2={axisY} stroke={NEUTRAL.ink} strokeWidth={2.2} strokeLinecap="round" />
      {Array.from({ length: 11 }, (_, v) => {
        const big = v === 0 || v === 5 || v === 10;
        return (
          <g key={v}>
            <line x1={x(v)} y1={axisY - (big ? 7 : 5)} x2={x(v)} y2={axisY + (big ? 7 : 5)} stroke={NEUTRAL.ink} strokeWidth={v === 5 && fiveMark ? 3.4 : big ? 2.2 : 1.6} />
            {big && (
              <text x={x(v)} y={axisY + 22} textAnchor="middle" className="nm-line__num" fill={NEUTRAL.ink}>
                {v}
              </text>
            )}
          </g>
        );
      })}
      {/* the frog's head, standing on spot k, with a small pointer to the tick */}
      <g transform={`translate(${x(k)} ${axisY - 17})`}>
        <path d="M0 9 L0 15" stroke={NEUTRAL.ink} strokeWidth={1.6} />
        <ellipse cx={0} cy={0} rx={10} ry={8} fill={FROG.body} stroke={FROG.rim} strokeWidth={1.6} />
        <circle cx={-5} cy={-7} r={3.4} fill={FROG.body} stroke={FROG.rim} strokeWidth={1.4} />
        <circle cx={5} cy={-7} r={3.4} fill={FROG.body} stroke={FROG.rim} strokeWidth={1.4} />
        <circle cx={-5} cy={-7} r={1.4} fill={NEUTRAL.ink} />
        <circle cx={5} cy={-7} r={1.4} fill={NEUTRAL.ink} />
      </g>
    </svg>
  );
}
