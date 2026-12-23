// The picture of 量一量: ONE svg per task, every length drawn with the same
// unit (STEP, the number shoes' step), so what looks longer IS longer.
//
//   compare     two things stacked, each in its own row; before 對齊左邊 they
//               start at different places; a start line at x = 0 is the
//               "left" both must touch. Hint 3: a dashed line down from the
//               top thing's right end.
//   shoes       the thing, and under it a lane where 放一隻鞋 puts the next
//               shoe heel-to-toe; a dashed end line drops from the thing's
//               right end (solid with a check when the shoes reach it
//               exactly). Hint 3: dashed shoe-sized boxes over the thing.
//   fewer       the thing, a lane of the first shoes, a second lane for the
//               other shoe (filled by the child after predicting).
//   steps …     the thing (and its shoes) over a strip of steps from 0, like
//               a ruler made of steps; hint 3 puts a footprint in each step.
//   ruler       the thing lying on a 0–10 公分 ruler; dashed guides drop from
//               its two ends; hint 3 boxes each 公分 between the guides.
//
// Counting numerals appear only from hint 4 (the first one or two) and at
// hint 5 / after the answer (all of them), so the picture never shows the
// answer earlier than the words do. Chinese words are never drawn in the svg
// (they are HTML, through <Zh>); the svg only has digits.
import type { ReactNode } from 'react';
import { SHOE_H, STEP, ShoeArt } from '../../../components/shoes/NumberShoe';
import { NEUTRAL, SCENE } from '../../../design/palette';
import { RULER_CM, shoeCount, startsApart, type Bar, type MeasureTask } from '../../../engine/math/measure';
import { PENCIL, RIBBON } from './colors';

const U = STEP; // one step (or one 公分 on the ruler) in svg units
const PAD_L = 22;
const PAD_R = 22;
/** largest drawn step in CSS px (a short task never fills a wide desktop) */
export const MAX_STEP_PX = 52;

const INK = NEUTRAL.ink;

const THING_H = 28; // pencil and ribbon height
const LANE_H = SHOE_H + 12;

/* ------------------------------------------------------------ things */

function Pencil({ L }: { L: number }) {
  const h = THING_H;
  const cone = Math.min(26, L * 0.3);
  const er = 14;
  const fe = 10;
  return (
    <g data-part="pencil">
      <rect x={1.25} y={1.25} width={er + 4} height={h - 2.5} rx={6} fill={PENCIL.eraser} stroke={INK} strokeWidth={2.5} />
      <rect x={er} y={1.25} width={fe} height={h - 2.5} fill={PENCIL.metal} stroke={INK} strokeWidth={2.5} />
      <line x1={er + fe / 2} x2={er + fe / 2} y1={3} y2={h - 3} stroke={NEUTRAL.grid} strokeWidth={1.4} />
      <path d={`M${er + fe} 1.25 H${L - cone} L${L - 1.5} ${h / 2} L${L - cone} ${h - 1.25} H${er + fe} Z`} fill={NEUTRAL.surface} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      {/* the sharpened wood cone and the graphite tip */}
      <path d={`M${L - cone} 1.25 L${L - 1.5} ${h / 2} L${L - cone} ${h - 1.25} Z`} fill={PENCIL.wood} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M${L - cone * 0.34} ${h / 2 - 4.6} L${L - 1.5} ${h / 2} L${L - cone * 0.34} ${h / 2 + 4.6} Z`} fill={INK} />
      <line x1={er + fe + 3} x2={L - cone - 3} y1={h / 2} y2={h / 2} stroke={PENCIL.facet} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

function Ribbon({ L }: { L: number }) {
  const h = THING_H;
  const v = 8; // the notch at each end
  return (
    <g data-part="ribbon">
      <path d={`M1.25 1.25 H${L - 1.25} L${L - v} ${h / 2} L${L - 1.25} ${h - 1.25} H1.25 L${v} ${h / 2} Z`} fill={RIBBON.fill} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <line x1={v + 6} x2={L - v - 6} y1={h / 2 - 5} y2={h / 2 - 5} stroke={RIBBON.stripe} strokeWidth={2.2} strokeLinecap="round" />
      <line x1={v + 6} x2={L - v - 6} y1={h / 2 + 5} y2={h / 2 + 5} stroke={RIBBON.stripe} strokeWidth={2.2} strokeLinecap="round" />
    </g>
  );
}

/** A thing whose left end is at x = 0 and top at y = 0 (a shoe stands SHOE_H tall). */
function Thing({ b }: { b: Bar }) {
  const L = b.length * U;
  if (b.thing === 'shoe') return <ShoeArt n={b.length} />;
  return b.thing === 'pencil' ? <Pencil L={L} /> : <Ribbon L={L} />;
}
const thingH = (b: Bar) => (b.thing === 'shoe' ? SHOE_H : THING_H);

/* ---------------------------------------------------------- pieces */

function Num({ x, y, n, size = 20, muted = false }: { x: number; y: number; n: number; size?: number; muted?: boolean }) {
  return (
    <text data-part="num" x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={800} fill={muted ? NEUTRAL.ink2 : INK} style={{ fontFamily: 'var(--font-num)' }}>
      {n}
    </text>
  );
}

function Footprint({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g data-part="footprint" fill={NEUTRAL.grid}>
      <ellipse cx={cx + 3} cy={cy} rx={6.4} ry={3.8} />
      <circle cx={cx - 7} cy={cy} r={3} />
    </g>
  );
}

function CheckBadge({ x, y }: { x: number; y: number }) {
  return (
    <g data-part="check-badge" transform={`translate(${x} ${y})`}>
      <circle r={12} fill={INK} />
      <path d="M-5.6 0.5 L-1.7 4.3 L5.8 -3.9" fill="none" stroke={NEUTRAL.surface} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** A vertical guide: dashed while it is only a guide, solid when the shoes meet it. */
function Guide({ x, y1, y2, solid = false, part }: { x: number; y1: number; y2: number; solid?: boolean; part: string }) {
  return <line data-part={part} x1={x} x2={x} y1={y1} y2={y2} stroke={solid ? INK : NEUTRAL.grid} strokeWidth={solid ? 3 : 2.2} strokeDasharray={solid ? undefined : '6 5'} strokeLinecap="round" />;
}

/** A lane: shoes of one size heel-to-toe from x = 0. */
function Lane({ y, span, shoe, count, active = true, ghost = 0, animateLast = false, counted = 0 }: { y: number; span: number; shoe: number; count: number; active?: boolean; ghost?: number; animateLast?: boolean; counted?: number }) {
  return (
    <g data-part="lane" data-shoe={shoe}>
      <rect x={0} y={y} width={span * U} height={LANE_H} rx={14} fill={NEUTRAL.surface} stroke={active ? NEUTRAL.line : NEUTRAL.grid} strokeWidth={2} strokeDasharray={active ? undefined : '7 6'} />
      {ghost > 0 && (
        <g data-part="ghost" opacity={0.42}>
          <g transform={`translate(0 ${y + 6})`}>
            <ShoeArt n={shoe} />
          </g>
        </g>
      )}
      {Array.from({ length: count }, (_, i) => (
        <g key={i} data-part="lane-shoe" transform={`translate(${i * shoe * U} ${y + 6})`}>
          <g className={animateLast && i === count - 1 ? 'msr-shoe-in' : undefined}>
            <ShoeArt n={shoe} />
          </g>
        </g>
      ))}
      {counted > 0 &&
        Array.from({ length: Math.min(counted, count) }, (_, i) => (
          <g key={`n${i}`} data-part="shoe-count">
            <circle cx={(i + 0.5) * shoe * U} cy={y - 1} r={12} fill={NEUTRAL.surface} stroke={INK} strokeWidth={2} />
            <Num x={(i + 0.5) * shoe * U} y={y + 6} n={i + 1} size={17} />
          </g>
        ))}
    </g>
  );
}

/** The strip of steps from 0: one cell per step, a tick and "0" at the start. */
function StepStrip({ y, span, length, feet, numbered }: { y: number; span: number; length: number; feet: boolean; numbered: number }) {
  const h = 36;
  return (
    <g data-part="step-strip">
      <rect x={0} y={y} width={span * U} height={h} rx={4} fill={SCENE.path} stroke={NEUTRAL.grid} strokeWidth={2} />
      {Array.from({ length: span - 1 }, (_, i) => (
        <line key={i} x1={(i + 1) * U} x2={(i + 1) * U} y1={y} y2={y + h} stroke={NEUTRAL.grid} strokeWidth={1.6} />
      ))}
      {Array.from({ length: span + 1 }, (_, i) => (
        <line key={`t${i}`} x1={i * U} x2={i * U} y1={y + h} y2={y + h + (i === 0 ? 12 : 7)} stroke={i === 0 ? INK : NEUTRAL.grid} strokeWidth={i === 0 ? 2.5 : 1.6} strokeLinecap="round" />
      ))}
      <Num x={0} y={y + h + 32} n={0} size={22} />
      {feet && Array.from({ length }, (_, i) => <Footprint key={`f${i}`} cx={(i + 0.5) * U} cy={y + h / 2 + (numbered > i ? 8 : 0)} />)}
      {Array.from({ length: Math.min(numbered, length) }, (_, i) => (
        <Num key={`n${i}`} x={(i + 0.5) * U} y={y + (feet ? 17 : 26)} n={i + 1} size={feet ? 17 : 22} />
      ))}
    </g>
  );
}
const STRIP_H = 36 + 36;

/** A ruler 0 … RULER_CM 公分: a tick at every 公分 (longer at 0, 5 and 10) and its number under it. */
function Ruler({ y }: { y: number }) {
  const h = 64;
  return (
    <g data-part="ruler">
      <rect x={-16} y={y} width={RULER_CM * U + 32} height={h} rx={8} fill={NEUTRAL.surface} stroke={INK} strokeWidth={2.5} />
      {Array.from({ length: RULER_CM + 1 }, (_, i) => {
        const long = i % 5 === 0;
        return (
          <g key={i} data-part="tick" data-cm={i}>
            <line x1={i * U} x2={i * U} y1={y + 1.5} y2={y + (long ? 26 : 18)} stroke={INK} strokeWidth={long ? 2.6 : 2} strokeLinecap="round" />
            <Num x={i * U} y={y + 52} n={i} size={24} />
          </g>
        );
      })}
    </g>
  );
}
const RULER_H = 64;

/** Hint 3+: one dashed box per unit between `from` and `to` (numbered from hint 4). */
function UnitBoxes({ from, count, size, y, h, numbered, part }: { from: number; count: number; size: number; y: number; h: number; numbered: number; part: string }) {
  return (
    <g data-part={part}>
      {Array.from({ length: count }, (_, i) => (
        <rect key={i} x={(from + i * size) * U + 3} y={y} width={size * U - 6} height={h} rx={8} fill={i % 2 ? NEUTRAL.sunken : NEUTRAL.surface} fillOpacity={0.55} stroke={NEUTRAL.ink2} strokeWidth={2} strokeDasharray="6 4" />
      ))}
      {Array.from({ length: Math.min(numbered, count) }, (_, i) => (
        <Num key={`n${i}`} x={(from + (i + 0.5) * size) * U} y={y + h / 2 + 8} n={i + 1} size={22} />
      ))}
    </g>
  );
}

/* ------------------------------------------------------------ boards */

export interface BoardProps {
  task: MeasureTask;
  /** compare: the left ends were lined up (always true when they started lined up) */
  aligned: boolean;
  /** shoes placed by the child (用鞋子量, or the second lane of fewer) */
  placed: number;
  /** fewer: the second lane is in use (after the prediction) */
  checking: boolean;
  hint: number;
  solved: boolean;
  /** a new shoe may slide in (motion allowed) */
  animate: boolean;
}

interface Drawing {
  span: number;
  height: number;
  body: ReactNode;
}

function compareDrawing({ task, aligned, hint }: BoardProps & { task: Extract<MeasureTask, { kind: 'compare' }> }): Drawing {
  const rows = [task.top, task.bottom];
  const span = Math.max(...rows.map((b) => b.start + b.length));
  const rowH = SHOE_H + 8;
  const ys = [12, 12 + rowH + 18];
  const height = ys[1] + rowH + 12;
  const lined = aligned || !startsApart(task);
  const topEnd = task.top.length * U;
  return {
    span,
    height,
    body: (
      <>
        <Guide part="start-line" x={0} y1={2} y2={height - 2} solid={lined} />
        {rows.map((b, i) => (
          <g key={i} data-part={i === 0 ? 'top' : 'bottom'} data-thing={b.thing} className="msr-slide" style={{ transform: `translate(${(lined ? 0 : b.start) * U}px, ${ys[i] + (rowH - thingH(b)) / 2}px)` }}>
            <Thing b={b} />
          </g>
        ))}
        {lined && hint >= 3 && <Guide part="end-guide" x={topEnd} y1={ys[0] - 6} y2={height - 2} />}
      </>
    ),
  };
}

function shoesDrawing({ task, placed, hint, solved, animate }: BoardProps & { task: Extract<MeasureTask, { kind: 'shoes' }> }): Drawing {
  const L = task.bar.length;
  const span = L + task.shoe;
  const yThing = 30;
  const yLane = yThing + THING_H + 22;
  const height = yLane + LANE_H + 8;
  const count = solved ? task.answer : placed;
  const exact = count * task.shoe === L;
  const numbered = solved || hint >= 5 ? task.answer : hint >= 4 ? 1 : 0;
  return {
    span,
    height,
    body: (
      <>
        <g transform={`translate(0 ${yThing})`}>
          <Thing b={task.bar} />
        </g>
        {hint >= 3 && <UnitBoxes part="shoe-boxes" from={0} count={task.answer} size={task.shoe} y={yThing - 26} h={THING_H + 32} numbered={numbered} />}
        <Lane y={yLane} span={span} shoe={task.shoe} count={count} animateLast={animate && !solved} />
        <Guide part="end-line" x={L * U} y1={yThing - 28} y2={height - 2} solid={exact} />
        {exact && <CheckBadge x={L * U} y={yLane - 10} />}
      </>
    ),
  };
}

function fewerDrawing({ task, placed, checking, hint, solved, animate }: BoardProps & { task: Extract<MeasureTask, { kind: 'fewer' }> }): Drawing {
  const L = task.bar.length;
  const span = L + Math.max(task.first, task.second);
  const yThing = 10;
  const yA = yThing + THING_H + 16;
  const yB = yA + LANE_H + 14;
  const height = yB + LANE_H + 8;
  const exact = placed * task.second === L;
  return {
    span,
    height,
    body: (
      <>
        <g transform={`translate(0 ${yThing})`}>
          <Thing b={task.bar} />
        </g>
        <Lane y={yA} span={span} shoe={task.first} count={shoeCount(L, task.first)} />
        <Lane y={yB} span={span} shoe={task.second} count={checking ? placed : 0} active={checking} ghost={!checking && hint >= 3 ? 1 : 0} animateLast={animate && !solved} counted={solved ? placed : 0} />
        <Guide part="end-line" x={L * U} y1={yThing - 8} y2={height - 2} solid={checking && exact} />
        {checking && exact && <CheckBadge x={L * U} y={yB - 7} />}
      </>
    ),
  };
}

function stepsDrawing({ task, hint, solved }: BoardProps & { task: Extract<MeasureTask, { kind: 'steps' | 'shoe-steps' | 'same-steps' }> }): Drawing {
  const L = task.bar.length;
  const lanes = task.kind === 'shoe-steps' ? [task.shoe] : task.kind === 'same-steps' ? task.shoes : [];
  const span = Math.max(L + 2, 7);
  const yThing = 10;
  let y = yThing + THING_H + 16;
  const laneYs = lanes.map(() => {
    const at = y;
    y += LANE_H + 12;
    return at;
  });
  const yStrip = y + (lanes.length ? 2 : 6);
  const height = yStrip + STRIP_H + 6;
  // hint 4 (示範一部分) numbers the first steps the words count: 1、2 · the
  // first shoe's steps · the first shoes of the first lane (never all of them)
  const partly = task.kind === 'steps' ? 2 : task.kind === 'shoe-steps' ? task.shoe : (shoeCount(L, task.shoes[0]) - 1) * task.shoes[0];
  const numbered = solved || hint >= 5 ? L : hint >= 4 ? partly : 0;
  return {
    span,
    height,
    body: (
      <>
        <g transform={`translate(0 ${yThing})`}>
          <Thing b={task.bar} />
        </g>
        {lanes.map((shoe, i) => (
          <Lane key={i} y={laneYs[i]} span={span} shoe={shoe} count={shoeCount(L, shoe)} />
        ))}
        <StepStrip y={yStrip} span={span} length={L} feet={hint >= 3 && !solved} numbered={numbered} />
        <Guide part="end-line" x={L * U} y1={yThing - 8} y2={yStrip + 36} />
      </>
    ),
  };
}

function rulerDrawing({ task, hint, solved }: BoardProps & { task: Extract<MeasureTask, { kind: 'ruler' }> }): Drawing {
  const { start, length } = task.bar;
  const yThing = 8;
  const yGap = yThing + THING_H + 6;
  const gapH = 40;
  const yRuler = yGap + gapH + 6;
  const height = yRuler + RULER_H + 6;
  const numbered = solved || hint >= 5 ? length : hint >= 4 ? 2 : 0;
  return {
    span: RULER_CM,
    height,
    body: (
      <>
        <Ruler y={yRuler} />
        {hint >= 3 && <UnitBoxes part="cm-boxes" from={start} count={length} size={1} y={yGap} h={gapH} numbered={numbered} />}
        <Guide part="start-guide" x={start * U} y1={yThing + THING_H / 2} y2={yRuler + 2} />
        <Guide part="end-guide" x={(start + length) * U} y1={yThing + THING_H / 2} y2={yRuler + 2} />
        <g transform={`translate(${start * U} ${yThing})`}>
          <Thing b={task.bar} />
        </g>
      </>
    ),
  };
}

function drawing(p: BoardProps): Drawing {
  const t = p.task;
  switch (t.kind) {
    case 'compare':
      return compareDrawing({ ...p, task: t });
    case 'shoes':
      return shoesDrawing({ ...p, task: t });
    case 'fewer':
      return fewerDrawing({ ...p, task: t });
    case 'ruler':
      return rulerDrawing({ ...p, task: t });
    default:
      return stepsDrawing({ ...p, task: t });
  }
}

export function MeasureBoard(props: BoardProps & { label: string }) {
  const { span, height, body } = drawing(props);
  const W = PAD_L + span * U + PAD_R;
  return (
    <div className="msr-board" style={{ maxWidth: (W * MAX_STEP_PX) / U }} data-speak={props.label} data-speak-kind="content">
      <svg className="msr-board__svg" viewBox={`${-PAD_L} 0 ${W} ${height}`} role="img" aria-label={props.label} focusable="false">
        {body}
      </svg>
    </div>
  );
}
