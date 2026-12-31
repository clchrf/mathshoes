// The pictures of 切一切: a 長條蛋糕 or a 吐司 (a bar) and a 蔥油餅 (a circle),
// cut by thick ink lines, the shaded parts jam WITH diagonal stripes and a
// second amount chocolate WITH dots (塗色加花紋: never colour alone), parts
// taken away a dashed outline with no food. Inline SVG, colours only from
// FRACTION / NEUTRAL in src/design/palette.ts.
//
// Every bar of one task has the same length per whole and starts at the same
// left edge (a lane is a row), so two bars can be compared by their length;
// a value over one whole is two bars end to end (or one under the other in
// the second lane of a one-whole task). Strokes keep their width in CSS
// pixels at any size (vector-effect), so cut lines stay thick on a phone.
// The pictures are decorative here: the stage around them is one image with
// a name (pictureLabel), so no part of them is read on its own.
import { useId, type ReactNode } from 'react';
import { FRACTION, NEUTRAL } from '../../../design/palette';
import { Fraction } from '../../../components/math/Fraction';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import type { Caption as CaptionWords, Fill, Lane, Stage, WholePic } from '../../../engine/math/cutFractions';
import type { Rational } from '../../../engine/math/rational';

type FoodLook = 'cake' | 'toast' | 'pancake';

/* bar geometry, in SVG units: one whole is L long; with two wholes in a row
   the bar is drawn taller in units so it keeps its height on screen */
const L = 480;
const GAP = 28;
const PAD = 12;
const TICK = 16;
const barHeight = (span: number) => (span > 1 ? 170 : 96);
const unitScale = (span: number) => (span > 1 ? 1.8 : 1);

const NS = { vectorEffect: 'non-scaling-stroke' } as const;

/** Stripes on jam and dots on chocolate, sized for this picture. */
function Patterns({ id, k }: { id: string; k: number }) {
  const s = 18 * k;
  const r = 4.2 * k;
  return (
    <defs>
      <pattern id={`${id}-stripes`} patternUnits="userSpaceOnUse" width={s} height={s} patternTransform="rotate(45)">
        <rect width={s} height={s} fill={FRACTION.jam} />
        <rect width={s * 0.36} height={s} fill={FRACTION.jamStripe} />
      </pattern>
      <pattern id={`${id}-dots`} patternUnits="userSpaceOnUse" width={s} height={s}>
        <rect width={s} height={s} fill={FRACTION.choc} />
        <circle cx={s / 4} cy={s / 4} r={r} fill={FRACTION.chocDot} />
        <circle cx={(3 * s) / 4} cy={(3 * s) / 4} r={r} fill={FRACTION.chocDot} />
      </pattern>
    </defs>
  );
}

const fillOf = (id: string, f: Fill) => (f === 'stripes' ? `url(#${id}-stripes)` : f === 'dots' ? `url(#${id}-dots)` : 'none');

/** The starts of the pieces (in steps) and the total. */
function cumulative(parts: number[]) {
  const starts: number[] = [];
  let t = 0;
  for (const p of parts) {
    starts.push(t);
    t += p;
  }
  return { starts, total: t };
}

/** A number on a piece (hint 3): a white disc, the digit in ink. */
function PieceNumber({ x, y, n, size }: { x: number; y: number; n: number; size: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={size * 0.72} fill={NEUTRAL.surface} stroke={NEUTRAL.ink} strokeWidth={1.5} style={NS} />
      <text x={x} y={y} dy="0.36em" textAnchor="middle" fontSize={size} fontWeight={800} fill={NEUTRAL.ink} className="cf-pic__digit">
        {n}
      </text>
    </g>
  );
}

/** One bar (a whole) at x, y. */
function Bar({ pic, food, id, x, y, h, k }: { pic: WholePic; food: FoodLook; id: string; x: number; y: number; h: number; k: number }) {
  const { starts, total } = cumulative(pic.parts);
  const px = (step: number) => x + (L * step) / total;
  const r = 10 * k;
  const clip = `${id}-clip-${x}`;
  const top = food === 'cake' ? h * 0.18 : 0;
  return (
    <g>
      <clipPath id={clip}>
        <rect x={x} y={y} width={L} height={h} rx={r} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {/* the food */}
        {food === 'cake' ? (
          <>
            <rect x={x} y={y} width={L} height={h} fill={FRACTION.sponge} />
            <rect x={x} y={y} width={L} height={top} fill={FRACTION.spongeTop} />
          </>
        ) : (
          <>
            <rect x={x} y={y} width={L} height={h} fill={FRACTION.crust} />
            <rect x={x + 7 * k} y={y + 7 * k} width={L - 14 * k} height={h - 14 * k} rx={6 * k} fill={FRACTION.crumb} />
          </>
        )}
        {/* the shaded and taken parts */}
        {pic.parts.map((p, i) => {
          const f = pic.fills[i];
          const x0 = px(starts[i]);
          const w = (L * p) / total;
          if (f === 'none') return null;
          if (f === 'gone')
            return (
              <g key={i}>
                <rect x={x0} y={y} width={w} height={h} fill={NEUTRAL.surface} />
                <rect x={x0 + 6 * k} y={y + 6 * k} width={Math.max(0, w - 12 * k)} height={h - 12 * k} rx={4 * k} fill="none" stroke={NEUTRAL.ink} strokeWidth={2.5} strokeDasharray="7 6" style={NS} />
              </g>
            );
          return <rect key={i} x={x0} y={y} width={w} height={h} fill={fillOf(id, f)} data-fill={f} />;
        })}
      </g>
      {/* the cuts: thick ink lines */}
      {starts.slice(1).map((st, i) => (
        <line key={i} x1={px(st)} x2={px(st)} y1={y} y2={y + h} stroke={NEUTRAL.ink} strokeWidth={4} strokeLinecap="round" style={NS} />
      ))}
      {/* hint: where equal cuts would go */}
      {pic.ghost &&
        Array.from({ length: pic.ghost - 1 }, (_, i) => {
          const gx = x + (L * (i + 1)) / pic.ghost!;
          return <line key={`g${i}`} x1={gx} x2={gx} y1={y - 6 * k} y2={y + h + 6 * k} stroke={NEUTRAL.ink} strokeWidth={2.5} strokeDasharray="6 6" style={NS} data-ghost="true" />;
        })}
      <rect x={x} y={y} width={L} height={h} rx={r} fill="none" stroke={NEUTRAL.ink} strokeWidth={3} style={NS} />
      {/* hint: a mark every step under the bar, so pieces can be measured */}
      {pic.ticks &&
        Array.from({ length: total + 1 }, (_, i) => (
          <line key={`t${i}`} x1={px(i)} x2={px(i)} y1={y + h + 3 * k} y2={y + h + TICK * k} stroke={NEUTRAL.ink} strokeWidth={2} style={NS} data-tick="true" />
        ))}
      {pic.numbers?.map((n, i) => (n > 0 ? <PieceNumber key={`n${i}`} x={px(starts[i] + pic.parts[i] / 2)} y={y + h / 2 + top / 2} n={n} size={Math.min(30 * k, ((L * pic.parts[i]) / total) * 0.5)} /> : null))}
    </g>
  );
}

/** A point on the circle: `turn` 0 at the top, clockwise. */
const at = (cx: number, cy: number, r: number, turn: number) => [cx + r * Math.sin(2 * Math.PI * turn), cy - r * Math.cos(2 * Math.PI * turn)] as const;

function wedgePath(cx: number, cy: number, r: number, a: number, b: number) {
  if (b - a >= 1) return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  const [x0, y0] = at(cx, cy, r, a);
  const [x1, y1] = at(cx, cy, r, b);
  return `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${b - a > 0.5 ? 1 : 0} 1 ${x1} ${y1} Z`;
}

/* a few browned spots and green onion rings on the pancake (detail only) */
const SPOTS: Array<[number, number, number]> = [
  [-0.42, -0.35, 0.1],
  [0.35, -0.48, 0.08],
  [0.5, 0.22, 0.11],
  [-0.2, 0.52, 0.09],
  [0.05, 0.05, 0.07],
];
const ONIONS: Array<[number, number]> = [
  [-0.55, 0.05],
  [0.18, -0.25],
  [0.3, 0.55],
  [-0.3, -0.62],
  [0.66, -0.1],
];

/** One 蔥油餅 (a whole). */
function Circle({ pic, size }: { pic: WholePic; size: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const c = size / 2;
  const R = size / 2 - PAD - TICK;
  const { starts, total } = cumulative(pic.parts);
  const turn = (step: number) => step / total;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="cf-pic__svg cf-pic__svg--round" aria-hidden="true" focusable="false">
      <Patterns id={id} k={0.8} />
      <circle cx={c} cy={c} r={R} fill={FRACTION.pancake} />
      {SPOTS.map(([dx, dy, rr], i) => (
        <circle key={`s${i}`} cx={c + dx * R} cy={c + dy * R} r={rr * R} fill={FRACTION.pancakeSpot} />
      ))}
      {ONIONS.map(([dx, dy], i) => (
        <circle key={`o${i}`} cx={c + dx * R} cy={c + dy * R} r={0.045 * R} fill="none" stroke={FRACTION.scallion} strokeWidth={3} />
      ))}
      {pic.parts.map((p, i) => {
        const f = pic.fills[i];
        if (f === 'none') return null;
        return <path key={i} d={wedgePath(c, c, R, turn(starts[i]), turn(starts[i] + p))} fill={fillOf(id, f)} data-fill={f} />;
      })}
      {pic.parts.length > 1 &&
        starts.map((st, i) => {
          const [x, y] = at(c, c, R, turn(st));
          return <line key={`c${i}`} x1={c} y1={c} x2={x} y2={y} stroke={NEUTRAL.ink} strokeWidth={4} strokeLinecap="round" style={NS} />;
        })}
      {pic.ghost &&
        Array.from({ length: pic.ghost }, (_, i) => {
          const [x, y] = at(c, c, R + 6, i / pic.ghost!);
          return <line key={`g${i}`} x1={c} y1={c} x2={x} y2={y} stroke={NEUTRAL.ink} strokeWidth={2.5} strokeDasharray="6 6" style={NS} data-ghost="true" />;
        })}
      <circle cx={c} cy={c} r={R} fill="none" stroke={NEUTRAL.ink} strokeWidth={3} style={NS} />
      {pic.ticks &&
        Array.from({ length: total }, (_, i) => {
          const [x0, y0] = at(c, c, R + 3, i / total);
          const [x1, y1] = at(c, c, R + TICK, i / total);
          return <line key={`t${i}`} x1={x0} y1={y0} x2={x1} y2={y1} stroke={NEUTRAL.ink} strokeWidth={2} style={NS} data-tick="true" />;
        })}
      {pic.numbers?.map((n, i) => {
        if (n <= 0) return null;
        const [x, y] = at(c, c, R * 0.62, turn(starts[i] + pic.parts[i] / 2));
        return <PieceNumber key={`n${i}`} x={x} y={y} n={n} size={Math.min(26, R * 0.3)} />;
      })}
    </svg>
  );
}

/** Where a value ends on a row of wholes (for the dashed compare line). */
function endOf(r: Rational): number {
  if (r.n <= 0) return 0;
  const w = r.n % r.d === 0 ? r.n / r.d - 1 : Math.floor(r.n / r.d);
  const part = r.n % r.d === 0 ? 1 : (r.n % r.d) / r.d;
  return PAD + w * (L + GAP) + part * L;
}

/** One row of bars: `span` places, the wholes from the left. */
function BarRow({ wholes, span, food, mark, reserve }: { wholes: WholePic[]; span: number; food: FoodLook; mark: Rational | null; reserve?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const h = barHeight(span);
  const k = unitScale(span);
  const width = span * L + (span - 1) * GAP + 2 * PAD;
  const height = h + 2 * PAD + TICK * k;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="cf-pic__svg" data-span={span} aria-hidden="true" focusable="false">
      <Patterns id={id} k={k} />
      {!reserve && wholes.map((w, i) => <Bar key={i} pic={w} food={food} id={id} x={PAD + i * (L + GAP)} y={PAD} h={h} k={k} />)}
      {mark && !reserve && (
        <line x1={endOf(mark)} x2={endOf(mark)} y1={0} y2={height} stroke={NEUTRAL.ink} strokeWidth={3} strokeDasharray="8 6" style={NS} data-mark="true" />
      )}
    </svg>
  );
}

/** 你選的 ⅖ over a lane; `room`: drawn unseen, only to keep its room. */
function Caption({ words, room = false }: { words: CaptionWords; room?: boolean }) {
  return (
    <p className={`cf-lane__caption${room ? ' cf-lane__caption--room' : ''}`} aria-hidden={room || undefined}>
      {words.caption ? <Zh className="cf-lane__words">{words.caption}</Zh> : null}
      {words.frac ? <Fraction n={words.frac.n} d={words.frac.d} size="sm" decorative /> : null}
      {!words.caption && !words.frac ? '\u00a0' : null}
    </p>
  );
}

/** A lane: its caption and its wholes. A lane that is not shown keeps its room. */
function LaneView({ lane, stage, food, rows, animate }: { lane: Lane; stage: Stage; food: FoodLook; rows: number; animate: boolean }) {
  const shown = lane.shown;
  let body: ReactNode;
  if (stage.round) {
    body = (lane.wholes.length ? lane.wholes : [{ parts: [1], fills: ['none' as Fill] }]).slice(0, 1).map((w, i) => <Circle key={i} pic={w} size={240} />);
  } else {
    // a value over one whole in a one-whole lane: one bar under the other
    const perRow = stage.span;
    const chunks: WholePic[][] = [];
    for (let i = 0; i < Math.max(rows * perRow, lane.wholes.length); i += perRow) chunks.push(lane.wholes.slice(i, i + perRow));
    body = chunks.map((c, i) => <BarRow key={i} wholes={c} span={perRow} food={food} mark={lane.id === 'top' || lane.id === 'bottom' ? stage.mark : null} reserve={!shown || c.length === 0} />);
  }
  return (
    <div className={`cf-lane cf-lane--${lane.id}`} data-lane={lane.id} data-shown={shown ? 'true' : 'false'}>
      {/* every caption the lane may show takes the same place, so the tallest keeps the room */}
      <div className="cf-lane__head">
        {lane.room.map((words, i) => (
          <Caption key={i} words={words} room />
        ))}
        {shown ? <Caption words={lane} /> : <p className="cf-lane__caption">{'\u00a0'}</p>}
      </div>
      {/* the picture of what was chosen comes in once (only when motion is allowed) */}
      <div className={`cf-lane__pics${animate && shown && lane.id === 'second' ? ' m-arrive' : ''}`}>{body}</div>
    </div>
  );
}

/** The whole stage picture (lanes in order). The caller wraps it in the named image. */
export function FractionStage({ stage, food, animate = false }: { stage: Stage; food: FoodLook; animate?: boolean }) {
  return (
    <div className={['cf-pic', stage.round && 'cf-pic--round', stage.lanes.length > 1 && 'cf-pic--pair'].filter(Boolean).join(' ')} data-span={stage.span}>
      {stage.lanes.map((lane) => (
        <LaneView key={lane.id} lane={lane} stage={stage} food={food} rows={lane.id === 'second' ? stage.room : 1} animate={animate} />
      ))}
    </div>
  );
}
