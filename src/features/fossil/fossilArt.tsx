// Original flat fossil art: cream bones set in a brown stone slab, no
// outlines. Contrast: bone on slab ≈ 4:1, slab on white ≈ 5:1 (WCAG 1.4.11).
// Decorative (aria-hidden); names and counts are always given as text.
// Each fossil is built from separate bones, so what the child digs up is
// exactly what the finished fossil is made of.

import type { CSSProperties, ReactNode } from 'react';
import { MATERIAL } from '../../design/palette';

export const BONE = MATERIAL.bone;
export const SLAB = MATERIAL.slab;
export const HOLE = MATERIAL.hole;
export const DIRT = MATERIAL.dirt;
const DIRT_DOT = MATERIAL.dirtDot;

type Pt = [number, number];
const Line = ({ pts, w }: { pts: Pt[]; w: number }) => (
  <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={BONE} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);
const Curve = ({ d, w }: { d: string; w: number }) => <path d={d} fill="none" stroke={BONE} strokeWidth={w} strokeLinecap="round" />;

/** [x, y, width, height] in the 240×180 art. */
type Box = [number, number, number, number];
interface Piece {
  box: Box;
  node: ReactNode;
}
interface DinoArt {
  slab: string;
  /** separate bones, in drawing order */
  pieces: Piece[];
  /** drawn on top of everything (grooves), full fossil only */
  overlay?: ReactNode;
  /** which bones turn up first when digging: big, telling ones first */
  digOrder: number[];
  /** small loose bones for digs with more bones than the skeleton has parts */
  extras: Piece[];
}

const RIB: Piece = { box: [-6, -3, 24, 36], node: <Curve d="M4 0C8 12 6 22 -2 30" w={6} /> };
const VERTEBRA: Piece = {
  box: [-14, -18, 28, 32],
  node: (
    <>
      <rect x={-9} y={0} width={18} height={11} rx={4} fill={BONE} />
      <path d="M-4 2L0 -15L4 2Z" fill={BONE} stroke={BONE} strokeWidth={3} strokeLinejoin="round" />
      <Line pts={[[-12, 3], [12, 3]]} w={4} />
    </>
  ),
};
const TOOTH: Piece = { box: [-9, -17, 18, 30], node: <path d="M-6 10C-7 0 -3 -9 0 -15C3 -9 7 0 6 10Z" fill={BONE} stroke={BONE} strokeWidth={2} strokeLinejoin="round" /> };

/**
 * A stretch of backbone: vertebrae on a thin cord, so one piece always reads
 * as ONE bone (dots alone would be counted as several).
 */
const SpinePart = ({ d, w = 9 }: { d: string; w?: number }) => (
  <>
    <path d={d} fill="none" stroke={BONE} strokeWidth={Math.round(w * 0.4)} strokeLinecap="round" />
    <path d={d} fill="none" stroke={BONE} strokeWidth={w} strokeLinecap="round" strokeDasharray={`3 ${w + 4}`} />
  </>
);

const TREX: DinoArt = {
  slab: 'M26 118C18 96 30 70 62 66C84 64 104 58 124 44C140 26 168 16 196 20C220 24 232 44 226 64C222 80 206 88 190 90C196 112 192 146 176 160C160 172 132 170 116 160C98 170 56 170 38 156C30 148 30 132 26 118Z',
  pieces: [
    {
      box: [147, 24, 71, 41],
      node: (
        <>
          <path d="M148 46C148 32 166 24 188 26C208 28 218 38 216 50C214 58 204 61 192 61L170 64C158 65 148 58 148 46Z" fill={BONE} />
          <circle cx={170} cy={42} r={7.5} fill={HOLE} />
          <ellipse cx={205} cy={37} rx={3.5} ry={2.5} fill={HOLE} />
        </>
      ),
    },
    { box: [157, 64, 51, 16], node: <path d="M160 68L200 65C207 65 209 71 203 74L170 78C160 79 155 72 160 68Z" fill={BONE} /> },
    { box: [126, 56, 29, 25], node: <Line pts={[[150, 62], [140, 70], [132, 76]]} w={9} /> },
    { box: [64, 74, 70, 28], node: <SpinePart d="M128 80C110 88 90 92 70 96" w={10} /> },
    { box: [24, 91, 48, 27], node: <SpinePart d="M66 97C52 100 40 106 30 112" w={10} /> },
    {
      box: [73, 80, 54, 39],
      node: (
        <>
          <Line pts={[[123, 84], [89, 90]]} w={5} />
          {[0, 1, 2, 3].map((i) => (
            <Curve key={i} d={`M${122 - i * 11} ${84 + i * 2}C${124 - i * 11} ${96 + i * 2} ${118 - i * 11} ${106 + i * 2} ${110 - i * 11} ${112 + i}`} w={6} />
          ))}
        </>
      ),
    },
    { box: [64, 88, 32, 20], node: <ellipse cx={80} cy={98} rx={15} ry={9} fill={BONE} /> },
    {
      box: [58, 98, 35, 58],
      node: (
        <>
          <Line pts={[[72, 104], [64, 126], [72, 146]]} w={9} />
          <Line pts={[[72, 149], [88, 151]]} w={7} />
        </>
      ),
    },
    {
      box: [81, 97, 41, 60],
      node: (
        <>
          <Line pts={[[88, 104], [102, 124], [96, 146]]} w={11} />
          <Line pts={[[96, 149], [116, 151]]} w={8} />
        </>
      ),
    },
    { box: [132, 82, 23, 17], node: <Line pts={[[136, 86], [144, 96], [152, 94]]} w={5} /> },
  ],
  digOrder: [0, 8, 5, 4, 6, 1, 7, 3, 2, 9],
  extras: [RIB, VERTEBRA],
};

const LONGNECK: DinoArt = {
  slab: 'M14 120C10 104 26 92 52 90C70 76 96 70 120 72C140 58 150 34 170 22C190 12 214 16 222 32C228 46 216 56 202 56C190 74 178 92 172 104C178 124 172 150 156 158C132 166 108 160 92 156C70 164 30 160 20 146C16 138 16 128 14 120Z',
  pieces: [
    {
      box: [185, 23, 34, 23],
      node: (
        <>
          <path d="M196 26C206 22 218 26 218 36C218 44 208 47 198 44L188 40C184 34 188 28 196 26Z" fill={BONE} />
          <circle cx={204} cy={33} r={4} fill={HOLE} />
        </>
      ),
    },
    { box: [130, 36, 63, 65], node: <SpinePart d="M188 42C174 50 164 62 156 76C150 86 144 92 136 96" /> },
    { box: [64, 87, 74, 17], node: <SpinePart d="M132 98C112 92 92 92 70 98" w={10} /> },
    { box: [14, 94, 56, 38], node: <SpinePart d="M64 100C48 106 34 114 20 126" w={10} /> },
    {
      box: [60, 90, 69, 38],
      node: (
        <>
          <Line pts={[[125, 96], [100, 94], [75, 96]]} w={5} />
          {[0, 1, 2, 3, 4].map((i) => (
            <Curve key={i} d={`M${124 - i * 12} ${96 - (i < 3 ? i : 4 - i)}C${126 - i * 12} 110 ${120 - i * 12} 120 ${112 - i * 12} 124`} w={6} />
          ))}
        </>
      ),
    },
    { box: [118, 106, 16, 54], node: <Line pts={[[124, 112], [128, 136], [124, 154]]} w={10} /> },
    { box: [100, 108, 15, 51], node: <Line pts={[[110, 114], [106, 136], [110, 154]]} w={9} /> },
    { box: [66, 102, 16, 56], node: <Line pts={[[72, 108], [76, 134], [72, 152]]} w={10} /> },
    { box: [50, 104, 15, 53], node: <Line pts={[[60, 110], [56, 134], [60, 152]]} w={9} /> },
  ],
  digOrder: [0, 1, 4, 3, 5, 2, 7, 6, 8],
  extras: [RIB, VERTEBRA],
};

const FRILL_BUMPS = Array.from({ length: 9 }, (_, i) => {
  const a = Math.PI * (0.55 + i * 0.125);
  return [88 + Math.cos(a) * 56, 88 + Math.sin(a) * 56] as Pt;
});

const TRICERATOPS: DinoArt = {
  slab: 'M24 92C20 50 50 18 92 16C128 14 156 30 176 52C200 64 226 92 228 120C230 148 208 166 176 164C150 170 112 166 82 160C46 154 26 126 24 92Z',
  pieces: [
    { box: [31, 31, 114, 114], node: <circle cx={88} cy={88} r={56} fill={BONE} /> },
    ...FRILL_BUMPS.map(([x, y]): Piece => ({ box: [Math.floor(x - 9), Math.floor(y - 9), 18, 18], node: <circle cx={x} cy={y} r={8} fill={BONE} /> })),
    {
      box: [109, 71, 100, 69],
      node: (
        <>
          <path d="M112 84C134 66 170 72 186 100L204 114C210 120 206 130 196 130L170 128C154 140 128 140 114 128Z" fill={BONE} />
          <circle cx={156} cy={102} r={7} fill={HOLE} />
          <path d="M176 122L196 124" stroke={HOLE} strokeWidth={3} strokeLinecap="round" />
        </>
      ),
    },
    { box: [197, 111, 24, 24], node: <path d="M200 114L218 124L200 132Z" fill={BONE} stroke={BONE} strokeWidth={4} strokeLinejoin="round" /> },
    { box: [139, 37, 60, 56], node: <path d="M140 82C156 62 176 46 198 38C186 56 168 76 152 92Z" fill={BONE} /> },
    { box: [127, 31, 44, 60], node: <path d="M128 84C138 62 152 44 170 32C162 52 150 72 140 90Z" fill={BONE} /> },
    { box: [181, 83, 16, 28], node: <path d="M184 102L194 86L194 108Z" fill={BONE} stroke={BONE} strokeWidth={4} strokeLinejoin="round" /> },
  ],
  overlay: <path d="M110 40C100 76 102 108 118 136" fill="none" stroke={SLAB} strokeWidth={5} strokeLinecap="round" />,
  digOrder: [0, 12, 10, 13, 14, 11, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  extras: [TOOTH],
};

const PLATES: Pt[] = [[60, 74], [80, 60], [102, 52], [124, 54], [146, 64]];
const STEGOSAURUS: DinoArt = {
  slab: 'M18 116C12 96 30 76 52 64C78 40 120 30 154 44C176 52 196 70 214 86C228 98 224 116 208 120C204 140 190 158 168 162C140 168 104 166 80 160C54 166 26 154 22 138C20 130 20 122 18 116Z',
  pieces: [
    ...PLATES.map(([x, y]): Piece => ({
      box: [x - 16, y - 10, 32, 36],
      node: <path d={`M${x - 12} ${y + 22}L${x} ${y - 6}L${x + 12} ${y + 22}Z`} fill={BONE} stroke={BONE} strokeWidth={6} strokeLinejoin="round" />,
    })),
    { box: [144, 82, 62, 24], node: <SpinePart d="M200 100C186 92 168 88 150 88" w={10} /> },
    { box: [60, 81, 90, 19], node: <SpinePart d="M144 88C120 86 90 88 66 94" w={10} /> },
    { box: [18, 90, 48, 32], node: <SpinePart d="M60 96C46 100 34 106 24 116" w={10} /> },
    {
      box: [195, 91, 24, 19],
      node: (
        <>
          <path d="M196 94C206 90 216 94 218 102C218 108 210 110 202 108Z" fill={BONE} />
          <circle cx={208} cy={99} r={3} fill={HOLE} />
        </>
      ),
    },
    { box: [16, 92, 18, 22], node: <Line pts={[[30, 110], [20, 96]]} w={6} /> },
    { box: [26, 86, 14, 24], node: <Line pts={[[36, 106], [30, 90]]} w={6} /> },
    {
      box: [74, 88, 69, 34],
      node: (
        <>
          <Line pts={[[139, 92], [89, 92]]} w={5} />
          {[0, 1, 2, 3].map((i) => (
            <Curve key={i} d={`M${138 - i * 16} 92C${140 - i * 16} 104 ${134 - i * 16} 114 ${126 - i * 16} 118`} w={6} />
          ))}
        </>
      ),
    },
    { box: [140, 94, 16, 62], node: <Line pts={[[146, 100], [150, 126], [146, 150]]} w={10} /> },
    { box: [80, 98, 18, 58], node: <Line pts={[[90, 104], [86, 128], [92, 150]]} w={10} /> },
  ],
  digOrder: [2, 8, 11, 12, 7, 1, 3, 13, 9, 6, 0, 4, 5, 10],
  extras: [RIB, VERTEBRA],
};

const ART: DinoArt[] = [TREX, LONGNECK, TRICERATOPS, STEGOSAURUS];
const artOf = (dino: number) => ART[dino % ART.length];

/**
 * One of the four fossils (index from DINOS). With `assemble`, the bones
 * fly into place one by one (the order they were dug up); --dur 0 (motion
 * off) shows the finished fossil at once.
 */
export function Fossil({ index, className, assemble = false }: { index: number; className?: string; assemble?: boolean }) {
  const art = artOf(index);
  const rank = (i: number) => art.digOrder.indexOf(i);
  return (
    <svg className={className} viewBox="0 0 240 180" aria-hidden="true" focusable="false">
      <path d={art.slab} fill={SLAB} />
      {art.pieces.map((p, i) => {
        const r = rank(i);
        return (
          <g
            key={i}
            data-piece={i}
            className={assemble ? 'fossil-piece' : undefined}
            style={assemble ? ({ '--i': r, '--fx': `${((r * 37) % 90) - 45}px`, '--fy': `${60 + ((r * 23) % 40)}px`, '--fr': `${((r * 53) % 80) - 40}deg` } as CSSProperties) : undefined}
          >
            {p.node}
          </g>
        );
      })}
      {art.overlay && <g className={assemble ? 'fossil-piece fossil-piece--last' : undefined}>{art.overlay}</g>}
    </svg>
  );
}

/** Order in which a fossil's own bones are dug up (indices into its parts). */
export function digOrder(dino: number): number[] {
  return artOf(dino).digOrder;
}

/** How many different bones each fossil is made of. */
export function partCount(dino: number): number {
  return artOf(dino).pieces.length;
}

/**
 * The k-th bone dug up from fossil `dino`: its real parts first (skull,
 * legs, ribs…, never twice), then small loose ribs / vertebrae / teeth.
 */
function pieceAt(dino: number, k: number): Piece {
  const art = artOf(dino);
  return k < art.digOrder.length ? art.pieces[art.digOrder[k]] : art.extras[(k - art.digOrder.length) % art.extras.length];
}

/** Smallest view (art units): small bones stay small instead of blowing up. */
const MIN_VIEW = 46;

/** The k-th dug-up bone of fossil `dino`, cream on transparent. */
export function BonePiece({ dino, k, size = 48, rot = 0 }: { dino: number; k: number; size?: number; rot?: number }) {
  const { box, node } = pieceAt(dino, k);
  const [x, y, w, h] = box;
  const side = Math.max(w, h, MIN_VIEW);
  const vb = `${x + w / 2 - side / 2} ${y + h / 2 - side / 2} ${side} ${side}`;
  return (
    <svg className="bone-piece" width={size} height={size} viewBox={vb} aria-hidden="true" focusable="false" style={rot ? { transform: `rotate(${rot}deg)` } : undefined}>
      {node}
    </svg>
  );
}

/** A blob of dirt covering a third of the dig site. */
export function DirtPatch({ index }: { index: number }) {
  const shapes = [
    'M8 30C6 10 30 2 52 8C76 4 96 18 92 40C98 64 84 92 58 92C32 98 4 84 8 60C2 50 4 40 8 30Z',
    'M6 40C2 16 26 4 50 10C72 2 98 14 94 38C100 62 88 90 62 94C34 100 8 86 10 62C4 54 4 48 6 40Z',
    'M10 26C12 8 36 2 56 8C80 6 98 22 94 46C98 70 82 94 56 92C30 96 6 80 8 56C4 44 6 34 10 26Z',
  ];
  const dots: Pt[] = [
    [30, 30],
    [64, 44],
    [40, 70],
    [74, 74],
    [22, 54],
  ];
  return (
    <svg className="dirt-patch" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={shapes[index % shapes.length]} fill={DIRT} />
      {dots.map(([x, y], i) => (
        <circle key={i} cx={(x + index * 7) % 90} cy={y} r={3} fill={DIRT_DOT} />
      ))}
    </svg>
  );
}
