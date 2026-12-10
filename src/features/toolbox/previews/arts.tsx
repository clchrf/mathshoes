// The first three tile pictures (點數卡、太空任務、恐龍化石挖掘). One idea per
// picture, big shapes, one chunky ink outline (like the personal site's tool
// cards). The maths happens, and a soft ring pulses once around the result.
// Pictures only: no numerals or words (the tile's own title says what it is).
// Shared parts and colours: artKit.ts, artParts.tsx. All pictures are 260 x 150.
import { at, INK, GRID, OUTLINE, SUN, CORAL, FLAME } from './artKit';
import { Ball, RingBall, Equals, Ring } from './artParts';

const BONE = '#F3E9D7';
const SLAB = '#A07A58';
const DIRT = '#6B4E38';
const HOLE = '#876445';
const SHADOW = '#DDE3D3';

// ── 點數卡：同一個 5，三種排法，一樣多 ───────────────────────────
// Three cards 60 wide, centres 44, 130, 216.
const CARD_X = [14, 100, 186];
const CARD_Y = 40;
const CARD_H = 72;
const CY = CARD_Y + CARD_H / 2; // dot centre line
const CX = CARD_X.map((x) => x + 30);

type Off = [number, number];
const DICE: Off[] = [
  [-13, -14],
  [13, -14],
  [0, 0],
  [-13, 14],
  [13, 14],
];
const ROW: Off[] = [-22, -11, 0, 11, 22].map((x) => [x, 0]);
const PAIRS: Off[] = [
  [-13, -9],
  [-13, 9],
  [0, -9],
  [0, 9],
  [13, 0],
];
const DOT_R = 6.4;
const ROW_R = 5.2;

export const DOTCARDS_UNITS = 24;

export function DotCardsArt() {
  return (
    <svg viewBox="-14 -8 288 166" focusable="false">
      {CARD_X.map((x) => (
        <rect key={x} x={x} y={CARD_Y} width={60} height={CARD_H} rx={13} fill="#FFFFFF" stroke={INK} strokeWidth={OUTLINE} />
      ))}
      {/* 1. five dots land one by one: the dice pattern */}
      {DICE.map(([dx, dy], i) => (
        <g key={`d${i}`} className="a a-pop" style={at(1.2 + i * 0.7, 2)}>
          <Ball x={CX[0] + dx} y={CY + dy} r={DOT_R} />
        </g>
      ))}
      {/* 2. the same five, copied into a row; "=" says: just as many */}
      {ROW.map(([dx, dy], i) => (
        <g
          key={`r${i}`}
          className="a a-arc"
          style={at(6 + i * 0.45, 4, { '--dx': `${CX[0] + DICE[i][0] - (CX[1] + dx)}px`, '--dy': `${DICE[i][1] - dy}px` })}
        >
          <Ball x={CX[1] + dx} y={CY + dy} r={ROW_R} />
        </g>
      ))}
      {/* 3. … and into pairs */}
      {PAIRS.map(([dx, dy], i) => (
        <g
          key={`p${i}`}
          className="a a-arc"
          style={at(11.5 + i * 0.45, 4, { '--dx': `${CX[0] + DICE[i][0] - (CX[2] + dx)}px`, '--dy': `${DICE[i][1] - dy}px` })}
        >
          <Ball x={CX[2] + dx} y={CY + dy} r={ROW_R + 0.6} />
        </g>
      ))}
      {/* just as many every time: "=" between the cards, and a ring around each */}
      <g className="a a-pop" style={at(17.5, 2)}>
        <Equals x={87} y={CY} s={0.8} />
      </g>
      <g className="a a-pop" style={at(18, 2)}>
        <Equals x={173} y={CY} s={0.8} />
      </g>
      {CARD_X.map((x, i) => (
        <Ring key={`g${x}`} x={x - 3} y={CARD_Y - 3} w={66} h={CARD_H + 6} t={19 + i * 0.5} />
      ))}
    </svg>
  );
}

// ── 太空任務：燃料加到剛好 10，火箭升空 ─────────────────────────
export const SPACE_UNITS = 24;

function Rocket({ doneAt }: { doneAt: number }) {
  // Same drawing as the game (SpaceMission.tsx), drawn in its own units.
  return (
    <g>
      <path d="M12 120h16l-8 24Z" fill={FLAME} stroke={CORAL} strokeWidth={2.5} strokeLinejoin="round" className="a a-fade" style={at(doneAt + 1.5, 2)} />
      <path d="M20 0C38 18 42 60 38 112H2C-2 60 2 18 20 0Z" fill="#FFFFFF" stroke={INK} strokeWidth={OUTLINE} />
      <circle cx={20} cy={44} r={13} fill="#BFE3F7" stroke={INK} strokeWidth={OUTLINE} />
      <path d="M13 40a8 8 0 0 1 6-6" fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" />
      <path d="M2 84L-14 116H2ZM38 84L54 116H38Z" fill={CORAL} stroke={INK} strokeWidth={OUTLINE} strokeLinejoin="round" />
      <path d="M10 112h20l-3 10h-14Z" fill={SUN} stroke={INK} strokeWidth={OUTLINE} strokeLinejoin="round" />
    </g>
  );
}

export function SpaceArt() {
  const cell = 28;
  const fx = 108;
  const fy = 46;
  const centre = (i: number): [number, number] => [fx + (i % 5) * cell + cell / 2, fy + Math.floor(i / 5) * cell + cell / 2];
  const lastLands = 7.5 + 2 * 1.8 + 2.4; // the tenth ball has landed
  const doneAt = Math.ceil(lastLands);
  return (
    <svg viewBox="-14 -8 288 166" focusable="false">
      {/* a far planet, and the launch pad */}
      <circle cx={86} cy={16} r={8} fill={SUN} stroke={INK} strokeWidth={2.4} />
      <path d="M74 18c6 3 18 3 24-4" fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
      <line x1={6} y1={142} x2={92} y2={142} stroke={GRID} strokeWidth={3} strokeLinecap="round" />
      {/* puffs of smoke on the pad as it lifts off */}
      {[
        [14, 136, 8],
        [30, 140, 5],
        [54, 140, 5],
        [70, 136, 8],
      ].map(([x, y, r], i) => (
        <circle key={`p${i}`} className="a a-pop" style={at(doneAt + 1.8 + i * 0.4, 3.5)} cx={x} cy={y} r={r} fill="#FFFFFF" />
      ))}
      {/* the rocket crouches, then lifts off once the fuel is exactly 10 */}
      <g className="a a-launch" style={at(doneAt + 1.5, 9, { '--dy': '28px' })}>
        <g transform="translate(20 4) scale(0.9)">
          <Rocket doneAt={doneAt} />
        </g>
      </g>
      {/* fuel gauge = a ten-frame */}
      <rect x={fx - 5} y={fy - 5} width={cell * 5 + 10} height={cell * 2 + 10} rx={11} fill="#FFFFFF" stroke={INK} strokeWidth={OUTLINE} />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={`c${i}`} x={fx + (i % 5) * cell} y={fy + Math.floor(i / 5) * cell} width={cell} height={cell} fill="none" stroke={GRID} strokeWidth={1.5} />
      ))}
      {/* 7 already in the tank … they drop in one by one */}
      {Array.from({ length: 7 }, (_, i) => {
        const [x, y] = centre(i);
        return (
          <g key={`s${i}`} className="a a-land" style={at(0.5 + i * 0.5, 3)}>
            <Ball x={x} y={y} r={10.5} />
          </g>
        );
      })}
      {/* … add 3 more, one at a time, to make exactly 10 */}
      {[7, 8, 9].map((k, j) => {
        const [x, y] = centre(k);
        return (
          <g key={`g${k}`} className="a a-land" style={at(7.5 + j * 1.8, 3)}>
            <RingBall x={x} y={y} r={10.5} />
          </g>
        );
      })}
      <Ring x={fx - 5} y={fy - 5} w={cell * 5 + 10} h={cell * 2 + 10} t={doneAt} />
    </svg>
  );
}

// ── 恐龍化石挖掘：刷開泥土，十根骨頭裝一箱 ──────────────────────
export const FOSSIL_UNITS = 24;
/** when bone i leaves the rock */
const BONE_T = (i: number) => 6 + i;

function Bone({ x, y, s = 1, fill = BONE }: { x: number; y: number; s?: number; fill?: string }) {
  // A small bone, centred on (x, y), drawn as one connected shape.
  return (
    <g fill={fill}>
      <rect x={x - 5.5 * s} y={y - 1.7 * s} width={11 * s} height={3.4 * s} rx={1.2 * s} />
      <circle cx={x - 6 * s} cy={y - 2 * s} r={2.4 * s} />
      <circle cx={x - 6 * s} cy={y + 2 * s} r={2.4 * s} />
      <circle cx={x + 6 * s} cy={y - 2 * s} r={2.4 * s} />
      <circle cx={x + 6 * s} cy={y + 2 * s} r={2.4 * s} />
    </g>
  );
}

// Where the bones lie in the rock (x, y, turn): a loose 3-4-3 scatter inside the slab.
const DUG: Array<[number, number, number]> = [
  [44, 56, 30],
  [72, 54, -25],
  [100, 58, 50],
  [30, 82, -40],
  [58, 80, 10],
  [86, 82, -55],
  [112, 80, 25],
  [46, 106, 20],
  [74, 108, -65],
  [100, 104, 40],
];
const BONE_BIG = 1.45; // in the rock
const BONE_BOX = 1.15; // once in the box, so ten fit side by side

export function FossilArt() {
  const cell = 20;
  const bx = 146;
  const by = 60;
  const centre = (i: number): [number, number] => [bx + (i % 5) * cell + cell / 2, by + Math.floor(i / 5) * cell + cell / 2];
  const doneAt = BONE_T(9) + 3;
  return (
    <svg viewBox="-14 -8 288 166" focusable="false">
      {/* the dig site, with its shadow on the ground */}
      <ellipse cx={70} cy={136} rx={54} ry={6} fill={SHADOW} />
      <ellipse cx={70} cy={80} rx={62} ry={52} fill={SLAB} stroke={INK} strokeWidth={OUTLINE} />
      {/* the hollow each bone leaves behind, so the last frame still says "dug out" */}
      {DUG.map(([x, y, r]) => (
        <g key={`h${x}-${y}`} transform={`rotate(${r} ${x} ${y})`}>
          <Bone x={x} y={y} s={BONE_BIG} fill={HOLE} />
        </g>
      ))}
      {/* the fossil box: a ten-frame like in the game; a cell turns brown when its bone lands */}
      <rect x={bx - 3} y={by - 3} width={cell * 5 + 6} height={cell * 2 + 6} rx={8} fill="#FFFFFF" stroke={INK} strokeWidth={OUTLINE} />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={`f${i}`} className="a a-fade" style={at(BONE_T(i) + 2.8, 1)} x={bx + (i % 5) * cell} y={by + Math.floor(i / 5) * cell} width={cell} height={cell} fill={SLAB} />
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={`c${i}`} x={bx + (i % 5) * cell} y={by + Math.floor(i / 5) * cell} width={cell} height={cell} fill="none" stroke={HOLE} strokeWidth={1.5} />
      ))}
      {/* bones hop out of the rock in an arc and land in the box, one by one */}
      {DUG.map(([x, y, r], i) => {
        const [cx, cy] = centre(i);
        return (
          <g
            key={`b${i}`}
            className="a a-arc"
            style={at(BONE_T(i), 3.6, { '--dx': `${x - cx}px`, '--dy': `${y - cy}px`, '--r': `${r}deg`, '--s0': BONE_BIG / BONE_BOX, '--o0': 1 })}
          >
            <Bone x={cx} y={cy} s={BONE_BOX} />
          </g>
        );
      })}
      {/* dirt on top, brushed away patch by patch */}
      <g fill={DIRT}>
        <ellipse className="a a-out" style={at(0.5, 2.5)} cx={44} cy={66} rx={34} ry={28} />
        <ellipse className="a a-out" style={at(2.2, 2.5)} cx={100} cy={64} rx={36} ry={28} />
        <ellipse className="a a-out" style={at(3.9, 2.5)} cx={72} cy={106} rx={50} ry={24} />
      </g>
      <Ring x={bx - 3} y={by - 3} w={cell * 5 + 6} h={cell * 2 + 6} t={doneAt} />
    </svg>
  );
}
