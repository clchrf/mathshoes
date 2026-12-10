// Tile pictures for the toolbox (the other tool, 點數卡, is in arts.tsx).
// Each is one short scene of what the tool does; see artKit.ts / artParts.tsx.
import type { ReactNode } from 'react';
import type { PreviewDef } from './CardPreview';
import { at, mv, INK, FROG, BALL_EDGE, GRID, OUTLINE, CORAL, SKIN } from './artKit';
import { Scene, Ball, RingBall, Ring, Panel, GridLines, Frame, frameCell, Draw, Pop, Land, Arc, Fly, Slide, Hit } from './artParts';
import { MergeTen, NumberLine } from './artShared';

// ── 聽聲音數數：每敲一下，多一個圓點 ─────────────────────────────
function Beats() {
  const hits = [1.5, 5.5, 9.5, 13.5];
  const drum = (
    <g>
      <path d="M24 74v38a40 12 0 0 0 80 0V74Z" fill={CORAL} stroke={INK} strokeWidth={OUTLINE} strokeLinejoin="round" />
      <ellipse cx={64} cy={74} rx={40} ry={12} fill="#FFF3D6" stroke={INK} strokeWidth={OUTLINE} />
    </g>
  );
  const knocked = hits.reduceRight<ReactNode>((inner, t) => <Hit t={t}>{inner}</Hit>, drum);
  return (
    <Scene>
      {hits.map((t) => (
        <g key={`w${t}`} className="a a-ring" style={at(t, 3.5)} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round">
          <path d="M114 82q10 12 0 24" />
          <path d="M126 72q16 22 0 44" />
        </g>
      ))}
      {knocked}
      <Panel x={150} y={56} w={102} h={40} r={20} />
      {hits.map((t, i) => (
        <Pop key={`b${t}`} t={t + 1}>
          <Ball x={168 + i * 22} y={76} r={8.5} />
        </Pop>
      ))}
      <Ring x={144} y={50} w={114} h={52} t={17.5} />
    </Scene>
  );
}

// ── 五格板：放進圓球，看離 5 還差幾個 ────────────────────────────
function FiveFrame() {
  const x = 30;
  const y = 55;
  const cell = 40;
  return (
    <Scene>
      <Frame x={x} y={y} cols={5} rows={1} cell={cell} />
      {[0, 1, 2].map((i) => {
        const [cx, cy] = frameCell(x, y, 5, cell, i);
        return (
          <Land key={i} t={0.5 + i * 0.9}>
            <Ball x={cx} y={cy} r={15} />
          </Land>
        );
      })}
      {[3, 4].map((i, j) => {
        const [cx, cy] = frameCell(x, y, 5, cell, i);
        return (
          <Land key={i} t={6.5 + j * 1.8}>
            <RingBall x={cx} y={cy} r={15} />
          </Land>
        );
      })}
      <Ring x={x - 9} y={y - 9} w={cell * 5 + 18} h={cell + 18} t={11} />
    </Scene>
  );
}

// ── 十格板：實心和空心，看出 5 和 10 ───────────────────────────
function TenFrame() {
  const x = 55;
  const y = 45;
  const cell = 30;
  return (
    <Scene>
      <Frame x={x} y={y} cols={5} rows={2} cell={cell} />
      {Array.from({ length: 5 }, (_, i) => {
        const [cx, cy] = frameCell(x, y, 5, cell, i);
        return (
          <Land key={i} t={0.5 + i * 0.5}>
            <Ball x={cx} y={cy} r={11.5} />
          </Land>
        );
      })}
      {Array.from({ length: 5 }, (_, j) => {
        const [cx, cy] = frameCell(x, y, 5, cell, 5 + j);
        return (
          <Land key={j} t={5.5 + j * 0.5}>
            <RingBall x={cx} y={cy} r={11.5} />
          </Land>
        );
      })}
      <Ring x={x - 9} y={y - 9} w={cell * 5 + 18} h={cell * 2 + 18} t={10} />
    </Scene>
  );
}

// ── 兩隻手：一根一根舉起手指，5 是一隻手，10 是兩隻手 ────────────
const FINGERS = [
  { x: 8, len: 34 },
  { x: 22, len: 40 },
  { x: 36, len: 36 },
  { x: 50, len: 28 },
];
function Hand({ t0 }: { t0: number }) {
  return (
    <g>
      {FINGERS.map((f, i) => (
        <Slide key={f.x} t={t0 + i * 1.1} len={3} extra={mv(0, f.len)}>
          <rect x={f.x} y={52 - f.len} width={12} height={f.len + 10} rx={6} fill={SKIN} stroke={INK} strokeWidth={OUTLINE} />
        </Slide>
      ))}
      <Slide t={t0 + 4.4} len={3} extra={mv(10, 4)}>
        <rect x={-6} y={64} width={12} height={32} rx={6} transform="rotate(-35 0 80)" fill={SKIN} stroke={INK} strokeWidth={OUTLINE} />
      </Slide>
      <rect x={4} y={44} width={62} height={62} rx={20} fill={SKIN} stroke={INK} strokeWidth={OUTLINE} />
    </g>
  );
}
function Hands() {
  return (
    <Scene>
      <g transform="translate(30 22)">
        <Hand t0={1} />
      </g>
      <g transform="translate(230 22) scale(-1 1)">
        <Hand t0={7} />
      </g>
      <Ring x={22} y={28} w={216} h={106} t={14} />
    </Scene>
  );
}

// ── 數字積木：1 到 5，一階一階排起來 ─────────────────────────────
function NumberRods() {
  const u = 30;
  const x0 = 55;
  return (
    <Scene>
      {[1, 2, 3, 4, 5].map((n, i) => (
        <Fly key={n} t={0.5 + i * 1.5} len={3.5} extra={mv(-50, 0)}>
          <rect x={x0} y={14 + i * 27} width={u * n} height={21} rx={5} fill={FROG} stroke={BALL_EDGE} strokeWidth={2.4} />
          <path d={Array.from({ length: n - 1 }, (_, k) => `M${x0 + u * (k + 1)} ${14 + i * 27}v21`).join('')} stroke={BALL_EDGE} strokeWidth={1.6} />
        </Fly>
      ))}
      <Ring x={x0 - 8} y={8} w={u * 5 + 16} h={142} t={9} />
    </Scene>
  );
}

// ── 百數表：往右走 1 格，往下走 10 格 ────────────────────────────
function HundredChart() {
  const x0 = 70;
  const y0 = 16;
  const cell = 12;
  const steps: Array<[number, number]> = [
    [1, 1],
    [1, 2],
    [1, 3],
    [2, 3],
    [3, 3],
  ];
  return (
    <Scene>
      <Panel x={x0 - 4} y={y0 - 4} w={cell * 10 + 8} h={cell * 10 + 8} r={8} />
      <GridLines x={x0} y={y0} cols={10} rows={10} cell={cell} color="#C9CCC4" width={0.9} />
      {steps.map(([r, c], i) => {
        const cx = x0 + c * cell + cell / 2;
        const cy = y0 + r * cell + cell / 2;
        return (
          <Pop key={i} t={1 + i * 2.5}>
            {i === steps.length - 1 ? <RingBall x={cx} y={cy} r={5.4} /> : <Ball x={cx} y={cy} r={5} />}
          </Pop>
        );
      })}
      <Ring x={x0 - 8} y={y0 - 8} w={cell * 10 + 16} h={cell * 10 + 16} t={14} />
    </Scene>
  );
}

// ── 數字組合圖：5 分成 2 和 3 ────────────────────────────────────
function PartWhole() {
  const W: [number, number] = [130, 38];
  const L: [number, number] = [78, 110];
  const R: [number, number] = [182, 110];
  const whole: Array<[number, number]> = [
    [-14, -9],
    [-14, 8],
    [4, -13],
    [4, 2],
    [4, 17],
  ];
  const left: Array<[number, number]> = [
    [-9, 0],
    [9, 0],
  ];
  const right: Array<[number, number]> = [
    [-13, 0],
    [0, 0],
    [13, 0],
  ];
  return (
    <Scene>
      <Draw d="M118 62L92 86" t={4} len={2.5} width={3.4} />
      <Draw d="M142 62L168 86" t={4} len={2.5} width={3.4} />
      {[W, L, R].map(([cx, cy]) => (
        <circle key={`${cx}`} cx={cx} cy={cy} r={26} fill="#FFFFFF" stroke={INK} strokeWidth={OUTLINE} />
      ))}
      {whole.map(([dx, dy], i) => (
        <Pop key={`w${i}`} t={0.5 + i * 0.6}>
          {i < 2 ? <Ball x={W[0] + dx} y={W[1] + dy} r={6} /> : <RingBall x={W[0] + dx} y={W[1] + dy} r={6} />}
        </Pop>
      ))}
      {left.map(([dx, dy], i) => (
        <Arc key={`l${i}`} t={6 + i * 0.7} len={4} extra={mv(W[0] + whole[i][0] - (L[0] + dx), W[1] + whole[i][1] - (L[1] + dy))}>
          <Ball x={L[0] + dx} y={L[1] + dy} r={6} />
        </Arc>
      ))}
      {right.map(([dx, dy], j) => (
        <Arc key={`r${j}`} t={8.5 + j * 0.7} len={4} extra={mv(W[0] + whole[2 + j][0] - (R[0] + dx), W[1] + whole[2 + j][1] - (R[1] + dy))}>
          <RingBall x={R[0] + dx} y={R[1] + dy} r={6} />
        </Arc>
      ))}
      <Ring x={40} y={6} w={180} h={142} t={13} />
    </Scene>
  );
}

// ── 位值表：1 個一百、2 個十、3 個一 ─────────────────────────────
function PlaceValue() {
  const cols = [52, 130, 208];
  return (
    <Scene>
      {cols.map((cx) => (
        <Panel key={cx} x={cx - 35} y={22} w={70} h={110} r={14} />
      ))}
      <Land t={1}>
        <rect x={29} y={54} width={46} height={46} rx={4} fill={FROG} stroke={BALL_EDGE} strokeWidth={2.4} />
        <GridLines x={29} y={54} cols={10} rows={10} cell={4.6} color={BALL_EDGE} width={0.6} />
      </Land>
      {[112, 134].map((x, i) => (
        <Land key={x} t={5 + i}>
          <rect x={x} y={42} width={14} height={70} rx={4} fill={FROG} stroke={BALL_EDGE} strokeWidth={2.2} />
          <path d={Array.from({ length: 9 }, (_, k) => `M${x} ${42 + (k + 1) * 7}h14`).join('')} stroke={BALL_EDGE} strokeWidth={1.2} />
        </Land>
      ))}
      {[50, 77, 104].map((y, i) => (
        <Land key={y} t={9 + i}>
          <Ball x={208} y={y} r={9} />
        </Land>
      ))}
      <Ring x={12} y={17} w={236} h={120} t={14} />
    </Scene>
  );
}

// ── 直式運算板：個位對個位，滿 10 進位 ───────────────────────────
function Column() {
  const cluster = (n: number, cx: number, cy: number, t0: number) =>
    Array.from({ length: n }, (_, i) => (
      <Pop key={`${cy}-${i}`} t={t0 + i * 0.35}>
        <Ball x={cx + ((i % 3) - 1) * 11} y={cy + (Math.floor(i / 3) - 0.5) * 11} r={4.6} />
      </Pop>
    ));
  return (
    <Scene>
      <Panel x={48} y={12} w={164} h={128} r={14} />
      <line x1={137} y1={22} x2={137} y2={130} stroke={GRID} strokeWidth={1.8} strokeDasharray="4 4" />
      {cluster(6, 178, 38, 1)}
      <Pop t={3.5}>
        <path d="M64 70h14M71 63v14" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
      </Pop>
      {cluster(5, 178, 70, 4)}
      <Draw d="M60 94H200" t={7} len={2.5} width={3.4} />
      <Pop t={9.5}>
        <Ball x={178} y={118} r={6} />
      </Pop>
      <Arc t={10.5} len={4} extra={mv(82, -24)}>
        <rect x={92} y={105} width={8} height={26} rx={3} fill={FROG} stroke={BALL_EDGE} strokeWidth={2} />
        <path d="M92 111.5h8M92 118h8M92 124.5h8" stroke={BALL_EDGE} strokeWidth={1.2} />
      </Arc>
      <Ring x={76} y={100} w={124} h={38} t={15} />
    </Scene>
  );
}

export const TOOL_ARTS: Record<string, PreviewDef> = {
  '/tools/beats': { Art: Beats, units: 22 },
  '/tools/fiveframe': { Art: FiveFrame, units: 16 },
  '/tools/tenframe': { Art: TenFrame, units: 15 },
  '/tools/hands': { Art: Hands, units: 19 },
  '/tools/numberrods': { Art: NumberRods, units: 14 },
  '/tools/baseten': { Art: () => <MergeTen kind="cube" total={10} />, units: 16 },
  '/tools/hundredchart': { Art: HundredChart, units: 19 },
  '/tools/numberline': { Art: () => <NumberLine start={0} hops={[3, 7]} />, units: 18 },
  '/tools/partwhole': { Art: PartWhole, units: 18 },
  '/tools/placevalue': { Art: PlaceValue, units: 19 },
  '/tools/column': { Art: Column, units: 20 },
};

