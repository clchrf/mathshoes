// Flat town art: buildings and shoes. Decorative (aria-hidden); every meaning
// they carry is also given as text next to them.
import { FROG, NEUTRAL } from '../../design/palette';

const INK = NEUTRAL.ink;
const GREEN = FROG.body;
const SOFT = FROG.soft;
const GREY = NEUTRAL.sunken;
const EGG = FROG.belly;
const WHITE = NEUTRAL.surface;

/** Where to draw a building inside a bigger picture (tile preview); omitted = standalone. */
export interface BuildingAt {
  x: number;
  y: number;
  w: number;
  h: number;
}
function svgProps(at?: BuildingAt) {
  return at
    ? { x: at.x, y: at.y, width: at.w, height: at.h, viewBox: '0 0 140 110' }
    : { className: 'town-building', viewBox: '0 0 140 110', 'aria-hidden': true as const, focusable: false as const };
}

export type BuildingKind = 'breakfast' | 'shoes' | 'market' | 'bus' | 'party' | 'lift' | 'lot';

/** Four small lamps on the shelter roof: `level` of them are lit (bus stop). */
function lampsLit(level: number) {
  return [0, 1, 2, 3].map((i) => <circle key={i} cx={32 + i * 16} cy={50} r={5} fill={i < level ? GREEN : WHITE} stroke={INK} strokeWidth={2} />);
}

/** A small shop. `level` 0–4 lights that many windows (and opens the door from 1). */
export function Building({ kind, level, at }: { kind: BuildingKind; level: number; at?: BuildingAt }) {
  const windows = [
    [22, 44],
    [44, 44],
    [76, 44],
    [98, 44],
  ];
  if (kind === 'bus') {
    // a bus stop: shelter roof, a pole with a round sign, and the bench
    return (
      <svg {...svgProps(at)}>
        <rect x={14} y={28} width={86} height={10} rx={4} fill={GREEN} stroke={INK} strokeWidth={2.5} />
        <path d="M22 38V102M92 38V102" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <rect x={30} y={78} width={54} height={8} rx={3} fill={level > 0 ? SOFT : WHITE} stroke={INK} strokeWidth={2} />
        {lampsLit(level)}
        <path d="M118 30V102" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <circle cx={118} cy={26} r={13} fill={WHITE} stroke={INK} strokeWidth={2.5} />
        <rect x={111} y={21} width={14} height={9} rx={2} fill={GREEN} stroke={INK} strokeWidth={1.5} />
      </svg>
    );
  }
  if (kind === 'lift') {
    // a tall building: `level` lit windows, lift doors and a ▲▼ panel
    return (
      <svg {...svgProps(at)}>
        <rect x={36} y={6} width={68} height={96} rx={5} fill={WHITE} stroke={INK} strokeWidth={2.5} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={i % 2 ? 76 : 46} y={i < 2 ? 16 : 38} width={18} height={14} rx={2} fill={i < level ? GREEN : GREY} stroke={INK} strokeWidth={2} />
        ))}
        <rect x={52} y={64} width={36} height={38} rx={2} fill={SOFT} stroke={INK} strokeWidth={2.5} />
        <path d="M70 64V102" stroke={INK} strokeWidth={2} />
        <path d="M95 70l4 -6l4 6zM95 78l4 6l4 -6z" fill={INK} />
      </svg>
    );
  }
  if (kind === 'lot') {
    return (
      <svg {...svgProps(at)}>
        <rect x={14} y={58} width={112} height={44} rx={6} fill={WHITE} stroke={INK} strokeWidth={2.5} strokeDasharray="7 6" />
        <path d="M40 58V30H100V58" fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="7 6" />
        <path d="M58 80h24M70 68v24" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...svgProps(at)}>
      <rect x={12} y={34} width={116} height={68} rx={6} fill={WHITE} stroke={INK} strokeWidth={2.5} />
      {kind === 'breakfast' ? (
        // striped awning
        <g>
          <path d="M6 34L18 16H122L134 34Z" fill={WHITE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${18 + i * 26} 16L${8 + i * 26.4 + 3} 34H${24 + i * 26.4 + 3}L${31 + i * 26} 16Z`} fill={GREEN} />
          ))}
          <path d="M6 34L18 16H122L134 34Z" fill="none" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        </g>
      ) : kind === 'party' ? (
        // a house with a line of little flags
        <g>
          <path d="M4 36L70 6L136 36Z" fill={WHITE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M24 26Q70 40 116 26" fill="none" stroke={INK} strokeWidth={1.5} />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${32 + i * 19} ${29 + (i === 2 ? 4 : i === 1 || i === 3 ? 3 : 1)}l5 9l5 -9z`} fill={i % 2 ? WHITE : GREEN} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
          ))}
        </g>
      ) : kind === 'market' ? (
        // flat roof with an egg-box sign (2×5: ten)
        <g>
          <rect x={6} y={16} width={128} height={18} rx={4} fill={GREEN} stroke={INK} strokeWidth={2.5} />
          <rect x={46} y={2} width={48} height={22} rx={4} fill={WHITE} stroke={INK} strokeWidth={2} />
          {[0, 1, 2, 3, 4].map((c) =>
            [0, 1].map((r) => <ellipse key={`${c}-${r}`} cx={53 + c * 8.5} cy={8 + r * 9} rx={3} ry={3.6} fill={EGG} stroke={INK} strokeWidth={1.2} />),
          )}
        </g>
      ) : (
        // pitched roof with a shoe sign
        <g>
          <path d="M4 36L70 6L136 36Z" fill={GREEN} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <g transform="translate(55 16) scale(0.6)">
            <ShoeShape />
          </g>
        </g>
      )}
      {windows.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width={18} height={16} rx={3} fill={i < level ? GREEN : WHITE} stroke={INK} strokeWidth={2} />
      ))}
      <rect x={58} y={66} width={24} height={36} rx={3} fill={level > 0 ? SOFT : GREY} stroke={INK} strokeWidth={2.5} />
      {level > 0 && <circle cx={76} cy={85} r={2} fill={INK} />}
    </svg>
  );
}

export function ShoeShape() {
  return (
    <>
      <path d="M5 26V14Q5 7 12 7H19Q22 15 33 17L41 19Q47 21 47 26Z" fill={WHITE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <rect x={3} y={25} width={46} height={6} rx={3} fill={GREEN} stroke={INK} strokeWidth={2.5} />
      <path d="M19 12l4-2M22 15l4-2" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </>
  );
}

/** One shoe in side view; `left` points the toe to the left. */
export function Shoe({ left = false, size = 44, tilt = 0 }: { left?: boolean; size?: number; tilt?: number }) {
  return (
    <svg className="shoe" width={size} height={size * 0.7} viewBox="0 0 52 35" aria-hidden="true" focusable="false" style={{ transform: `${left ? 'scaleX(-1) ' : ''}rotate(${tilt}deg)` }}>
      <ShoeShape />
    </svg>
  );
}

/** A box of 10 eggs: two rows of five, like a ten-frame. */
export function EggBox({ className }: { className?: string } = {}) {
  return (
    <svg className={`egg-box${className ? ` ${className}` : ''}`} viewBox="0 0 92 44" aria-hidden="true" focusable="false">
      <rect x={1.5} y={1.5} width={89} height={41} rx={8} fill={SOFT} stroke={INK} strokeWidth={2.5} />
      {[0, 1, 2, 3, 4].map((c) =>
        [0, 1].map((r) => <ellipse key={`${c}-${r}`} cx={11 + c * 17.5} cy={13 + r * 18} rx={6.5} ry={7.5} fill={EGG} stroke={INK} strokeWidth={1.8} />),
      )}
    </svg>
  );
}

/** One loose egg. */
export function LooseEgg({ className }: { className?: string } = {}) {
  return (
    <svg className={`egg${className ? ` ${className}` : ''}`} viewBox="0 0 20 24" aria-hidden="true" focusable="false">
      <ellipse cx={10} cy={12.5} rx={8} ry={10} fill={EGG} stroke={INK} strokeWidth={2} />
    </svg>
  );
}

/** One candy (party). */
export function Candy({ className }: { className?: string } = {}) {
  return (
    <svg className={`candy${className ? ` ${className}` : ''}`} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx={10} cy={10} r={8} fill={EGG} stroke={INK} strokeWidth={2} />
      <path d="M6 10h8" stroke={INK} strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}

/** One balloon on a string (party). */
export function Balloon() {
  return (
    <svg className="balloon" viewBox="0 0 22 40" aria-hidden="true" focusable="false">
      <ellipse cx={11} cy={11} rx={9} ry={10.5} fill={GREEN} stroke={INK} strokeWidth={2} />
      <path d="M11 22q-3 6 0 9t0 8" fill="none" stroke={INK} strokeWidth={1.5} />
    </svg>
  );
}
