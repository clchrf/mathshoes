// The number shoes stacked heel-aligned, smallest on top: their lengths form a
// staircase, so "bigger number = longer shoe" is visible at a glance
// (magnitude as length; comparing lengths, cf. Cuisenaire staircases).
// Drawn as ONE svg so a narrow screen scales every shoe by the same factor
// and the staircase stays true.
import type { CharacterMood } from '../characters/types';
import { NumberTag, SHOE_H, STEP, ShoeArt, TAG_W } from './NumberShoe';

const ROW_GAP = 8; // units between shoes

export interface ShoeStairsProps {
  /** shoe sizes from top to bottom (default 1 … 10) */
  sizes?: number[];
  /** CSS px per step at full size (the stairs shrink to fit narrower containers) */
  stepPx?: number;
  /** numeral tags before each heel */
  showNumbers?: boolean;
  mood?: CharacterMood;
  /** accessible name; decorative when omitted */
  title?: string;
  className?: string;
}

export function ShoeStairs({ sizes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], stepPx = 40, showNumbers = true, mood, title, className }: ShoeStairsProps) {
  const gutter = showNumbers ? TAG_W : 0;
  const longest = Math.max(...sizes, 1);
  const W = gutter + longest * STEP;
  const H = sizes.length * (SHOE_H + ROW_GAP) - ROW_GAP;
  const k = stepPx / STEP;
  return (
    <svg
      className={['shoe-stairs', className].filter(Boolean).join(' ')}
      viewBox={`${-gutter} 0 ${W} ${H}`}
      width={W * k}
      height={H * k}
      style={{ height: 'auto' }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-speak={title}
      data-speak-kind={title ? 'content' : undefined}
    >
      {sizes.map((n, i) => (
        <g key={i} transform={`translate(0 ${i * (SHOE_H + ROW_GAP)})`} data-row={n}>
          {showNumbers && <NumberTag n={n} />}
          <ShoeArt n={n} mood={mood} />
        </g>
      ))}
    </svg>
  );
}
