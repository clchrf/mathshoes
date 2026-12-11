// Props for the 小劇場: flat geometric shapes in palette / scene-tone colours
// (ART_DIRECTION §1, §3): no outlines on scenery, an outline only where the
// child must see an edge (a cup, a bead). Every prop is drawn around its
// bottom centre (x, y) so it stands on a floor or a table, scaled by k.
// Nothing here carries a math colour (yellow one, blue ten, coral hundred).
import type { ReactNode } from 'react';
import { CAST, FROG, NEUTRAL, SCENE, SHOE } from '../../../design/palette';
import { TONE } from '../../../components/scenes/sceneTones';
import { Tulip, Stem } from '../../../components/scenes/draw';
import { Shoe } from './Stage';

type At = { x: number; y: number; k?: number };
const tf = (x: number, y: number, k = 1) => `translate(${x} ${y}) scale(${k})`;

/** A sock (white, grey cuff stripes), toe to the right. 44 × 60 at k = 1. */
export function Sock({ x, y, k = 1, flip }: At & { flip?: boolean }) {
  return (
    <g transform={`${tf(x, y, k)}${flip ? ' scale(-1 1)' : ''}`}>
      <path
        d="M-16 -60H6V-24C6 -18 10 -15 16 -13L22 -11C30 -8 30 0 22 0H-10C-16 0 -18 -4 -18 -10Z"
        fill={NEUTRAL.surface}
        stroke={NEUTRAL.grid}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path d="M-16 -52H6M-16 -45H6" stroke={NEUTRAL.grid} strokeWidth={3} />
    </g>
  );
}


/** A flower pot; `soil` fills it, `seed` shows a seed on the soil, `wet` adds drops. */
export function Pot({ x, y, k = 1, seed = false, wet = false, plant = 'none' }: At & { seed?: boolean; wet?: boolean; plant?: 'none' | 'sprout' | 'flower' }) {
  return (
    <g transform={tf(x, y, k)}>
      {plant === 'sprout' && (
        <g fill={TONE.leaf}>
          <rect x={-2.5} y={-74} width={5} height={30} rx={2.5} />
          <ellipse cx={-10} cy={-72} rx={10} ry={5} transform="rotate(-25 -10 -72)" />
          <ellipse cx={10} cy={-78} rx={10} ry={5} transform="rotate(25 10 -78)" />
        </g>
      )}
      {plant === 'flower' && (
        <g>
          <Stem x={0} base={-44} top={-104} w={5} />
          <Tulip x={0} y={-108} r={16} />
        </g>
      )}
      <path d="M-34 -50H34L26 0H-26Z" fill={TONE.roof} />
      <rect x={-38} y={-56} width={76} height={12} rx={4} fill={TONE.roof} />
      <rect x={-34} y={-58} width={68} height={6} rx={3} fill={TONE.woodDark} />
      {seed && <ellipse cx={0} cy={-62} rx={6} ry={4.5} fill={NEUTRAL.ink2} />}
      {wet && (
        <g fill={TONE.roof}>
          <path d="M-14 -84c-4 6-5 9-5 11a5 5 0 0 0 10 0c0-2-1-5-5-11z" />
          <path d="M6 -96c-4 6-5 9-5 11a5 5 0 0 0 10 0c0-2-1-5-5-11z" />
          <path d="M20 -78c-4 6-5 9-5 11a5 5 0 0 0 10 0c0-2-1-5-5-11z" />
        </g>
      )}
    </g>
  );
}

/** A small seed bag. */
export function SeedBag({ x, y, k = 1 }: At) {
  return (
    <g transform={tf(x, y, k)}>
      <path d="M-18 0V-40L-14 -46H14L18 -40V0Z" fill={SCENE.path} stroke={TONE.woodDark} strokeWidth={2.5} strokeLinejoin="round" />
      <ellipse cx={0} cy={-20} rx={5} ry={4} fill={NEUTRAL.ink2} />
    </g>
  );
}

/** A watering can, spout to the right. */
export function WateringCan({ x, y, k = 1, pour = false, toward = 'right' }: At & { pour?: boolean; toward?: 'left' | 'right' }) {
  return (
    <g transform={`${tf(x, y, k)}${toward === 'left' ? ' scale(-1 1)' : ''}${pour ? ' rotate(28 0 -20)' : ''}`}>
      <path d="M16 -30L44 -50" stroke={NEUTRAL.grid} strokeWidth={7} strokeLinecap="round" />
      <rect x={-26} y={-42} width={44} height={42} rx={9} fill={NEUTRAL.grid} />
      <path d="M-26 -30C-44 -30 -44 -6 -26 -10" fill="none" stroke={NEUTRAL.grid} strokeWidth={6} />
    </g>
  );
}

/** A round bead (light, outlined) or a square bead (dark): shape AND lightness differ. */
export function Bead({ x, y, kind, k = 1, ghost = false }: { x: number; y: number; kind: 'round' | 'square'; k?: number; ghost?: boolean }) {
  const r = 13 * k;
  if (ghost)
    return kind === 'round' ? (
      <circle cx={x} cy={y} r={r} fill="none" stroke={NEUTRAL.grid} strokeWidth={2.5} strokeDasharray="5 4" />
    ) : (
      <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx={4 * k} fill="none" stroke={NEUTRAL.grid} strokeWidth={2.5} strokeDasharray="5 4" />
    );
  return kind === 'round' ? (
    <circle cx={x} cy={y} r={r} fill={NEUTRAL.surface} stroke={NEUTRAL.ink} strokeWidth={3} />
  ) : (
    <rect x={x - r * 0.92} y={y - r * 0.92} width={r * 1.84} height={r * 1.84} rx={4 * k} fill={NEUTRAL.ink2} />
  );
}

/**
 * A green shoelace with beads threaded on it, left → right. `beads` is the
 * sequence; `missing` adds a dashed empty place at the end (the next one).
 */
export function BeadLace({ x, y, beads, gap = 34, missing = false, k = 1 }: { x: number; y: number; beads: Array<'round' | 'square'>; gap?: number; missing?: boolean; k?: number }) {
  const n = beads.length + (missing ? 1 : 0);
  const w = (n - 1) * gap;
  return (
    <g>
      <path d={`M${x - 24} ${y}H${x + w + 24}`} stroke={SHOE.lace} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x - 26} cy={y} r={4} fill={FROG.rim} />
      {beads.map((b, i) => (
        <Bead key={i} x={x + i * gap} y={y} kind={b} k={k} />
      ))}
      {missing && (
        <g data-part="missing">
          <circle cx={x + beads.length * gap} cy={y} r={15 * k} fill={NEUTRAL.surface} stroke={NEUTRAL.ink} strokeWidth={2.5} strokeDasharray="5 4" />
        </g>
      )}
    </g>
  );
}

/** Scale tiles in rows, the pangolin's A-B pattern, top → bottom. `hide` leaves the last row as a dashed place. */
export function ScaleRows({ x, y, rows, hide = false }: { x: number; y: number; rows: Array<'light' | 'dark'>; hide?: boolean }) {
  const P = CAST.pangolin;
  return (
    <g>
      {rows.map((r, i) => {
        const last = hide && i === rows.length - 1;
        return (
          <g key={i} transform={`translate(${x} ${y + i * 30})`}>
            {[0, 1, 2, 3].map((c) =>
              last ? (
                <path key={c} d={`M${c * 34 - 14} 0a16 16 0 0 0 32 0z`} fill="none" stroke={NEUTRAL.ink} strokeWidth={2} strokeDasharray="4 4" />
              ) : (
                <path key={c} d={`M${c * 34 - 15} -4a17 17 0 0 0 34 0z`} fill={r === 'light' ? P.scale : P.scaleDark} />
              ),
            )}
          </g>
        );
      })}
    </g>
  );
}

/** A cup (white, grey outline) — outlined because each cup is counted. */
export function Cup({ x, y, k = 1, ghost = false }: At & { ghost?: boolean }) {
  return (
    <g transform={tf(x, y, k)}>
      <path
        d="M-14 -34H14L11 -2C11 -1 10 0 9 0H-9C-10 0 -11 -1 -11 -2Z"
        fill={ghost ? 'none' : NEUTRAL.surface}
        stroke={ghost ? NEUTRAL.grid : NEUTRAL.ink2}
        strokeWidth={2.5}
        strokeDasharray={ghost ? '5 4' : undefined}
        strokeLinejoin="round"
      />
      {!ghost && <path d="M13 -26C22 -26 22 -12 12 -12" fill="none" stroke={NEUTRAL.ink2} strokeWidth={2.5} />}
    </g>
  );
}

/** A thin line drawn between two things that belong together (one-to-one). */
export function PairLine({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={NEUTRAL.ink} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="1 6" />;
}

/** An open box (for 裡面／外面). `inside` is drawn so its top peeks over the front. */
export function OpenBox({ x, y, k = 1, inside }: At & { inside?: ReactNode }) {
  return (
    <g transform={tf(x, y, k)}>
      <path d="M-50 -64L-38 -80H38L50 -64Z" fill={TONE.woodDark} />
      {inside}
      <rect x={-50} y={-64} width={100} height={64} rx={4} fill={TONE.woodDeep} />
      <path d="M-50 -64L-62 -50M50 -64L62 -50" stroke={TONE.woodDeep} strokeWidth={8} strokeLinecap="round" />
    </g>
  );
}

/** A low table; things stand on it at y − 70k. */
export function Table({ x, y, k = 1 }: At) {
  return (
    <g transform={tf(x, y, k)}>
      <rect x={-80} y={-72} width={160} height={12} rx={6} fill={TONE.woodDark} />
      <rect x={-68} y={-62} width={10} height={62} rx={4} fill={TONE.woodDark} />
      <rect x={58} y={-62} width={10} height={62} rx={4} fill={TONE.woodDark} />
    </g>
  );
}
export const TABLE_TOP = 72;

/** A chair seen from the side; the seat is at y − 48k. */
export function Chair({ x, y, k = 1 }: At) {
  return (
    <g transform={tf(x, y, k)} fill={TONE.woodDark}>
      <rect x={18} y={-106} width={9} height={106} rx={4} />
      <rect x={-30} y={-52} width={58} height={9} rx={4} />
      <rect x={-28} y={-46} width={8} height={46} rx={4} />
    </g>
  );
}
export const CHAIR_SEAT = 52;

/** A door, a little open; `behind` is drawn first so the door hides most of it. */
export function Door({ x, y, k = 1, behind }: At & { behind?: ReactNode }) {
  return (
    <g transform={tf(x, y, k)}>
      <rect x={-56} y={-190} width={112} height={190} rx={6} fill={TONE.woodDark} />
      {behind}
      <path d="M-50 -184H40L56 -176V-4L40 0H-50Z" fill={TONE.woodDeep} />
      <circle cx={34} cy={-92} r={6} fill={TONE.woodDark} />
    </g>
  );
}

/** A woven basket; items are drawn before it so they peek out of the top. */
export function Basket({ x, y, k = 1, children }: At & { children?: ReactNode }) {
  return (
    <g transform={tf(x, y, k)}>
      {children}
      <path d="M-62 -56H62L52 0H-52Z" fill={TONE.woodDeep} />
      <path d="M-58 -38H58M-55 -20H55" stroke={TONE.woodDark} strokeWidth={3} />
      <rect x={-66} y={-62} width={132} height={10} rx={5} fill={TONE.woodDark} />
    </g>
  );
}

/** A plain picture tag on a basket or shelf: an icon on a white card, no words. */
export function Tag({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-26} y={-20} width={52} height={40} rx={10} fill={NEUTRAL.surface} stroke={NEUTRAL.line} strokeWidth={2} />
      {children}
    </g>
  );
}

export function Umbrella({ x, y, k = 1, color = CAST.magpie.body }: At & { color?: string }) {
  return (
    <g transform={tf(x, y, k)}>
      <path d="M0 -96V-8C0 2 -12 2 -12 -6" fill="none" stroke={NEUTRAL.ink2} strokeWidth={4} strokeLinecap="round" />
      <path d="M-56 -92C-50 -126 50 -126 56 -92C46 -98 38 -98 28 -92C18 -98 -18 -98 -28 -92C-38 -98 -46 -98 -56 -92Z" fill={color} />
    </g>
  );
}

/** A rain boot (the magpie's red), toe to the right. */
export function RainBoot({ x, y, k = 1 }: At) {
  return (
    <g transform={tf(x, y, k)}>
      <path d="M-16 -58H8V-22C8 -18 12 -16 18 -15C28 -13 30 -6 30 0H-16Z" fill={CAST.magpie.beak} />
      <rect x={-18} y={-62} width={28} height={8} rx={4} fill={CAST.magpie.beak} />
      <rect x={-16} y={-4} width={46} height={4} rx={2} fill={NEUTRAL.ink2} />
    </g>
  );
}

/** A sandal: a sole and two straps. */
export function Sandal({ x, y, k = 1 }: At) {
  return (
    <g transform={tf(x, y, k)}>
      <rect x={-22} y={-6} width={48} height={6} rx={3} fill={TONE.woodDark} />
      <path d="M-14 -6C-14 -18 2 -18 2 -6M8 -6C8 -16 22 -16 22 -6" fill="none" stroke={TONE.woodDark} strokeWidth={4.5} strokeLinecap="round" />
    </g>
  );
}

/** A sun hat. */
export function Hat({ x, y, k = 1 }: At) {
  return (
    <g transform={tf(x, y, k)}>
      <ellipse cx={0} cy={-6} rx={36} ry={7} fill={TONE.woodDeep} />
      <path d="M-20 -8C-20 -32 20 -32 20 -8Z" fill={TONE.woodDeep} />
      <rect x={-20} y={-14} width={40} height={6} fill={TONE.woodDark} />
    </g>
  );
}

export function SunIcon({ x, y, k = 1 }: At) {
  return <circle cx={x} cy={y} r={16 * k} fill={FROG.belly} stroke={TONE.woodDeep} strokeWidth={2} />;
}

export function RainIcon({ x, y, k = 1 }: At) {
  return (
    <g transform={tf(x, y, k)}>
      <g fill={NEUTRAL.surface} stroke={TONE.roof} strokeWidth={2}>
        <path d="M-20 0C-30 0 -30 -14 -18 -14C-16 -26 4 -28 8 -16C20 -18 24 0 12 0Z" />
      </g>
      <path d="M-12 6l-3 7M0 6l-3 7M12 6l-3 7" stroke={TONE.roof} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** A two-step shelf: things stand on the top board (y − 120k) or the bottom one (y − 10k). */
export function Shelf({ x, y, k = 1 }: At) {
  return (
    <g transform={tf(x, y, k)} fill={TONE.woodDark}>
      <rect x={-90} y={-130} width={10} height={130} rx={4} />
      <rect x={80} y={-130} width={10} height={130} rx={4} />
      <rect x={-96} y={-124} width={192} height={10} rx={5} />
      <rect x={-96} y={-14} width={192} height={10} rx={5} />
    </g>
  );
}
export const SHELF_TOP = 124;
export const SHELF_BOTTOM = 14;

/** Small picture for a pause option card (80 × 64 box). */
export function OptionArt({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <svg className="theater-option__art" viewBox="0 0 80 64" width={80} height={64} aria-hidden="true" focusable="false" data-art={label}>
      {children}
    </svg>
  );
}

/** Re-export so episodes import every drawing from one place. */
export { Shoe };
