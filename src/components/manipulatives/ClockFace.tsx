import type { CSSProperties } from 'react';
import { NEUTRAL } from '../../design/palette';
import { r2, svgA11y } from './geometry';

// ClockFace — a play analogue clock (a math object, never a timer: it shows
// the time it is given, never the device's time, and nothing on it ticks).
// Construction (face radius R = 100, centre at 0,0):
//   white face, 4px ink rim; 60 thin minute ticks in the grid grey and 12
//   thick hour ticks in ink; the numerals 1–12 at 0.77R in the number font.
//   hour hand: SHORT and THICK, a 13px-wide pointer that stops at 0.54R,
//     inside the numerals;
//   minute hand: LONG and THIN, 4.4px wide, reaching the ticks (0.86R).
//   Both are ink: length, width and shape tell them apart, never colour.
//   No second hand.
// `minutes` is minutes past 12 o'clock and is NOT wrapped (14 o'clock = 840),
// so when it changes the hands turn the way time goes; with `animate` they
// turn once, gently (CSS, timed in --dur, so it is instant when motion is off).
// Hint marks (all dashed or shaded, so they never look like a hand):
//   hourHalo   a dashed frame around the hour hand
//   pointer    a dashed line from the hour hand out to the numerals
//   sector     the room between two numerals, shaded
//   ghostHour  a dashed hour hand at a whole hour (where it was at that hour)
//   ringNumber a dashed ring around one numeral
//   jumps      one-hour arcs outside the rim (needs `outer`), planned dashed or
//              done solid, each with an optional number
//   minuteLabels  the minutes the long hand shows at a numeral ('5', '10' …),
//              outside the rim (needs `outer`); '?' is a dashed ring with a ?,
//              `ring` circles one label (a number to look at)
//   tickDots   small dots just outside the rim at minute ticks (0–59): the
//              small steps to count
//   ghostMinute a dashed long hand at a minute (0–59): where it should go

export interface ClockJump {
  /** the hour the jump starts at (any whole number; 12 → 1 is from 12) */
  from: number;
  /** a number on the arc (1, 2, 3 …) */
  label?: number;
  /** dashed: a jump still to make */
  planned?: boolean;
}

export interface ClockMinuteLabel {
  /** the numeral (1–12) the label sits outside */
  at: number;
  /** '5', '10' … or '?' */
  text: string;
  /** a solid ring around it */
  ring?: boolean;
}

export interface ClockMarks {
  hourHalo?: boolean;
  pointer?: boolean;
  sector?: [number, number] | null;
  ghostHour?: number | null;
  ringNumber?: number | null;
  jumps?: ClockJump[];
  minuteLabels?: ClockMinuteLabel[];
  tickDots?: number[];
  ghostMinute?: number | null;
}

export interface ClockFaceProps {
  /** minutes past 12 o'clock (not wrapped) */
  minutes: number;
  /** rendered width and height in CSS px (CSS may scale it down) */
  size?: number;
  /** leave room outside the rim for jump arcs */
  outer?: boolean;
  marks?: ClockMarks;
  /** turn the hands once when `minutes` changes */
  animate?: boolean;
  title?: string;
  speak?: string;
  className?: string;
}

const R = 100;
const NUM_R = 77;
const JUMP_R = 114;
const LABEL_R = 116;
const DOT_R = 106;

/** A point at `deg` clockwise from 12 o'clock, radius r. */
function clockPoint(deg: number, r: number): { x: number; y: number } {
  const a = (deg * Math.PI) / 180;
  return { x: r2(r * Math.sin(a)), y: r2(-r * Math.cos(a)) };
}
/** Hour hand angle (degrees, not wrapped). */
const hourAngle = (minutes: number) => minutes / 2;
/** Minute hand angle (degrees, not wrapped). */
const minuteAngle = (minutes: number) => minutes * 6;

/** An arc at radius r from angle a0 to a1 (clockwise). */
function arcPath(r: number, a0: number, a1: number): string {
  const p0 = clockPoint(a0, r);
  const p1 = clockPoint(a1, r);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${large} 1 ${p1.x} ${p1.y}`;
}
/** A small arrowhead at angle `a` on a circle of radius r, pointing clockwise. */
function arrowHead(r: number, a: number, s = 7): string {
  const tip = clockPoint(a, r);
  const back = clockPoint(a - (s / r) * (180 / Math.PI), r - s * 0.7);
  const back2 = clockPoint(a - (s / r) * (180 / Math.PI), r + s * 0.7);
  return `M ${back.x} ${back.y} L ${tip.x} ${tip.y} L ${back2.x} ${back2.y}`;
}

const HOUR_HAND = 'M -6.5 10 L -6.5 -42 L 0 -54 L 6.5 -42 L 6.5 10 Z';
const MINUTE_HAND = 'M -2.2 15 L -2.2 -78 L 0 -86 L 2.2 -78 L 2.2 15 Z';

const turn = (deg: number, animate?: boolean): CSSProperties => ({
  transform: `rotate(${r2(deg)}deg)`,
  transformOrigin: '0px 0px',
  transformBox: 'view-box',
  transition: animate ? 'transform calc(var(--dur, 180ms) * 4) ease-in-out' : undefined,
});

export function ClockFace({ minutes, size = 260, outer = false, marks = {}, animate = false, title, speak, className }: ClockFaceProps) {
  const half = outer ? 130 : 106;
  const hourDeg = hourAngle(minutes);
  const minuteDeg = minuteAngle(minutes);
  const ink = NEUTRAL.ink;
  const dash = '5 4';
  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
      className={['clock-face', className].filter(Boolean).join(' ')}
      data-hour-angle={r2(((hourDeg % 360) + 360) % 360)}
      data-minute-angle={r2(((minuteDeg % 360) + 360) % 360)}
      {...svgA11y(title, speak)}
    >
      <circle cx={0} cy={0} r={R - 2} fill={NEUTRAL.surface} stroke={ink} strokeWidth={4} />
      {marks.sector && (
        <path
          data-mark="sector"
          d={`M 0 0 L ${clockPoint(marks.sector[0] * 30, R - 8).x} ${clockPoint(marks.sector[0] * 30, R - 8).y} A ${R - 8} ${R - 8} 0 0 1 ${clockPoint(marks.sector[1] * 30, R - 8).x} ${clockPoint(marks.sector[1] * 30, R - 8).y} Z`}
          fill={NEUTRAL.sunken}
          stroke={ink}
          strokeWidth={1.8}
          strokeDasharray={dash}
          strokeLinejoin="round"
        />
      )}
      {Array.from({ length: 60 }, (_, i) => {
        const hourTick = i % 5 === 0;
        const a = clockPoint(i * 6, hourTick ? 85 : 91);
        const b = clockPoint(i * 6, 96);
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={hourTick ? ink : NEUTRAL.grid} strokeWidth={hourTick ? 3.5 : 1.6} strokeLinecap="round" />;
      })}
      {marks.ringNumber != null && (
        <circle data-mark="ring" cx={clockPoint(marks.ringNumber * 30, NUM_R).x} cy={clockPoint(marks.ringNumber * 30, NUM_R).y} r={15} fill="none" stroke={ink} strokeWidth={2.4} strokeDasharray="4 3" />
      )}
      {marks.ghostMinute != null && (
        <path data-mark="ghost-minute" d={MINUTE_HAND} fill="none" stroke={ink} strokeWidth={1.8} strokeDasharray="4 3" strokeLinejoin="round" transform={`rotate(${r2(marks.ghostMinute * 6)})`} />
      )}
      {marks.ghostHour != null && (
        <path data-mark="ghost" d={HOUR_HAND} fill="none" stroke={ink} strokeWidth={2} strokeDasharray="4 3" strokeLinejoin="round" transform={`rotate(${r2(marks.ghostHour * 30)})`} />
      )}
      {(marks.tickDots ?? []).map((m) => {
        const p = clockPoint(m * 6, DOT_R);
        return <circle key={`d${m}`} data-mark="tick-dot" cx={p.x} cy={p.y} r={3.2} fill={ink} />;
      })}
      {(marks.minuteLabels ?? []).map((l) => {
        const p = clockPoint(l.at * 30, LABEL_R);
        const query = l.text === '?';
        return (
          <g key={`m${l.at}`} data-mark="minute-label">
            {(query || l.ring) && <circle cx={p.x} cy={p.y} r={12.5} fill={NEUTRAL.surface} stroke={ink} strokeWidth={2.2} strokeDasharray={query ? '4 3' : undefined} />}
            <text x={p.x} y={p.y} data-minute-label={l.text} textAnchor="middle" dominantBaseline="central" fontSize={16} fontWeight={800} fill={ink} stroke={NEUTRAL.surface} strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" style={{ fontFamily: 'var(--font-num)', letterSpacing: l.text.length > 1 ? '-0.04em' : undefined }}>
              {l.text}
            </text>
          </g>
        );
      })}
      {(marks.jumps ?? []).map((j, i) => {
        const a0 = j.from * 30 + 3;
        const a1 = (j.from + 1) * 30 - 3;
        const mid = clockPoint(j.from * 30 + 15, JUMP_R);
        return (
          <g key={i} data-mark="jump" data-planned={j.planned ? 'true' : 'false'}>
            <path d={`${arcPath(JUMP_R, a0, a1)} ${arrowHead(JUMP_R, a1, 7)}`} fill="none" stroke={j.planned ? NEUTRAL.grid : ink} strokeWidth={j.planned ? 2.4 : 3} strokeDasharray={j.planned ? dash : undefined} strokeLinecap="round" strokeLinejoin="round" />
            {j.label !== undefined && (
              <g data-part="jump-label">
                <circle cx={mid.x} cy={mid.y} r={10} fill={NEUTRAL.surface} stroke={ink} strokeWidth={2} />
                <text x={mid.x} y={mid.y} textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={800} fill={ink} style={{ fontFamily: 'var(--font-num)' }}>
                  {j.label}
                </text>
              </g>
            )}
          </g>
        );
      })}
      {/* the hour hand under the minute hand, as on a real clock: the thin hand stays visible */}
      <g data-hand="hour" style={turn(hourDeg, animate)}>
        {marks.hourHalo && <rect data-mark="halo" x={-13} y={-62} width={26} height={78} rx={13} fill="none" stroke={ink} strokeWidth={2.2} strokeDasharray={dash} />}
        {marks.pointer && <line data-mark="pointer" x1={0} y1={-57} x2={0} y2={-66} stroke={ink} strokeWidth={3} strokeDasharray="3 3" strokeLinecap="round" />}
        <path d={HOUR_HAND} fill={ink} stroke={ink} strokeWidth={1.5} strokeLinejoin="round" />
      </g>
      <g data-hand="minute" style={turn(minuteDeg, animate)}>
        <path d={MINUTE_HAND} fill={ink} stroke={ink} strokeWidth={1} strokeLinejoin="round" />
      </g>
      {/* the numerals over the hands, with a thin outline in the face colour: the long
          hand passes under a numeral instead of hiding it (6 at half past, 12 on the hour) */}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const p = clockPoint(n * 30, NUM_R);
        return (
          <text key={n} x={p.x} y={p.y} data-numeral={n} textAnchor="middle" dominantBaseline="central" fontSize={21} fontWeight={800} fill={ink} stroke={NEUTRAL.surface} strokeWidth={5} strokeLinejoin="round" paintOrder="stroke" style={{ fontFamily: 'var(--font-num)', letterSpacing: n > 9 ? '-0.04em' : undefined }}>
            {n}
          </text>
        );
      })}
      <circle cx={0} cy={0} r={7.5} fill={ink} />
      <circle cx={0} cy={0} r={2.6} fill={NEUTRAL.surface} />
    </svg>
  );
}
