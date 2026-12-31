import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Zh } from '../zhuyin/ZhuyinText';
import { Button } from '../accessibility/Button';
import { useSpeech } from '../speech/SpeechProvider';
import { useMotionAllowed } from '../../features/settings/SettingsContext';

/**
 * Animated explanations (動畫說明): a short, step-by-step demonstration of one
 * idea, e.g. "十個一換成一個十". The child controls it: frames advance only
 * when they press 下一格, or after pressing 播放 (which can be paused).
 * With animation off, every frame simply shows its final picture.
 *
 * Inside a frame, use the ex-* classes from motion.css (ex-move, ex-pop,
 * ex-fade, ex-draw) with --step to order the movements; all of them play
 * once when the frame appears and use --dur, so they switch off with motion.
 */
export interface ExplainerFrame {
  /** what the frog says for this frame (Traditional Chinese, via <Zh>) */
  caption: string;
  /** optional different text for speech */
  speech?: string;
  /** the picture; rendered fresh each time the frame is shown */
  render: () => ReactNode;
  /** how long 播放 stays on this frame, in ms (default 3200) */
  hold?: number;
}

export interface ExplainerDef {
  /** registry id used by LessonStep.explainer */
  id: string;
  title: string;
  frames: ExplainerFrame[];
}

export function ExplainerPlayer({ def, onClose }: { def: ExplainerDef; onClose?: () => void }) {
  const motion = useMotionAllowed();
  const { say, stop } = useSpeech();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [round, setRound] = useState(0); // bump to replay the same frame
  const last = def.frames.length - 1;
  const frame = def.frames[index];
  const first = useRef(true);

  // Every frame gets the room of the tallest picture and the longest caption,
  // so 上一格／下一格 never move under the child's finger. The frames are laid
  // out once, hidden and still, to measure them; again when the width changes
  // (turning the phone, a bigger text size) or the fonts arrive.
  const measureRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ picture: number; caption: number } | null>(null);
  const [measuring, setMeasuring] = useState(true);
  useLayoutEffect(() => {
    const box = measureRef.current;
    if (!measuring || !box) return;
    const tallest = (sel: string) => Math.max(0, ...[...box.querySelectorAll<HTMLElement>(sel)].map((el) => Math.ceil(el.getBoundingClientRect().height)));
    setRoom({ picture: tallest('.explainer__picture'), caption: tallest('.explainer__caption') });
    setMeasuring(false);
  }, [measuring]);
  useEffect(() => {
    const box = roomRef.current;
    if (!box) return;
    let width = box.clientWidth;
    let alive = true;
    const again = () => alive && setMeasuring(true);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => box.clientWidth !== width && ((width = box.clientWidth), again())) : null;
    ro?.observe(box);
    document.fonts?.ready.then(again, () => {});
    return () => {
      alive = false;
      ro?.disconnect();
    };
  }, []);

  // Read the caption of each new frame (obeys the speech mode: silent in 按喇叭才念).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    say(frame.speech ?? frame.caption, 'content');
  }, [index, round]); // eslint-disable-line react-hooks/exhaustive-deps

  // 播放: move on after the frame's hold time; stop at the last frame.
  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setIndex((i) => Math.min(last, i + 1)), frame.hold ?? 3200);
    return () => window.clearTimeout(t);
  }, [playing, index, last, frame.hold]);

  useEffect(() => () => stop(), [stop]);

  const go = (i: number) => {
    setIndex(Math.max(0, Math.min(last, i)));
  };
  const replay = () => {
    setPlaying(false);
    setIndex(0);
    setRound((r) => r + 1);
  };

  return (
    <section className={`explainer ${motion ? '' : 'no-motion'}`} aria-label={`動畫說明：${def.title}`}>
      <div className="explainer__head">
        <span className="explainer__title">
          <Zh>{def.title}</Zh>
        </span>
        <span className="explainer__count num" aria-label={`第${index + 1}格，共${def.frames.length}格`}>
          {index + 1}／{def.frames.length}
        </span>
        {onClose && <Button label="關閉動畫說明" icon="close" iconOnly variant="ghost" onClick={onClose} />}
      </div>

      <div className="explainer__room" ref={roomRef}>
        {/* Only what changes moves: the parts of the picture that differ carry
            their own ex-* motion, so the rest of the picture never blinks. */}
        <div className="explainer__stage" key={`${index}-${round}`}>
          <div className="explainer__picture" style={room ? { minHeight: room.picture } : undefined}>
            {frame.render()}
          </div>
          <p className="explainer__caption" aria-live="polite" style={room ? { minHeight: room.caption } : undefined}>
            <Zh speak={frame.speech ?? frame.caption}>{frame.caption}</Zh>
          </p>
        </div>
        {measuring && (
          <div className="explainer__measure" ref={measureRef} aria-hidden="true" inert>
            {def.frames.map((f, i) => (
              <div className="explainer__stage" key={i}>
                <div className="explainer__picture">{f.render()}</div>
                <p className="explainer__caption">
                  <Zh>{f.caption}</Zh>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <ol className="explainer__dots" aria-hidden="true">
        {def.frames.map((_, i) => (
          <li key={i} className={i < index ? 'is-past' : i === index ? 'is-current' : ''} />
        ))}
      </ol>

      <div className="explainer__controls">
        <Button label="上一格" icon="arrow-left" onClick={() => go(index - 1)} disabled={index === 0} />
        {index < last ? (
          <Button label={playing ? '暫停' : '播放'} icon={playing ? 'pause' : 'play'} variant="secondary" onClick={() => setPlaying((p) => !p)} />
        ) : (
          <Button label="再看一次" icon="replay" variant="secondary" onClick={replay} />
        )}
        <Button label="下一格" iconAfter="arrow-right" variant="primary" onClick={() => go(index + 1)} disabled={index === last} />
      </div>
    </section>
  );
}
