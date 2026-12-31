// The picture of 千的倉庫: a place-value table 千位｜百位｜十位｜個位 (ones on the
// right, CLAUDE.md §5) with the site's place-value pieces — the violet
// thousand-cube (ThousandCube), coral hundred-squares, blue ten-bars and
// yellow ones (UnitShape tone="place") — laid out as HTML so it reflows down
// to 320px. Pieces sit in fives; a full ten in a column can be framed (it
// can be packed). Under the pieces, a row of digits: what the child chose or
// built (captioned), or the answer once found.
//
// Nothing moves the layout when an answer is confirmed: every column keeps
// room for the most pieces it can hold during the task (an invisible layer
// under the real pieces), and the digit row is always there (empty until
// used). New pieces (put there by a button) arrive once (.m-arrive).
//
// The whole picture is one image for assistive technology: its name lists
// the pieces by kind and never a total (boardLabel in the engine).
import type { CSSProperties, ReactNode } from 'react';
import { HundredSquareShape, PlayBill, TenBarShape, ThousandCubeShape, UnitShape, cubeBox } from '../../../components/manipulatives';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useArrivalFrom } from '../../../components/motion/useArrivals';
import { PLACES, PLACE_HEAD, digitsOf, type Pieces, type Place } from '../../../engine/math/thousands';

/** Drawing pitch of the pieces' SVGs (CSS sizes them; strokes scale with them). */
const P = 4;

function Cube() {
  const { pad, size } = cubeBox(P);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false">
      <ThousandCubeShape p={P} ox={pad} oy={pad} />
    </svg>
  );
}
function Flat() {
  const s = 10 * P + 4;
  return (
    <svg viewBox={`0 0 ${s} ${s}`} aria-hidden="true" focusable="false">
      <HundredSquareShape p={P} ox={2} oy={2} />
    </svg>
  );
}
function Bar() {
  const p = 6;
  return (
    <svg viewBox={`0 0 ${p + 4} ${10 * p + 4}`} aria-hidden="true" focusable="false">
      <TenBarShape p={p} ox={2} oy={2} orientation="vertical" />
    </svg>
  );
}
function One() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <UnitShape cx={12} cy={12} d={22} tone="place" />
    </svg>
  );
}
const PIECE: Record<Place, () => ReactNode> = { th: Cube, h: Flat, t: Bar, o: One };
/** One piece of a place, drawn alone (the step's sign, buttons). */
export const PieceIcon = ({ place }: { place: Place }) => <span className={`tw-piece tw-piece--${place}`}>{PIECE[place]()}</span>;

const chunk = (n: number, size: number) => Array.from({ length: Math.ceil(n / size) }, (_, i) => Math.min(size, n - i * size));

/** A column's pieces: blocks of ten (two fives each); `framed` outlines full tens. */
function Pile({ place, count, from = count, ghost = 0, framed = false, animate }: { place: Place; count: number; from?: number; ghost?: number; framed?: boolean; animate?: boolean }) {
  const Piece = PIECE[place];
  const total = count + ghost;
  return (
    <>
      {chunk(total, 10).map((tenSize, b) => (
        <span key={b} className={`tw-ten tw-ten--${place}${framed && tenSize === 10 && b * 10 + 10 <= count ? ' tw-ten--full' : ''}`} data-ten={b + 1}>
          {chunk(tenSize, 5).map((fiveSize, f) => (
            <span key={f} className="tw-five">
              {Array.from({ length: fiveSize }, (_, i) => {
                const k = b * 10 + f * 5 + i;
                const isGhost = k >= count;
                const arriving = animate && !isGhost && k >= from;
                return (
                  <span
                    key={k}
                    className={`tw-piece tw-piece--${place}${isGhost ? ' tw-piece--ghost' : ''}${arriving ? ' m-arrive' : ''}`}
                    data-piece={isGhost ? undefined : place}
                    data-ghost={isGhost ? place : undefined}
                    style={arriving ? ({ '--i': k - from } as CSSProperties) : undefined}
                  >
                    <Piece />
                  </span>
                );
              })}
            </span>
          ))}
        </span>
      ))}
    </>
  );
}

export interface DigitRow {
  /** shown over the row (你選的、你裝的、左邊……); '' for none */
  caption: string;
  value: number;
  kind: 'chosen' | 'answer' | 'left' | 'right';
}

export interface PlaceTableProps {
  /** pieces in the table; null = no pieces row (digits only) */
  pieces: Pieces | null;
  /** room kept for the most pieces each column can hold in this task */
  reserve?: Pieces;
  /** hint pictures: dashed pieces after the real ones */
  ghost?: Partial<Pieces>;
  /** frame full tens in these columns (they can be packed) */
  framed?: Place[];
  /** frame the columns with no pieces (read hint 3: write 0 there) */
  markEmpty?: boolean;
  /** the name split over the columns (build hint 3) */
  split?: Partial<Record<Place, string>> | null;
  /** digit rows under the pieces (empty rows keep their room) */
  digits?: DigitRow[];
  /** how many digit rows to keep room for */
  digitRoom?: number;
  animate?: boolean;
  className?: string;
}

/** The place-value table (aria-hidden: the board around it carries the name). */
export function PlaceTable({ pieces, reserve, ghost = {}, framed = [], markEmpty = false, split = null, digits = [], digitRoom = 1, animate = false, className }: PlaceTableProps) {
  // what a button put there arrives once (per column); kept fixed while the table stays mounted
  const from: Pieces = {
    th: useArrivalFrom(pieces?.th ?? 0),
    h: useArrivalFrom(pieces?.h ?? 0),
    t: useArrivalFrom(pieces?.t ?? 0),
    o: useArrivalFrom(pieces?.o ?? 0),
  };
  const rows = Array.from({ length: Math.max(digitRoom, digits.length) }, (_, i) => digits[i] ?? null);
  // explicit grid rows: heading, the split names (build hint 3), the pieces, then caption + digits per row
  const splitRow = 2;
  const bodyRow = split ? 3 : 2;
  const firstDigit = bodyRow + (pieces ? 1 : 0);
  const at = (row: number, c: number): CSSProperties => ({ gridRow: row, gridColumn: c + 1 });
  return (
    <div className={['tw-table', className].filter(Boolean).join(' ')} aria-hidden="true">
      {PLACES.map((k, c) => (
        <span key={`h${k}`} className={`tw-cell tw-head tw-c${c + 1}`} style={at(1, c)}>
          <Zh>{PLACE_HEAD[k]}</Zh>
        </span>
      ))}
      {split &&
        PLACES.map((k, c) => (
          <span key={`s${k}`} className={`tw-cell tw-split tw-c${c + 1}`} style={at(splitRow, c)} data-split={k}>
            {split[k] ? <Zh>{split[k]!}</Zh> : null}
          </span>
        ))}
      {pieces &&
        PLACES.map((k, c) => (
          <span key={`b${k}`} className={`tw-cell tw-body tw-c${c + 1} tw-body--${k}${markEmpty && pieces[k] === 0 ? ' tw-body--empty' : ''}`} style={at(bodyRow, c)} data-place={k} data-count={pieces[k]}>
            {reserve && reserve[k] > 0 && (
              <span className="tw-layer tw-layer--reserve">
                <Pile place={k} count={reserve[k]} />
              </span>
            )}
            <span className="tw-layer">
              <Pile place={k} count={pieces[k]} from={from[k]} ghost={ghost[k] ?? 0} framed={framed.includes(k)} animate={animate} />
            </span>
          </span>
        ))}
      {rows.map((row, r) => (
        <DigitLine key={`d${r}`} row={row} line={firstDigit + 2 * r} />
      ))}
    </div>
  );
}

function DigitLine({ row, line }: { row: DigitRow | null; line: number }) {
  const d = row ? digitsOf(row.value) : null;
  const shown = (k: Place) => (row && d && (row.value >= { th: 1000, h: 100, t: 10, o: 1 }[k] || k === 'o') ? String(d[k]) : '');
  return (
    <>
      <span className="tw-caption" style={{ gridRow: line }} data-row={row?.kind}>
        <span className="tw-caption__text">{row?.caption ? <Zh>{row.caption}</Zh> : '\u00a0'}</span>
        {/* the height of a caption from the start (zhuyin makes it taller than
            an empty row), so 你選的 after 確定 moves nothing below it */}
        <span className="tw-caption__room" aria-hidden="true">
          <Zh>{'你選的'}</Zh>
        </span>
      </span>
      {PLACES.map((k, c) => (
        <span key={k} className={`tw-cell tw-digit num tw-c${c + 1}`} style={{ gridRow: line + 1, gridColumn: c + 1 }} data-row={row?.kind} data-digit={k}>
          {shown(k)}
        </span>
      ))}
    </>
  );
}

/** Ten play bills of 1000 元, five and five. */
export function BillRows({ count = 10, animate = false }: { count?: number; animate?: boolean }) {
  return (
    <div className="tw-bills" aria-hidden="true">
      {chunk(count, 5).map((n, r) => (
        <span key={r} className="tw-bills__row">
          {Array.from({ length: n }, (_, i) => (
            <span key={i} className={`tw-bill${animate ? ' m-arrive' : ''}`} style={animate ? ({ '--i': r * 5 + i } as CSSProperties) : undefined} data-money={1000}>
              <PlayBill value={1000} height={30} />
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

/** Number chips left (small) → right (big), with a dashed ? where the answer goes. */
export function CountStrip({ numbers, ask }: { numbers: number[]; ask: 'before' | 'after' }) {
  const chips = ask === 'after' ? [...numbers.map(String), '?'] : ['?', ...numbers.map(String)];
  return (
    <ol className="tw-strip" aria-hidden="true" data-part="strip">
      {chips.map((c, i) => (
        <li key={i} className={`num${c === '?' ? ' tw-strip__ask' : ''}`}>
          {c}
        </li>
      ))}
    </ol>
  );
}
