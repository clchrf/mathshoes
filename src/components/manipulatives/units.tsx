import { UnitShape } from './UnitDot';
import { variantAt, type Point, type UnitCounts, type UnitTone } from './geometry';

/** Total number of places (A + B + ghosts) a unit-holding component draws. */
export const slotsOf = ({ a, b = 0, ghost = 0 }: UnitCounts) => Math.max(0, a) + Math.max(0, b) + Math.max(0, ghost);

/** Draw units at the given slot centres in fill order (A, then B, then ghosts). */
export function Units({ points, counts, d, tone }: { points: Point[]; counts: UnitCounts; d: number; tone?: UnitTone }) {
  const { a, b = 0, ghost = 0, counted = [], crossed = [] } = counts;
  const countedSet = new Set(counted);
  const crossedSet = new Set(crossed);
  return (
    <>
      {points.map((pt, i) => {
        const v = variantAt(i, a, b, ghost);
        if (!v) return null;
        return (
          <UnitShape
            key={i}
            index={i}
            cx={pt.x}
            cy={pt.y}
            d={d}
            variant={v}
            counted={v !== 'ghost' && countedSet.has(i)}
            crossed={v !== 'ghost' && crossedSet.has(i)}
            tone={tone}
          />
        );
      })}
    </>
  );
}
