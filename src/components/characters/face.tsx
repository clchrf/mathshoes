// Shared drawing parts for the mathshoes cast (see docs/design/ART_DIRECTION.md).
// Every companion uses the frog's face language so the whole cast reads as one
// world: solid ink oval eyes (6.5 x 7.5 units), 5-unit round-cap mouth lines,
// the same three sound arcs for `listening`, and a flat ground-shadow ellipse.
// Coordinates are in each character's own head units (a head is ~100 wide).
import type { ReactNode } from 'react';
import { NEUTRAL } from '../../design/palette';
import type { CharacterMood, CharacterPose } from './types';

export const INK = NEUTRAL.ink;
export const EYE_RX = 6.5;
export const EYE_RY = 7.5;
/** feature line width (eyes closed, mouths), as on the frog */
export const LINE = 5;

export interface Pt {
  x: number;
  y: number;
}

/** pupils look up-right when thinking, down toward the math when hinting */
export function gaze(mood: CharacterMood): { dx: number; dy: number } {
  if (mood === 'thinking') return { dx: 2.5, dy: -3 };
  if (mood === 'hint') return { dx: 0, dy: 2.5 };
  return { dx: 0, dy: 0 };
}

interface EyesProps {
  mood: CharacterMood;
  l: Pt;
  r: Pt;
  /** eye size factor (the pangolin's eyes are a little smaller) */
  k?: number;
}

export function Eyes({ mood, l, r, k = 1 }: EyesProps) {
  const rx = EYE_RX * k;
  const ry = EYE_RY * k;
  const sw = LINE * Math.max(k, 0.75);
  if (mood === 'happy') {
    // closed, smiling eyes: two soft upside-down U arcs
    const w = 7 * k;
    return (
      <g fill="none" stroke={INK} strokeWidth={sw} strokeLinecap="round">
        {[l, r].map((e, i) => (
          <path key={i} d={`M${e.x - w} ${e.y + 2} Q${e.x} ${e.y - 7 * k} ${e.x + w} ${e.y + 2}`} />
        ))}
      </g>
    );
  }
  if (mood === 'breathe') {
    // eyes gently closed: two soft, slightly lowered lines (as on the frog)
    const w = 7 * k;
    return (
      <g fill="none" stroke={INK} strokeWidth={sw} strokeLinecap="round">
        {[l, r].map((e, i) => (
          <path key={i} d={`M${e.x - w} ${e.y + 1} Q${e.x} ${e.y + 5 * k} ${e.x + w} ${e.y + 1}`} />
        ))}
      </g>
    );
  }
  // stuck ("hmm…"): the right eye a little smaller and higher, never a frown
  const sizes: [number, number, number][] =
    mood === 'stuck'
      ? [
          [1, 1, 0],
          [4.8 / EYE_RX, 5.6 / EYE_RY, -1.5],
        ]
      : [
          [1, 1, 0],
          [1, 1, 0],
        ];
  const { dx, dy } = gaze(mood);
  return (
    <g>
      {[l, r].map((e, i) => {
        const [sx, sy, oy] = sizes[i];
        const cx = e.x + dx;
        const cy = e.y + dy + oy * k;
        return (
          <ellipse key={i} cx={cx} cy={cy} rx={rx * sx} ry={ry * sy} fill={INK} />
        );
      })}
    </g>
  );
}

/** Mouth anchored at the smile corners' midpoint (x, y), like the frog's (60, 57). */
export function Mouth({ mood, x, y, k = 1 }: { mood: CharacterMood; x: number; y: number; k?: number }) {
  const line = { fill: 'none', stroke: INK, strokeWidth: LINE, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (mood) {
    case 'happy':
      return <path d={`M${x - 14 * k} ${y} Q${x} ${y + 19 * k} ${x + 14 * k} ${y} Z`} fill={INK} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
    case 'thinking':
      return <path d={`M${x - 7 * k} ${y + 6 * k} Q${x} ${y + 9 * k} ${x + 7 * k} ${y + 4.5 * k}`} {...line} />;
    case 'hint':
      return <ellipse cx={x} cy={y + 5 * k} rx={6 * k} ry={5.5 * k} fill={INK} />;
    case 'stuck':
      // a wavy "hmm…"
      return <path d={`M${x - 13 * k} ${y + 5 * k} q${6.5 * k} ${-5 * k} ${13 * k} 0 t${13 * k} 0`} {...line} />;
    case 'breathe':
      // a small round mouth, breathing out slowly
      return <ellipse cx={x} cy={y + 5 * k} rx={4.2 * k} ry={4.6 * k} fill={INK} />;
    default:
      return <path d={`M${x - 12 * k} ${y} Q${x} ${y + 14 * k} ${x + 12 * k} ${y}`} {...line} />;
  }
}

/** Three soft sound arcs (the frog's listening marks); (x, y) is their top-left. */
export function SoundArcs({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  const p = (d: number[]) => {
    const [a, b, c, e, f, g] = d.map((v, i) => (i % 2 === 0 ? x + v * k : y + v * k));
    return `M${a} ${b} Q${c} ${e} ${f} ${g}`;
  };
  return (
    <g fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" data-part="sound">
      <path d={p([0, 11, 4, 16, 1, 22])} />
      <path d={p([5, 5, 11, 15, 6, 27])} />
      <path d={p([10, 0, 18, 15, 11, 32])} />
    </g>
  );
}

/** Flat ground shadow: never blurred; smaller while jumping. */
export function GroundShadow({ cx, rx, pose, cy = 150 }: { cx: number; rx: number; pose?: CharacterPose; cy?: number }) {
  const jump = pose === 'jump';
  return <ellipse data-part="ground" cx={cx} cy={jump ? cy + 2 : cy} rx={jump ? rx * 0.72 : rx} ry={4.5} fill={NEUTRAL.shadow} />;
}

/** A round limb (arm, leg, wing stub): a capsule between two points. */
export function Limb({ x1, y1, x2, y2, w, color }: { x1: number; y1: number; x2: number; y2: number; w: number; color: string }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w} strokeLinecap="round" />;
}

interface FrameProps {
  /** css modifier, e.g. "leopard-cat" */
  name: string;
  /** viewBox [x, y, width, height] */
  box: readonly [number, number, number, number];
  size: number;
  title?: string;
  className?: string;
  mood: CharacterMood;
  pose?: CharacterPose;
  children: ReactNode;
  extra?: Record<string, string | undefined>;
}

/** The shared <svg> wrapper: decorative unless titled, mood/pose as data attributes. */
export function CharacterSvg({ name, box, size, title, className, mood, pose, children, extra }: FrameProps) {
  const [x, y, w, h] = box;
  return (
    <svg
      className={['character', `character--${name}`, pose ? 'character--body' : undefined, className].filter(Boolean).join(' ')}
      width={size}
      height={Math.round(((size * h) / w) * 100) / 100}
      viewBox={`${x} ${y} ${w} ${h}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-character={name}
      data-mood={mood}
      data-pose={pose}
      {...extra}
    >
      {children}
    </svg>
  );
}
