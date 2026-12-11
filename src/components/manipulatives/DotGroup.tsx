import { useMemo } from 'react';
import {
  DEFAULT_UNIT,
  dicePositions,
  fiveBox,
  fivePosition,
  framePad,
  lineBox,
  linePosition,
  pitchOf,
  r2,
  scatterPositions,
  svgA11y,
  type Box,
  type Point,
  type UnitCounts,
} from './geometry';
import { Units, slotsOf } from './units';

// DotGroup — n units in a structured arrangement (no frame).
//   five:    ten-frame order without the frame: rows of five, top row first;
//            each ten is a 2×5 block, tens side by side. Same pitch and
//            padding as TenFrame, so a DotGroup can be swapped for a
//            TenFrame (or stacked above one) and every dot stays put.
//   dice:    1–6 standard faces; 7–10 = a five face + the rest (5 anchors)
//   line:    one row, extra air after every five
//   scatter: seeded, even-but-natural, never overlapping (conservation)
// Two addends: `a` solid then `b` ring (hollow + dot). `ghost` keeps the
// places of units that were taken away (dashed), so 8 − 3 still shows 8's shape.

export type DotLayout = 'five' | 'dice' | 'line' | 'scatter';

export interface DotGroupProps extends UnitCounts {
  layout?: DotLayout;
  /** dot diameter in CSS px (default 28) */
  unit?: number;
  /** five: how many tens sit side by side before wrapping (default 2) */
  tensPerRow?: number;
  /** five: crop the empty second row when there are 5 or fewer (default false,
   *  so the footprint matches a TenFrame) */
  fit?: boolean;
  /** scatter: arrangement seed */
  seed?: number;
  /** scatter: >1 spreads the dots out (same count, bigger area) */
  spread?: number;
  title?: string;
  speak?: string;
  className?: string;
}

export function dotGroupLayout(
  slots: number,
  layout: DotLayout,
  unit: number,
  opts: { tensPerRow?: number; fit?: boolean; seed?: number; spread?: number } = {},
): { points: Point[]; box: Box; pitch: number } {
  const p = pitchOf(unit);
  const pad = framePad(p);
  if (layout === 'line') {
    return { points: Array.from({ length: slots }, (_, i) => linePosition(i, p, pad)), box: lineBox(slots, p, pad), pitch: p };
  }
  if (layout === 'dice' && slots <= 10) {
    return { ...dicePositions(slots, p, pad), pitch: p };
  }
  if (layout === 'scatter') {
    return { ...scatterPositions(slots, opts.seed ?? 1, p, pad, opts.spread ?? 1), pitch: p };
  }
  const o = { pitch: p, pad, tensPerRow: opts.tensPerRow ?? 2 };
  return {
    points: Array.from({ length: slots }, (_, i) => fivePosition(i, o)),
    box: fiveBox(slots, { ...o, fit: opts.fit }),
    pitch: p,
  };
}

export function DotGroup({
  a,
  b = 0,
  ghost = 0,
  counted,
  crossed,
  layout = 'five',
  unit = DEFAULT_UNIT,
  tensPerRow,
  fit,
  seed = 1,
  spread,
  title,
  speak,
  className,
}: DotGroupProps) {
  const slots = slotsOf({ a, b, ghost });
  const { points, box } = useMemo(
    () => dotGroupLayout(slots, layout, unit, { tensPerRow, fit, seed, spread }),
    [slots, layout, unit, tensPerRow, fit, seed, spread],
  );
  const w = r2(box.width);
  const h = r2(box.height);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} data-layout={layout} {...svgA11y(title, speak)}>
      <Units points={points} counts={{ a, b, ghost, counted, crossed }} d={unit} />
    </svg>
  );
}
