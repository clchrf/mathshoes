import { FROG, NEUTRAL } from '../../design/palette';

import { handsSplit } from '../../engine/math/hands';
import { useSpeechScope } from '../speech/SpeechProvider';

// Flat drawing of two hands seen from above (backs of the hands, thumbs toward
// the middle). A raised finger is long and filled like a ball (green, 2px
// mid-green edge); a folded finger is a short dashed stub — the difference is
// the SHAPE, not only the colour. Fingers go up left to right across both
// hands, the same order a ten-frame fills: 5 = one whole hand.

const RAISED = { fill: FROG.body, stroke: FROG.rim };
const FOLDED = { fill: NEUTRAL.surface, stroke: NEUTRAL.grid };
const PALM = { fill: FROG.soft, stroke: FROG.rim };

/** The four long fingers of a LEFT hand, left to right: pinky, ring, middle, index. */
const LONG = [
  { x: 23, h: 40 },
  { x: 42, h: 52 },
  { x: 61, h: 58 },
  { x: 80, h: 50 },
];
const W = 17;
const PALM_TOP = 72;
const STUB = 22;

/** One left hand; `up(k)` says whether finger k (0 pinky … 4 thumb) is raised. */
function LeftHand({ up, ring = false }: { up: (k: number) => boolean; ring?: boolean }) {
  return (
    <g>
      {LONG.map((f, k) => {
        const raised = up(k);
        const h = raised ? f.h : STUB;
        const c = raised ? RAISED : FOLDED;
        return (
          <rect
            key={k}
            className="hands__finger"
            x={f.x}
            y={PALM_TOP - h + 6}
            width={W}
            height={h + 8}
            rx={W / 2}
            fill={c.fill}
            stroke={c.stroke}
            strokeWidth={2}
            strokeDasharray={raised ? undefined : '4 3'}
            data-up={raised ? 'true' : 'false'}
            data-finger={k}
          />
        );
      })}
      {/* thumb: out to the right side of the palm */}
      {(() => {
        const raised = up(4);
        const c = raised ? RAISED : FOLDED;
        const len = raised ? 40 : STUB;
        return (
          <rect
            className="hands__finger"
            x={92}
            y={96 - W / 2}
            width={len + 8}
            height={W}
            rx={W / 2}
            transform={`rotate(-22 96 96)`}
            fill={c.fill}
            stroke={c.stroke}
            strokeWidth={2}
            strokeDasharray={raised ? undefined : '4 3'}
            data-up={raised ? 'true' : 'false'}
            data-finger={4}
          />
        );
      })()}
      <rect x={20} y={PALM_TOP} width={80} height={62} rx={24} fill={PALM.fill} stroke={PALM.stroke} strokeWidth={2} />
      {/* hint: one whole hand (= the top row of the ten-frame) */}
      {ring && <rect x={10} y={0} width={124} height={142} rx={26} fill="none" stroke={NEUTRAL.ink} strokeWidth={3} strokeDasharray="8 6" />}
    </g>
  );
}

export interface HandsProps {
  /** fingers raised, 0–10 */
  count: number;
  /** accessible name; defaults to the count (hidden in assessment) */
  label?: string;
  /** hint: a dashed ring around the left hand (one whole hand) */
  ringLeft?: boolean;
}

export function Hands({ count, label, ringLeft = false }: HandsProps) {
  const { assessment } = useSpeechScope();
  const { left, right } = handsSplit(count);
  const name = label ?? (assessment ? '兩隻手' : `兩隻手：舉起 ${count} 根手指`);
  return (
    <svg className="hands" viewBox="0 0 310 152" role="img" aria-label={name} data-speak={name} data-speak-kind="content">
      {/* left hand: fingers up left to right (pinky first) */}
      <g transform="translate(6 8)">
        <LeftHand up={(k) => k < left} ring={ringLeft} />
      </g>
      {/* right hand = mirrored left hand; thumb (k=4) is now leftmost, so it goes up first */}
      <g transform="translate(304 8) scale(-1 1)">
        <LeftHand up={(k) => right >= 5 - k} />
      </g>
    </svg>
  );
}
