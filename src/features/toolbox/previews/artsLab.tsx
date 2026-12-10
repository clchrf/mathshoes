// Tile pictures for 數學實驗室 (the free-play lab). 操作數線 and 合併十進位積木
// reuse the shared pictures in artShared.tsx.
import type { PreviewDef } from './CardPreview';
import { mv, INK, DARK, OUTLINE } from './artKit';
import { Scene, Ball, RingBall, Equals, Ring, Panel, Pop, Fade, Out, Slide, Press } from './artParts';
import { MergeTen, NumberLine } from './artShared';

// ── 增減圓球：按加號多一顆，按減號少一顆 ──────────────────────────
function PlusButton({ x, y, minus = false }: { x: number; y: number; minus?: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={15} fill="#FFFFFF" stroke={INK} strokeWidth={OUTLINE} />
      <path d={minus ? `M${x - 7} ${y}h14` : `M${x - 7} ${y}h14M${x} ${y - 7}v14`} stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
    </g>
  );
}
function Balls() {
  const bx = (i: number) => 90 + i * 20;
  return (
    <Scene>
      <Panel x={70} y={50} w={120} h={52} r={16} />
      {[0, 1, 2].map((i) => (
        <Pop key={i} t={0.5 + i * 0.5}>
          <Ball x={bx(i)} y={76} r={9} />
        </Pop>
      ))}
      <Pop t={4.6}>
        <Ball x={bx(3)} y={76} r={9} />
      </Pop>
      <Pop t={7.6}>
        <Out t={10.6}>
          <Ball x={bx(4)} y={76} r={9} />
        </Out>
      </Pop>
      <Press t={4}>
        <Press t={7}>
          <PlusButton x={222} y={76} />
        </Press>
      </Press>
      <Press t={10}>
        <PlusButton x={38} y={76} minus />
      </Press>
      <Ring x={64} y={44} w={132} h={64} t={13} />
    </Scene>
  );
}

// ── 拆解數字：把 7 個分成兩份，分的位置可以移動 ────────────────────
function PartWhole() {
  const x = (i: number) => 52 + i * 26;
  return (
    <Scene>
      {Array.from({ length: 7 }, (_, i) => (
        <Pop key={i} t={0.5 + i * 0.3}>
          <Ball x={x(i)} y={70} r={10.5} />
        </Pop>
      ))}
      {[3, 4, 5, 6].map((i) => (
        <Fade key={i} t={2.5} len={2}>
          {i < 5 ? (
            <Out t={9} len={1.5}>
              <RingBall x={x(i)} y={70} r={10.5} />
            </Out>
          ) : (
            <RingBall x={x(i)} y={70} r={10.5} />
          )}
        </Fade>
      ))}
      <Fade t={1.5}>
        <Slide t={7.5} len={5} extra={mv(-52, 0)}>
          <line x1={169} y1={40} x2={169} y2={100} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </Slide>
      </Fade>
      <Ring x={30} y={44} w={200} h={52} t={14} />
    </Scene>
  );
}

// ── 改變排列：排得長或短，數量一樣多 ─────────────────────────────
function Arrange() {
  return (
    <Scene>
      {Array.from({ length: 6 }, (_, i) => (
        <Pop key={`t${i}`} t={0.5 + i * 0.4}>
          <Ball x={45 + i * 34} y={46} r={10.5} />
        </Pop>
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <Fade key={`b${i}`} t={0.5 + i * 0.3} len={2}>
          <Slide t={6} len={5} extra={mv(50 - 20 * i, 0)}>
            <Ball x={45 + i * 34} y={104} r={10.5} />
          </Slide>
        </Fade>
      ))}
      <Pop t={11}>
        <Equals x={130} y={75} s={1.1} />
      </Pop>
      <Ring x={28} y={26} w={204} h={100} t={13} />
    </Scene>
  );
}

// ── 探索奇數和偶數：兩個兩個配對，看誰沒有伴 ──────────────────────
function OddEven() {
  const cols = [70, 110, 150, 190];
  return (
    <Scene>
      {Array.from({ length: 7 }, (_, i) => (
        <Pop key={i} t={0.5 + i * 0.5}>
          <Ball x={cols[Math.floor(i / 2)]} y={i % 2 ? 97 : 63} r={11} />
        </Pop>
      ))}
      {cols.slice(0, 3).map((cx, k) => (
        <Pop key={cx} t={6 + k * 1.4}>
          <rect x={cx - 17} y={46} width={34} height={68} rx={17} fill="none" stroke={DARK} strokeWidth={2.6} />
        </Pop>
      ))}
      <Ring x={171} y={46} w={38} h={34} t={11.5} />
    </Scene>
  );
}

export const LAB_ARTS: Record<string, PreviewDef> = {
  '/lab/balls': { Art: Balls, units: 17 },
  '/lab/partwhole': { Art: PartWhole, units: 18 },
  '/lab/arrange': { Art: Arrange, units: 17 },
  '/lab/numberline': { Art: () => <NumberLine start={4} hops={[7, 5]} />, units: 18 },
  '/lab/baseten': { Art: () => <MergeTen kind="ball" total={12} />, units: 17 },
  '/lab/oddeven': { Art: OddEven, units: 17 },
};
