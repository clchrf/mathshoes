// Full-bleed activity backdrops: 池塘步道, 螢火蟲夜空, 熊熊倉庫, 規律花園, 小鎮街道.
//
// Construction
// - The backdrop is a box (any size, 320..1440+ wide, portrait or landscape)
//   whose background color IS the stage: one flat, low-saturation SCENE tone.
// - Place cues live only in two thin bands: the TOP band (sky, far bank,
//   beam, hedge) and the BOTTOM band (near bank, hills, floor, soil, street).
// - The art is one outer <svg> in CSS px with nested <svg> layers:
//     band layers   width 100%, preserveAspectRatio="none": only gentle
//                   horizontal edges (banks, hills), so stretching is invisible;
//     corner layers fixed aspect ("meet"), anchored to a corner: reeds, moon,
//                   window, houses. They shrink with the narrow side, so a
//                   phone gets smaller, sparser corners than a desktop.
// - Nothing moves; no characters; no countable dots in the night sky (no
//   stars): the fireflies the child counts are the content, so the backdrop
//   must not add anything that looks like one more.
//
// SAFE STAGE AREA (the calm, empty part where activity content goes):
//   top 20%, bottom 14%, left/right 4% of the backdrop box.
//   Exported as SCENE_STAGE (places.ts) and set as CSS custom properties on the root:
//   --scene-stage-top / --scene-stage-bottom / --scene-stage-inline.
//   Children are placed inside that box (centered); pass `showStage` to draw
//   its dashed outline (studio / layout checks).
import type { CSSProperties, ReactNode } from 'react';
import { NEUTRAL, SCENE } from '../../design/palette';
import { crescentPath } from './geometry';
import { DARK_BACKDROPS, SCENE_STAGE, type BackdropId } from './places';
import { STAGE_COLOR, TONE } from './sceneTones';
import './scenes.css';

const pct = (n: number) => `${+(n * 100).toFixed(2)}%`;

/** A full-width layer that stretches (only for soft horizontal edges). */
function Band({ y, h, vb = '0 0 1200 100', children }: { y: number; h: number; vb?: string; children: ReactNode }) {
  return (
    <svg x="0" y={pct(y)} width="100%" height={pct(h)} viewBox={vb} preserveAspectRatio="none" overflow="visible">
      {children}
    </svg>
  );
}

type Anchor = 'xMinYMin' | 'xMaxYMin' | 'xMinYMax' | 'xMaxYMax' | 'xMinYMid' | 'xMaxYMid';
/** A fixed-aspect corner layer (never distorted). */
function Corner({ x, y, w, h, vb, at, children }: { x: number; y: number; w: number; h: number; vb: string; at: Anchor; children: ReactNode }) {
  return (
    <svg x={pct(x)} y={pct(y)} width={pct(w)} height={pct(h)} viewBox={vb} preserveAspectRatio={`${at} meet`}>
      {children}
    </svg>
  );
}

/** Rounded bumps along the top of a band (hedges), `n` bumps over 1200. */
function bumpsPath(n: number, base: number, top: number, bottom: number): string {
  const w = 1200 / n;
  let d = `M0 ${bottom}V${base}`;
  for (let i = 0; i < n; i++) {
    const x0 = i * w;
    d += `C${x0 + w * 0.08} ${top} ${x0 + w * 0.92} ${top} ${x0 + w} ${base}`;
  }
  return `${d}V${bottom}Z`;
}

function Reeds({ color, head }: { color: string; head?: string }) {
  // drawn on a 200 x 160 box, base on y = 160
  return (
    <g>
      <g fill="none" stroke={color} strokeWidth={9} strokeLinecap="round">
        <path d="M60 160C58 120 50 92 34 66" />
        <path d="M80 160C80 112 82 74 90 40" />
        <path d="M100 160C104 124 118 98 138 80" />
        <path d="M118 160C122 136 134 120 156 110" />
      </g>
      {head && (
        <g fill={head}>
          <rect x={83} y={22} width={14} height={36} rx={7} />
          <rect x={52} y={58} width={12} height={28} rx={6} transform="rotate(-28 58 72)" />
        </g>
      )}
    </g>
  );
}

function PondArt() {
  return (
    <>
      <rect width="100%" height="12%" fill={SCENE.sky} />
      <Band y={0.09} h={0.09}>
        <path d="M0 0H1200V58C1080 72 960 50 840 60C720 70 600 48 480 58C360 68 240 50 120 60C70 64 30 60 0 62Z" fill={SCENE.grass} />
      </Band>
      <Corner x={0.02} y={0.02} w={0.2} h={0.16} vb="0 0 200 160" at="xMinYMax">
        <Reeds color={TONE.grassDeep} head={TONE.woodDeep} />
      </Corner>
      <Corner x={0.78} y={0.04} w={0.2} h={0.14} vb="0 0 200 140" at="xMaxYMax">
        <g fill={TONE.grassDeep}>
          <circle cx={120} cy={104} r={34} />
          <circle cx={160} cy={96} r={40} />
          <rect x={92} y={100} width={108} height={40} rx={20} />
        </g>
      </Corner>
      <Band y={0.91} h={0.09}>
        <path d="M0 30C150 12 300 34 450 20C600 8 750 30 900 18C1020 10 1120 24 1200 16V100H0Z" fill={SCENE.grass} />
      </Band>
      <Corner x={0} y={0.86} w={0.3} h={0.14} vb="0 0 300 140" at="xMinYMax">
        <g fill={TONE.grassDeep}>
          <ellipse cx={90} cy={70} rx={44} ry={16} />
          <ellipse cx={170} cy={92} rx={30} ry={11} />
        </g>
        <g transform="translate(-30 -20)">
          <Reeds color={TONE.grassDeep} />
        </g>
      </Corner>
      <Corner x={0.7} y={0.86} w={0.3} h={0.14} vb="0 0 300 140" at="xMaxYMax">
        <ellipse cx={110} cy={76} rx={34} ry={12} fill={TONE.grassDeep} />
        <g transform="translate(140 -20)">
          <Reeds color={TONE.grassDeep} head={TONE.woodDeep} />
        </g>
      </Corner>
    </>
  );
}

function NightArt() {
  return (
    <>
      <Corner x={0.7} y={0.03} w={0.26} h={0.15} vb="0 0 260 150" at="xMaxYMid">
        <path d={crescentPath(200, 75, 40)} fill={TONE.moon} />
      </Corner>
      <Band y={0.86} h={0.14} vb="0 0 1200 140">
        <path d="M0 52C160 16 340 34 520 26C700 16 880 42 1040 24C1110 16 1160 20 1200 24V140H0Z" fill={TONE.duskHill} />
      </Band>
      <Band y={0.93} h={0.07}>
        <path d="M0 40C200 14 400 36 600 22C800 8 1000 32 1200 16V100H0Z" fill={TONE.duskDeep} />
      </Band>
      <Corner x={0} y={0.86} w={0.24} h={0.14} vb="0 0 240 140" at="xMinYMax">
        <g transform="translate(-20 -20)">
          <Reeds color={TONE.duskDeep} />
        </g>
      </Corner>
      <Corner x={0.76} y={0.86} w={0.24} h={0.14} vb="0 0 240 140" at="xMaxYMax">
        <g transform="translate(60 -20)">
          <Reeds color={TONE.duskDeep} />
        </g>
      </Corner>
    </>
  );
}

function Crate({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g>
      <rect x={x} y={y} width={s} height={s} rx={8} fill={SCENE.wood} stroke={TONE.woodDark} strokeWidth={4} />
      <path d={`M${x + 12} ${y + s / 2}H${x + s - 12}`} stroke={TONE.woodDark} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

function WarehouseArt() {
  return (
    <>
      <Band y={0} h={0.06} vb="0 0 1200 60">
        <rect width={1200} height={60} fill={TONE.woodDeep} />
      </Band>
      <Corner x={0.04} y={0.08} w={0.18} h={0.11} vb="0 0 180 110" at="xMinYMin">
        <rect x={0} y={0} width={130} height={96} rx={12} fill={TONE.woodDeep} />
        <rect x={12} y={12} width={106} height={72} rx={6} fill={SCENE.sky} />
        <rect x={62} y={12} width={6} height={72} fill={TONE.woodDeep} />
        <rect x={12} y={45} width={106} height={6} fill={TONE.woodDeep} />
      </Corner>
      <Band y={0.88} h={0.12} vb="0 0 1200 120">
        <rect width={1200} height={120} fill={TONE.woodDeep} />
        <rect width={1200} height={6} fill={TONE.woodDark} />
      </Band>
      <Corner x={0.02} y={0.86} w={0.3} h={0.12} vb="0 0 300 120" at="xMinYMax">
        <Crate x={20} y={30} s={86} />
        <Crate x={118} y={60} s={56} />
      </Corner>
      <Corner x={0.68} y={0.86} w={0.3} h={0.12} vb="0 0 300 120" at="xMaxYMax">
        <Crate x={194} y={30} s={86} />
      </Corner>
    </>
  );
}

function GardenArt() {
  return (
    <>
      <rect width="100%" height="10%" fill={SCENE.sky} />
      <Band y={0.07} h={0.11} vb="0 0 1200 110">
        <path d={bumpsPath(6, 44, 4, 110)} fill={TONE.grassDeep} />
      </Band>
      <Band y={0.9} h={0.1}>
        <path d="M0 26C300 12 900 12 1200 26V100H0Z" fill={TONE.woodDeep} />
      </Band>
      {[
        { x: 0.02, at: 'xMinYMax' as const },
        { x: 0.74, at: 'xMaxYMax' as const },
      ].map((c) => (
        <Corner key={c.x} x={c.x} y={0.86} w={0.24} h={0.12} vb="0 0 240 120" at={c.at}>
          {[50, 130, 200].map((x, i) => (
            <g key={x} fill={TONE.grassDeep}>
              <rect x={x - 4} y={70 - i * 6} width={8} height={50 + i * 6} rx={4} />
              <ellipse cx={x - 16} cy={70 - i * 6} rx={16} ry={8} transform={`rotate(25 ${x - 16} ${70 - i * 6})`} />
              <ellipse cx={x + 16} cy={66 - i * 6} rx={16} ry={8} transform={`rotate(-25 ${x + 16} ${66 - i * 6})`} />
            </g>
          ))}
        </Corner>
      ))}
    </>
  );
}

function Cloud() {
  return (
    <g fill={NEUTRAL.surface}>
      <circle cx={70} cy={62} r={30} />
      <circle cx={112} cy={50} r={40} />
      <rect x={40} y={62} width={130} height={36} rx={18} />
    </g>
  );
}

function TownHouse({ x, w, h, roof, roofH }: { x: number; w: number; h: number; roof: string; roofH: number }) {
  const base = 125;
  const top = base - h;
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={NEUTRAL.surface} />
      <path d={`M${x - 8} ${top + 4}L${x + w / 2} ${top - roofH}L${x + w + 8} ${top + 4}Z`} fill={roof} stroke={roof} strokeWidth={8} strokeLinejoin="round" />
      <rect x={x + w * 0.2} y={top + h * 0.22} width={w * 0.24} height={w * 0.24} rx={5} fill={TONE.skyDeep} />
      <rect x={x + w * 0.56} y={base - h * 0.5} width={w * 0.24} height={h * 0.5} rx={w * 0.12} fill={TONE.skyDeep} />
    </g>
  );
}

function TownArt() {
  return (
    <>
      <Corner x={0.04} y={0.04} w={0.2} h={0.12} vb="0 0 200 120" at="xMinYMin">
        <Cloud />
      </Corner>
      <Corner x={0.76} y={0.06} w={0.2} h={0.1} vb="0 0 200 120" at="xMaxYMin">
        <Cloud />
      </Corner>
      <Band y={0.94} h={0.06}>
        <rect width={1200} height={100} fill={NEUTRAL.sunken} />
        <rect width={1200} height={10} fill={NEUTRAL.line} />
      </Band>
      <Corner x={0} y={0.86} w={0.36} h={0.09} vb="0 0 340 125" at="xMinYMax">
        <TownHouse x={30} w={90} h={78} roof={TONE.roof} roofH={36} />
        <TownHouse x={146} w={70} h={56} roof={TONE.woodDeep} roofH={30} />
      </Corner>
      <Corner x={0.64} y={0.86} w={0.36} h={0.09} vb="0 0 340 125" at="xMaxYMax">
        <circle cx={120} cy={84} r={30} fill={TONE.grassDeep} />
        <rect x={115} y={96} width={10} height={30} rx={4} fill={TONE.woodDeep} />
        <TownHouse x={170} w={130} h={86} roof={TONE.woodDeep} roofH={34} />
      </Corner>
    </>
  );
}

const ART: Record<BackdropId, () => ReactNode> = {
  pond: PondArt,
  night: NightArt,
  warehouse: WarehouseArt,
  garden: GardenArt,
  town: TownArt,
};

export interface SceneBackdropProps {
  scene: BackdropId;
  /** content placed inside the safe stage area (centered) */
  children?: ReactNode;
  /** draw a dashed outline of the safe stage area */
  showStage?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function SceneBackdrop({ scene, children, showStage, className, style }: SceneBackdropProps) {
  const Art = ART[scene];
  const vars = {
    '--scene-stage-top': pct(SCENE_STAGE.top),
    '--scene-stage-bottom': pct(SCENE_STAGE.bottom),
    '--scene-stage-inline': pct(SCENE_STAGE.inline),
    backgroundColor: STAGE_COLOR[scene],
    ...style,
  } as CSSProperties;
  return (
    <div
      className={className ? `scene-backdrop ${className}` : 'scene-backdrop'}
      data-scene={scene}
      data-tone={DARK_BACKDROPS.has(scene) ? 'dark' : 'light'}
      style={vars}
    >
      <svg className="scene-backdrop__art" width="100%" height="100%" aria-hidden="true" focusable="false">
        <Art />
      </svg>
      {showStage && <div className="scene-backdrop__outline" aria-hidden="true" />}
      {children !== undefined && <div className="scene-backdrop__stage">{children}</div>}
    </div>
  );
}
