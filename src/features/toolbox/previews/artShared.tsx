// Pictures used by more than one index (components only).
import { mv, INK, FROG, BALL_EDGE, CORAL } from './artKit';
import { Scene, Ball, Ring, Panel, Draw, Pop, Out, Land, Arc } from './artParts';

// ── 十進位積木：10 個一，換成 1 個十 ─────────────────────────────
export function MergeTen({ kind, total }: { kind: 'cube' | 'ball'; total: number }) {
  const cols = total > 10 ? 6 : 5;
  const sp = kind === 'cube' ? 17 : 15;
  const x0 = 26;
  const y0 = 62;
  const arrowT = total * 0.45 + 1.5;
  const tm = arrowT + 2.5;
  return (
    <Scene>
      {Array.from({ length: total }, (_, i) => {
        const cx = x0 + (i % cols) * sp + sp / 2;
        const cy = y0 + Math.floor(i / cols) * sp + sp / 2;
        const piece =
          kind === 'cube' ? <rect x={cx - 7} y={cy - 7} width={14} height={14} rx={3} fill={FROG} stroke={BALL_EDGE} strokeWidth={2} /> : <Ball x={cx} y={cy} r={6.2} />;
        return (
          <Land key={i} t={0.5 + i * 0.45}>
            {piece}
          </Land>
        );
      })}
      <Draw d="M122 76h34m-11 -10l11 10l-11 10" t={arrowT} len={3} width={4} />
      <Pop t={tm + 0.5}>
        {kind === 'cube' ? (
          <>
            <rect x={182} y={24} width={20} height={106} rx={5} fill={FROG} stroke={BALL_EDGE} strokeWidth={2.4} />
            <path d={Array.from({ length: 9 }, (_, k) => `M182 ${24 + (k + 1) * 10.6}h20`).join('')} stroke={BALL_EDGE} strokeWidth={1.6} />
          </>
        ) : (
          <>
            <Panel x={181} y={22} w={24} h={110} r={12} />
            {Array.from({ length: 10 }, (_, k) => (
              <Ball key={k} x={193} y={34 + k * 10.4} r={4.4} />
            ))}
          </>
        )}
      </Pop>
      <Ring x={172} y={14} w={42} h={126} t={tm + 3.5} />
    </Scene>
  );
}

// ── 數線：跳 3，再跳 4（共用：數線工具、實驗室操作數線）──────────────
export function NumberLine({ start, hops }: { start: number; hops: number[] }) {
  const X = (n: number) => 20 + n * 22;
  const Y = 104;
  const by = Y - 14;
  const pos = [start, ...hops];
  const hopT = (i: number) => 2 + i * 6;
  return (
    <Scene>
      <line x1={X(0) - 8} y1={Y} x2={X(10) + 8} y2={Y} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      {Array.from({ length: 11 }, (_, n) => (
        <line key={n} x1={X(n)} y1={Y - (n % 5 === 0 ? 11 : 6)} x2={X(n)} y2={Y + (n % 5 === 0 ? 11 : 6)} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      ))}
      {hops.map((to, i) => {
        const from = pos[i];
        const back = to < from;
        const ctrl = back ? by + 2 * 18 : by - 2 * 26;
        return <Draw key={i} d={`M${X(from)} ${by}Q${(X(from) + X(to)) / 2} ${ctrl} ${X(to)} ${by}`} t={hopT(i)} len={3.5} width={2.6} stroke={back ? CORAL : INK} />;
      })}
      {pos.map((n, k) => {
        const leaves = k < hops.length ? hopT(k) : null;
        const ball = <Ball x={X(n)} y={by} r={10} />;
        const body = leaves === null ? ball : <Out t={leaves} len={0.6}>{ball}</Out>;
        if (k === 0) return <Pop key={k} t={0.5}>{body}</Pop>;
        const back = n < pos[k - 1];
        return (
          <Arc key={k} t={hopT(k - 1)} len={4} extra={mv(X(pos[k - 1]) - X(n), 0, { '--ah': back ? '-18px' : '26px' })}>
            {body}
          </Arc>
        );
      })}
      <Ring x={X(pos[pos.length - 1]) - 17} y={by - 19} w={34} h={38} t={hopT(hops.length) + 1} />
    </Scene>
  );
}

