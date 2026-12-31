// The site's motion standard in script (DESIGN_SYSTEM.md 「動態」; the CSS side
// is the --t-* tokens in tokens.css). Every time is a multiple of --dur, which
// is 0 when motion is off, the device asks for reduced motion, or 讓畫面簡單一點
// is on — so anything timed from here stops with them, like the CSS does.

/** Multiples of --dur, the same names as the CSS tokens. */
export const MOTION = { press: 1, enter: 1.6, exit: 1, change: 2, move: 3, explain: 4 } as const;
export type MotionKind = keyof typeof MOTION;

/** --dur in milliseconds right now (0 when motion is off). */
export function durMs(): number {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--dur').trim();
  const n = parseFloat(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return raw.endsWith('ms') ? n : raw.endsWith('s') ? n * 1000 : n;
}

/** How long a kind of motion takes right now, in ms. */
export const motionMs = (kind: MotionKind) => durMs() * MOTION[kind];

/** Scrolling glides only when motion is allowed; otherwise it jumps (WCAG 2.3.3). */
export const scrollBehavior = (motion: boolean): ScrollBehavior => (motion ? 'smooth' : 'auto');

const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';

/**
 * The standard enter (fade + an 8px rise), played once on an element that is
 * already on screen (a new task in the same card), without remounting it.
 * Only opacity and transform. Does nothing when motion is off.
 */
export function playEnter(el: Element | null | undefined, kind: MotionKind = 'change'): void {
  const ms = motionMs(kind);
  if (!el || ms <= 0 || typeof (el as HTMLElement).animate !== 'function') return;
  (el as HTMLElement).animate(
    [
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: ms, easing: EASE_OUT },
  );
}
