// The bare number line of 跳到荷葉: one ink line with its two ends labelled
// (and nothing else until a hint adds the middle mark). Built in HTML with
// percentage positions, so the line stretches with the screen while the frog,
// the pad and the numbers keep a size a child can see.
//
// - The frog stands on the line; a small ink pointer under the line marks
//   the exact spot it stands on (its number is NOT shown before 確定).
// - After 確定 the lily pad appears at the true spot, the frog hops there and
//   the dashed hop is the gap, labelled in steps ("差 2 步").
import type { CSSProperties, MouseEvent } from 'react';
import { FrogMascot, type FrogMood } from '../../../components/branding/FrogMascot';
import { LilyPad } from '../../../components/manipulatives/LilyPad';
import { Zh } from '../../../components/zhuyin/ZhuyinText';

export interface LilyLineProps {
  max: number;
  /** where the frog stands */
  frogAt: number;
  frogMood: FrogMood;
  /** the lily pad on the line (true spot), or null while hidden */
  pad: number | null;
  /** extra marks: 'middle' (hint 3) or 'all' (hint 5) */
  marks: 'ends' | 'middle' | 'all';
  /** a dashed hop from → to, with a label above it */
  hop: { from: number; to: number; label: string } | null;
  /** numbers to label under the line after 確定 */
  labels: number[];
  /** the spot the child chose, kept visible after the frog hops away */
  pointer: number | null;
  /** tap-to-place (optional; the buttons do the same) */
  onTap?: (n: number) => void;
  motion: boolean;
  jumped: boolean;
}

const pct = (n: number, max: number) => `${(n / max) * 100}%`;

export function LilyLine({ max, frogAt, frogMood, pad, marks, hop, labels, pointer, onTap, motion, jumped }: LilyLineProps) {
  const tick = max <= 20 ? 1 : 10;
  const every = max <= 10 ? 1 : max <= 20 ? 5 : 10;
  const ticks: number[] = [];
  if (marks === 'all') for (let v = tick; v < max; v += tick) ticks.push(v);
  else if (marks === 'middle') ticks.push(max / 2);
  const tickLabels = new Set<number>([0, max]);
  if (marks !== 'ends') tickLabels.add(max / 2);
  if (marks === 'all') for (let v = every; v < max; v += every) tickLabels.add(v);
  // The chosen spot and the true spot get their own row(s) under the end
  // labels, so a guess next to 0 or two close numbers never overlap.
  const near = max * 0.12;
  const placed: { v: number; row: number }[] = [...tickLabels].map((v) => ({ v, row: 0 }));
  for (const v of labels) {
    if (tickLabels.has(v) && (v === 0 || v === max || marks !== 'ends')) continue;
    let row = 1;
    while (placed.some((p) => p.row === row && Math.abs(p.v - v) < near)) row += 1;
    placed.push({ v, row });
  }
  const rows = Math.max(0, ...placed.map((p) => p.row));

  const tap = (e: MouseEvent<HTMLDivElement>) => {
    if (!onTap) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width <= 0) return;
    onTap(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * max));
  };

  return (
    <div className={`lp-line${onTap ? ' lp-line--tap' : ''}`} role="img" aria-label={`數線，左邊是 0，右邊是 ${max}`}>
      <div className="lp-line__inner" onClick={tap} data-max={max} style={rows > 0 ? { height: 176 + rows * 30 } : undefined}>
        {hop && (
          <>
            <svg className="lp-line__hop" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path
                d={`M${(hop.from / max) * 1000} 100 Q${((hop.from + hop.to) / 2 / max) * 1000} ${-40} ${(hop.to / max) * 1000} 100`}
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeDasharray="7 6"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <span className="lp-gap" style={{ left: pct((hop.from + hop.to) / 2, max) }}>
              <Zh>{hop.label}</Zh>
            </span>
          </>
        )}
        {pad !== null && (
          <span className={motion ? 'lp-pad lp-pad--in' : 'lp-pad'} style={{ left: pct(pad, max) }} data-at={pad}>
            <LilyPad frame={false} unit={9} />
          </span>
        )}
        {/* --at is the frog's place in % of the line; the CSS turns it into a translateX, so
            the frog travels by transform only (no layout, no repaint of the line) */}
        <span className={`lp-frog-track${motion ? ' lp-frog-track--moving' : ''}`} style={{ '--at': (frogAt / max) * 100 } as CSSProperties}>
          <span className={`lp-frog${motion ? ' lp-frog--moving' : ''}${pad !== null && frogAt === pad ? ' lp-frog--on-pad' : ''}`} data-at={frogAt}>
            <span key={motion && jumped ? frogAt : 0} className={motion && jumped ? 'lp-frog__hop' : undefined}>
              <FrogMascot pose={jumped ? 'jump' : 'stand'} lively={false} mood={frogMood} size={96} />
            </span>
          </span>
        </span>
        <span className="lp-line__bar" />
        <span className="lp-end lp-end--left" />
        <span className="lp-end lp-end--right" />
        {ticks.map((v) => (
          <span key={v} className="lp-tick" style={{ left: pct(v, max) }} data-tick={v} />
        ))}
        {pointer !== null && <span className="lp-pointer" style={{ left: pct(pointer, max) }} />}
        {placed.map(({ v, row }) => (
          <span key={v} className={`lp-label num${row > 0 ? ' lp-label--answer' : ''}`} style={{ left: pct(v, max), top: row > 0 ? 132 + row * 30 : undefined }}>
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}
