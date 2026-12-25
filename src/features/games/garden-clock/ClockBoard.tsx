// The picture of 花園時鐘.
//
//   sky     a flat sky: the sun on a dashed path from the left (where it comes
//           up) over the top to the right (where it goes down), or the night
//           (moon and stars, no sun). Hint 3 marks the path's top and its way.
//   strip   a row of small skies with their words, left → right, one hidden
//           behind a dashed ?; hint 3 draws the arrow of time under them
//   clock   the shared ClockFace. Read: hint 3 frames the short hand (whole
//           hours) or shades the room between its two numerals (half hours);
//           hint 4 draws the short hand longer to the numerals, or a dashed
//           short hand where it was at the whole hour. Set: hint 3 rings the
//           numeral to reach. Hours: every jump of the short hand leaves an
//           arc outside the rim; hint 3 draws the jumps still to make
//           (dashed), hint 4 numbers the first one, the answer all of them.
//
// Each picture is one image for assistive technology, named in words that
// never give the answer (dayLabel, clockLabel). The clock's own numerals are
// the only numbers on it before the answer, apart from hint 4's first jump.
import { ClockFace } from '../../../components/manipulatives';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { crescentPath } from '../../../components/scenes/geometry';
import { TONE } from '../../../components/scenes/sceneTones';
import { FROG, NEUTRAL, SCENE } from '../../../design/palette';
import { minutesOf, partWord, turnedMinutes, type ClockTask, type DayPart } from '../../../engine/math/gardenClock';
import { clockMarks } from './clockMarks';

/* ------------------------------------------------------------ the sky */

const W = 240;
const H = 150;
const GROUND = 122;
/** The sun's path: half an ellipse from the left horizon over the top to the right. */
const PATH = { cx: 120, cy: GROUND, rx: 92, ry: 86 };
const SUN_AT: Record<Exclude<DayPart, 'night'>, number> = { morning: 148, noon: 90, afternoon: 32 };
const onPath = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: +(PATH.cx + PATH.rx * Math.cos(a)).toFixed(2), y: +(PATH.cy - PATH.ry * Math.sin(a)).toFixed(2) };
};
const TOP = onPath(90);

function Sun({ x, y }: { x: number; y: number }) {
  return (
    <g data-part="sun">
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return <line key={i} x1={+(x + 17 * Math.cos(a)).toFixed(2)} y1={+(y + 17 * Math.sin(a)).toFixed(2)} x2={+(x + 23 * Math.cos(a)).toFixed(2)} y2={+(y + 23 * Math.sin(a)).toFixed(2)} stroke={NEUTRAL.ink} strokeWidth={2.5} strokeLinecap="round" />;
      })}
      <circle cx={x} cy={y} r={13} fill={FROG.belly} stroke={NEUTRAL.ink} strokeWidth={2.5} />
    </g>
  );
}

function Star({ x, y, s = 4 }: { x: number; y: number; s?: number }) {
  return <path d={`M${x} ${y - s}L${x + s * 0.35} ${y - s * 0.35}L${x + s} ${y}L${x + s * 0.35} ${y + s * 0.35}L${x} ${y + s}L${x - s * 0.35} ${y + s * 0.35}L${x - s} ${y}L${x - s * 0.35} ${y - s * 0.35}Z`} fill={TONE.moon} />;
}

/** A sky at one part of the day. `marks`: the path's top and its way (hint 3). */
export function DaySky({ part, marks = false, mini = false }: { part: DayPart; marks?: boolean; mini?: boolean }) {
  const night = part === 'night';
  const path = `M ${PATH.cx - PATH.rx} ${GROUND} A ${PATH.rx} ${PATH.ry} 0 0 1 ${PATH.cx + PATH.rx} ${GROUND}`;
  const markInk = night ? NEUTRAL.surface : NEUTRAL.ink;
  const end = { x: PATH.cx + PATH.rx, y: GROUND };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="gc-sky" data-part="sky" data-sky={night ? 'night' : 'day'} aria-hidden="true" focusable="false">
      <rect x={0} y={0} width={W} height={H} rx={mini ? 18 : 14} fill={night ? SCENE.dusk : SCENE.sky} />
      <path d={`M0 ${GROUND} H${W} V${H - 14} a14 14 0 0 1 -14 14 H14 a14 14 0 0 1 -14 -14 Z`} fill={night ? TONE.duskDeep : SCENE.grass} />
      {!mini && <path d={path} fill="none" stroke={marks ? markInk : night ? TONE.duskGlow : NEUTRAL.grid} strokeWidth={marks ? 2.6 : 2} strokeDasharray="6 5" strokeLinecap="round" data-part="sun-path" />}
      {!mini && marks && (
        <g data-mark="sun-way">
          {/* the way the sun goes: arrowheads on the path, and its highest point ringed */}
          {[130, 50].map((deg) => {
            const p = onPath(deg);
            const q = onPath(deg - 6);
            const ang = Math.atan2(q.y - p.y, q.x - p.x);
            const s = 8;
            const l = { x: +(q.x - s * Math.cos(ang - 0.5)).toFixed(2), y: +(q.y - s * Math.sin(ang - 0.5)).toFixed(2) };
            const r = { x: +(q.x - s * Math.cos(ang + 0.5)).toFixed(2), y: +(q.y - s * Math.sin(ang + 0.5)).toFixed(2) };
            return <path key={deg} d={`M${l.x} ${l.y} L${q.x} ${q.y} L${r.x} ${r.y}`} fill="none" stroke={markInk} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />;
          })}
          <circle cx={TOP.x} cy={TOP.y} r={night ? 9 : 25} fill="none" stroke={markInk} strokeWidth={2.4} strokeDasharray="4 3" />
          <path d={`M${end.x - 9} ${end.y - 6} L${end.x} ${end.y} L${end.x + 4} ${end.y - 9}`} fill="none" stroke={markInk} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {night ? (
        <g data-part="moon">
          <path d={crescentPath(mini ? 120 : 66, mini ? 62 : 46, mini ? 30 : 18)} fill={TONE.moon} />
          <Star x={mini ? 190 : 156} y={mini ? 36 : 30} s={mini ? 9 : 5} />
          <Star x={mini ? 52 : 196} y={mini ? 40 : 56} s={mini ? 8 : 4} />
          {!mini && <Star x={118} y={66} s={4} />}
          {!mini && <Star x={212} y={24} s={3.5} />}
        </g>
      ) : mini ? (
        <g transform={`translate(${onPath(SUN_AT[part]).x} ${onPath(SUN_AT[part]).y + 8}) scale(1.6) translate(${-onPath(SUN_AT[part]).x} ${-onPath(SUN_AT[part]).y})`}>
          <Sun {...onPath(SUN_AT[part])} />
        </g>
      ) : (
        <Sun {...onPath(SUN_AT[part])} />
      )}
    </svg>
  );
}

/** A row of parts of the day with one hidden (shown once found). */
function DayStrip({ parts, gap, arrow, solved }: { parts: DayPart[]; gap: number; arrow: boolean; solved: boolean }) {
  return (
    <div className="gc-strip" data-n={parts.length}>
      <ol className="gc-strip__cards">
        {parts.map((p, i) => {
          const hidden = i === gap && !solved;
          return (
            <li key={i} className={`gc-card${hidden ? ' gc-card--gap' : ''}${i === gap ? ' gc-card--found' : ''}`} data-part={hidden ? 'gap' : 'card'}>
              {hidden ? (
                <span className="gc-card__q num">?</span>
              ) : (
                <>
                  <DaySky part={p} mini />
                  <span className="gc-card__word">
                    <Zh>{partWord(p)}</Zh>
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ol>
      {arrow && (
        <div className="gc-strip__time" data-mark="time-arrow">
          <span className="gc-strip__line" />
          <svg viewBox="0 0 16 16" width={16} height={16} aria-hidden="true" focusable="false">
            <path d="M2 2 L14 8 L2 14" fill="none" stroke={NEUTRAL.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ the clock */

export interface BoardProps {
  task: ClockTask;
  hint: number;
  solved: boolean;
  /** set / hours: presses of 往前 (negative: 往回) */
  turns: number;
  animate: boolean;
  label: string;
}

export function ClockBoard({ task, hint, solved, turns, animate, label }: BoardProps) {
  const a11y = { role: 'img' as const, 'aria-label': label, 'data-speak': label, 'data-speak-kind': 'content' as const };
  if (task.kind === 'sky')
    return (
      <div className="gc-board" data-kind="sky" {...a11y}>
        <DaySky part={task.part} marks={!solved && hint >= 3} />
      </div>
    );
  if (task.kind === 'strip')
    return (
      <div className="gc-board" data-kind="strip" {...a11y}>
        <DayStrip parts={task.parts} gap={task.gap} arrow={!solved && hint >= 3} solved={solved} />
      </div>
    );
  const minutes = task.kind === 'read' ? minutesOf(task.at) : turnedMinutes(task, turns);
  return (
    <div className="gc-board" data-kind={task.kind} {...a11y}>
      <ClockFace minutes={minutes} outer={task.kind === 'hours'} marks={clockMarks(task, hint, turns, solved)} animate={animate} size={300} className="gc-clock" />
    </div>
  );
}

