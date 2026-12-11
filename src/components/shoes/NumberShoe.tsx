// Number shoes 數鞋 1–10: a shoe's size number IS how many steps long it is.
//
// Construction (side view, toe pointing RIGHT = the direction of counting up):
// - Every shoe is built on a grid of STEP units. The sole runs from x = 0 to
//   x = n × STEP exactly, outline included, so shoes placed heel-to-toe tile
//   a number path with no drift.
// - A sneaker read in under a second: a thick sole with one midsole line, a
//   raised heel collar with a pull tab and an ankle dip at the LEFT, a tongue
//   with criss-cross laces and a small bow, and the upper sloping down to a
//   lower, round toe box with a rubber toe cap at the RIGHT.
// - The heel, collar and laces are anchored to the heel; the toe box (and the
//   face) is anchored to the toe; only the low, flat vamp between them
//   stretches. So the 1-shoe is a chunky baby shoe and the 10-shoe is a long,
//   calm sneaker made from the very same parts.
// - Unit dots sit on a side stripe of the upper, ONE dot centered over each
//   step. The dots never move to show a group; instead the stripe is made of
//   panels of at most five steps, so 5|6 shows as a break in the stripe plus a
//   faint stitch (enclosure, like a ten-frame row) while spacing stays even.
// - One shared material for every size: numbers are told apart by length and
//   dots, never by color.
// - The face uses the frog's language: solid ink-oval eyes and a round-cap
//   mouth, placed on the toe box (baby schema).
import type { CharacterMood } from '../characters/types';
import { MATH, NEUTRAL, SHOE } from '../../design/palette';

/** SVG units per step. A shoe of size n is exactly n × STEP long. */
export const STEP = 40;
/** Height of every shoe (and of the packed ten's box) in SVG units. */
export const SHOE_H = 52;

/** Moods a shoe can show (a subset of the shared character moods). */
export type ShoeMood = 'default' | 'happy' | 'thinking' | 'hint' | 'stuck';
export const SHOE_MOODS: ShoeMood[] = ['default', 'happy', 'thinking', 'hint', 'stuck'];

const OUT = 2.5; // ink outline width
const HO = OUT / 2;
const SOLE_H = 9;
const SOLE_Y = SHOE_H - SOLE_H; // top of the sole
const STRIPE_H = 10.5; // side stripe (foxing) that holds the unit dots
const STRIPE_Y = SOLE_Y - 1 - STRIPE_H;
const DOT_R = 3.9;
const DOT_RIM = 1.5;
const DOT_Y = STRIPE_Y + STRIPE_H / 2;
const COLLAR = 8; // top of the heel collar: the highest point of the shoe
const VAMP = 20; // top line of the low vamp and toe box (much lower than the heel)
const HEEL_X = 3.5; // back of the upper (the sole sticks out a little behind it)
// the laced slope from the tongue down to the vamp (a cubic Bézier)
const SLOPE: [number, number][] = [
  [HEEL_X + 18.4, COLLAR + 1],
  [HEEL_X + 20.6, COLLAR + 5.5],
  [HEEL_X + 21.2, VAMP],
  [HEEL_X + 25.5, VAMP],
];
/** the face sits on the toe box (above the stripe), this far back from the toe tip */
const FACE_BACK = 12.8;
/** the rubber toe cap starts this far back from the toe tip (clear of the last dot) */
const TOE_CAP = 11.6;
const THROAT_END = SLOPE[3][0];
/** steps per stripe panel: the 5|6 break */
const GROUP = 5;
// side stripe fill: the palette's hairline grey, a quiet panel behind the dots
const STRIPE_FILL = NEUTRAL.line;
/** width of the numeral gutter used by `showNumber` (units) */
export const TAG_W = 40;

const bez = (t: number): [number, number] => {
  const u = 1 - t;
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((k) => SLOPE.reduce((acc, p, i) => acc + p[k] * w[i], 0)) as [number, number];
};

export const shoeLength = (n: number) => n * STEP;
/** x of the center of each unit dot: one per step, centered on it */
export const dotCentersX = (n: number) => Array.from({ length: n }, (_, i) => (i + 0.5) * STEP);
/** [start, end] of each stripe panel (steps, in units): five steps each, the last may be shorter */
export function stripePanels(n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let s = 0; s < n; s += GROUP) out.push([s * STEP, Math.min(n, s + GROUP) * STEP]);
  return out;
}

export function toShoeMood(mood: CharacterMood | ShoeMood | undefined): ShoeMood {
  return mood && (SHOE_MOODS as string[]).includes(mood) ? (mood as ShoeMood) : 'default';
}

const ZH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
/** Accessible name, e.g. 3 → "三號鞋，三步長" (2 steps read 兩步). */
export function shoeLabel(n: number, packed = false): string {
  if (packed && n === 10) return '十號鞋包成一個十';
  const steps = n === 2 ? '兩' : (ZH[n] ?? String(n));
  return `${ZH[n] ?? n}號鞋，${steps}步長`;
}

/** Upper outline for a shoe L units long. Its bottom edge hides under the sole. */
function upperPath(L: number): string {
  const x0 = HEEL_X;
  const x1 = L - 2.5; // toe tip: the outline stays inside the footprint
  const yb = SOLE_Y + 4;
  const toeStart = Math.max(THROAT_END, L - 14);
  const [p0, c1, c2, p3] = SLOPE;
  const C = COLLAR;
  const cmd = [
    `M${x0 + 0.5} ${yb}`,
    `C${x0 - 1.3} ${yb - 12} ${x0 - 1} ${C + 10} ${x0 + 0.4} ${C + 4}`, // heel counter: round at the back, leaning in at the top
    `C${x0 + 1} ${C + 1.2} ${x0 + 2.6} ${C} ${x0 + 5.2} ${C}`, // collar top at the heel
    `C${x0 + 7.8} ${C} ${x0 + 8.4} ${C + 4.6} ${x0 + 11} ${C + 4.6}`, // ankle dip
    `C${x0 + 13} ${C + 4.6} ${x0 + 12.8} ${C - 1.5} ${x0 + 15.4} ${C - 1.5}`, // up the tongue
    `C${x0 + 17} ${C - 1.5} ${x0 + 17.8} ${C - 0.4} ${p0[0]} ${p0[1]}`, // tongue front
    `C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p3[0]} ${p3[1]}`, // laced slope down to the vamp
  ];
  if (toeStart > THROAT_END) cmd.push(`L${toeStart} ${VAMP}`);
  const span = x1 - toeStart;
  // round toe box: the nose comes down and forward to the stripe
  cmd.push(`C${toeStart + span * 0.78} ${VAMP} ${x1} ${VAMP + 2.4} ${x1} ${VAMP + 9.5}`, `L${x1} ${yb}`, 'Z');
  return cmd.join(' ');
}

/** A lace drawn as a cord: an ink casing under a green core. */
function Cord({ d }: { d: string }) {
  return (
    <>
      <path d={d} fill="none" stroke={SHOE.outline} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={SHOE.lace} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** The small lace bow: two open loops, two tails and a knot. */
export function LaceBow({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-part="bow">
      <Cord d="M0 0 C-2.4 -4.6 -8 -5 -7.6 -1.4 C-7.3 1.4 -2.6 1.2 0 0" />
      <Cord d="M0 0 C2.4 -4.6 8 -5 7.6 -1.4 C7.3 1.4 2.6 1.2 0 0" />
      <Cord d="M0 0 Q-1.6 3 -4.2 5.2" />
      <Cord d="M0 0 Q1.8 2.8 4.6 4.6" />
      <circle r={1.9} fill={SHOE.lace} stroke={SHOE.outline} strokeWidth={1.4} />
    </g>
  );
}

/** slope tangent (unit vector) at t */
const tangent = (t: number): [number, number] => {
  const e = 0.001;
  const [ax, ay] = bez(Math.max(0, t - e));
  const [bx, by] = bez(Math.min(1, t + e));
  const len = Math.hypot(bx - ax, by - ay) || 1;
  return [(bx - ax) / len, (by - ay) / len];
};

/** Criss-cross laces over the tongue (cords crossing the edge), then the bow on top. */
function Laces() {
  const ts = [0.28, 0.64];
  return (
    <g data-part="laces">
      {ts.map((t, i) => {
        const [x, y] = bez(t);
        const [tx, ty] = tangent(t);
        // a narrow X across the edge: two cords tilted ± from the edge normal
        const r = 3.2;
        const d = [0.5, -0.5]
          .map((tilt) => {
            let nx = -ty + tx * tilt;
            let ny = tx + ty * tilt;
            const l = Math.hypot(nx, ny);
            nx /= l;
            ny /= l;
            return `M${x - nx * r} ${y - ny * r} L${x + nx * r} ${y + ny * r}`;
          })
          .join(' ');
        return <Cord key={i} d={d} />;
      })}
      <LaceBow x={HEEL_X + 14.8} y={COLLAR - 2.2} scale={0.9} />
    </g>
  );
}

/** The toe-box face, anchored to the toe. */
function Face({ L, mood }: { L: number; mood: ShoeMood }) {
  const fx = L - FACE_BACK; // face center: on the toe box, above the stripe
  const ey = VAMP + 4.7; // eye center
  const ex = 3.4; // half the distance between the eyes
  const my = VAMP + 8.8; // mouth line
  const rx = 2.05;
  const ry = 2.45;
  const ink = NEUTRAL.ink;
  const eyes = (() => {
    if (mood === 'happy')
      return (
        <g fill="none" stroke={ink} strokeWidth={1.7} strokeLinecap="round">
          <path d={`M${fx - ex - 2.1} ${ey + 0.9} Q${fx - ex} ${ey - 2.2} ${fx - ex + 2.1} ${ey + 0.9}`} />
          <path d={`M${fx + ex - 2.1} ${ey + 0.9} Q${fx + ex} ${ey - 2.2} ${fx + ex + 2.1} ${ey + 0.9}`} />
        </g>
      );
    if (mood === 'stuck')
      // puzzled, not upset: one eye a little smaller and higher
      return (
        <g fill={ink}>
          <ellipse cx={fx - ex} cy={ey} rx={rx} ry={ry} />
          <ellipse cx={fx + ex} cy={ey - 0.5} rx={1.45} ry={1.75} />
        </g>
      );
    const dx = mood === 'thinking' ? 0.9 : 0;
    const dy = mood === 'thinking' ? -1.2 : mood === 'hint' ? 1 : 0;
    return (
      <g fill={ink}>
        <ellipse cx={fx - ex + dx} cy={ey + dy} rx={rx} ry={ry} />
        <ellipse cx={fx + ex + dx} cy={ey + dy} rx={rx} ry={ry} />
      </g>
    );
  })();
  const mouth = (() => {
    switch (mood) {
      case 'happy':
        return <path d={`M${fx - 2.7} ${my - 0.9} Q${fx} ${my + 3.2} ${fx + 2.7} ${my - 0.9} Z`} fill={ink} stroke={ink} strokeWidth={1.1} strokeLinejoin="round" />;
      case 'thinking':
        return <path d={`M${fx - 1.5} ${my + 0.4} Q${fx + 0.4} ${my + 1.1} ${fx + 2} ${my - 0.1}`} fill="none" stroke={ink} strokeWidth={1.7} strokeLinecap="round" />;
      case 'hint':
        return <ellipse cx={fx} cy={my + 0.3} rx={1.7} ry={1.5} fill={ink} />;
      case 'stuck':
        // a small wavy "hmm"
        return <path d={`M${fx - 2.8} ${my + 0.3} q1.4 -1.4 2.8 0 t2.8 0`} fill="none" stroke={ink} strokeWidth={1.6} strokeLinecap="round" />;
      default:
        return <path d={`M${fx - 2.5} ${my - 0.6} Q${fx} ${my + 2.3} ${fx + 2.5} ${my - 0.6}`} fill="none" stroke={ink} strokeWidth={1.7} strokeLinecap="round" />;
    }
  })();
  return (
    <g data-part="face">
      {eyes}
      {mouth}
    </g>
  );
}

/** Side stripe: panels of up to five steps, one unit dot centered on each step. */
function Stripe({ n }: { n: number }) {
  const L = n * STEP;
  const panels = stripePanels(n);
  const r = STRIPE_H / 2;
  return (
    <g data-part="stripe">
      {panels.map(([a, b], i) => {
        // panels stop short of the heel, the toe and each other (the 5|6 break)
        const left = i === 0 ? HEEL_X + 2 : a + 3.5;
        // the last panel stops at the rubber toe cap
        const right = i === panels.length - 1 ? L - TOE_CAP + 1 : b - 3.5;
        return <rect key={a} data-part="stripe-panel" x={left} y={STRIPE_Y} width={right - left} height={STRIPE_H} rx={r} fill={STRIPE_FILL} />;
      })}
      {panels.slice(1).map(([a]) => (
        // a faint stitch on the side panel above the break
        <line key={`gap-${a}`} data-part="five-gap" x1={a} x2={a} y1={VAMP + 3} y2={SOLE_Y - 1.5} stroke={NEUTRAL.grid} strokeWidth={1.3} strokeDasharray="2 2.4" strokeLinecap="round" />
      ))}
      {dotCentersX(n).map((cx, i) => (
        <circle key={i} data-part="dot" cx={cx} cy={DOT_Y} r={DOT_R} fill={MATH.one} stroke={MATH.oneRim} strokeWidth={DOT_RIM} />
      ))}
    </g>
  );
}

/** Thick sole with one midsole line. Exactly the footprint: x 0 … L. */
function Sole({ L }: { L: number }) {
  const x1 = L - 2.5;
  return (
    <g data-part="sole-group">
      {/* rubber toe cap: the sole wraps up around the toe */}
      <path
        data-part="toe-cap"
        d={`M${L - TOE_CAP} ${SOLE_Y + 2} C${L - TOE_CAP + 0.4} ${STRIPE_Y + 2.5} ${L - 8.6} ${STRIPE_Y - 1.2} ${x1} ${STRIPE_Y - 1.2} L${x1} ${SOLE_Y + 2} Z`}
        fill={SHOE.sole}
        stroke={SHOE.outline}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <rect data-part="sole" data-length={L} x={HO} y={SOLE_Y + HO} width={L - OUT} height={SOLE_H - OUT} rx={4.5} fill={SHOE.sole} stroke={SHOE.outline} strokeWidth={OUT} />
      <line x1={5} x2={L - 5} y1={SOLE_Y + 4.6} y2={SOLE_Y + 4.6} stroke={SHOE.outline} strokeWidth={1.4} strokeLinecap="round" />
    </g>
  );
}

/** 十號鞋包成一個十: a ten-bar exactly as long as the 10-shoe, tied with its lace. */
function PackedTen() {
  const L = 10 * STEP;
  const barH = 34;
  const top = SHOE_H - HO - barH;
  const pad = 5;
  return (
    <g data-part="packed-ten">
      <rect data-part="sole" data-length={L} x={HO} y={top} width={L - OUT} height={barH} rx={9} fill={MATH.tenSoft} stroke={MATH.tenRim} strokeWidth={OUT} />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} data-part="cell" x={i * STEP + pad} y={top + pad} width={STEP - pad * 2} height={barH - pad * 2} rx={4} fill={MATH.ten} stroke={MATH.tenRim} strokeWidth={1.5} />
      ))}
      {/* the shoe's lace wraps the bar like a parcel ribbon at the 5|6 break, bow on top */}
      <rect data-part="five-gap" x={L / 2 - 3.5} y={top - 1} width={7} height={barH + 2} rx={2} fill={SHOE.lace} stroke={SHOE.outline} strokeWidth={1.6} />
      <LaceBow x={L / 2} y={top - 1.5} scale={1.35} />
    </g>
  );
}

export interface ShoeArtProps {
  n: number;
  mood?: CharacterMood | ShoeMood;
  packed?: boolean;
}

/**
 * The shoe in SVG units: heel at x = 0, toe at x = n × STEP, ground at
 * y = SHOE_H. Use inside another <svg> (paths, trains).
 */
export function ShoeArt({ n, mood, packed = false }: ShoeArtProps) {
  const size = Math.max(1, Math.min(10, Math.round(n)));
  if (packed && size === 10) return <PackedTen />;
  const L = size * STEP;
  const face = toShoeMood(mood);
  return (
    <g data-part="shoe" data-n={size} data-mood={face}>
      {/* heel pull tab, tucked behind the collar */}
      <rect x={2} y={COLLAR - 4.2} width={5.4} height={8} rx={2.4} fill={SHOE.upper} stroke={SHOE.outline} strokeWidth={2} />
      <path data-part="upper" d={upperPath(L)} fill={SHOE.upper} stroke={SHOE.outline} strokeWidth={OUT} strokeLinejoin="round" />
      <Stripe n={size} />
      <Sole L={L} />
      <Laces />
      <Face L={L} mood={face} />
    </g>
  );
}

/** The numeral in a small tag, drawn in the TAG_W gutter before a heel at x = 0. */
export function NumberTag({ n }: { n: number }) {
  return (
    <g data-part="tag" aria-hidden="true">
      <rect x={-TAG_W + 2} y={SOLE_Y - 21} width={TAG_W - 12} height={26} rx={8} fill={NEUTRAL.sunken} />
      <text x={-TAG_W / 2 - 4} y={SOLE_Y - 1.5} textAnchor="middle" fontSize={19} fontWeight={800} fill={NEUTRAL.ink} style={{ fontFamily: 'var(--font-num)' }}>
        {n}
      </text>
    </g>
  );
}

export interface NumberShoeProps extends ShoeArtProps {
  /** CSS px per step, so a shoe lines up with a NumberPath of the same stepPx */
  stepPx?: number;
  /** accessible name, e.g. shoeLabel(3) → "三號鞋，三步長"; decorative when omitted */
  title?: string;
  /** show the numeral in a tag before the heel (outside the footprint) */
  showNumber?: boolean;
  className?: string;
}

export function NumberShoe({ n, mood = 'default', packed = false, stepPx = 40, title, showNumber = false, className }: NumberShoeProps) {
  const size = Math.max(1, Math.min(10, Math.round(n)));
  const L = size * STEP;
  const gutter = showNumber ? TAG_W : 0;
  const k = stepPx / STEP;
  return (
    <svg
      className={['number-shoe', className].filter(Boolean).join(' ')}
      width={(L + gutter) * k}
      height={SHOE_H * k}
      // if a narrow container squeezes the width, keep the shape (no letterboxing)
      style={{ height: 'auto' }}
      viewBox={`${-gutter} 0 ${L + gutter} ${SHOE_H}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-n={size}
      data-packed={packed && size === 10 ? 'true' : undefined}
      data-speak={title}
      data-speak-kind={title ? 'content' : undefined}
    >
      {showNumber && <NumberTag n={size} />}
      <ShoeArt n={size} mood={mood} packed={packed} />
    </svg>
  );
}
