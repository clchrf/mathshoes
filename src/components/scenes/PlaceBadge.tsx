// Place badges: one medium illustration per place of 數鞋小鎮, used as the big
// tap targets on the kid home / map. Built on a 200 x 200 tile with 40-unit
// rounded corners; everything inside is clipped to the tile.
//
// Each badge must be told apart at a glance by a 4-year-old who cannot read,
// so every place has its own DOMINANT SHAPE and its own BACKGROUND VALUE/TONE
// (never color alone):
//   path       pale water  | a horizontal row of ovals ending in a green pad
//   night      dark (only) | a dice-five of lights under a crescent
//   warehouse  warm wood   | one big gable shed with blue boxes of ten
//   garden     grass green | vertical stems in two rows, round / tulip / round
//   town       pale sky    | a stepped skyline of three different roofs
//   shop       cream       | a striped, scalloped awning and a shoe sign
// One clear motif each, low detail, flat fills, no outlines except on the
// math objects (boxes of ten) and the shoe, which keep their ink/rim edges.
// Colors: palette.ts plus the shared scene shades in ./sceneTones.ts.
import { useId, type ReactNode } from 'react';
import { FROG, NEUTRAL, SCENE } from '../../design/palette';
import { Firefly, GoalPad, RoundFlower, SignShoe, Soft, Stem, Stone, TenBox, Tulip } from './draw';
import { crescentPath, quincunx } from './geometry';
import { PLACE_BADGE_TILE, type PlaceId } from './places';
import { TONE } from './sceneTones';

const T = PLACE_BADGE_TILE.size;
const R = PLACE_BADGE_TILE.radius;

function PathBadge() {
  return (
    <>
      <rect width={T} height={T} fill={SCENE.pond} />
      <path d="M0 0H200V46C170 54 140 42 104 48C70 54 36 44 0 50Z" fill={SCENE.grass} />
      <path d="M0 184C36 176 70 188 110 180C146 173 176 182 200 178V200H0Z" fill={SCENE.grass} />
      <g stroke={SCENE.pondDeep} strokeWidth={5} strokeLinecap="round">
        <path d="M46 80h24M138 74h18M140 154h22M40 152h14" />
      </g>
      {[31, 70, 109].map((x) => (
        <Stone key={x} x={x} y={108} w={32} h={20} />
      ))}
      <GoalPad x={162} y={110} rx={27} ry={15} />
    </>
  );
}

function NightBadge() {
  return (
    <>
      <rect width={T} height={T} fill={SCENE.dusk} />
      <path d={crescentPath(156, 46, 17)} fill={TONE.moon} />
      <path d="M0 152C40 136 80 144 120 136C150 130 180 136 200 140V200H0Z" fill={TONE.duskHill} />
      <path d="M0 176C40 166 84 180 126 170C158 163 184 170 200 166V200H0Z" fill={TONE.duskDeep} />
      {quincunx(88, 92, 28).map(([x, y]) => (
        <Firefly key={`${x}-${y}`} x={x} y={y} r={6.5} />
      ))}
    </>
  );
}

function WarehouseBadge() {
  return (
    <>
      <rect width={T} height={T} fill={SCENE.wood} />
      <rect y={170} width={T} height={30} fill={TONE.woodDeep} />
      {/* shed body + wide gable roof */}
      <rect x={36} y={84} width={128} height={90} fill={SCENE.path} />
      <Soft d="M24 92L100 40l76 52z" fill={TONE.woodDark} r={10} />
      <circle cx={100} cy={72} r={8} fill={SCENE.sky} />
      {/* open door with three boxes of ten stacked 2 + 1 */}
      <rect x={60} y={104} width={80} height={70} rx={6} fill={TONE.woodDeep} />
      <TenBox x={64} y={146} w={34} h={26} />
      <TenBox x={102} y={146} w={34} h={26} />
      <TenBox x={83} y={118} w={34} h={26} />
    </>
  );
}

function GardenBadge() {
  const xs = [40, 80, 120, 160];
  const row = (soilY: number, headY: number, flip: boolean) => (
    <g>
      <rect x={16} y={soilY} width={168} height={16} rx={8} fill={TONE.woodDeep} />
      {xs.map((x, i) => (
        <g key={x}>
          <Stem x={x} base={soilY + 4} top={headY} w={5} leaf={i % 2 === 0 ? 'right' : 'left'} />
          {(i % 2 === 0) !== flip ? <RoundFlower x={x} y={headY} r={15} /> : <Tulip x={x} y={headY + 2} r={13} />}
        </g>
      ))}
    </g>
  );
  return (
    <>
      <rect width={T} height={T} fill={SCENE.grass} />
      <path d="M0 0H200V28C186 38 170 38 158 30C146 40 128 40 116 30C104 40 86 40 74 30C62 40 44 40 32 30C22 38 8 36 0 30Z" fill={TONE.grassDeep} />
      {row(98, 66, false)}
      {row(164, 132, false)}
    </>
  );
}

function House({ x, base, w, h, wall, roof, roofH, door }: { x: number; base: number; w: number; h: number; wall: string; roof: string; roofH: number; door: string }) {
  const top = base - h;
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={wall} />
      <Soft d={`M${x - 6} ${top + 4}L${x + w / 2} ${top - roofH}L${x + w + 6} ${top + 4}Z`} fill={roof} r={8} />
      <rect x={x + w / 2 - 8} y={base - 26} width={16} height={26} rx={8} fill={door} />
    </g>
  );
}

function TownBadge() {
  return (
    <>
      <rect width={T} height={T} fill={SCENE.sky} />
      <rect y={164} width={T} height={36} fill={NEUTRAL.sunken} />
      <circle cx={36} cy={42} r={14} fill={NEUTRAL.surface} />
      <circle cx={56} cy={38} r={18} fill={NEUTRAL.surface} />
      <rect x={30} y={42} width={46} height={14} rx={7} fill={NEUTRAL.surface} />
      {/* middle: a taller flat-roof building */}
      <rect x={78} y={74} width={46} height={92} fill={SCENE.path} />
      <rect x={72} y={66} width={58} height={12} rx={6} fill={TONE.woodDark} />
      {[90, 112].map((x) => [92, 120].map((y) => <rect key={`${x}-${y}`} x={x - 7} y={y - 8} width={14} height={16} rx={4} fill={TONE.skyDeep} />))}
      <rect x={93} y={140} width={16} height={26} rx={8} fill={TONE.woodDark} />
      <House x={18} base={166} w={54} h={56} wall={NEUTRAL.surface} roof={TONE.roof} roofH={30} door={TONE.woodDark} />
      <House x={132} base={166} w={50} h={46} wall={NEUTRAL.surface} roof={TONE.woodDark} roofH={26} door={TONE.roof} />
      <rect x={30} y={124} width={14} height={14} rx={4} fill={TONE.skyDeep} />
      <rect x={144} y={130} width={12} height={12} rx={4} fill={TONE.skyDeep} />
    </>
  );
}

function ShopBadge() {
  // awning: trapezoid from (34..166, y 74) to (22..178, y 100), six stripes,
  // each ending in a half-circle scallop. A flat darker copy of the scallops
  // 4 units lower gives the white stripes an edge against the white facade.
  const n = 6;
  const shade: ReactNode[] = [];
  const stripes: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = 34 + (132 / n) * i;
    const t1 = 34 + (132 / n) * (i + 1);
    const b0 = 22 + (156 / n) * i;
    const b1 = 22 + (156 / n) * (i + 1);
    const r = (b1 - b0) / 2;
    shade.push(<circle key={i} cx={(b0 + b1) / 2} cy={104} r={r} fill={TONE.pathDeep} />);
    stripes.push(
      <g key={i} fill={i % 2 === 0 ? FROG.body : NEUTRAL.surface}>
        <path d={`M${t0} 74L${t1} 74L${b1} 100L${b0} 100Z`} />
        <circle cx={(b0 + b1) / 2} cy={100} r={r} />
      </g>,
    );
  }
  return (
    <>
      <rect width={T} height={T} fill={FROG.belly} />
      <rect y={172} width={T} height={28} fill={SCENE.path} />
      {/* a hanging sign with a shoe on it (no words) */}
      <rect x={98} y={56} width={4} height={18} fill={TONE.woodDark} />
      <rect x={58} y={20} width={84} height={42} rx={14} fill={NEUTRAL.surface} />
      <SignShoe x={77} y={25} w={48} />
      {/* facade: shop window and door */}
      <rect x={32} y={96} width={136} height={78} fill={NEUTRAL.surface} />
      <rect x={44} y={120} width={58} height={38} rx={8} fill={TONE.skyDeep} />
      <rect x={70} y={120} width={6} height={38} fill={NEUTRAL.surface} />
      <rect x={118} y={116} width={36} height={58} rx={10} fill={TONE.woodDark} />
      <circle cx={146} cy={147} r={3.5} fill={FROG.belly} />
      {shade}
      {stripes}
      <rect x={30} y={70} width={140} height={8} rx={4} fill={FROG.rim} />
    </>
  );
}

const BADGES: Record<PlaceId, () => ReactNode> = {
  path: PathBadge,
  night: NightBadge,
  warehouse: WarehouseBadge,
  garden: GardenBadge,
  town: TownBadge,
  shop: ShopBadge,
};

export interface PlaceBadgeProps {
  place: PlaceId;
  /** rendered width and height in CSS px (default 200) */
  size?: number;
  /** accessible name; omit when the place name is shown next to it */
  title?: string;
  className?: string;
}

export function PlaceBadge({ place, size = 200, title, className }: PlaceBadgeProps) {
  const clip = `place-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const Art = BADGES[place];
  return (
    <svg
      className={className ? `place-badge ${className}` : 'place-badge'}
      width={size}
      height={size}
      viewBox={`0 0 ${T} ${T}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-place={place}
    >
      <defs>
        <clipPath id={clip}>
          <rect width={T} height={T} rx={R} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <Art />
      </g>
    </svg>
  );
}

