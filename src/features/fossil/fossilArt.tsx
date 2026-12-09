// Original flat fossil art: cream bones set in a brown stone slab, no
// outlines. Contrast: bone on slab ≈ 4:1, slab on white ≈ 5:1 (WCAG 1.4.11).
// Decorative (aria-hidden); names and counts are always given as text.

export const BONE = '#F3E9D7';
export const SLAB = '#8B6A4F';
export const HOLE = '#6F523B';
export const DIRT = '#5E4633';
const DIRT_DOT = '#4A3727';

type Pt = [number, number];
const Line = ({ pts, w }: { pts: Pt[]; w: number }) => (
  <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={BONE} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);
const Spine = ({ d, w = 9 }: { d: string; w?: number }) => <path d={d} fill="none" stroke={BONE} strokeWidth={w} strokeLinecap="round" strokeDasharray={`3 ${w + 4}`} />;
const Curve = ({ d, w }: { d: string; w: number }) => <path d={d} fill="none" stroke={BONE} strokeWidth={w} strokeLinecap="round" />;

function TRex({ bare }: { bare?: boolean }) {
  return (
    <>
      {!bare && <path d="M26 118C18 96 30 70 62 66C84 64 104 58 124 44C140 26 168 16 196 20C220 24 232 44 226 64C222 80 206 88 190 90C196 112 192 146 176 160C160 172 132 170 116 160C98 170 56 170 38 156C30 148 30 132 26 118Z" fill={SLAB} />}
      <path d="M148 46C148 32 166 24 188 26C208 28 218 38 216 50C214 58 204 61 192 61L170 64C158 65 148 58 148 46Z" fill={BONE} />
      <circle cx={170} cy={42} r={7.5} fill={HOLE} />
      <ellipse cx={205} cy={37} rx={3.5} ry={2.5} fill={HOLE} />
      <path d="M160 68L200 65C207 65 209 71 203 74L170 78C160 79 155 72 160 68Z" fill={BONE} />
      <Line pts={[[150, 62], [140, 70], [132, 76]]} w={9} />
      <Spine d="M128 80C110 88 90 92 70 96C52 100 40 106 30 112" w={10} />
      {[0, 1, 2, 3].map((i) => (
        <Curve key={i} d={`M${122 - i * 11} ${84 + i * 2}C${124 - i * 11} ${96 + i * 2} ${118 - i * 11} ${106 + i * 2} ${110 - i * 11} ${112 + i}`} w={6} />
      ))}
      <ellipse cx={80} cy={98} rx={15} ry={9} fill={BONE} />
      <Line pts={[[72, 104], [64, 126], [72, 146]]} w={9} />
      <Line pts={[[72, 149], [88, 151]]} w={7} />
      <Line pts={[[88, 104], [102, 124], [96, 146]]} w={11} />
      <Line pts={[[96, 149], [116, 151]]} w={8} />
      <Line pts={[[136, 86], [144, 96], [152, 94]]} w={5} />
    </>
  );
}

function LongNeck({ bare }: { bare?: boolean }) {
  return (
    <>
      {!bare && <path d="M14 120C10 104 26 92 52 90C70 76 96 70 120 72C140 58 150 34 170 22C190 12 214 16 222 32C228 46 216 56 202 56C190 74 178 92 172 104C178 124 172 150 156 158C132 166 108 160 92 156C70 164 30 160 20 146C16 138 16 128 14 120Z" fill={SLAB} />}
      <path d="M196 26C206 22 218 26 218 36C218 44 208 47 198 44L188 40C184 34 188 28 196 26Z" fill={BONE} />
      <circle cx={204} cy={33} r={4} fill={HOLE} />
      <Spine d="M188 42C174 50 164 62 156 76C150 86 144 92 136 96" />
      <Spine d="M132 98C112 92 92 92 70 98C50 104 34 112 20 126" w={10} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Curve key={i} d={`M${124 - i * 12} ${96 - (i < 3 ? i : 4 - i)}C${126 - i * 12} 110 ${120 - i * 12} 120 ${112 - i * 12} 124`} w={6} />
      ))}
      <Line pts={[[124, 112], [128, 136], [124, 154]]} w={10} />
      <Line pts={[[110, 114], [106, 136], [110, 154]]} w={9} />
      <Line pts={[[72, 108], [76, 134], [72, 152]]} w={10} />
      <Line pts={[[60, 110], [56, 134], [60, 152]]} w={9} />
    </>
  );
}

function Triceratops({ bare }: { bare?: boolean }) {
  return (
    <>
      {!bare && <path d="M24 92C20 50 50 18 92 16C128 14 156 30 176 52C200 64 226 92 228 120C230 148 208 166 176 164C150 170 112 166 82 160C46 154 26 126 24 92Z" fill={SLAB} />}
      <circle cx={88} cy={88} r={56} fill={BONE} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (0.55 + i * 0.125);
        return <circle key={i} cx={88 + Math.cos(a) * 56} cy={88 + Math.sin(a) * 56} r={8} fill={BONE} />;
      })}
      <path d="M112 84C134 66 170 72 186 100L204 114C210 120 206 130 196 130L170 128C154 140 128 140 114 128Z" fill={BONE} />
      <path d="M110 40C100 76 102 108 118 136" fill="none" stroke={SLAB} strokeWidth={5} strokeLinecap="round" />
      <path d="M200 114L218 124L200 132Z" fill={BONE} stroke={BONE} strokeWidth={4} strokeLinejoin="round" />
      <path d="M140 82C156 62 176 46 198 38C186 56 168 76 152 92Z" fill={BONE} />
      <path d="M128 84C138 62 152 44 170 32C162 52 150 72 140 90Z" fill={BONE} />
      <path d="M184 102L194 86L194 108Z" fill={BONE} stroke={BONE} strokeWidth={4} strokeLinejoin="round" />
      <circle cx={156} cy={102} r={7} fill={HOLE} />
      <path d="M176 122L196 124" stroke={HOLE} strokeWidth={3} strokeLinecap="round" />
    </>
  );
}

function Stegosaurus({ bare }: { bare?: boolean }) {
  const plates: Pt[] = [[60, 74], [80, 60], [102, 52], [124, 54], [146, 64]];
  return (
    <>
      {!bare && <path d="M18 116C12 96 30 76 52 64C78 40 120 30 154 44C176 52 196 70 214 86C228 98 224 116 208 120C204 140 190 158 168 162C140 168 104 166 80 160C54 166 26 154 22 138C20 130 20 122 18 116Z" fill={SLAB} />}
      {plates.map(([x, y]) => (
        <path key={x} d={`M${x - 12} ${y + 22}L${x} ${y - 6}L${x + 12} ${y + 22}Z`} fill={BONE} stroke={BONE} strokeWidth={6} strokeLinejoin="round" />
      ))}
      <Spine d="M200 100C186 92 168 88 150 88C120 86 90 88 66 94C48 98 34 106 24 116" w={10} />
      <path d="M196 94C206 90 216 94 218 102C218 108 210 110 202 108Z" fill={BONE} />
      <circle cx={208} cy={99} r={3} fill={HOLE} />
      <Line pts={[[30, 110], [20, 96]]} w={6} />
      <Line pts={[[36, 106], [30, 90]]} w={6} />
      {[0, 1, 2, 3].map((i) => (
        <Curve key={i} d={`M${138 - i * 16} 92C${140 - i * 16} 104 ${134 - i * 16} 114 ${126 - i * 16} 118`} w={6} />
      ))}
      <Line pts={[[146, 100], [150, 126], [146, 150]]} w={10} />
      <Line pts={[[90, 104], [86, 128], [92, 150]]} w={10} />
    </>
  );
}

const ART = [TRex, LongNeck, Triceratops, Stegosaurus];

/** One of the four fossils (index from DINOS). */
export function Fossil({ index, className }: { index: number; className?: string }) {
  const Art = ART[index % ART.length];
  return (
    <svg className={className} viewBox="0 0 240 180" aria-hidden="true" focusable="false">
      <Art />
    </svg>
  );
}

/**
 * The real bones of each fossil, as crops of its skeleton (no slab): skull,
 * neck, ribs, legs, tail… What the child digs up is exactly what the
 * dinosaur is made of, so the finished fossil is "my bones put together".
 * Each region is [x, y, width, height] in the 240×180 art.
 */
export const PIECES: Array<Array<[number, number, number, number]>> = [
  // 暴龍: skull, jaw+neck, ribs+arm, hip+legs, tail
  [[144, 20, 78, 46], [130, 60, 82, 22], [94, 76, 64, 44], [56, 86, 66, 70], [22, 88, 56, 30]],
  // 長頸龍: head, neck, ribs, legs, tail
  [[184, 18, 40, 32], [132, 38, 62, 62], [62, 86, 74, 42], [48, 104, 90, 56], [12, 94, 54, 38]],
  // 三角龍: frill, horns, face, beak
  [[26, 26, 90, 124], [122, 28, 84, 68], [110, 84, 82, 58], [180, 104, 44, 32]],
  // 劍龍: plates, body, legs, head, tail spikes
  [[44, 44, 116, 48], [62, 84, 96, 36], [80, 98, 80, 58], [190, 86, 34, 28], [12, 84, 42, 36]],
];

export function pieceCount(dino: number): number {
  return PIECES[dino % PIECES.length].length;
}

/** One dug-up bone: piece `piece` of fossil `dino`, cream on transparent. */
export function BonePiece({ dino, piece, size = 48, rot = 0 }: { dino: number; piece: number; size?: number; rot?: number }) {
  const regions = PIECES[dino % PIECES.length];
  const [x, y, w, h] = regions[piece % regions.length];
  const Art = ART[dino % ART.length];
  return (
    <svg className="bone-piece" width={size} height={size} viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" style={rot ? { transform: `rotate(${rot}deg)` } : undefined}>
      <Art bare />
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
