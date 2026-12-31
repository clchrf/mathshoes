// Shared geometry for every manipulative. One rule makes the set coherent:
// a unit always sits in a square cell of side `pitch`, and every
// representation (dots, ten-frame, ten-strip, ten-bar, hundred-square,
// fireflies, dumplings) places its units on that same grid. So "7" is the
// same shape everywhere: a row of five over a row of two, at the same size.
//
//   unit  = dot diameter (CSS px, default 28 so a child can see each one)
//   pitch = unit * 9/7 (36 at the default): one cell
//   five-gap = 0.5 pitch of extra air between groups of five in a LINE of dots
//   ten-gap  = 0.75 pitch between groups of ten (two frames, two blocks of dots)
//
// Frames and bars never get a five-gap (they are one object); they show the
// five with a heavier divider line instead, so a ten-strip and a ten-bar are
// exactly 10 pitches long and line up cell for cell.

export const DEFAULT_UNIT = 28;
export const FIVE_GAP = 0.5;
export const TEN_GAP = 0.75;

export interface Point {
  x: number;
  y: number;
}

export interface Box {
  width: number;
  height: number;
}

export const pitchOf = (unit: number) => (unit * 9) / 7;

/** Outer stroke of frames/bars (heavier) and inner cell lines (lighter). */
export const frameStroke = (pitch: number) => Math.max(2, pitch * 0.075);
export const cellStroke = (pitch: number) => Math.max(1.25, pitch * 0.042);
/** The five-anchor line (between the two fives of every ten): clearly the
 *  heaviest line on a frame or bar, so 5 + 5 reads before anything is counted. */
export const fiveStroke = (pitch: number) => Math.max(3, pitch * 0.115);

/** Padding around a frame so its outer stroke is never clipped. Shared by
 *  DotGroup so dots and frames line up when stacked. */
export const framePad = (pitch: number) => frameStroke(pitch) / 2 + 1;

/** Round to 0.01 px: keeps SVG output short and tests stable. */
export const r2 = (n: number) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ five */

export interface FiveOptions {
  pitch: number;
  pad: number;
  /** groups of ten side by side before wrapping (2 = like a double ten-frame) */
  tensPerRow?: number;
}

/** Ten-frame order without the frame: rows of five, top row left→right
 *  first; each ten is a 2×5 block; tens sit side by side (ten-gap). */
export function fivePosition(i: number, { pitch: p, pad, tensPerRow = 2 }: FiveOptions): Point {
  const ten = Math.floor(i / 10);
  const within = i % 10;
  const tenCol = ten % tensPerRow;
  const tenRow = Math.floor(ten / tensPerRow);
  return {
    x: pad + tenCol * (5 + TEN_GAP) * p + ((within % 5) + 0.5) * p,
    y: pad + tenRow * (2 + TEN_GAP) * p + (Math.floor(within / 5) + 0.5) * p,
  };
}

/** Box for `slots` positions in five layout. `fit` crops an unused bottom row. */
export function fiveBox(slots: number, opts: FiveOptions & { fit?: boolean }): Box {
  const { pitch: p, pad, tensPerRow = 2, fit } = opts;
  const tens = Math.max(1, Math.ceil(slots / 10));
  const cols = Math.min(tens, tensPerRow);
  const rows = Math.ceil(tens / tensPerRow);
  const lastRowHeight = fit && tens === 1 && slots <= 5 ? 1 : 2;
  return {
    width: pad * 2 + cols * 5 * p + (cols - 1) * TEN_GAP * p,
    height: pad * 2 + (rows - 1) * (2 + TEN_GAP) * p + lastRowHeight * p,
  };
}

/* ------------------------------------------------------------------ line */

/** One row; extra air after every five (and a bit more after every ten). */
export function linePosition(i: number, p: number, pad: number): Point {
  const extra = Math.floor(i / 5) * FIVE_GAP + Math.floor(i / 10) * (TEN_GAP - FIVE_GAP);
  return { x: pad + (i + 0.5 + extra) * p, y: pad + 0.5 * p };
}

export function lineBox(slots: number, p: number, pad: number): Box {
  if (slots <= 0) return { width: pad * 2 + p, height: pad * 2 + p };
  const last = linePosition(slots - 1, p, pad);
  return { width: last.x + 0.5 * p + pad, height: pad * 2 + p };
}

/* ------------------------------------------------------------------ dice */

/** Standard die faces on a 3×3 grid, listed in reading order (row by row)
 *  so "count one by one" marks go left→right, top→bottom.
 *  Nested on purpose: 3 = 2 + centre, 5 = 4 + centre. */
export const DICE_PIPS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

/** Distance between two dice faces (× pitch). Corner pips of neighbouring
 *  faces end up 2.6 pitches apart vs 2 inside a face, so 7 reads as 5 | 2. */
export const DICE_FACE_STEP = 4.6;

/** 1–6: one face; 7–10: a full five face plus the rest (five is the anchor). */
export function diceFaces(n: number): number[] {
  if (n <= 0) return [];
  if (n <= 6) return [n];
  return [5, Math.min(5, n - 5)];
}

export function dicePositions(n: number, p: number, pad: number): { points: Point[]; box: Box } {
  const faces = diceFaces(n);
  const points: Point[] = [];
  faces.forEach((f, k) => {
    const ox = pad + k * DICE_FACE_STEP * p; // 3 cells per face + 1.6 cells of air
    for (const [c, r] of DICE_PIPS[f]) points.push({ x: ox + (c + 0.5) * p, y: pad + (r + 0.5) * p });
  });
  const nFaces = Math.max(1, faces.length);
  return { points, box: { width: pad * 2 + ((nFaces - 1) * DICE_FACE_STEP + 3) * p, height: pad * 2 + 3 * p } };
}

/* --------------------------------------------------------------- scatter */

/** Deterministic PRNG so a scatter looks the same on every render. */
export function mulberry32(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Even-but-natural positions (Mitchell's best candidate), never closer
 *  than `minGap` × pitch centre to centre, inside a box sized for n.
 *  Same seed → same picture; a different seed → a new arrangement of the
 *  same count (useful for conservation: "is it still 7?"). */
export function scatterPositions(
  n: number,
  seed: number,
  p: number,
  pad: number,
  spread = 1,
  minGap = 1.12,
): { points: Point[]; box: Box } {
  let scale = 1;
  for (let attempt = 0; attempt < 12; attempt++) {
    const rand = mulberry32(seed * 7919 + attempt * 104729 + 1);
    const area = n * (1.6 * p) ** 2 * spread * scale;
    const w = Math.max(3 * p, Math.sqrt(area * 1.7));
    const h = Math.max(2 * p, area / w);
    const minD = minGap * p;
    const pts: Point[] = [];
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      let best: Point | null = null;
      let bestD = -1;
      for (let k = 0; k < 24; k++) {
        const c = { x: p / 2 + rand() * (w - p), y: p / 2 + rand() * (h - p) };
        let d = Infinity;
        for (const q of pts) d = Math.min(d, Math.hypot(q.x - c.x, q.y - c.y));
        if (d > bestD) {
          bestD = d;
          best = c;
        }
      }
      if (!best || (pts.length > 0 && bestD < minD)) ok = false;
      else pts.push(best);
    }
    if (ok) return { points: pts.map((q) => ({ x: pad + q.x, y: pad + q.y })), box: { width: w + pad * 2, height: h + pad * 2 } };
    scale *= 1.15;
  }
  // Fallback (never expected): a plain line, which cannot overlap.
  const points = Array.from({ length: n }, (_, i) => linePosition(i, p, pad));
  return { points, box: lineBox(n, p, pad) };
}

/* ----------------------------------------------------------------- frame */

export type FrameKind = 'ten' | 'five' | 'strip' | 'double';

/** Cell centre for slot i. Ten: 2×5, top row left→right first. Five: 1×5.
 *  Strip: 1×10. Double: two ten-frames side by side (ten-gap apart). */
export function frameCell(i: number, kind: FrameKind, p: number, pad: number): Point {
  if (kind === 'strip' || kind === 'five') return { x: pad + (i + 0.5) * p, y: pad + 0.5 * p };
  const frame = Math.floor(i / 10);
  const w = i % 10;
  return {
    x: pad + frame * (5 + TEN_GAP) * p + ((w % 5) + 0.5) * p,
    y: pad + (Math.floor(w / 5) + 0.5) * p,
  };
}

export function frameSlots(kind: FrameKind): number {
  return kind === 'five' ? 5 : kind === 'double' ? 20 : 10;
}

export function frameBox(kind: FrameKind, p: number, pad: number): Box {
  switch (kind) {
    case 'five':
      return { width: pad * 2 + 5 * p, height: pad * 2 + p };
    case 'strip':
      return { width: pad * 2 + 10 * p, height: pad * 2 + p };
    case 'double':
      return { width: pad * 2 + (10 + TEN_GAP) * p, height: pad * 2 + 2 * p };
    default:
      return { width: pad * 2 + 5 * p, height: pad * 2 + 2 * p };
  }
}

/* ----------------------------------------------------------------- a11y */

/** Decorative by default; with a title the SVG becomes one labelled image. */
export function svgA11y(title?: string, speak?: string) {
  const speech = speak ? { 'data-speak': speak, 'data-speak-kind': 'content' as const } : {};
  return title
    ? { role: 'img' as const, 'aria-label': title, ...speech }
    : { 'aria-hidden': true as const, focusable: 'false' as const, ...speech };
}

/** Fill-order states shared by every unit-holding component. */
export interface UnitCounts {
  /** solid units (group A), filled first */
  a: number;
  /** ring units (group B: hollow + centre dot), after A */
  b?: number;
  /** dashed empty places after A and B: units that were taken away */
  ghost?: number;
  /** indices (fill order) of units crossed out with a slash (being taken away) */
  crossed?: readonly number[];
  /** indices (fill order) that carry a counting tick ("幫我做記號") */
  counted?: readonly number[];
}

export type UnitVariant = 'solid' | 'ring' | 'ghost';
/** 'count': a counting ball (green); 'place': a "one" of place value (yellow). */
export type UnitTone = 'count' | 'place';

export function variantAt(i: number, a: number, b: number, ghost: number): UnitVariant | null {
  if (i < a) return 'solid';
  if (i < a + b) return 'ring';
  if (i < a + b + ghost) return 'ghost';
  return null;
}
