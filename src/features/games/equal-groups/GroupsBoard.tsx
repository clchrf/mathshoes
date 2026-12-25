// The pictures of 一雙一雙: equal groups (pairs of shoes, boxes of eggs,
// flowers and their petals), the two frogs' jumps (倍), and an array of balls
// that can be turned round.
// Construction:
//   groups  one box per group (an HTML list, so the boxes wrap on a phone);
//           inside it the things, every one drawn on its own with an ink
//           outline so it can be counted (petals never overlap). Under a box,
//           the running total (hint 3 and after the answer); the last box
//           gets a question mark until the answer is found.
//   frogs   two strips of 13 cells, the start cell framed thickly: the small
//           frog's jump (an arc, the cells it crossed in the go-green wash);
//           the big frog at the start. Hint 3 draws the big frog's jump as
//           copies of the small one (dashed arcs) with running totals under
//           them, the last one a question mark. Found: the big frog lands.
//   array   balls (the shared unit look) in rows, each row framed: rows are
//           the groups. A square frame, so turning never moves the page. The
//           turn plays once (rotate from the old direction) and only with
//           motion allowed; otherwise the new rows simply appear.
// No hanzi inside an SVG (row names are HTML, through <Zh>); digits only.
// Colours: things in their real colours (cream eggs, white petals and shoes),
// balls in the unit yellow, frames in ink and grid grey. Nothing is told by
// colour alone (frames, dashes, arcs, question marks, words).
import type { ReactNode } from 'react';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { FROG, MATH, NEUTRAL } from '../../../design/palette';
import { STRIP_CELLS, type Groups, type Thing } from '../../../engine/math/equalGroups';
import { ShoeShape } from '../../town/art';

const INK = NEUTRAL.ink;
const EGG = '#FFF1A8';

/* ------------------------------------------------------------ the things */

/** A pair of shoes: two shoes, one above the other, both toes to the right. */
function ShoePair() {
  return (
    <svg className="eg-thing eg-thing--shoe" viewBox="0 0 52 72" width={48} height={66} aria-hidden="true" focusable="false">
      <g transform="translate(0 1)">
        <ShoeShape />
      </g>
      <g transform="translate(0 37)">
        <ShoeShape />
      </g>
    </svg>
  );
}

/** Eggs in a box: 3 in a row, 4 as 2 × 2, 5 in a row, 10 as 2 × 5 (like a ten-frame). */
const EGG_LAYOUT: Record<number, [number, number]> = { 3: [3, 1], 4: [2, 2], 5: [5, 1], 10: [5, 2] };
function Eggs({ n }: { n: number }) {
  const [cols, rows] = EGG_LAYOUT[n] ?? [Math.min(5, n), Math.ceil(n / 5)];
  const px = 19;
  const py = 23;
  const w = cols * px + 4;
  const h = rows * py + 4;
  return (
    <svg className="eg-thing eg-thing--egg" viewBox={`0 0 ${w} ${h}`} width={w * 1.1} height={h * 1.1} aria-hidden="true" focusable="false">
      {Array.from({ length: n }, (_, i) => (
        <ellipse key={i} data-egg="" cx={2 + px / 2 + (i % cols) * px} cy={2 + py / 2 + Math.floor(i / cols) * py} rx={7.6} ry={9.4} fill={EGG} stroke={INK} strokeWidth={2} />
      ))}
    </svg>
  );
}

/** A flower with n separate petals (3–5) round a cream centre. */
function Flower({ n }: { n: number }) {
  const c = 32;
  return (
    <svg className="eg-thing eg-thing--flower" viewBox="0 0 64 64" width={62} height={62} aria-hidden="true" focusable="false">
      {Array.from({ length: n }, (_, i) => {
        const deg = (360 / n) * i - 90;
        const a = (deg * Math.PI) / 180;
        const x = c + 18 * Math.cos(a);
        const y = c + 18 * Math.sin(a);
        return <ellipse key={i} data-petal="" cx={x} cy={y} rx={8} ry={12.5} transform={`rotate(${deg + 90} ${x} ${y})`} fill={NEUTRAL.surface} stroke={INK} strokeWidth={2.2} />;
      })}
      <circle cx={c} cy={c} r={7.5} fill={FROG.belly} stroke={INK} strokeWidth={2.2} />
    </svg>
  );
}

function ThingOf({ thing, size }: { thing: Thing; size: number }) {
  if (thing === 'shoe') return <ShoePair />;
  if (thing === 'egg') return <Eggs n={size} />;
  return <Flower n={size} />;
}

/** Equal groups, each in a box, with the running totals under them. */
export function GroupsPicture({ g, totals, label, srTotals }: { g: Groups; totals: Array<number | '?'>; label: string; srTotals: string }) {
  return (
    <figure className="eg-pic" data-speak={label} data-speak-kind="content">
      <ul className="eg-groups" aria-hidden="true">
        {Array.from({ length: g.count }, (_, i) => (
          <li key={i} className={`eg-group eg-group--${g.thing}`} data-group={i}>
            <span className="eg-group__box">
              <ThingOf thing={g.thing} size={g.size} />
            </span>
            <span className="eg-group__tag num" data-total={totals[i] ?? undefined}>
              {totals[i] ?? ''}
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="eg-pic__caption" aria-live="polite">
        <Zh>{label}</Zh>
      </figcaption>
      {srTotals && <p className="sr-only">{srTotals}</p>}
    </figure>
  );
}

/* ------------------------------------------------------------ the frogs */

const CELL = 36;
const TOP = 52; // top of the cells: frogs and arcs above
const W = STRIP_CELLS * CELL + 4;
const H = TOP + CELL + 26;
const cx = (i: number) => 2 + CELL * i + CELL / 2;

function Strip({ shade, children }: { shade: number; children?: ReactNode }) {
  return (
    <svg className="eg-strip" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      {Array.from({ length: STRIP_CELLS }, (_, i) => (
        <rect
          key={i}
          data-cell={i}
          data-crossed={i > 0 && i <= shade ? '' : undefined}
          x={2 + CELL * i}
          y={TOP}
          width={CELL}
          height={CELL}
          fill={i === 0 ? NEUTRAL.sunken : i <= shade ? FROG.soft : NEUTRAL.surface}
          stroke={NEUTRAL.grid}
          strokeWidth={2}
        />
      ))}
      {/* the start: a thick ink frame */}
      <rect x={3.5} y={TOP + 1.5} width={CELL - 3} height={CELL - 3} rx={3} fill="none" stroke={INK} strokeWidth={3} />
      {children}
    </svg>
  );
}
const arc = (from: number, to: number) => `M${cx(from)} ${TOP - 4} Q${(cx(from) + cx(to)) / 2} ${TOP - 46} ${cx(to)} ${TOP - 4}`;
function FrogAt({ at, size }: { at: number; size: number }) {
  const h = (size * 92) / 124;
  return (
    <g transform={`translate(${cx(at) - size / 2} ${TOP - h + 2})`}>
      <FrogMascot size={size} mood="default" lively={false} />
    </g>
  );
}
function Tag({ at, text }: { at: number; text: number | '?' }) {
  return (
    <text x={cx(at)} y={TOP + CELL + 20} textAnchor="middle" fontSize={19} fontWeight={800} fill={INK} data-tag={text}>
      {text}
    </text>
  );
}

/** The small frog's jump, and the big frog (before: at the start; hint 3: copies of the small jump; found: landed). */
export function FrogStrips({ small, times, hint, solved, label, srTotals }: { small: number; times: number; hint: number; solved: boolean; label: string; srTotals: string }) {
  const copies = solved || hint >= 3;
  const end = small * times;
  return (
    <figure className="eg-frogs" data-speak={label} data-speak-kind="content" aria-label={label}>
      <div className="eg-frogs__row" data-frog="small">
        <p className="eg-frogs__name" aria-hidden="true">
          <Zh>{'小青蛙'}</Zh>
        </p>
        <Strip shade={small}>
          <path d={arc(0, small)} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
          <FrogAt at={small} size={34} />
        </Strip>
      </div>
      <div className="eg-frogs__row" data-frog="big">
        <p className="eg-frogs__name" aria-hidden="true">
          <Zh>{'大青蛙'}</Zh>
        </p>
        <Strip shade={solved ? end : 0}>
          {copies &&
            Array.from({ length: times }, (_, k) => (
              <g key={k} data-copy={k}>
                <path d={arc(k * small, (k + 1) * small)} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" strokeDasharray={solved ? undefined : '6 5'} />
                <Tag at={(k + 1) * small} text={solved || k < times - 1 ? (k + 1) * small : '?'} />
              </g>
            ))}
          <FrogAt at={solved ? end : 0} size={46} />
        </Strip>
      </div>
      {srTotals && <p className="sr-only">{srTotals}</p>}
    </figure>
  );
}

/* ------------------------------------------------------------ the array */

const D = 26; // ball diameter
const PITCH = 34;
const ROW_GAP = 8;
const TOTALS_W = 46;
const box = (rows: number, per: number) => ({ w: per * PITCH + 8 + TOTALS_W, h: rows * (PITCH + ROW_GAP) - ROW_GAP });

/**
 * Balls in `rows` rows of `per`, each row framed, with the running totals at
 * the right. `spin` plays the turn once (from the old direction).
 */
export function BallArray({
  rows,
  per,
  totals,
  label,
  srTotals,
  spin,
  turned,
}: {
  rows: number;
  per: number;
  totals: Array<number | '?'>;
  label: string;
  srTotals: string;
  spin: 'turn' | 'back' | null;
  turned: boolean;
}) {
  // one square frame for both directions, so the page never moves when the array turns
  const a = box(rows, per);
  const b = box(per, rows);
  const S = Math.max(a.w, a.h, b.w, b.h) + 8;
  const x0 = (S - a.w) / 2;
  const y0 = (S - a.h) / 2;
  return (
    <figure className="eg-array" data-speak={label} data-speak-kind="content" data-rows={rows} data-per={per} data-turned={turned ? 'true' : 'false'}>
      <svg className="eg-array__svg" viewBox={`0 0 ${S} ${S}`} style={{ maxWidth: `${Math.round(S * 1.25)}px` }} aria-hidden="true" focusable="false">
        <g key={`${rows}x${per}`} className="eg-array__turn" data-spin={spin ?? undefined} style={{ transformOrigin: `${S / 2}px ${S / 2}px` }}>
          {Array.from({ length: rows }, (_, r) => {
            const y = y0 + r * (PITCH + ROW_GAP);
            return (
              <g key={r} data-row={r}>
                <rect className="eg-array__row" x={x0} y={y} width={per * PITCH + 8} height={PITCH} rx={PITCH / 2} fill="none" stroke={NEUTRAL.grid} strokeWidth={2} />
                {Array.from({ length: per }, (_, c) => (
                  <circle key={c} data-ball="" cx={x0 + 4 + PITCH / 2 + c * PITCH} cy={y + PITCH / 2} r={D / 2 - 1} fill={MATH.one} stroke={MATH.oneRim} strokeWidth={2} />
                ))}
                {totals[r] !== undefined && (
                  <text x={x0 + per * PITCH + 8 + 10} y={y + PITCH / 2 + 7} fontSize={19} fontWeight={800} fill={INK} data-tag={totals[r]}>
                    {totals[r]}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <figcaption className="eg-pic__caption" aria-live="polite">
        <Zh>{label}</Zh>
      </figcaption>
      {srTotals && <p className="sr-only">{srTotals}</p>}
    </figure>
  );
}
