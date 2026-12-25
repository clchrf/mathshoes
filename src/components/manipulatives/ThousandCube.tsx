import type { ReactElement } from 'react';
import { MATH } from '../../design/palette';
import { DEFAULT_UNIT, cellStroke, fiveStroke, framePad, frameStroke, pitchOf, r2, svgA11y } from './geometry';

// ThousandCube — one "thousand": a violet cube made of ten hundred-squares
// stacked one behind the other (MATH.thousand, thousandRim outline 9.3:1).
// Construction (p = pitch, the same cell as every other manipulative):
//   front face  10p × 10p: the first hundred-square, drawn like HundredSquare
//               (unit lines, ten lines along the bars, the heavy five lines)
//   depth       DEPTH × 10p up and to the right (a flat oblique view), so the
//               top and the right side show the ten squares as ten layers:
//               nine layer lines (the fifth heavy, the five anchor again)
//   top face    thousandSoft (a pale lid), the bars running back on it
//   right face  thousand, the unit rows running back on it
// So 1 : 10 : 100 : 1000 stays literal: a cell, a bar, a square, ten squares.
// A cube is a different SHAPE from the square (hundred), the bar (ten) and
// the round unit (one); the colour only helps.

/** How deep the cube is drawn, as a share of its front edge. */
export const CUBE_DEPTH = 0.45;

export interface ThousandCubeProps {
  /** unit diameter in CSS px; the cell is 9/7 of it (default 28) */
  unit?: number;
  title?: string;
  speak?: string;
  className?: string;
}

/** The cube as an SVG group; (ox, oy) is the top-left of the whole drawing (top-left of the lid's back edge row). */
export function ThousandCubeShape({ p, ox = 0, oy = 0 }: { p: number; ox?: number; oy?: number }) {
  const W = frameStroke(p);
  const w = cellStroke(p);
  const F = fiveStroke(p);
  const S = 10 * p;
  const D = CUBE_DEPTH * S;
  const x0 = ox;
  const y0 = oy + D; // front face top-left
  const pts = (...xy: number[]) => xy.map(r2).join(' ');
  const top = pts(x0, y0, x0 + D, y0 - D, x0 + S + D, y0 - D, x0 + S, y0);
  const side = pts(x0 + S, y0, x0 + S + D, y0 - D, x0 + S + D, y0 - D + S, x0 + S, y0 + S);
  const front: ReactElement[] = [];
  const back: ReactElement[] = [];
  for (let i = 1; i < 10; i++) {
    const at = i * p;
    const five = i === 5;
    // front: bars stand up (as HundredSquare tens="vertical")
    front.push(<line key={`b${i}`} x1={r2(x0 + at)} y1={r2(y0)} x2={r2(x0 + at)} y2={r2(y0 + S)} stroke={MATH.thousandRim} strokeWidth={r2(five ? F : w)} />);
    if (five) front.push(<line key={`f${i}`} x1={r2(x0)} y1={r2(y0 + at)} x2={r2(x0 + S)} y2={r2(y0 + at)} stroke={MATH.thousandRim} strokeWidth={r2(F)} />);
    else front.push(<line key={`u${i}`} x1={r2(x0)} y1={r2(y0 + at)} x2={r2(x0 + S)} y2={r2(y0 + at)} stroke={MATH.thousandSoft} strokeWidth={r2(w * 0.9)} />);
    // the bars run back over the lid; the unit rows run back along the side (light)
    back.push(<line key={`tb${i}`} x1={r2(x0 + at)} y1={r2(y0)} x2={r2(x0 + at + D)} y2={r2(y0 - D)} stroke={MATH.thousand} strokeWidth={r2(w * 0.8)} />);
    back.push(<line key={`su${i}`} x1={r2(x0 + S)} y1={r2(y0 + at)} x2={r2(x0 + S + D)} y2={r2(y0 + at - D)} stroke={MATH.thousandSoft} strokeWidth={r2(w * 0.8)} />);
    // layer lines: where one hundred-square meets the next (the fifth is the heavy five line)
    const d = (i * D) / 10;
    const lw = r2(five ? F : w);
    back.push(<line key={`tl${i}`} data-layer="" x1={r2(x0 + d)} y1={r2(y0 - d)} x2={r2(x0 + S + d)} y2={r2(y0 - d)} stroke={MATH.thousandRim} strokeWidth={lw} />);
    back.push(<line key={`sl${i}`} data-layer="" x1={r2(x0 + S + d)} y1={r2(y0 - d)} x2={r2(x0 + S + d)} y2={r2(y0 + S - d)} stroke={MATH.thousandRim} strokeWidth={lw} />);
  }
  return (
    <g data-thousand="">
      <polygon points={top} fill={MATH.thousandSoft} />
      <polygon points={side} fill={MATH.thousand} />
      {back}
      <polygon points={top} fill="none" stroke={MATH.thousandRim} strokeWidth={r2(W)} strokeLinejoin="round" />
      <polygon points={side} fill="none" stroke={MATH.thousandRim} strokeWidth={r2(W)} strokeLinejoin="round" />
      <rect x={r2(x0)} y={r2(y0)} width={r2(S)} height={r2(S)} fill={MATH.thousand} />
      {front}
      <rect x={r2(x0)} y={r2(y0)} width={r2(S)} height={r2(S)} fill="none" stroke={MATH.thousandRim} strokeWidth={r2(W)} />
    </g>
  );
}

/** The drawing's box for a pitch: the front edge plus the depth, and the padding. */
export function cubeBox(p: number) {
  const pad = framePad(p);
  const s = r2(10 * p * (1 + CUBE_DEPTH) + pad * 2);
  return { pad, size: s };
}

/** One thousand: ten hundred-squares, one behind the other, all visible as layers. */
export function ThousandCube({ unit = DEFAULT_UNIT, title, speak, className }: ThousandCubeProps) {
  const p = pitchOf(unit);
  const { pad, size } = cubeBox(p);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={className} {...svgA11y(title, speak)}>
      <ThousandCubeShape p={p} ox={pad} oy={pad} />
    </svg>
  );
}
