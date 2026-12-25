// Constants and the timing helper shared by every tile picture.
import { FROG as FROG_PALETTE, NEUTRAL } from '../../../design/palette';

import type { CSSProperties } from 'react';

export const INK = NEUTRAL.ink;
export const FROG = FROG_PALETTE.body;
export const BALL_EDGE = FROG_PALETTE.rim;
export const DARK = FROG_PALETTE.deep;
export const GRID = NEUTRAL.grid;
/** the one outline width of every picture (see DESIGN_SYSTEM.md, tile previews) */
export const OUTLINE = 3.2;

// Real-object colours: only for things that really have that colour.
export const SUN = '#FFD34D';
export const CORAL = '#FF8A6B';
export const FLAME = '#FFB347';
export const WOOD = '#EBCB92';
export const SKIN = '#F2C7A0';
export const APPLE = '#E5483B';
export const WATER = '#CDE7F5';
export const COOKIE = '#E0A96D';

/** Timing props: start --t and length --len in --dur units, plus extras. */
export function at(t: number, len = 2, extra: Record<string, string | number> = {}): CSSProperties {
  return { '--t': t, '--len': len, ...extra } as CSSProperties;
}

/** Start offsets for the move animations: where the thing comes from, relative to where it rests. */
export function mv(dx: number, dy: number, more: Record<string, string | number> = {}): Record<string, string | number> {
  return { '--dx': `${dx}px`, '--dy': `${dy}px`, ...more };
}
