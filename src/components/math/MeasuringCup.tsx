// A measuring cup (量杯), the 1 公升 and 3 公升 cups of 108 課綱 N-3-15 (參考教具
// 「3 公升量杯、1 公升量杯」). Inline SVG, straight walls, so the water rises evenly:
//   1 公升 cup  short lines every 50 毫升, long lines every 100 毫升 with their
//              number (100 … 1000); the numbers are 毫升 (said above them)
//   3 公升 cup  short lines every 100 毫升, a middle line at each 500, long
//              lines at each 公升 with its number (1, 2, 3); the numbers are 公升
// The scale is on the left; the numbers are digits only, so nothing in the
// drawing needs zhuyin (the unit is HTML text above the scale, through <Zh>).
//
// Water is a fill with a clear top line (palette MATERIAL.water / waterLine):
// the line and the ink scale carry the amount, never the tint. A change of
// level is one short transform (translateY of the water, var(--t-move)), so
// it stops with the site's 動畫 setting and prefers-reduced-motion (--dur is
// 0 then) and never moves anything around the cup: the box keeps its size.
//
// 放大看 (zoom) shows the scale around the water bigger, in the same box (the
// viewBox closes in): no pinch, no new layout. ZoomButton is the toggle.
//
// The cup is aria-hidden by default: the picture around it carries the name
// (say where the water is, never the reading, when the reading is the
// question: pourMeasure.levelWords).
import { useId } from 'react';
import { MATERIAL, NEUTRAL } from '../../design/palette';
import { Zh } from '../zhuyin/ZhuyinText';
import { Button } from '../accessibility/Button';
import './measuringCup.css';

export type CupCapacity = 1000 | 3000;
export type CupSize = 'lg' | 'md' | 'sm' | 'xs';

/** Drawing units: the cup's box is VB_W × VB_H. */
const VB_W = 120;
const VB_H = 180;
/** Inside of the cup (left, right) and the scale's 0 and top. */
const IN_L = 42;
const IN_R = 94;
const Y0 = 168;
const YTOP = 30;
const SPAN = Y0 - YTOP;
/** 放大看: how much closer, and where the view starts on the left (numbers and lines stay in view). */
const ZOOM = 2.2;
const ZOOM_X = 3;

/** Where a level is drawn (y in drawing units). */
const levelY = (capacity: CupCapacity, amount: number) => Y0 - (Math.max(0, Math.min(capacity, amount)) / capacity) * SPAN;

interface Line {
  at: number;
  len: 'long' | 'mid' | 'short';
  label: string | null;
}
/** The scale's lines, bottom → top (no line at 0). */
function scaleLines(capacity: CupCapacity): Line[] {
  const step = capacity === 1000 ? 50 : 100;
  const out: Line[] = [];
  for (let v = step; v <= capacity; v += step) {
    if (capacity === 1000) out.push({ at: v, len: v % 100 === 0 ? 'long' : 'short', label: v % 100 === 0 ? String(v) : null });
    else out.push({ at: v, len: v % 1000 === 0 ? 'long' : v % 500 === 0 ? 'mid' : 'short', label: v % 1000 === 0 ? String(v / 1000) : null });
  }
  return out;
}
const LEN = { long: 17, mid: 12, short: 7 } as const;

/** The viewBox: the whole cup, or (zoom) the scale around `focus`. */
function cupViewBox(capacity: CupCapacity, zoom: boolean, focus: number): string {
  if (!zoom) return `0 0 ${VB_W} ${VB_H}`;
  const w = VB_W / ZOOM;
  const h = VB_H / ZOOM;
  const y = Math.max(0, Math.min(VB_H - h, levelY(capacity, focus) - h / 2));
  return `${ZOOM_X} ${round(y)} ${round(w)} ${round(h)}`;
}
const round = (n: number) => Math.round(n * 100) / 100;

export interface MeasuringCupProps {
  capacity: CupCapacity;
  /** 毫升 of water in the cup */
  amount: number;
  zoom?: boolean;
  size?: CupSize;
  /** which numbers: all long lines, sparse (500 and 1000 on a 1 公升 cup), or none. Zoomed: all. */
  labels?: 'all' | 'sparse' | 'none';
  /** a dashed line at this level (a hint: the numbered line under the water) */
  mark?: number | null;
  /** the level moves (short transform) when it changes; false: it is just there */
  animate?: boolean;
  /** the unit above the scale (毫升 / 公升); default on when there are numbers */
  unit?: boolean;
  className?: string;
}

export function MeasuringCup({ capacity, amount, zoom = false, size = 'lg', labels = 'all', mark = null, animate = false, unit, className }: MeasuringCupProps) {
  const clip = useId().replace(/:/g, '');
  const level = Math.max(0, Math.min(capacity, amount));
  const drop = ((capacity - level) / capacity) * SPAN;
  const shown = zoom ? 'all' : labels;
  const lines = scaleLines(capacity);
  const showLabel = (l: Line) => l.label !== null && (shown === 'all' || (shown === 'sparse' && (capacity === 3000 || l.at % 500 === 0)));
  const fontSize = capacity === 3000 || (shown === 'sparse' && !zoom) ? 16 : 13;
  const showUnit = unit ?? shown !== 'none';
  return (
    <span
      className={['mcup', `mcup--${size}`, zoom ? 'mcup--zoom' : '', animate ? 'mcup--animate' : '', className].filter(Boolean).join(' ')}
      aria-hidden="true"
      data-cup={capacity}
      data-amount={level}
      data-zoom={zoom ? 'true' : 'false'}
    >
      <span className="mcup__unit" data-shown={showUnit ? 'true' : 'false'}>
        {showUnit ? <Zh>{capacity === 1000 ? '毫升' : '公升'}</Zh> : '\u00a0'}
      </span>
      <svg viewBox={cupViewBox(capacity, zoom, level > 0 ? level : (mark ?? capacity / 2))} preserveAspectRatio="xMidYMid meet" focusable="false">
        <defs>
          <clipPath id={clip}>
            <path d={`M${IN_L} 16 V${Y0 - 4} Q${IN_L} ${Y0 + 2} ${IN_L + 6} ${Y0 + 2} H${IN_R - 6} Q${IN_R} ${Y0 + 2} ${IN_R} ${Y0 - 4} V16 Z`} />
          </clipPath>
        </defs>
        {/* the glass: white, with a handle on the right and a small spout on the left */}
        <path d={`M40 14 V${Y0 - 2} Q40 ${Y0 + 6} 48 ${Y0 + 6} H88 Q96 ${Y0 + 6} 96 ${Y0 - 2} V14 Z`} fill={NEUTRAL.surface} />
        <g className="mcup__water" data-empty={level <= 0 ? 'true' : 'false'} clipPath={`url(#${clip})`}>
          <g className="mcup__level" style={{ transform: `translateY(${round(drop)}px)` }}>
            <rect x={IN_L} y={YTOP} width={IN_R - IN_L} height={Y0 + 6 - YTOP} fill={MATERIAL.water} />
            <line x1={IN_L} x2={IN_R} y1={YTOP} y2={YTOP} stroke={MATERIAL.waterLine} strokeWidth={3} vectorEffect="non-scaling-stroke" />
          </g>
        </g>
        {lines.map((l) => {
          const y = round(levelY(capacity, l.at));
          return (
            <g key={l.at} className="mcup__line" data-line={l.at}>
              <line x1={IN_L - 2} x2={IN_L + LEN[l.len]} y1={y} y2={y} stroke={NEUTRAL.ink} strokeWidth={l.len === 'short' ? 1.25 : 2} vectorEffect="non-scaling-stroke" />
              {showLabel(l) && (
                <text className="mcup__number" x={37} y={y + fontSize * 0.36} fontSize={fontSize} textAnchor="end" fill={NEUTRAL.ink}>
                  {l.label}
                </text>
              )}
            </g>
          );
        })}
        {mark !== null && (
          // a hint: a dashed line across the cup at `mark`, and a dashed frame around its number
          <g className="mcup__mark" data-mark={mark}>
            <line x1={IN_L - 2} x2={IN_R + 4} y1={round(levelY(capacity, mark))} y2={round(levelY(capacity, mark))} stroke={NEUTRAL.ink} strokeWidth={2.5} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
            {mark > 0 && <rect x={4} y={round(levelY(capacity, mark) - fontSize * 0.75)} width={36} height={round(fontSize * 1.5)} rx={3} fill="none" stroke={NEUTRAL.ink} strokeWidth={1.75} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />}
          </g>
        )}
        <path
          d={`M40 14 V${Y0 - 2} Q40 ${Y0 + 6} 48 ${Y0 + 6} H88 Q96 ${Y0 + 6} 96 ${Y0 - 2} V14 M40 14 L33 9 M96 46 H104 Q112 46 112 56 V112 Q112 122 104 122 H96`}
          fill="none"
          stroke={NEUTRAL.ink}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
}

/** 放大看｜縮小看: one button; the label says what pressing it will do (the same length, so nothing moves). */
export function ZoomButton({ zoom, onToggle, disabled }: { zoom: boolean; onToggle: () => void; disabled?: boolean }) {
  return <Button label={zoom ? '縮小看' : '放大看'} icon="eye" size="lg" onClick={onToggle} disabled={disabled} className="mcup-zoom" />;
}
