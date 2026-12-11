// Where each stone of NumberPath sits, for the overlay of 走步道.
import { STEP } from '../../../components/shoes/NumberShoe';

// NumberPath's private geometry, mirrored so the overlay lines up stone for
// stone (ShoePath.test.tsx checks the viewBox stays the same).
export const GAP = 4;
export const TILE = STEP - GAP;
export const TILE_H = 38;
const ROW_GAP = 10;
export const LIFT = 2;
const PRINT_H = 11;

export interface BoardGeometry {
  layout: 'row' | 'hundred';
  W: number;
  H: number;
  /** stone rectangle in NumberPath units */
  stone: (v: number) => { x: number; y: number; w: number; h: number };
}

/** Geometry of NumberPath with `visited` non-empty, no trains, no jumps, no frogAt. */
export function boardGeometry(from: number, to: number, layout: 'row' | 'hundred'): BoardGeometry {
  if (layout === 'row') {
    const count = to - from + 1;
    const tilesY = LIFT + 1;
    return {
      layout,
      W: count * STEP,
      H: tilesY + TILE_H + 2 + PRINT_H,
      stone: (v) => ({
        x: (v - from) * STEP + GAP / 2,
        y: tilesY,
        w: TILE,
        h: TILE_H,
      }),
    };
  }
  const start = from <= 0 ? 1 : 0;
  const first = Math.max(1, from);
  const rows = Math.ceil(to / 10);
  const firstRow = Math.floor((first - 1) / 10);
  return {
    layout,
    W: (10 + start) * STEP,
    H: (rows - firstRow) * (TILE_H + ROW_GAP) - ROW_GAP + 2 + (PRINT_H - 2),
    stone: (v) => {
      if (v <= 0) return { x: GAP / 2, y: 1, w: TILE, h: TILE_H };
      const r = Math.floor((v - 1) / 10) - firstRow;
      const c = ((v - 1) % 10) + start;
      return {
        x: c * STEP + GAP / 2,
        y: r * (TILE_H + ROW_GAP) + 1,
        w: TILE,
        h: TILE_H,
      };
    },
  };
}
