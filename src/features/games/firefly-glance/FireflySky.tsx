// The piece of night sky where the fireflies light up (一眼看).
// Construction (d = light diameter = 40 viewBox units, pitch P = 2d):
//   - every firefly is the shared FireflyShape; cells come from the engine
//     (dice face, a row of five, or a ten-frame: top row of five first)
//   - fireflies are only drawn while the lights are on; "dark" (not lit yet)
//     and "off" (關燈想一想) show an empty sky, so nothing can be counted
//   - structure outlines are capsules around the lights of one part: lit parts
//     solid white with a flat lighter fill, dark parts (empty places) dashed —
//     shape and line style, not colour alone
//   - no text in the drawing; the sky has one accessible name that never
//     holds the total before a confirm
import { MATH, NEUTRAL } from '../../../design/palette';
import { FireflyShape } from '../../../components/manipulatives';
import { TONE } from '../../../components/scenes';
import { fireflyCells, type CellGroup, type FireflyTask } from '../../../engine/math/fireflyGlance';

const D = 40;
const P = 2 * D;
/** capsule radius: just outside a lit firefly's halo (0.78d) */
const R = 0.98 * D;
const STROKE = 0.11 * D;
/** space a firefly needs around its light (its head reaches up-left) */
const EXT = { left: 1.15 * D, right: R + STROKE, top: 1.45 * D, bottom: R + STROKE };
const MARGIN = 0.45 * D;

const r2 = (n: number) => Math.round(n * 100) / 100;

/** A capsule (stadium) path around the segment a→b with radius r. */
function capsulePath(ax: number, ay: number, bx: number, by: number, r: number): string {
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 0.01) return `M${r2(ax - r)} ${r2(ay)}a${r} ${r} 0 1 0 ${r2(2 * r)} 0a${r} ${r} 0 1 0 ${r2(-2 * r)} 0Z`;
  const nx = (-(by - ay) / len) * r;
  const ny = ((bx - ax) / len) * r;
  return [
    `M${r2(ax + nx)} ${r2(ay + ny)}`,
    `L${r2(bx + nx)} ${r2(by + ny)}`,
    `A${r} ${r} 0 0 0 ${r2(bx - nx)} ${r2(by - ny)}`,
    `L${r2(ax - nx)} ${r2(ay - ny)}`,
    `A${r} ${r} 0 0 0 ${r2(ax + nx)} ${r2(ay + ny)}Z`,
  ].join('');
}

export function skyBox(task: FireflyTask) {
  const cells = fireflyCells(task.layout, task.n);
  const xs = cells.map((c) => c.x * P);
  const ys = cells.map((c) => c.y * P);
  const x0 = Math.min(...xs) - EXT.left - MARGIN;
  const y0 = Math.min(...ys) - EXT.top - MARGIN;
  const w = Math.max(...xs) + EXT.right + MARGIN - x0;
  const h = Math.max(...ys) + EXT.bottom + MARGIN - y0;
  return { x0, y0, w, h };
}

export function FireflySky({
  task,
  lit,
  groups,
  label,
  speak,
  fadeIn,
}: {
  task: FireflyTask;
  /** draw the fireflies (lights on) */
  lit: boolean;
  /** outlined parts, drawn behind the fireflies */
  groups: CellGroup[];
  /** accessible name of the picture (never the total before a confirm) */
  label: string;
  speak?: string;
  fadeIn?: boolean;
}) {
  const cells = fireflyCells(task.layout, task.n);
  const box = skyBox(task);
  const at = (i: number) => ({ x: cells[i].x * P, y: cells[i].y * P });
  return (
    <svg
      className="ffg__field"
      viewBox={`${r2(box.x0)} ${r2(box.y0)} ${r2(box.w)} ${r2(box.h)}`}
      role="img"
      aria-label={label}
      data-speak={speak}
      data-speak-kind={speak ? 'content' : undefined}
      data-layout={task.layout}
    >
      {lit && (
        <g className={fadeIn ? 'ffg__flies ffg__flies--fade' : 'ffg__flies'}>
          {groups.map((g, k) => {
            const a = at(g.cells[0]);
            const b = at(g.cells[g.cells.length - 1]);
            return (
              <path
                key={k}
                data-group={g.lit ? 'lit' : 'dark'}
                data-size={g.cells.length}
                d={capsulePath(a.x, a.y, b.x, b.y, R)}
                fill={g.lit ? TONE.duskGlow : 'none'}
                stroke={NEUTRAL.surface}
                strokeWidth={STROKE}
                strokeDasharray={g.lit ? undefined : `${r2(0.26 * D)} ${r2(0.22 * D)}`}
                strokeLinecap="round"
              />
            );
          })}
          {cells.map((c, i) => (
            <FireflyShape key={i} index={i} cx={c.x * P} cy={c.y * P} d={D} lit={i < task.n} />
          ))}
        </g>
      )}
    </svg>
  );
}

/** Two flat hills along the bottom of the sky (decoration, behind everything). */
export function SkyHills() {
  return (
    <svg className="ffg__hills" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 34C60 14 120 16 190 30S320 46 400 22V60H0Z" fill={TONE.duskHill} />
      <path d="M0 46C80 34 150 38 230 48S350 52 400 42V60H0Z" fill={TONE.duskDeep} />
    </svg>
  );
}

/** Small glyph for the light buttons: a lit light (with rays) or a light that is off. */
export function LightGlyph({ on }: { on: boolean }) {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false" className="ffg__glyph">
      {on ? (
        <>
          <path d="M14 2.5v3.2M14 22.3v3.2M2.5 14h3.2M22.3 14h3.2M5.9 5.9l2.2 2.2M19.9 19.9l2.2 2.2M5.9 22.1l2.2-2.2M19.9 8.1l2.2-2.2" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
          <circle cx="14" cy="14" r="5.6" fill={MATH.one} stroke={MATH.oneRim} strokeWidth="1.6" />
        </>
      ) : (
        <circle cx="14" cy="14" r="6.4" fill="none" stroke="currentColor" strokeWidth="2.25" />
      )}
    </svg>
  );
}
