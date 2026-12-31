import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { FrogMascot } from '../branding/FrogMascot';
import { numberToChinese } from '../../engine/math/numbers';
import { useMotionAllowed } from '../../features/settings/SettingsContext';
import { useSpeechScope } from '../speech/SpeechProvider';

export interface Jump {
  from: number;
  to: number;
}

export interface NumberLineProps {
  min?: number;
  max?: number;
  /** frog position (null = no frog) */
  frogAt?: number | null;
  /** a target lily pad to reach */
  target?: number | null;
  jumps?: Jump[];
  /** show every label (true) or only every 5th (false) */
  allLabels?: boolean;
  /** make each tick a button (choose a position) */
  onPick?: (n: number) => void;
  /** in exploration tasks hide labels except these */
  hideLabelsExcept?: number[];
  label?: string;
  /**
   * Write each jump's size (＋5, －1) above its arc. Off by default because a
   * question may ask "how many steps?"; never shown in assessment scope.
   */
  showJumpSizes?: boolean;
}

// Arc geometry, shared by the SVG arcs and the HTML jump-size labels.
// The arc SVG sits 36px from the top of the track and is 54px tall; the
// line is at its bottom edge. Heights are in px; positions in % of width.
const ARC_TOP_PX = 36;
const ARC_H_PX = 54;
/** arc peak height in px for a jump spanning `pct` percent of a `w`px-wide
 *  line: a gentle hump, never taller than about 0.6× its own width. */
const arcPeak = (pct: number, w: number) => {
  const span = (Math.abs(pct) / 100) * w;
  return Math.max(6, Math.min(48, 14 + Math.abs(pct) * 1.1, span * 0.6));
};
/** a jump-size label needs about this much arc width to stay readable */
const LABEL_MIN_SPAN_PX = 34;

/** Live pixel width of an element (SVG arcs are drawn in real pixels so
 *  their stroke and draw-in animation are not stretched). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/**
 * Horizontal number line: smaller numbers on the LEFT, larger on the RIGHT.
 * Equal spacing between consecutive integers (linear representation,
 * cf. Ramani & Siegler). Jumps are drawn as arcs above the line; when the
 * frog moves it hops along the newest arc (unless motion is off).
 */
export function NumberLine({ min = 0, max = 10, frogAt = null, target = null, jumps = [], allLabels = true, onPick, hideLabelsExcept, label, showJumpSizes = false }: NumberLineProps) {
  const motion = useMotionAllowed();
  const { assessment } = useSpeechScope();
  const n = max - min;
  const W = 100; // percent space
  const x = (v: number) => ((v - min) / n) * W;
  const showLabel = (v: number) => {
    if (hideLabelsExcept) return hideLabelsExcept.includes(v);
    return allLabels || v % 5 === 0 || v === min || v === max;
  };
  const description = label ?? `數線，從${min}到${max}${frogAt !== null ? `，小青蛙在${frogAt}` : ''}`;

  // Count real moves so each one restarts the hop animation (not on first render).
  const prevFrog = useRef(frogAt);
  const [hops, setHops] = useState(0);
  useEffect(() => {
    if (prevFrog.current !== frogAt && prevFrog.current !== null && frogAt !== null) setHops((h) => h + 1);
    prevFrog.current = frogAt;
  }, [frogAt]);

  const [trackRef, trackW] = useWidth<HTMLDivElement>();
  const px = (v: number) => (x(v) / 100) * trackW;
  const atTarget = frogAt !== null && frogAt === target;
  const sizes = showJumpSizes && !assessment;
  return (
    <div className={`number-line ${motion ? '' : 'no-motion'}`} role="group" aria-label={description}>
      <div className="number-line__track" ref={trackRef}>
        <svg className="number-line__arcs" width={trackW || undefined} height={ARC_H_PX} viewBox={`0 0 ${trackW || 1} ${ARC_H_PX}`} aria-hidden="true">
          {trackW > 0 && jumps.map((j, i) => {
            const a = px(j.from);
            const b = px(j.to);
            const mid = (a + b) / 2;
            const h = arcPeak(x(j.to) - x(j.from), trackW);
            const back = j.to < j.from;
            const isNew = motion && hops > 0 && i === jumps.length - 1;
            return (
              <path
                // a new key for the newest arc replays its draw-in animation
                key={isNew ? `new-${hops}` : i}
                className={`number-line__arc ${back ? 'is-back' : ''} ${isNew ? 'is-new' : ''}`}
                // quadratic curve: control point at twice the peak height
                d={`M${a} ${ARC_H_PX} Q${mid} ${ARC_H_PX - h * 2} ${b} ${ARC_H_PX}`}
                pathLength={1}
                fill="none"
              />
            );
          })}
        </svg>
        {sizes &&
          trackW > 0 &&
          jumps.map((j, i) => {
            const a = x(j.from);
            const b = x(j.to);
            // too narrow on this screen: the arc alone shows the jump
            if ((Math.abs(b - a) / 100) * trackW < LABEL_MIN_SPAN_PX) return null;
            const peak = ARC_TOP_PX + ARC_H_PX - arcPeak(b - a, trackW);
            const d = j.to - j.from;
            return (
              <span
                key={`s-${i}-${jumps.length}`}
                className={`number-line__jump-size num ${d < 0 ? 'is-back' : ''}`}
                style={{ left: `${(a + b) / 2}%`, top: peak }}
                aria-hidden="true"
              >
                {d < 0 ? `－${-d}` : `＋${d}`}
              </span>
            );
          })}
        <div className="number-line__frog-row" aria-hidden="true">
          {frogAt !== null && (
            // --at is the frog's place in % of the line; the CSS turns it into a translateX, so it travels by transform only
            <span className="number-line__frog-track" style={{ '--at': x(frogAt) } as CSSProperties}>
              <span className={`number-line__frog ${atTarget ? 'is-home' : ''}`}>
                {/* the inner key restarts the hop for every move */}
                <span key={hops} className={`number-line__hop ${motion && hops > 0 ? 'is-hopping' : ''}`}>
                  <FrogMascot size={44} mood={atTarget ? 'happy' : 'default'} />
                </span>
              </span>
            </span>
          )}
        </div>
        <div className="number-line__axis" />
        {Array.from({ length: n + 1 }, (_, k) => {
          const v = min + k;
          const isTarget = target === v;
          const tickClass = `number-line__tick ${isTarget ? 'is-target' : ''} ${frogAt === v ? 'is-frog' : ''}`;
          const text = showLabel(v) ? String(v) : '';
          const speech = `${numberToChinese(v)}`;
          const style = { left: `${x(v)}%` };
          if (onPick) {
            return (
              <button key={v} type="button" className={tickClass} style={style} onClick={() => onPick(v)} aria-label={String(v)} data-speak={speech} data-speak-kind="content">
                <span className="number-line__mark" aria-hidden="true" />
                <span className="number-line__label num">{text}</span>
              </button>
            );
          }
          return (
            <span key={v} className={tickClass} style={style} data-speak={showLabel(v) ? speech : undefined} data-speak-kind="content">
              <span className="number-line__mark" aria-hidden="true" />
              <span className="number-line__label num" aria-hidden={!text}>
                {text}
              </span>
              {isTarget && <span className="number-line__target-flag" aria-hidden="true" />}
            </span>
          );
        })}
      </div>
    </div>
  );
}
