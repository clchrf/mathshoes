// 數鞋小鎮 world map: a calm overview, not a theme-park map.
//
// Construction (viewBox 400 x 260, 28-unit rounded card):
// - The pond is the center of the world (one soft ellipse with a sand rim).
// - 數鞋步道 crosses the pond as ONE straight row of stepping stones, left ->
//   right, ending at the bright lily pad: the same reading direction as the
//   number line.
// - The frog's shoe shop sits on the north bank, above the middle of the path.
// - The other four places sit in the four corners, each drawn with the same
//   single motif as its PlaceBadge (dark dome with a dice-five of lights,
//   gable shed with blue boxes, flower rows, three roofs), so a child who
//   knows the badge finds it on the map without reading.
// - Short sand trails tie each corner to the pond. No labels inside the SVG:
//   pages overlay HTML labels / buttons at WORLD_MAP_SPOTS (places.ts).
import { FROG, NEUTRAL, SCENE } from '../../design/palette';
import { Firefly, GoalPad, RoundFlower, SignShoe, Soft, Stone, TenBox, Tulip } from './draw';
import { crescentPath, quincunx } from './geometry';
import { TONE } from './sceneTones';

const W = 400;
const H = 260;

function Shop() {
  const stripes = Array.from({ length: 6 }, (_, i) => {
    const x0 = 174 + i * 9;
    const color = i % 2 === 0 ? FROG.body : NEUTRAL.surface;
    return (
      <g key={i} fill={color}>
        <rect x={x0} y={46} width={9} height={9} />
        <circle cx={x0 + 4.5} cy={55} r={4.5} />
      </g>
    );
  });
  return (
    <g>
      <rect x={198.5} y={36} width={3} height={10} fill={TONE.woodDark} />
      <rect x={182} y={24} width={36} height={16} rx={6} fill={NEUTRAL.surface} />
      <SignShoe x={190} y={26} w={20} />
      <rect x={178} y={54} width={44} height={28} fill={NEUTRAL.surface} />
      <rect x={203} y={62} width={12} height={20} rx={4} fill={TONE.woodDark} />
      <rect x={184} y={63} width={14} height={10} rx={3} fill={TONE.skyDeep} />
      {stripes}
      <rect x={172} y={43} width={56} height={5} rx={2.5} fill={FROG.rim} />
    </g>
  );
}

function Night() {
  return (
    <g>
      <path d="M34 94C34 60 52 42 72 42C92 42 110 60 110 94Z" fill={SCENE.dusk} />
      <path d={crescentPath(54, 60, 6)} fill={TONE.moon} />
      {quincunx(75, 74, 10).map(([x, y]) => (
        <Firefly key={`${x}-${y}`} x={x} y={y} r={3} />
      ))}
    </g>
  );
}

function Warehouse() {
  return (
    <g>
      <rect x={300} y={60} width={56} height={34} fill={SCENE.path} />
      <Soft d="M292 64L328 38l36 26z" fill={TONE.woodDark} r={5} />
      <rect x={312} y={68} width={32} height={26} rx={3} fill={TONE.woodDeep} />
      <TenBox x={314} y={83} w={13} h={10} />
      <TenBox x={329} y={83} w={13} h={10} />
      <TenBox x={321.5} y={72} w={13} h={10} />
    </g>
  );
}

function Garden() {
  const xs = [44, 62, 80, 98];
  return (
    <g>
      {[206, 230].map((y) => (
        <g key={y}>
          <rect x={34} y={y} width={76} height={8} rx={4} fill={TONE.woodDeep} />
          {xs.map((x, i) => (
            <g key={x}>
              <rect x={x - 1.25} y={y - 10} width={2.5} height={12} rx={1.25} fill={TONE.leaf} />
              {i % 2 === 0 ? <RoundFlower x={x} y={y - 11} r={6} /> : <Tulip x={x} y={y - 10} r={5} />}
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

function Town() {
  const house = (x: number, w: number, h: number, roof: string, roofH: number) => (
    <g>
      <rect x={x} y={232 - h} width={w} height={h} fill={NEUTRAL.surface} />
      <Soft d={`M${x - 3} ${234 - h}L${x + w / 2} ${232 - h - roofH}L${x + w + 3} ${234 - h}Z`} fill={roof} r={4} />
      <rect x={x + w / 2 - 3.5} y={232 - 11} width={7} height={11} rx={3.5} fill={TONE.skyDeep} />
    </g>
  );
  return (
    <g>
      <rect x={292} y={230} width={74} height={6} rx={3} fill={NEUTRAL.sunken} />
      {house(296, 22, 24, TONE.roof, 13)}
      <rect x={321} y={192} width={20} height={40} fill={SCENE.path} />
      <rect x={318} y={188} width={26} height={7} rx={3.5} fill={TONE.woodDark} />
      <rect x={326.5} y={201} width={9} height={9} rx={2.5} fill={TONE.skyDeep} />
      {house(344, 20, 20, TONE.woodDark, 12)}
    </g>
  );
}

export interface WorldMapProps {
  /** rendered width in CSS px (height follows, 400:260) */
  width?: number;
  /** accessible name; omit when the page describes the map in text */
  title?: string;
  className?: string;
}

export function WorldMap({ width = 400, title, className }: WorldMapProps) {
  return (
    <svg
      className={className ? `world-map ${className}` : 'world-map'}
      width={width}
      height={(width * H) / W}
      viewBox={`0 0 ${W} ${H}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <rect width={W} height={H} rx={28} fill={SCENE.grass} />
      {/* trails from each corner place to the pond */}
      <g fill="none" stroke={SCENE.path} strokeWidth={8} strokeLinecap="round">
        <path d="M104 96C112 104 116 108 124 112" />
        <path d="M296 96C288 104 284 108 276 112" />
        <path d="M110 206C116 198 120 194 128 188" />
        <path d="M290 206C284 198 280 194 272 188" />
      </g>
      {/* the pond */}
      <ellipse cx={200} cy={144} rx={128} ry={68} fill={SCENE.path} />
      <ellipse cx={200} cy={144} rx={119} ry={60} fill={SCENE.pond} />
      {/* 數鞋步道: one straight row, left -> right, to the lily pad */}
      {[108, 134, 160, 186, 212, 238, 264].map((x) => (
        <Stone key={x} x={x} y={143} w={19} h={12} />
      ))}
      <GoalPad x={294} y={145} rx={16} ry={9} />
      <Shop />
      <Night />
      <Warehouse />
      <Garden />
      <Town />
    </svg>
  );
}
