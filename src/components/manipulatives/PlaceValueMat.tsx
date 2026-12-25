import type { CSSProperties } from 'react';
import { NEUTRAL } from '../../design/palette';
import { Zh } from '../zhuyin/ZhuyinText';
import { DEFAULT_UNIT, FIVE_GAP, fivePosition, framePad, pitchOf, r2, svgA11y } from './geometry';
import { HundredSquareShape } from './HundredSquare';
import { TenBarShape } from './TenBar';
import { Units } from './units';

// Place value: hundreds | tens | ones, tens always LEFT of ones.
// Construction (p = pitch, same cell as every other manipulative):
//   hundreds: HundredSquare(s), 10p × 10p
//   tens:     standing TenBars, 10p tall, 0.3p apart, extra five-gap after
//             the 5th bar (so 70 reads as 50 + 20 at a glance)
//   ones:     units in five layout (rows of five, like a ten-frame without
//             the frame), top-aligned with the bars: 37 = 3 bars + "5 over 2"
// All columns share one top line, so a mat is a picture of the numeral
// read left to right. No hanzi inside the SVG: BaseTenNumber is SVG only and
// exports its column geometry; PlaceValueMat adds the headings (<Zh>) and
// the optional digit row as HTML.

export type Place = 'hundreds' | 'tens' | 'ones';

export interface PlaceCounts {
  hundreds: number;
  tens: number;
  ones: number;
}

const BAR_GAP = 0.3;

/** 0–999 → canonical counts. */
export function splitValue(value: number): PlaceCounts {
  const v = Math.max(0, Math.floor(value));
  return { hundreds: Math.floor(v / 100), tens: Math.floor((v % 100) / 10), ones: v % 10 };
}

const tensX = (i: number, p: number) => i * (1 + BAR_GAP) * p + Math.floor(i / 5) * FIVE_GAP * p;
const tensWidth = (t: number, p: number) => (t <= 0 ? 0 : tensX(t - 1, p) + p);
const hundredsWidth = (h: number, p: number) => (h <= 0 ? 0 : h * 10 * p + (h - 1) * BAR_GAP * p);
const onesWidth = (o: number, p: number) => (o <= 0 ? 0 : Math.min(5, o) * p);
const onesHeight = (o: number, p: number) => (o <= 0 ? 0 : fivePosition(o - 1, { pitch: p, pad: 0, tensPerRow: 1 }).y + 0.5 * p);

export interface BaseTenLayoutOptions {
  unit?: number;
  /** show the hundreds column: true, false, or 'auto' (only when hundreds > 0) */
  showHundreds?: boolean | 'auto';
  /** size columns for their largest canonical content (9 tens, 9 ones) so
   *  mats for different numbers line up; false = hug the content */
  fixed?: boolean;
  /** minimum column width in px (room for a heading) */
  minColumn?: number;
}

export interface BaseTenColumn {
  place: Place;
  /** left edge and width of the column, in SVG px */
  x: number;
  width: number;
  /** left edge of the drawn content (content is centred in the column) */
  contentX: number;
}

export interface BaseTenLayout {
  columns: BaseTenColumn[];
  width: number;
  height: number;
  /** top of the content (bars, units) */
  top: number;
  pitch: number;
  /** horizontal space between columns (a separator sits in its middle) */
  gap: number;
}

export function baseTenLayout(counts: PlaceCounts, opts: BaseTenLayoutOptions = {}): BaseTenLayout {
  const { unit = DEFAULT_UNIT, showHundreds = 'auto', fixed = false, minColumn = 0 } = opts;
  const p = pitchOf(unit);
  const pad = framePad(p);
  const gap = 1.2 * p;
  const inner = 0.5 * p;
  const places: Place[] = [];
  if (showHundreds === true || (showHundreds === 'auto' && counts.hundreds > 0)) places.push('hundreds');
  places.push('tens', 'ones');
  const content = (pl: Place) =>
    pl === 'hundreds' ? hundredsWidth(counts.hundreds, p) : pl === 'tens' ? tensWidth(counts.tens, p) : onesWidth(counts.ones, p);
  const maxContent = (pl: Place) =>
    pl === 'hundreds'
      ? Math.max(hundredsWidth(1, p), content(pl))
      : pl === 'tens'
        ? Math.max(tensWidth(9, p), content(pl))
        : Math.max(onesWidth(9, p), content(pl));
  let x = pad;
  const columns: BaseTenColumn[] = places.map((pl) => {
    const c = content(pl);
    const width = Math.max(minColumn, (fixed ? maxContent(pl) : Math.max(c, p)) + inner * 2);
    const col = { place: pl, x, width, contentX: x + (width - c) / 2 };
    x += width + gap;
    return col;
  });
  const tall = counts.hundreds > 0 || counts.tens > 0 || fixed;
  const height = Math.max(tall ? 10 * p : 0, onesHeight(counts.ones, p), p) + pad * 2;
  return { columns, width: x - gap + pad, height, top: pad, pitch: p, gap };
}

/** The content of one column as an SVG group (no headings). */
function PlaceContent({ place, counts, col, top, p, unit }: { place: Place; counts: PlaceCounts; col: BaseTenColumn; top: number; p: number; unit: number }) {
  if (place === 'hundreds') {
    return (
      <g data-place="hundreds">
        {Array.from({ length: counts.hundreds }, (_, i) => (
          <HundredSquareShape key={i} p={p} ox={col.contentX + i * (10 + BAR_GAP) * p} oy={top} />
        ))}
      </g>
    );
  }
  if (place === 'tens') {
    return (
      <g data-place="tens">
        {Array.from({ length: counts.tens }, (_, i) => (
          <TenBarShape key={i} p={p} ox={col.contentX + tensX(i, p)} oy={top} orientation="vertical" />
        ))}
      </g>
    );
  }
  const points = Array.from({ length: counts.ones }, (_, i) => fivePosition(i, { pitch: p, pad: 0, tensPerRow: 1 })).map((q) => ({
    x: col.contentX + q.x,
    y: top + q.y,
  }));
  return (
    <g data-place="ones">
      <Units points={points} counts={{ a: counts.ones }} d={unit} tone="place" />
    </g>
  );
}

export interface BaseTenNumberProps extends BaseTenLayoutOptions {
  /** 0–999; or give hundreds/tens/ones directly (e.g. 2 tens 13 ones while regrouping) */
  value?: number;
  hundreds?: number;
  tens?: number;
  ones?: number;
  /** draw thin separators between the columns */
  separators?: boolean;
  title?: string;
  speak?: string;
  className?: string;
}

export function countsOf({ value, hundreds, tens, ones }: Pick<BaseTenNumberProps, 'value' | 'hundreds' | 'tens' | 'ones'>): PlaceCounts {
  const base = value !== undefined ? splitValue(value) : { hundreds: 0, tens: 0, ones: 0 };
  return { hundreds: hundreds ?? base.hundreds, tens: tens ?? base.tens, ones: ones ?? base.ones };
}

/** A number as base-ten pieces in one SVG (hundreds | tens | ones). */
export function BaseTenNumber({ separators, title, speak, className, value, hundreds, tens, ones, ...opts }: BaseTenNumberProps) {
  const unit = opts.unit ?? DEFAULT_UNIT;
  const counts = countsOf({ value, hundreds, tens, ones });
  const L = baseTenLayout(counts, opts);
  const w = r2(L.width);
  const h = r2(L.height);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} {...svgA11y(title, speak)}>
      {separators &&
        L.columns.slice(1).map((c) => {
          const x = r2(c.x - L.gap / 2);
          return <line key={c.place} x1={x} y1={0} x2={x} y2={h} stroke={NEUTRAL.grid} strokeWidth={2} />;
        })}
      {L.columns.map((c) => (
        <PlaceContent key={c.place} place={c.place} counts={counts} col={c} top={L.top} p={L.pitch} unit={unit} />
      ))}
    </svg>
  );
}

const PLACE_NAMES: Record<Place, string> = { hundreds: '百位', tens: '十位', ones: '個位' };

export interface PlaceValueMatProps extends Omit<BaseTenNumberProps, 'separators'> {
  /** show the column headings (百位／十位／個位) */
  headings?: boolean;
  /** show the digit under each column. Off by default: in "how many?"
   *  tasks the digits would give the answer away. */
  digits?: boolean;
}

/** Place-value mat: headings and digits as HTML (<Zh>), pieces as SVG. */
export function PlaceValueMat({ headings = true, digits = false, fixed = true, minColumn = 76, title, speak, className, value, hundreds, tens, ones, unit = DEFAULT_UNIT, showHundreds }: PlaceValueMatProps) {
  const counts = countsOf({ value, hundreds, tens, ones });
  const L = baseTenLayout(counts, { unit, showHundreds, fixed, minColumn });
  const digitOf = (pl: Place) => {
    if (pl === 'hundreds') return counts.hundreds > 0 ? String(counts.hundreds) : '';
    if (pl === 'tens') return counts.tens > 0 || counts.hundreds > 0 ? String(counts.tens) : '';
    return String(counts.ones);
  };
  // the HTML grid uses exactly the SVG's column widths and gaps
  const grid: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: L.columns.map((c) => `${r2(c.width)}px`).join(' '),
    columnGap: r2(L.gap),
    paddingInline: r2(L.columns[0].x),
    justifyItems: 'center',
  };
  return (
    <figure
      className={['pv-mat', className].filter(Boolean).join(' ')}
      data-speak={speak}
      data-speak-kind={speak ? 'content' : undefined}
      style={{
        margin: 0,
        display: 'inline-grid',
        background: NEUTRAL.surface,
        border: `2px solid ${NEUTRAL.line}`,
        borderRadius: 20,
        paddingBlock: 12,
        rowGap: 8,
      }}
      {...(title ? { role: 'img', 'aria-label': title } : {})}
    >
      {headings && (
        <div style={{ ...grid, fontWeight: 700, color: NEUTRAL.ink2 }} aria-hidden={title ? true : undefined}>
          {L.columns.map((c) => (
            <Zh key={c.place}>{PLACE_NAMES[c.place]}</Zh>
          ))}
        </div>
      )}
      <BaseTenNumber hundreds={counts.hundreds} tens={counts.tens} ones={counts.ones} unit={unit} showHundreds={showHundreds} fixed={fixed} minColumn={minColumn} separators />
      {digits && (
        <div style={{ ...grid, fontFamily: 'var(--font-num)', fontWeight: 800, fontSize: '2rem', lineHeight: 1.1, color: NEUTRAL.ink }} aria-hidden={title ? true : undefined}>
          {L.columns.map((c) => (
            <span key={c.place} data-digit={c.place}>
              {digitOf(c.place)}
            </span>
          ))}
        </div>
      )}
    </figure>
  );
}
