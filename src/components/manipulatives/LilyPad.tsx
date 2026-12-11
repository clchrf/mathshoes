import { LEAF } from './colors';
import { DEFAULT_UNIT, frameStroke, pitchOf, r2, svgA11y, type UnitCounts } from './geometry';
import { TenFrameShape } from './TenFrame';

// LilyPad — a flat pond leaf that can carry a ten-frame.
// Construction (p = pitch of the units it carries):
//   leaf: ellipse 6.5p × 4.4p (a round leaf seen slightly from the side),
//   with the classic notch: a 16° wedge cut toward the up-right, its point at
//   0.66 of the radius — kept ABOVE the frame so the cut never crosses a cell.
//   veins: seven light lines radiating from the notch point (texture only).
//   colors: LEAF.pad is softer and bluer than the frog's body green, so the
//   frog never disappears into its leaf; LEAF.rim outlines it on pond water.
//   The ten-frame (5p × 2p) sits in the middle; its corners stay inside the
//   leaf with a margin ((2.5/3.25)² + (1/2.2)² ≈ 0.80 < 1).

export interface LilyPadProps extends Partial<UnitCounts> {
  /** carry a ten-frame (default true) */
  frame?: boolean;
  /** unit diameter in CSS px (default 28) — the leaf scales with it */
  unit?: number;
  title?: string;
  speak?: string;
  className?: string;
}

const RX = 3.25;
const RY = 2.2;
const NOTCH = (-62 * Math.PI) / 180;
const NOTCH_HALF = (8 * Math.PI) / 180;

export function LilyPadShape({ p, cx, cy }: { p: number; cx: number; cy: number }) {
  const rx = RX * p;
  const ry = RY * p;
  const at = (t: number, k = 1) => ({ x: cx + Math.cos(t) * rx * k, y: cy + Math.sin(t) * ry * k });
  const apex = at(NOTCH, 0.66);
  const e1 = at(NOTCH + NOTCH_HALF);
  const e2 = at(NOTCH - NOTCH_HALF);
  const W = frameStroke(p);
  const leaf = `M${r2(apex.x)} ${r2(apex.y)}L${r2(e1.x)} ${r2(e1.y)}A${r2(rx)} ${r2(ry)} 0 1 1 ${r2(e2.x)} ${r2(e2.y)}Z`;
  const veins = [45, 95, 140, 180, 220, 265, 315].map((deg) => {
    const end = at(NOTCH + (deg * Math.PI) / 180, 0.9);
    return <line key={deg} x1={r2(apex.x)} y1={r2(apex.y)} x2={r2(end.x)} y2={r2(end.y)} stroke={LEAF.vein} strokeWidth={r2(Math.max(1.5, p * 0.06))} strokeLinecap="round" />;
  });
  return (
    <g data-lilypad="">
      <path d={leaf} fill={LEAF.pad} />
      {veins}
      <path d={leaf} fill="none" stroke={LEAF.rim} strokeWidth={r2(W)} strokeLinejoin="round" />
    </g>
  );
}

/** A lily pad, optionally carrying a ten-frame of units. */
export function LilyPad({ frame = true, a = 0, b, ghost, counted, crossed, unit = DEFAULT_UNIT, title, speak, className }: LilyPadProps) {
  const p = pitchOf(unit);
  const m = frameStroke(p);
  const w = 2 * RX * p + m * 2;
  const h = 2 * RY * p + m * 2;
  const cx = w / 2;
  const cy = h / 2;
  return (
    <svg width={r2(w)} height={r2(h)} viewBox={`0 0 ${r2(w)} ${r2(h)}`} className={className} {...svgA11y(title, speak)}>
      <LilyPadShape p={p} cx={cx} cy={cy} />
      {frame && <TenFrameShape a={a} b={b} ghost={ghost} counted={counted} crossed={crossed} unit={unit} ox={cx - 2.5 * p} oy={cy - p} />}
    </svg>
  );
}
