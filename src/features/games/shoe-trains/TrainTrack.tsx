// The track: the target shoe on top, the child's train below, both drawn in
// ONE svg with the same step so lengths compare exactly (heels aligned at the
// left). A dashed "end line" drops from the target's toe through the train.
// After 比比看 the difference is drawn in one visual language whether the
// train is short or long: a dashed box around the missing / sticking-out
// part with a bracket under it, plus a text label (HTML, through <Zh>) under
// the bracket. Equal: the end line turns solid with a check badge.
//
// Hint level 3 adds a ruler of step cells under both rows; level 4 (missing
// part) numbers the empty cells to count on. Train shoes carry no numerals
// (their dots show the size, and a "3" over a shoe was easy to read as a
// target); the total is never written before the compare.
//
// The result label is HTML under the drawing, centred under the bracket's
// stem and nudged only as far as needed to stay inside the track, so it never
// covers a shoe.
import { useLayoutEffect, useRef, useState } from 'react';
import { NumberTag, SHOE_H, STEP, ShoeArt, TAG_W, shoeLabel } from '../../../components/shoes/NumberShoe';
import { trainOffsets } from '../../../components/shoes/ShoeTrain';
import { NEUTRAL } from '../../../design/palette';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { resultText, shoeName, trainTotal, type TrainResult } from '../../../engine/math/shoeTrains';

const PAD_R = 18;
const Y_TARGET = 4;
const Y_TRAIN = 88;
const RULER_T = Y_TARGET + SHOE_H + 4;
const RULER_R = Y_TRAIN + SHOE_H + 4;
const BRACKET_Y = Y_TRAIN + SHOE_H + 24; // below the hint ruler
const HEIGHT = BRACKET_Y + 12;
/** largest drawn step in CSS px (so a 10-shoe never fills a wide desktop) */
export const MAX_STEP_PX = 58;

export interface TrainTrackProps {
  target: number;
  train: number[];
  /** the compare result to show (after 比比看 / 確定), or null */
  result: TrainResult | null;
  /** missing-part task: the empty slot after the train is a "?" (before confirm) */
  slot?: boolean;
  /** hint level 3+: step cells under both rows */
  ruler?: boolean;
  /** hint level 4 (missing part): number the empty cells, counting on */
  countOn?: boolean;
  /** steps the drawing reserves (keeps the scale steady while the train grows) */
  span: number;
  /** a new shoe may slide in (motion allowed) */
  animate?: boolean;
}

function Ruler({ y, steps, solidUpTo }: { y: number; steps: number; solidUpTo: number }) {
  return (
    <g data-part="ruler" aria-hidden="true">
      {Array.from({ length: steps }, (_, i) => {
        const solid = i < solidUpTo;
        return (
          <rect
            key={i}
            x={i * STEP + 3}
            y={y}
            width={STEP - 6}
            height={9}
            rx={4.5}
            fill={solid ? NEUTRAL.sunken : NEUTRAL.surface}
            stroke={NEUTRAL.grid}
            strokeWidth={1.6}
            strokeDasharray={solid ? undefined : '4 3'}
          />
        );
      })}
    </g>
  );
}

/** a dashed box around the difference, and a bracket under it */
function Difference({ from, to }: { from: number; to: number }) {
  const x1 = from * STEP;
  const x2 = to * STEP;
  return (
    <g data-part="difference" aria-hidden="true">
      <rect x={x1 + 3} y={Y_TRAIN - 3} width={x2 - x1 - 6} height={SHOE_H + 4} rx={12} fill="none" stroke={NEUTRAL.ink2} strokeWidth={2.4} strokeDasharray="7 5" />
      <path d={`M${x1 + 4} ${BRACKET_Y - 7} V${BRACKET_Y} H${x2 - 4} V${BRACKET_Y - 7}`} fill="none" stroke={NEUTRAL.ink2} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      {/* the stem points down at the label */}
      <path d={`M${(x1 + x2) / 2} ${BRACKET_Y} V${HEIGHT}`} stroke={NEUTRAL.ink2} strokeWidth={2.6} strokeLinecap="round" />
    </g>
  );
}

export function TrainTrack({ target, train, result, slot = false, ruler = false, countOn = false, span, animate = false }: TrainTrackProps) {
  const total = trainTotal(train);
  const steps = Math.max(span, target, total);
  const W = TAG_W + steps * STEP + PAD_R;
  const end = target * STEP;
  const xs = trainOffsets(train);
  const equal = result?.kind === 'equal';
  const mood = equal ? 'happy' : 'default';
  const diff = result && result.kind !== 'equal' ? (result.kind === 'short' ? [total, target] : [target, total]) : null;
  const slotShown = slot && !result && total < target;

  // the label sits under the bracket (or under the end line when equal)
  const labelAt = diff ? (diff[0] + diff[1]) / 2 : target;
  const anchor = (TAG_W + labelAt * STEP) / W; // 0..1 across the drawing
  const innerRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLParagraphElement>(null);
  const [labelX, setLabelX] = useState<number | null>(null);
  const kind = result?.kind;
  useLayoutEffect(() => {
    const place = () => {
      const box = innerRef.current;
      const label = labelRef.current;
      if (!box || !label) return;
      const w = box.clientWidth;
      const lw = label.offsetWidth;
      setLabelX(Math.max(0, Math.min(w - lw, anchor * w - lw / 2)));
    };
    place();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    if (innerRef.current) ro?.observe(innerRef.current);
    return () => ro?.disconnect();
  }, [anchor, kind]);
  const description = `${shoeName(target)}。接起來的鞋子：${train.length ? train.map(shoeName).join('、') : '還沒有鞋子'}。`;

  return (
    <div className="st-track" style={{ maxWidth: (W * MAX_STEP_PX) / STEP }}>
      <div className="st-track__inner" ref={innerRef}>
      <svg className="st-track__svg" viewBox={`${-TAG_W} 0 ${W} ${HEIGHT}`} role="img" aria-label={description} focusable="false">
        {/* the lane the train is built in, and the start line both heels share */}
        <rect data-part="lane" x={0} y={Y_TRAIN - 6} width={steps * STEP} height={SHOE_H + 12} rx={14} fill={NEUTRAL.surface} stroke={NEUTRAL.line} strokeWidth={2} />
        <line data-part="start-line" x1={0} x2={0} y1={0} y2={Y_TRAIN + SHOE_H + 6} stroke={NEUTRAL.grid} strokeWidth={3} strokeLinecap="round" />
        {/* the target shoe, with its size in the tag before the heel */}
        <g data-part="target" data-n={target} data-speak={shoeLabel(target)} data-speak-kind="content">
          <g transform={`translate(0 ${Y_TARGET})`}>
            <NumberTag n={target} />
            <ShoeArt n={target} mood={mood} />
          </g>
        </g>
        {ruler && <Ruler y={RULER_T} steps={target} solidUpTo={target} />}

        {/* the child's train */}
        <g data-part="train" data-total={result ? total : undefined} data-speak={train.length ? train.map(shoeName).join('接') : undefined} data-speak-kind="content">
          {train.map((n, i) => (
            <g key={`${i}-${n}`} transform={`translate(${xs[i]} ${Y_TRAIN})`}>
              <g className={animate && i === train.length - 1 ? 'st-shoe-in' : undefined}>
                <ShoeArt n={n} mood={mood} />
              </g>
            </g>
          ))}
        </g>
        {ruler && <Ruler y={RULER_R} steps={Math.max(target, total)} solidUpTo={total} />}

        {/* missing part: the empty slot with a question mark */}
        {slotShown && (
          <g data-part="slot" aria-hidden="true">
            <rect x={total * STEP + 3} y={Y_TRAIN + 1} width={(target - total) * STEP - 6} height={SHOE_H - 2} rx={12} fill={NEUTRAL.surface} stroke={NEUTRAL.ink2} strokeWidth={2.4} strokeDasharray="7 5" />
            {!countOn && (
              <text x={((total + target) / 2) * STEP} y={Y_TRAIN + SHOE_H / 2 + 9} textAnchor="middle" fontSize={26} fontWeight={800} fill={NEUTRAL.ink2} style={{ fontFamily: 'var(--font-num)' }}>
                ?
              </text>
            )}
          </g>
        )}
        {countOn &&
          Array.from({ length: Math.max(0, target - total) }, (_, i) => (
            <text key={i} data-part="count-on" x={(total + i + 0.5) * STEP} y={Y_TRAIN + SHOE_H / 2 + 7} textAnchor="middle" fontSize={19} fontWeight={800} fill={NEUTRAL.ink} style={{ fontFamily: 'var(--font-num)' }} aria-hidden="true">
              {total + i + 1}
            </text>
          ))}

        {diff && <Difference from={diff[0]} to={diff[1]} />}

        {/* the end line from the target's toe */}
        <line
          data-part="end-line"
          x1={end}
          x2={end}
          y1={0}
          y2={Y_TRAIN + SHOE_H + 6}
          stroke={equal ? NEUTRAL.ink : NEUTRAL.grid}
          strokeWidth={equal ? 3 : 2}
          strokeDasharray={equal ? undefined : '6 5'}
          strokeLinecap="round"
        />
        {equal && (
          <g data-part="equal-badge" transform={`translate(${end} ${(Y_TARGET + SHOE_H + Y_TRAIN - 6) / 2})`} aria-hidden="true">
            <circle r={13} fill={NEUTRAL.ink} />
            <path d="M-6 0.5 L-1.8 4.6 L6.2 -4.2" fill="none" stroke={NEUTRAL.surface} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </svg>
      {result && (
        <p ref={labelRef} className={`st-track__label st-track__label--${result.kind}`} style={labelX === null ? { left: `${anchor * 100}%`, transform: 'translateX(-50%)' } : { left: labelX }} aria-live="polite">
          <Zh>{resultText(result)}</Zh>
        </p>
      )}
      </div>
    </div>
  );
}
