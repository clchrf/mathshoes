// The containers of 倒一倒, inline SVG in the site's look: white inside, ink
// outline, flat pale water with a dark top line (palette MATERIAL.water /
// waterLine). Every container's inside is a straight-walled cylinder drawn
// to one scale, w² · h proportional to what it holds (engine vesselWidth), so
// a tall thin thermos that holds less really is drawn holding less: the
// picture never contradicts the pouring. The lids, spouts and handles are
// decoration outside the inside.
//
// All pictures are aria-hidden: the board around them carries the name
// (engine boardLabel). Water changes level with one short transform
// (var(--t-move), 0 with 動畫 off or reduced motion); nothing changes size.
import { useId } from 'react';
import { MATERIAL, NEUTRAL } from '../../../design/palette';
import { BIG_CUP_VESSEL, SMALL_CUP, vesselWidth, type ShapeId, type Vessel } from '../../../engine/math/pourMeasure';

/** Drawing units: the inside's floor, the room on each side for spouts and handles, the box height. */
const BASE = 168;
const SIDE = 20;
const BOX_H = 184;
const INK = NEUTRAL.ink;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** The water inside a box (x, top, w, h), `fill` 0–1 of it; clipped, moved by a transform. */
function Water({ x, top, w, h, fill, line = true }: { x: number; top: number; w: number; h: number; fill: number; line?: boolean }) {
  const clip = useId().replace(/:/g, '');
  const f = Math.max(0, Math.min(1, fill));
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <rect x={x} y={top} width={w} height={h} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`} className="pm-water" data-empty={f <= 0 ? 'true' : 'false'}>
        <g className="pm-water__level" style={{ transform: `translateY(${r1((1 - f) * h)}px)` }}>
          <rect x={x} y={top} width={w} height={h + 2} fill={MATERIAL.water} />
          {line && <line x1={x} x2={x + w} y1={top + 1} y2={top + 1} stroke={MATERIAL.waterLine} strokeWidth={3} />}
        </g>
      </g>
    </>
  );
}

/** Decoration for each shape around an inside of (x, top, w, h). */
function Decoration({ shape, x, top, w, h }: { shape: ShapeId; x: number; top: number; w: number; h: number }) {
  const right = x + w;
  const common = { fill: 'none', stroke: INK, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (shape) {
    case 'thermos':
      // a screw cap on top and a band near the bottom
      return (
        <>
          <rect x={x - 3} y={top - 15} width={w + 6} height={12} rx={4} fill={NEUTRAL.sunken} stroke={INK} strokeWidth={2.5} />
          <line x1={x + 2} x2={right - 2} y1={BASE - 14} y2={BASE - 14} stroke={INK} strokeWidth={1.5} />
        </>
      );
    case 'vase':
      // a flared lip
      return <path d={`M${x} ${top} L${x - 7} ${top - 9} M${right} ${top} L${right + 7} ${top - 9}`} {...common} />;
    case 'kettle':
      // a spout on the left, a handle on the right, a lid with a knob
      return (
        <>
          <path d={`M${x} ${r1(BASE - h * 0.3)} L${x - 15} ${r1(top + h * 0.2)} L${x - 18} ${r1(top + h * 0.12)}`} {...common} />
          <path d={`M${right} ${r1(top + h * 0.2)} H${right + 8} Q${right + 15} ${r1(top + h * 0.2)} ${right + 15} ${r1(top + h * 0.32)} V${r1(top + h * 0.62)} Q${right + 15} ${r1(top + h * 0.74)} ${right + 8} ${r1(top + h * 0.74)} H${right}`} {...common} />
          <path d={`M${x - 2} ${top - 3} Q${x + w / 2} ${top - 14} ${right + 2} ${top - 3}`} {...common} />
          <circle cx={x + w / 2} cy={top - 13} r={3} fill={INK} />
        </>
      );
    case 'carton':
      // a gable top with its fold
      return <path d={`M${x} ${top} L${x + w / 2} ${top - 16} L${right} ${top} M${x + w / 2} ${top - 16} V${top - 22} M${x + w * 0.25} ${top - 8} H${x + w * 0.75}`} {...common} />;
    case 'jar':
      // a lid a little wider than the jar
      return <rect x={x - 4} y={top - 12} width={w + 8} height={9} rx={3} fill={NEUTRAL.sunken} stroke={INK} strokeWidth={2.5} />;
    case 'pot':
      // two handles
      return <path d={`M${x} ${top + 8} H${x - 12} V${top + 16} H${x} M${right} ${top + 8} H${right + 12} V${top + 16} H${right}`} {...common} />;
  }
}

export interface VesselPicProps {
  vessel: Pick<Vessel, 'shape' | 'cap' | 'h'>;
  /** 0–1 of the inside */
  fill: number;
  /** water running over the top and a puddle (the poured water did not fit) */
  spill?: boolean;
  /** a dashed line where it is full (a hint) */
  rim?: boolean;
  animate?: boolean;
}

/** A container drawn to the shared scale: its box is (w + 2·SIDE) × BOX_H. */
export function VesselPic({ vessel, fill, spill = false, rim = false, animate = false }: VesselPicProps) {
  const w = vesselWidth(vessel);
  const W = r1(w + 2 * SIDE);
  const x = SIDE;
  const top = BASE - vessel.h;
  const right = x + w;
  return (
    <svg className={`pm-vessel${animate ? ' pm-animate' : ''}`} viewBox={`0 0 ${W} ${BOX_H}`} width={W} height={BOX_H} aria-hidden="true" focusable="false" data-shape={vessel.shape} data-fill={r1(fill)}>
      <rect x={x} y={top} width={w} height={vessel.h} fill={NEUTRAL.surface} />
      <Water x={x} top={top} w={w} h={vessel.h} fill={fill} />
      {spill && (
        <g className="pm-spill" data-spill="true">
          <path d={`M${x} ${top + 1} Q${x + w / 2} ${top - 9} ${right} ${top + 1} Z`} fill={MATERIAL.water} stroke={MATERIAL.waterLine} strokeWidth={2} />
          <path d={`M${right} ${top + 1} Q${right + 6} ${top + 4} ${right + 5} ${r1(top + vessel.h * 0.4)} V${BASE + 4}`} fill="none" stroke={MATERIAL.waterLine} strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={right + 3} cy={BASE + 7} rx={16} ry={4.5} fill={MATERIAL.water} stroke={MATERIAL.waterLine} strokeWidth={2} />
        </g>
      )}
      <path d={`M${x} ${top} V${BASE} H${right} V${top}`} fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      <Decoration shape={vessel.shape} x={x} top={top} w={w} h={vessel.h} />
      {rim && <line className="pm-rim" x1={x - 8} x2={right + 8} y1={top} y2={top} stroke={INK} strokeWidth={2.5} strokeDasharray="5 4" />}
    </svg>
  );
}

/** A small or a big cup (the big one holds two small ones; same scale as each other), full of water or empty. */
export function CupPic({ size, full = true, scale = 1 }: { size: 'small' | 'big'; full?: boolean; scale?: number }) {
  const v = size === 'small' ? SMALL_CUP : BIG_CUP_VESSEL;
  const w = vesselWidth(v);
  const pad = 3;
  const W = r1(w + pad + 14);
  const H = r1(v.h + 2 * pad);
  const top = pad;
  const right = pad + w;
  return (
    <svg className={`pm-cup pm-cup--${size}`} viewBox={`0 0 ${W} ${H}`} width={r1(W * scale)} height={r1(H * scale)} aria-hidden="true" focusable="false">
      <rect x={pad} y={top} width={w} height={v.h} fill={NEUTRAL.surface} />
      {full && <Water x={pad} top={top + 4} w={w} h={v.h - 4} fill={1} />}
      <path d={`M${pad} ${top} V${top + v.h} H${right} V${top}`} fill="none" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <path d={`M${right} ${top + v.h * 0.25} H${right + 6} Q${right + 11} ${top + v.h * 0.25} ${right + 11} ${top + v.h * 0.4} V${top + v.h * 0.55} Q${right + 11} ${top + v.h * 0.7} ${right + 6} ${top + v.h * 0.7} H${right}`} fill="none" stroke={INK} strokeWidth={2} />
    </svg>
  );
}

/** A 1 公升 bottle (rung 2–3): full or poured out. The words 「1 公升」 go under it in HTML. */
export function LitreBottle({ fill, animate = false }: { fill: number; animate?: boolean }) {
  // a straight body (so the water goes down evenly) and a narrow neck with a cap
  const x = 6;
  const w = 40;
  const top = 34;
  const base = 104;
  return (
    <svg className={`pm-bottle${animate ? ' pm-animate' : ''}`} viewBox="0 0 52 110" width={52} height={110} aria-hidden="true" focusable="false" data-fill={fill}>
      <rect x={x} y={top} width={w} height={base - top} fill={NEUTRAL.surface} />
      <Water x={x} top={top} w={w} h={base - top} fill={fill} />
      <path d={`M${x} ${top} V${base - 4} Q${x} ${base} ${x + 4} ${base} H${x + w - 4} Q${x + w} ${base} ${x + w} ${base - 4} V${top} L${x + w - 12} ${top - 12} V${top - 18} M${x} ${top} L${x + 12} ${top - 12} V${top - 18}`} fill="none" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <rect x={x + 10} y={top - 28} width={w - 20} height={10} rx={2} fill={NEUTRAL.sunken} stroke={INK} strokeWidth={2.5} />
    </svg>
  );
}
