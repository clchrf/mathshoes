// The pictures of 乘法花圃: a flower bed (b rows of a flowers, each row on its
// own strip of soil) and a column (or two) of the 乘法表.
// Construction:
//   bed     one strip of soil per row (a row is one 份), the flowers on it
//           drawn one by one with an ink outline so they can be counted; a
//           wider gap after the fifth flower (5 and 5, like a ten-frame).
//           Hint 3 (and after the answer) adds the strategy: the running
//           totals at the end of each row (2, 5, 10; the last one a question
//           mark until the answer is found), or dashed boxes round the known
//           part (每排前面 5 朵; two halves of 4), or dashed empty flowers
//           that fill each row up to 10 (9 = 10 − 1, 8 = 10 − 2).
//   table   a real <table>: one column per factor (6 的乘法), the facts
//           a × 1 … a × 10 going down; the asked cell is 「?」 (its speech is
//           the question, never the product). Hint 3 marks the pattern: + a
//           between the cells, the ones digits ringed (5), the tens
//           underlined and the ones ringed (9), or the two mirror cells framed.
// No hanzi inside an SVG; digits only. Flowers are white with a cream centre
// and an ink outline on brown soil (real colours); boxes are dashed ink,
// missing flowers dashed outlines: nothing is told by colour alone.
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { FROG, NEUTRAL } from '../../../design/palette';
import { TONE } from '../../../components/scenes/sceneTones';
import { cellSpeech, type Strategy } from '../../../engine/math/timesTables';

const INK = NEUTRAL.ink;

/* ------------------------------------------------------------ the bed */

const P = 26; // one flower's place
const R = 10.5; // flower radius
const GAP5 = 8; // the gap after the fifth flower
const RH = 30; // row height (the soil strip)
const RG = 7; // between rows
const PAD = 6;
const TOTALS_W = 46;

/** The x of column c's centre. */
const colX = (c: number) => PAD + 4 + c * P + (c >= 5 ? GAP5 : 0) + P / 2;
/** The x range of columns [from, to). */
const colsBox = (from: number, to: number) => ({ x: colX(from) - P / 2 - 2, w: colX(to - 1) - colX(from) + P + 4 });

/** A flower seen from above: five petals with one ink outline round them, a cream centre. */
function FlowerHead({ x, y, ghost }: { x: number; y: number; ghost?: boolean }) {
  const petals = Array.from({ length: 5 }, (_, i) => {
    const t = ((i * 72 - 90) * Math.PI) / 180;
    return { px: x + R * 0.52 * Math.cos(t), py: y + R * 0.52 * Math.sin(t) };
  });
  if (ghost)
    return (
      <circle data-ghost="" cx={x} cy={y} r={R - 1.5} fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="3 3" />
    );
  return (
    <g data-flower="">
      {petals.map((q, i) => (
        <circle key={`o${i}`} cx={q.px} cy={q.py} r={R * 0.5 + 1.6} fill={INK} />
      ))}
      {petals.map((q, i) => (
        <circle key={`p${i}`} cx={q.px} cy={q.py} r={R * 0.5} fill={NEUTRAL.surface} />
      ))}
      <circle cx={x} cy={y} r={R * 0.32} fill={FROG.belly} stroke={INK} strokeWidth={1.4} />
    </g>
  );
}

/** The dashed boxes of a strategy, as column ranges [from, to). */
function boxesOf(strategy: Strategy, a: number): Array<[number, number]> {
  switch (strategy) {
    case 'more1':
      return [[0, a - 1]];
    case 'more2':
      return [
        [0, 5],
        [5, 7],
      ];
    case 'less1':
    case 'less2':
      return [[0, 10]];
    case 'double':
      return [
        [0, 2],
        [2, 4],
      ];
    default:
      return [];
  }
}

/**
 * b rows of a flowers. `marks`: show the strategy (hint 3, and after the
 * answer). For 2, 5, 10, `totals` are the running totals at the row ends.
 */
export function FlowerBed({ a, b, strategy, marks, totals, label, srText }: { a: number; b: number; strategy: Strategy; marks: boolean; totals: Array<number | '?'>; label: string; srText: string }) {
  const skip = strategy === 'skip';
  const less = strategy === 'less1' || strategy === 'less2';
  // a row is drawn up to 10 places when the strategy fills it up to 10, so the picture never jumps at hint 3
  const places = less ? 10 : a;
  const rowW = colX(places - 1) + P / 2 + 4 - PAD;
  const W = PAD + rowW + (skip ? TOTALS_W : 0) + PAD;
  const H = PAD * 2 + b * (RH + RG) - RG;
  const rowY = (r: number) => PAD + r * (RH + RG);
  const boxes = marks ? boxesOf(strategy, a) : [];
  return (
    <figure className="tt-bed" data-speak={label} data-speak-kind="content" data-rows={b} data-per={a} data-marks={marks ? 'true' : 'false'}>
      <svg className="tt-bed__svg" viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: `${Math.round(W * 1.3)}px` }} aria-hidden="true" focusable="false">
        {Array.from({ length: b }, (_, r) => {
          const y = rowY(r);
          return (
            <g key={r} data-row={r}>
              <rect x={PAD} y={y} width={rowW} height={RH} rx={RH / 2} fill={TONE.woodDeep} stroke={NEUTRAL.grid} strokeWidth={1.6} />
              {/* the places past a stay empty soil until hint 3 shows the missing flowers */}
              {Array.from({ length: places }, (_, c) => (c < a || marks ? <FlowerHead key={c} x={colX(c)} y={y + RH / 2} ghost={c >= a} /> : null))}
              {skip && totals[r] !== undefined && (
                <text x={PAD + rowW + 8} y={y + RH / 2 + 7} fontSize={19} fontWeight={800} fill={INK} data-tag={totals[r]}>
                  {totals[r]}
                </text>
              )}
            </g>
          );
        })}
        {boxes.map(([from, to], k) => {
          const { x, w } = colsBox(from, to);
          return <rect key={k} data-box={`${from}-${to}`} x={x} y={PAD - 3} width={w} height={H - 2 * PAD + 6} rx={8} fill="none" stroke={INK} strokeWidth={2.6} strokeDasharray="7 5" />;
        })}
      </svg>
      <figcaption className="tt-bed__caption">
        <Zh>{label}</Zh>
      </figcaption>
      {srText && <p className="sr-only">{srText}</p>}
    </figure>
  );
}

/* ------------------------------------------------------------ the table */

export type TableMark = 'step' | 'five' | 'nine' | 'mirror';

const ROWS = Array.from({ length: 10 }, (_, i) => i + 1);

/** A product's digits, ringed or underlined by the hint-3 pattern. */
function Product({ v, mark }: { v: number; mark: TableMark | null }) {
  if (mark === 'five' || mark === 'nine') {
    const tens = Math.floor(v / 10);
    const ones = v % 10;
    return (
      <span className="tt-prod">
        {tens > 0 && <span className={mark === 'nine' ? 'tt-tens' : undefined}>{tens}</span>}
        <span className="tt-ring">{ones}</span>
      </span>
    );
  }
  return <span className="tt-prod">{v}</span>;
}

/**
 * Columns of the 乘法表 (a × 1 … a × 10 going down), one per factor, small →
 * large. The asked cell (a × b) is 「?」 until the answer is found.
 * `marks`: the pattern of hint 3. `pair`: the mirror cell b × a.
 */
export function TimesTable({ columns, a, b, mark, solved, label, srText }: { columns: number[]; a: number; b: number; mark: TableMark | null; solved: boolean; label: string; srText: string }) {
  return (
    <figure className="tt-table" data-speak={label} data-speak-kind="content" data-columns={columns.length} data-mark={mark ?? undefined}>
      <table className="tt-table__grid">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col" className="tt-table__head">
                <Zh>{`${c} 的乘法`}</Zh>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((k) => (
            <tr key={k} data-k={k}>
              {columns.map((c) => {
                const asked = c === a && k === b;
                const pair = mark === 'mirror' && ((c === a && k === b) || (c === b && k === a));
                const step = mark === 'step' && c === a && k > 1;
                const cls = ['tt-cell', asked ? (solved ? 'is-found' : 'is-asked') : '', pair ? 'is-pair' : ''].filter(Boolean).join(' ');
                return (
                  <td key={c} className={cls} data-cell={`${c}x${k}`} data-speak={cellSpeech(c, k, asked && !solved)} data-speak-kind="content">
                    {step && (
                      <span className="tt-step" aria-hidden="true" data-step="">
                        + {a}
                      </span>
                    )}
                    <span className="tt-eq num">
                      <span className="tt-f">{c}</span>
                      <span className="tt-op">×</span>
                      <span className="tt-k">{k}</span>
                      <span className="tt-op">=</span>
                      {asked && !solved ? <span className="tt-prod tt-q">?</span> : <Product v={c * k} mark={c === a ? mark : null} />}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {srText && <p className="sr-only">{srText}</p>}
    </figure>
  );
}
