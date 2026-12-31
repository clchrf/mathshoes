// Animated picture at the top of an index tile: shows what the item is about
// before reading. Rules (DESIGN_SYSTEM.md 動態):
// - plays when the tile scrolls into view, rests on its last frame for a few
//   seconds, then plays again — at most MAX_PLAYS times on its own, and only
//   while the tile is on screen and the tab is in front (the owner allowed
//   looping here; nothing flashes, and every play is slow and soft);
// - a mouse over the tile or keyboard focus on it plays it once more;
// - with motion off (settings, or prefers-reduced-motion) every element shows
//   its final state and nothing ever replays (durations use --dur);
// - purely decorative: aria-hidden, the tile link already says what it is.
import { useCallback, useEffect, useRef, useState, type ComponentType, type FocusEvent, type PointerEvent } from 'react';
import { useMotionAllowed } from '../../settings/SettingsContext';
import './cardPreview.css';

export interface PreviewDef {
  Art: ComponentType;
  /** optional backdrop colour; by default every tile shares the same soft tone */
  bg?: string;
  /** length of the whole animation in --dur units (180ms each) */
  units: number;
}

const DUR_MS = 180;
/** pause on the finished picture before it plays again */
const REST_MS = 3000;
/** automatic plays per tile, the first one included (hover / focus replays are extra) */
const MAX_PLAYS = 4;
const canWatch = typeof IntersectionObserver !== 'undefined';

/** Hook for a tile: returns props for the tile element and the preview node. */
export function useCardPreview(def: PreviewDef | undefined) {
  const motion = useMotionAllowed();
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0); // 0 = waiting to be seen; each play remounts the art
  const busyUntil = useRef(0);
  const onScreen = useRef(false);
  const autoPlays = useRef(0);

  const start = useCallback(
    (auto: boolean) => {
      if (!def) return;
      const now = Date.now();
      if (now < busyUntil.current) return; // never restart in the middle of a play
      busyUntil.current = now + def.units * DUR_MS;
      if (auto) autoPlays.current += 1;
      setRun((r) => r + 1);
    },
    [def],
  );

  // Watch the tile: first play when it is seen, and remember whether it is still on screen.
  useEffect(() => {
    const el = ref.current;
    if (!def || !el || !canWatch || !motion) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          onScreen.current = e.isIntersecting;
          if (e.isIntersecting && autoPlays.current === 0) start(true);
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [def, motion, start]);

  // Loop: after a play and a rest, play again if the tile is still being looked at.
  useEffect(() => {
    if (!def || run === 0 || !motion || autoPlays.current >= MAX_PLAYS) return;
    let timer = window.setTimeout(function tick() {
      // a dialog on top (the rest reminder) counts as not looked at
      if (onScreen.current && !document.hidden && !document.querySelector('dialog[open]')) start(true);
      else timer = window.setTimeout(tick, 1000); // not looked at: wait, don't use up a play
    }, def.units * DUR_MS + REST_MS);
    return () => window.clearTimeout(timer);
  }, [def, motion, run, start]);

  const waiting = run === 0 && motion && canWatch;

  const replay = useCallback(() => {
    if (motion && run > 0) start(false);
  }, [motion, run, start]);

  const tileProps = def
    ? {
        onPointerEnter: (e: PointerEvent) => {
          if (e.pointerType === 'mouse') replay();
        },
        onFocus: (e: FocusEvent<HTMLElement>) => {
          if (e.currentTarget.matches(':focus-visible')) replay();
        },
      }
    : {};

  const preview = def ? (
    <div ref={ref} className={`card-preview ${waiting ? 'is-waiting' : ''} ${motion ? '' : 'no-motion'}`} style={def.bg ? { background: def.bg } : undefined} aria-hidden="true">
      <def.Art key={run} />
    </div>
  ) : null;

  return { tileProps, preview };
}
