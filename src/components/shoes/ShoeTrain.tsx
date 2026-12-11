// Shoes placed heel-to-toe (a "train", as with Cuisenaire rods): the train is
// exactly as long as the sum of its sizes, so 3號鞋 + 2號鞋 lines up with
// 5號鞋. Part–whole and composition become something you can see.
import type { CharacterMood } from '../characters/types';
import { SHOE_H, STEP, ShoeArt } from './NumberShoe';

/** x offset (units) of each shoe's heel in a train */
export function trainOffsets(sizes: number[]): number[] {
  const out: number[] = [];
  let x = 0;
  for (const n of sizes) {
    out.push(x);
    x += n * STEP;
  }
  return out;
}

export interface ShoeTrainArtProps {
  sizes: number[];
  mood?: CharacterMood;
  /** draw a 10 as a packed ten-bar */
  packed?: boolean;
}

/** The train in SVG units (heel of the first shoe at x = 0, ground at y = SHOE_H). */
export function ShoeTrainArt({ sizes, mood, packed }: ShoeTrainArtProps) {
  const xs = trainOffsets(sizes);
  return (
    <g data-part="train">
      {sizes.map((n, i) => (
        <g key={i} transform={`translate(${xs[i]} 0)`}>
          <ShoeArt n={n} mood={mood} packed={packed} />
        </g>
      ))}
    </g>
  );
}

export interface ShoeTrainProps extends ShoeTrainArtProps {
  /** CSS px per step (match the NumberPath you line it up with) */
  stepPx?: number;
  /** total steps the box should reserve (to left-align trains of different length) */
  span?: number;
  title?: string;
  className?: string;
}

export function ShoeTrain({ sizes, mood, packed, stepPx = 40, span, title, className }: ShoeTrainProps) {
  const total = sizes.reduce((a, b) => a + b, 0);
  const steps = Math.max(total, span ?? 0);
  const k = stepPx / STEP;
  return (
    <svg
      className={['shoe-train', className].filter(Boolean).join(' ')}
      width={steps * STEP * k}
      height={SHOE_H * k}
      style={{ height: 'auto' }}
      viewBox={`0 0 ${steps * STEP} ${SHOE_H}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-speak={title}
      data-speak-kind={title ? 'content' : undefined}
      data-total={total}
    >
      <ShoeTrainArt sizes={sizes} mood={mood} packed={packed} />
    </svg>
  );
}
