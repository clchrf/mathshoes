// Animated mini-scenes for the town tiles: the shop on the left (its lit windows
// still show how much you have helped) and, on the right, a small picture of the
// maths that happens inside. Same drawing style and play rules as the other tile
// previews (see ../toolbox/previews/CardPreview.tsx). Decorative only.
import { useMemo, type ComponentType } from 'react';
import { useCardPreview, type PreviewDef } from '../toolbox/previews/CardPreview';
import { INK, SUN, WOOD, BALL_EDGE, GRID, OUTLINE, mv } from '../toolbox/previews/artKit';
import { Scene, Ball, Panel, Frame, frameCell, Ring, Pop, Land, Arc, Fly, Out } from '../toolbox/previews/artParts';
import { Building, ShoeShape, type BuildingKind } from './art';

const EGG = '#FFF1A8';
const BUILDING_AT = { x: -12, y: 16, w: 150, h: 118 };

function Coin({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={7.5} fill={SUN} stroke={INK} strokeWidth={2.6} />
      <circle cx={x} cy={y} r={2.8} fill="none" stroke={INK} strokeWidth={1.8} />
    </g>
  );
}

function Shop({ level }: { level: number }) {
  // coins 2 + 3 land on the tray: paying for two things
  const coins = [182, 199, 224, 241, 258];
  return (
    <>
      <rect x={160} y={112} width={96} height={14} rx={5} fill={WOOD} stroke={INK} strokeWidth={OUTLINE} />
      {coins.map((x, i) => (
        <Land key={x} t={1 + i * (i < 2 ? 0.7 : 0.7) + (i >= 2 ? 1.2 : 0)}>
          <Coin x={x - 8} y={104} />
        </Land>
      ))}
      <Ring x={164} y={88} w={88} h={42} t={9} />
      <Building kind="breakfast" level={level} at={BUILDING_AT} />
    </>
  );
}

function Mini({ x, y, left, t, row }: { x: number; y: number; left: boolean; t: number; row: number }) {
  return (
    <Fly t={t} len={4} extra={mv(30, 0)}>
      <g transform={left ? `translate(${x} ${y}) scale(0.72)` : `translate(${x + 34} ${y}) scale(-0.72 0.72)`} key={row}>
        <ShoeShape />
      </g>
    </Fly>
  );
}

function Shoes({ level }: { level: number }) {
  return (
    <>
      <Panel x={164} y={20} w={90} h={112} r={8} />
      <path d="M164 58H254M164 96H254" stroke={INK} strokeWidth={OUTLINE} />
      {[0, 1].map((r) => (
        <g key={r}>
          <Mini x={172} y={30 + r * 38} left t={1 + r * 2.5} row={r} />
          <Mini x={212} y={30 + r * 38} left={false} t={1.8 + r * 2.5} row={r} />
        </g>
      ))}
      <Mini x={172} y={106} left t={6.4} row={2} />
      <Ring x={168} y={98} w={78} h={32} t={11} />
      <Building kind="shoes" level={level} at={BUILDING_AT} />
    </>
  );
}

function Market({ level }: { level: number }) {
  const x = 172;
  const y = 54;
  const cell = 15;
  return (
    <>
      <Frame x={x} y={y} cols={5} rows={2} cell={cell} />
      {Array.from({ length: 10 }, (_, i) => {
        const [cx, cy] = frameCell(x, y, 5, cell, i);
        return (
          <Land key={i} t={0.6 + i * 0.7}>
            <ellipse cx={cx} cy={cy} rx={5.2} ry={6.4} fill={EGG} stroke={INK} strokeWidth={2} />
          </Land>
        );
      })}
      <Ring x={x - 11} y={y - 11} w={5 * cell + 22} h={2 * cell + 22} t={8.4} />
      <Building kind="market" level={level} at={BUILDING_AT} />
    </>
  );
}

function Bus({ level }: { level: number }) {
  const x = 172;
  const y = 54;
  const cell = 15;
  return (
    <>
      <Frame x={x} y={y} cols={5} rows={2} cell={cell} />
      {Array.from({ length: 7 }, (_, i) => {
        const [cx, cy] = frameCell(x, y, 5, cell, i);
        const ball = (
          <Land t={0.6 + i * 0.6}>
            <Ball x={cx} y={cy} r={5.4} />
          </Land>
        );
        return i >= 5 ? (
          <Out key={i} t={6.5 + (i - 5) * 0.6}>
            {ball}
          </Out>
        ) : (
          <g key={i}>{ball}</g>
        );
      })}
      <Ring x={x - 11} y={y - 11} w={5 * cell + 22} h={2 * cell + 22} t={9.4} />
      <Building kind="bus" level={level} at={BUILDING_AT} />
    </>
  );
}

function Party({ level }: { level: number }) {
  const plates = [182, 208, 234];
  const candy = (cx: number, cy: number) => <circle cx={cx} cy={cy} r={5.6} fill={EGG} stroke={INK} strokeWidth={2.2} />;
  return (
    <>
      {plates.map((px) => (
        <ellipse key={px} cx={px} cy={120} rx={12} ry={4.6} fill="#FFFFFF" stroke={INK} strokeWidth={2.6} />
      ))}
      <Pop t={0.2}>{candy(208, 34)}</Pop>
      {Array.from({ length: 6 }, (_, i) => {
        const px = plates[i % 3] + (i < 3 ? -5.5 : 5.5);
        const py = 112;
        return (
          <Arc key={i} t={1 + i * 1.2} extra={mv(208 - px, 34 - py, { '--ah': '14px' })}>
            {candy(px, py)}
          </Arc>
        );
      })}
      <Ring x={164} y={96} w={84} h={36} t={9} />
      <Building kind="party" level={level} at={BUILDING_AT} />
    </>
  );
}

function Lift({ level }: { level: number }) {
  const x = 184;
  const cell = 21;
  const top = 22;
  const floorY = (f: number) => top + (5 - f) * cell + cell / 2; // floor 1 at the bottom
  return (
    <>
      <Panel x={x - 6} y={top - 6} w={cell + 12} h={cell * 5 + 12} r={7} />
      <path d={`M${x - 6} ${top + cell}h${cell + 12}M${x - 6} ${top + cell * 2}h${cell + 12}M${x - 6} ${top + cell * 3}h${cell + 12}M${x - 6} ${top + cell * 4}h${cell + 12}`} stroke={GRID} strokeWidth={1.6} />
      {/* up 3, then down 1 */}
      <Out t={4.5}>
        <Pop t={0.6}>
          <Ball x={x + cell / 2} y={floorY(1)} r={7.5} />
        </Pop>
      </Out>
      <Out t={11}>
        <Arc t={4.5} len={5} extra={mv(0, floorY(1) - floorY(4), { '--ah': '0px' })}>
          <Ball x={x + cell / 2} y={floorY(4)} r={7.5} />
        </Arc>
      </Out>
      <Arc t={11} len={4} extra={mv(0, floorY(4) - floorY(3), { '--ah': '0px' })}>
        <Ball x={x + cell / 2} y={floorY(3)} r={7.5} />
      </Arc>
      {/* up arrow then down arrow beside the building */}
      <Pop t={4.5}>
        <path d={`M${x + 44} ${floorY(2) + 6}v-24M${x + 36} ${floorY(2) - 10}l8 -9l8 9`} fill="none" stroke={BALL_EDGE} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      </Pop>
      <Pop t={11}>
        <path d={`M${x + 66} ${floorY(4) - 6}v24M${x + 58} ${floorY(4) + 10}l8 9l8 -9`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      </Pop>
      <Ring x={x - 12} y={floorY(3) - cell / 2 - 5} w={cell + 24} h={cell + 10} t={14} />
      <Building kind="lift" level={level} at={BUILDING_AT} />
    </>
  );
}

const SCENES: Record<Exclude<BuildingKind, 'lot'>, { Scene: ComponentType<{ level: number }>; units: number }> = {
  breakfast: { Scene: Shop, units: 16 },
  shoes: { Scene: Shoes, units: 18 },
  market: { Scene: Market, units: 16 },
  bus: { Scene: Bus, units: 17 },
  party: { Scene: Party, units: 17 },
  lift: { Scene: Lift, units: 20 },
};

/** The animated picture for a town tile; `level` is the lit-window count (0–4). */
export function useTownPreview(kind: BuildingKind, level: number) {
  const def = useMemo<PreviewDef | undefined>(() => {
    if (kind === 'lot') return undefined;
    const { Scene: Inner, units } = SCENES[kind];
    return {
      units,
      Art: function TownArt() {
        return (
          <Scene>
            <Inner level={level} />
          </Scene>
        );
      },
    };
  }, [kind, level]);
  return useCardPreview(def);
}
