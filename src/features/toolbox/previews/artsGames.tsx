// Tile pictures for the playground games (太空任務 and 恐龍化石挖掘 are in arts.tsx).
import type { PreviewDef } from './CardPreview';
import { mv, INK, FROG, BALL_EDGE, GRID, OUTLINE, CORAL, WOOD, APPLE, WATER, COOKIE, SUN } from './artKit';
import { Scene, Ball, RingBall, Ring, Panel, GridLines, Draw, Pop, Out, Land, Arc, Slide } from './artParts';

// ── 青蛙跳格子：一跳 1、跳 2，剛好跳到有旗子的荷葉 ─────────────────
function FrogJump() {
  const pads = [30, 76, 122, 168, 214];
  const PY = 112;
  const by = PY - 18; // the ball rests on its pad
  const route = [0, 1, 3, 4];
  const hopT = (i: number) => 2 + i * 6;
  return (
    <Scene>
      <rect x={-14} y={88} width={288} height={70} fill={WATER} />
      {pads.map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={PY} rx={19} ry={8.5} fill={FROG} stroke={BALL_EDGE} strokeWidth={2.4} />
          <path d={`M${x} ${PY}L${x + 17} ${PY - 2.5}`} stroke={BALL_EDGE} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      ))}
      <path d={`M228 ${PY - 4}V${PY - 38}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d={`M228 ${PY - 38}l19 7.5l-19 7.5Z`} fill={CORAL} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      {route.slice(1).map((p, i) => {
        const xa = pads[route[i]];
        const xb = pads[p];
        return <Draw key={i} d={`M${xa} ${by}Q${(xa + xb) / 2} ${by - 52} ${xb} ${by}`} t={hopT(i)} len={3.5} width={2.6} />;
      })}
      {route.map((p, k) => {
        const x = pads[p];
        const ball = <Ball x={x} y={by} r={10} />;
        const body = k < route.length - 1 ? <Out t={hopT(k)} len={0.6}>{ball}</Out> : ball;
        if (k === 0) return <Pop key={k} t={0.5}>{body}</Pop>;
        return (
          <Arc key={k} t={hopT(k - 1)} len={4} extra={mv(pads[route[k - 1]] - x, 0)}>
            {body}
          </Arc>
        );
      })}
      <Ring x={186} y={64} w={56} h={62} t={20} />
    </Scene>
  );
}

// ── 蘋果裝箱：十顆一箱，剩下的還在外面 ───────────────────────────
function Apple({ x, y, r = 10 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={APPLE} stroke="#9E2A20" strokeWidth={2} />
      <path d={`M${x} ${y - r + 1}q1 -6 7 -7`} fill="none" stroke={BALL_EDGE} strokeWidth={2.6} strokeLinecap="round" />
    </g>
  );
}
function AppleBox() {
  const x = 22;
  const y = 52;
  const cell = 24;
  const loose: Array<[number, number]> = [
    [176, 96],
    [200, 96],
    [188, 75],
  ];
  return (
    <Scene>
      <Panel x={x - 5} y={y - 5} w={cell * 5 + 10} h={cell * 2 + 10} fill={WOOD} />
      <GridLines x={x} y={y} cols={5} rows={2} cell={cell} color="#B8935A" width={1.6} />
      <line x1={158} y1={107} x2={252} y2={107} stroke={GRID} strokeWidth={3} strokeLinecap="round" />
      {Array.from({ length: 10 }, (_, i) => (
        <Land key={i} t={0.5 + i * 0.6}>
          <Apple x={x + (i % 5) * cell + cell / 2} y={y + Math.floor(i / 5) * cell + cell / 2} r={10} />
        </Land>
      ))}
      {loose.map(([lx, ly], i) => (
        <Land key={i} t={10 + i * 1.2}>
          <Apple x={lx} y={ly} r={11} />
        </Land>
      ))}
      <Ring x={12} y={42} w={140} h={68} t={9.5} />
      <Ring x={158} y={52} w={58} h={58} t={16} />
    </Scene>
  );
}

// ── 小小商店：用十元和一元剛好付錢 ───────────────────────────────
function Coin({ x, y, r, fill, inner }: { x: number; y: number; r: number; fill: string; inner: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={INK} strokeWidth={OUTLINE * 0.85} />
      <circle cx={x} cy={y} r={r * 0.6} fill="none" stroke={inner} strokeWidth={2} />
    </g>
  );
}
function Shop() {
  const stripes = Array.from({ length: 8 }, (_, i) => i);
  return (
    <Scene>
      <Land t={0} len={3}>
        {stripes.map((i) => (
          <g key={i} fill={i % 2 ? '#FFFFFF' : CORAL}>
            <rect x={30 + i * 25} y={12} width={25} height={30} />
            <path d={`M${30 + i * 25} 42a12.5 12.5 0 0 0 25 0Z`} />
          </g>
        ))}
        <path d="M30 42V12h200v30" fill="none" stroke={INK} strokeWidth={OUTLINE} strokeLinejoin="round" />
        <path d={stripes.map((i) => `M${30 + i * 25} 42a12.5 12.5 0 0 0 25 0`).join('')} fill="none" stroke={INK} strokeWidth={OUTLINE} strokeLinecap="round" />
      </Land>
      <path d="M36 56V104M224 56V104" stroke={INK} strokeWidth={OUTLINE} strokeLinecap="round" />
      <Panel x={26} y={104} w={208} h={22} r={8} fill={WOOD} />
      {[90, 130].map((x, i) => (
        <Land key={x} t={2 + i * 1.8}>
          <Coin x={x} y={88} r={16} fill={SUN} inner="#C99A1E" />
        </Land>
      ))}
      {[170, 194, 218].map((x, i) => (
        <Land key={x} t={6 + i * 1.4}>
          <Coin x={x} y={94} r={10} fill="#D9DEE3" inner={GRID} />
        </Land>
      ))}
      <Ring x={66} y={66} w={170} h={42} t={12} />
    </Scene>
  );
}

// ── 公平分配：一人一個輪流分，分不完的留在外面 ────────────────────
function Cookie({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={11} fill={COOKIE} stroke="#9A6A33" strokeWidth={2.2} />
      <circle cx={x - 4} cy={y - 3} r={1.9} fill="#6B4E38" />
      <circle cx={x + 3.5} cy={y + 1.5} r={1.9} fill="#6B4E38" />
      <circle cx={x - 2} cy={y + 5} r={1.9} fill="#6B4E38" />
    </g>
  );
}
function FairShare() {
  const pile: Array<[number, number]> = [
    [100, 34],
    [122, 34],
    [144, 34],
    [166, 34],
    [111, 56],
    [133, 56],
    [155, 56],
  ];
  const plates = [50, 130, 210];
  const PLATE_Y = 120;
  const dealT = (i: number) => 6 + i * 1.6;
  return (
    <Scene>
      {plates.map((cx) => (
        <ellipse key={cx} cx={cx} cy={PLATE_Y} rx={32} ry={12} fill="#FFFFFF" stroke={INK} strokeWidth={OUTLINE} />
      ))}
      {pile.map(([x, y], i) => (
        <Pop key={`p${i}`} t={0.5 + i * 0.3}>
          {i < 6 ? (
            <Out t={dealT(i)} len={0.5}>
              <Cookie x={x} y={y} />
            </Out>
          ) : (
            <Cookie x={x} y={y} />
          )}
        </Pop>
      ))}
      {Array.from({ length: 6 }, (_, i) => {
        const tx = plates[i % 3] - 12 + 24 * Math.floor(i / 3);
        const ty = PLATE_Y - 9;
        return (
          <Arc key={`d${i}`} t={dealT(i)} len={4} extra={mv(pile[i][0] - tx, pile[i][1] - ty)}>
            <Cookie x={tx} y={ty} />
          </Arc>
        );
      })}
      <Ring x={pile[6][0] - 18} y={pile[6][1] - 18} w={36} h={36} t={17} />
    </Scene>
  );
}

// ── 數字拼圖：兩張卡合起來剛好 10 ────────────────────────────────
function MakeTen() {
  return (
    <Scene>
      <Slide t={5} len={5} extra={mv(-22, 0)}>
        <Panel x={46} y={36} w={84} h={84} r={14} />
        {Array.from({ length: 7 }, (_, i) => (
          <Pop key={i} t={0.5 + i * 0.4}>
            <Ball x={46 + 15 + (i % 4) * 18} y={36 + 30 + Math.floor(i / 4) * 24} r={7.5} />
          </Pop>
        ))}
      </Slide>
      <Slide t={5} len={5} extra={mv(22, 0)}>
        <Panel x={130} y={36} w={84} h={84} r={14} />
        {Array.from({ length: 3 }, (_, i) => (
          <Pop key={i} t={3.5 + i * 0.4}>
            <RingBall x={145 + i * 18} y={66} r={7.5} />
          </Pop>
        ))}
      </Slide>
      <Ring x={40} y={30} w={180} h={96} t={11} />
    </Scene>
  );
}

export const GAME_ARTS: Record<string, PreviewDef> = {
  '/play/frogjump': { Art: FrogJump, units: 22 },
  '/play/applebox': { Art: AppleBox, units: 20 },
  '/play/shop': { Art: Shop, units: 16 },
  '/play/fairshare': { Art: FairShare, units: 22 },
  '/play/maketen': { Art: MakeTen, units: 16 },
};
