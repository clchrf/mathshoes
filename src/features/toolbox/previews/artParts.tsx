// Small drawing parts shared by the tile pictures (components only).
import type { ReactNode } from 'react';
import { at, INK, FROG, BALL_EDGE, DARK, GRID, OUTLINE } from './artKit';

/** One picture: the 260 x 150 drawing with a little breathing room around it. */
export function Scene({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="-14 -8 288 166" focusable="false">
      {children}
    </svg>
  );
}

export function Ball({ x, y, r = 5.5 }: { x: number; y: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} fill={FROG} stroke={BALL_EDGE} strokeWidth={Math.max(1.6, r * 0.2)} />;
}

/** Second group: white ring with a centre dot, so groups never differ by colour alone. */
export function RingBall({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#FFFFFF" stroke={DARK} strokeWidth={Math.max(1.8, r * 0.25)} />
      <circle cx={x} cy={y} r={r * 0.26} fill={DARK} />
    </g>
  );
}

export function Equals({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g stroke={INK} strokeWidth={3.5 * s} strokeLinecap="round">
      <line x1={x - 7 * s} y1={y - 4.5 * s} x2={x + 7 * s} y2={y - 4.5 * s} />
      <line x1={x - 7 * s} y1={y + 4.5 * s} x2={x + 7 * s} y2={y + 4.5 * s} />
    </g>
  );
}

/** One soft ring that grows and fades once around the result. */
export function Ring({ x, y, w, h, t }: { x: number; y: number; w: number; h: number; t: number }) {
  return <rect className="a a-ring" style={at(t, 4)} x={x} y={y} width={w} height={h} rx={14} fill="none" stroke={BALL_EDGE} strokeWidth={3.5} />;
}

/** A white rounded panel with the ink outline, optionally with a thin cell grid. */
export function Panel({ x, y, w, h, r = 11, fill = '#FFFFFF', stroke = INK }: { x: number; y: number; w: number; h: number; r?: number; fill?: string; stroke?: string }) {
  return <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={stroke} strokeWidth={OUTLINE} />;
}

export function GridLines({ x, y, cols, rows, cell, color = GRID, width = 1.5 }: { x: number; y: number; cols: number; rows: number; cell: number; color?: string; width?: number }) {
  let d = '';
  for (let c = 0; c <= cols; c++) d += `M${x + c * cell} ${y}v${rows * cell}`;
  for (let r = 0; r <= rows; r++) d += `M${x} ${y + r * cell}h${cols * cell}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={width} />;
}

/** A frame of cols x rows cells: panel + grid. Cell i is at frameCell(). */
export function Frame({ x, y, cols, rows, cell, pad = 5 }: { x: number; y: number; cols: number; rows: number; cell: number; pad?: number }) {
  return (
    <>
      <Panel x={x - pad} y={y - pad} w={cols * cell + pad * 2} h={rows * cell + pad * 2} />
      <GridLines x={x} y={y} cols={cols} rows={rows} cell={cell} />
    </>
  );
}

export function frameCell(x: number, y: number, cols: number, cell: number, i: number): [number, number] {
  return [x + (i % cols) * cell + cell / 2, y + Math.floor(i / cols) * cell + cell / 2];
}

/** A line or arc drawn from start to end once. */
export function Draw({ d, t, len = 3, stroke = INK, width = 3 }: { d: string; t: number; len?: number; stroke?: string; width?: number }) {
  return <path className="a a-draw" pathLength={1} style={at(t, len)} d={d} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
}

interface AnimProps {
  t: number;
  len?: number;
  extra?: Record<string, string | number>;
  children: ReactNode;
}
function anim(cls: string, defLen: number) {
  return function Anim({ t, len = defLen, extra, children }: AnimProps) {
    return (
      <g className={`a ${cls}`} style={at(t, len, extra)}>
        {children}
      </g>
    );
  };
}
/** appear, overshoot and settle */
export const Pop = anim('a-pop', 2);
/** appear */
export const Fade = anim('a-fade', 2);
/** disappear */
export const Out = anim('a-out', 1);
/** drop in from above, squash on landing */
export const Land = anim('a-land', 3);
/** fly in an arc from (--dx, --dy); hidden until it starts unless --o0 is 1 */
export const Arc = anim('a-arc', 4);
/** hidden until it starts, then moves in from (--dx, --dy) */
export const Fly = anim('a-fly', 4);
/** moves in from (--dx, --dy); visible the whole time */
export const Slide = anim('a-slide', 5);
/** a quick knock: squash and settle */
export const Hit = anim('a-hit', 1.6);
/** a button pressed once */
export const Press = anim('a-press', 1.6);
