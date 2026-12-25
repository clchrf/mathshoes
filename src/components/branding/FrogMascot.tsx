// The mathshoes frog, drawn from the brand reference: one smooth bright-green
// head whose two eye bumps flow into the face, solid black round eyes and a
// simple smile. The three playful lines at the upper right are optional
// (`marks`, off by default); the listening mood always shows sound arcs.
// Seven moods share the exact same silhouette. The frog never looks angry or sad:
// `stuck` is puzzled (one eye a little smaller, a wavy "hmm" mouth) and
// `breathe` is calm (closed eyes, soft cheeks, a small round mouth) — the frog
// models "getting stuck is normal; breathe, then try another way".
//
// Optional full body (`pose`): the same head, a little bell-shaped body tucked
// right under it whose bottom splits into two round feet, short round arms
// with no fingers, and a cream belly spot. Flat fills, no outlines. Use the
// full body where the frog has room (welcome, finished, pause, about); keep
// the head alone in small places (logo, prompts, feedback, number line).
//
// `shoes` (full body only, used only by the theater episode about putting on
// shoes; everywhere else the frog is barefoot): a pair of brand sneakers —
// the number-shoe material (white upper, ink outline, pale sole, side stripe,
// a criss-cross lace and a green bow) with ONE yellow unit dot each: the frog
// walks "one step at a time".
// The shoes point outward like a cartoon stance; head, body and arms are
// unchanged.
//
// Idle motion (frog-motion.css + frogIdle.ts, approved by the site owner as an
// exception to CLAUDE.md §6): the frog keeps gently moving while it is on
// screen — it breathes with a slight sway, blinks and now and then smiles; the
// full body also waves and hops a little about every 9 seconds (`lively`).
// Small and slow, never flashing. Only the largest frog on screen idles, and
// it all stops when animation is off, reduced motion is asked for, or the
// "simpler screen" preference is on. Pass `lively={false}` where a hop would
// carry math meaning (a frog jumping along a number line).
import { useEffect, useRef } from 'react';
import { FROG as FROG_PALETTE, MATH, NEUTRAL, SHOE } from '../../design/palette';
import { useMotionAllowed } from '../../features/settings/SettingsContext';
import { registerFrog } from './frogIdle';
import './frog-motion.css';
import type { CharacterMood } from '../characters/types';

export type FrogMood = 'default' | 'thinking' | 'hint' | 'happy' | 'listening' | 'stuck' | 'breathe';
export type FrogPose = 'stand' | 'wave' | 'jump';
export const FROG_MOODS: FrogMood[] = ['default', 'thinking', 'hint', 'happy', 'listening', 'stuck', 'breathe'];

// every frog mood is a shared character mood (and vice versa)
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const MOODS_MATCH: Same<FrogMood, CharacterMood> = true;
void MOODS_MATCH;

const INK = NEUTRAL.ink;
const FROG = FROG_PALETTE.body;
const BELLY = FROG_PALETTE.belly;
const GROUND = NEUTRAL.shadow;
// the shoes' side stripe: the palette's hairline grey (same as the number shoes)
const NEUTRAL_LINE = NEUTRAL.line;
// breathe cheeks: the frog's soft green wash, slightly lighter than the skin
const CHEEK = '#C3E78F';

/** Head silhouette (viewBox 0 0 124 92). */
const HEAD =
  'M60 22C54 22 50 10 36 10C22 10 14 20 14 32C8 40 8 50 9 58C11 76 30 86 60 86C90 86 109 76 111 58C112 50 112 40 106 32C106 20 98 10 84 10C70 10 66 22 60 22Z';

const EYE_L = { x: 39, y: 36 };
const EYE_R = { x: 81, y: 36 };

export interface FrogMascotProps {
  mood?: FrogMood;
  size?: number;
  /** Accessible name. Omit when the frog is decorative next to text. */
  title?: string;
  className?: string;
  /** show the three playful lines at the upper right */
  marks?: boolean;
  /** draw the whole frog (body, arms, feet) instead of the head only */
  pose?: FrogPose;
  /** full body only: wear a pair of brand sneakers over the round feet */
  shoes?: boolean;
  /** full body only: also wave and hop now and then (default true); breathing, blinking and smiling always play */
  lively?: boolean;
  /** never idle (the header logo: it is on every page and should not pull the eye) */
  still?: boolean;
}

function Eyes({ mood }: { mood: FrogMood }) {
  if (mood === 'breathe') {
    // calm closed eyes: two soft, slightly lowered lines
    return (
      <g fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round">
        <path d={`M${EYE_L.x - 7} ${EYE_L.y + 1} Q${EYE_L.x} ${EYE_L.y + 5} ${EYE_L.x + 7} ${EYE_L.y + 1}`} />
        <path d={`M${EYE_R.x - 7} ${EYE_R.y + 1} Q${EYE_R.x} ${EYE_R.y + 5} ${EYE_R.x + 7} ${EYE_R.y + 1}`} />
      </g>
    );
  }
  if (mood === 'stuck') {
    // puzzled, not upset: the right eye a little smaller and higher
    return (
      <g className="frog__eyes" fill={INK}>
        <ellipse cx={EYE_L.x} cy={EYE_L.y} rx={6.5} ry={7.5} />
        <ellipse cx={EYE_R.x} cy={EYE_R.y - 1.5} rx={4.8} ry={5.6} />
      </g>
    );
  }
  if (mood === 'happy') {
    return (
      <g fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round">
        <path d={`M${EYE_L.x - 7} ${EYE_L.y + 2} Q${EYE_L.x} ${EYE_L.y - 7} ${EYE_L.x + 7} ${EYE_L.y + 2}`} />
        <path d={`M${EYE_R.x - 7} ${EYE_R.y + 2} Q${EYE_R.x} ${EYE_R.y - 7} ${EYE_R.x + 7} ${EYE_R.y + 2}`} />
      </g>
    );
  }
  // thinking: look up and to the right; hint: look down toward the content
  const dx = mood === 'thinking' ? 2.5 : 0;
  const dy = mood === 'thinking' ? -3 : mood === 'hint' ? 2 : 0;
  return (
    <g className="frog__eyes" fill={INK}>
      <ellipse cx={EYE_L.x + dx} cy={EYE_L.y + dy} rx={6.5} ry={7.5} />
      <ellipse cx={EYE_R.x + dx} cy={EYE_R.y + dy} rx={6.5} ry={7.5} />
    </g>
  );
}

function Mouth({ mood }: { mood: FrogMood }) {
  switch (mood) {
    case 'happy':
      return <path d="M46 57 Q60 76 74 57 Z" fill={INK} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
    case 'thinking':
      return <path d="M53 63 Q60 66 67 62" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
    case 'hint':
      return <ellipse cx={60} cy={62} rx={6} ry={5.5} fill={INK} />;
    case 'stuck':
      // a wavy "hmm…"
      return <path d="M47 62 q6.5 -5 13 0 t13 0" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />;
    case 'breathe':
      // a small round mouth, breathing out slowly
      return <ellipse cx={60} cy={62} rx={4.2} ry={4.6} fill={INK} />;
    default:
      // the calm smile, plus the open happy smile it now and then turns into (idle motion)
      return (
        <>
          <path className="frog__mouth" d="M48 57 Q60 71 72 57" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <path className="frog__smile" d="M46 57 Q60 76 74 57 Z" fill={INK} stroke={INK} strokeWidth={3} strokeLinejoin="round" opacity={0} />
        </>
      );
  }
}

function Marks({ mood, show }: { mood: FrogMood; show: boolean }) {
  if (mood === 'listening') {
    // the three lines become soft sound arcs
    return (
      <g fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round">
        <path d="M110 14 Q114 19 111 25" />
        <path d="M115 8 Q121 18 116 30" />
        <path d="M120 3 Q128 18 121 35" />
      </g>
    );
  }
  if (!show) return null;
  return (
    <g stroke={INK} strokeWidth={4} strokeLinecap="round">
      <path d="M107 11 L112 3" />
      <path d="M113 19 L121 14" />
      <path d="M115 29 L123 28" />
    </g>
  );
}

/** Full-body geometry (viewBox 0 -8 200 168); the head is scaled 1.15. */
const BODY =
  'M74 76C70 96 61 112 61 128C61 140 67 146 77 146C85 146 89 143 90 138Q100 122 110 138C111 143 115 146 123 146C133 146 139 140 139 128C139 112 130 96 126 76Z';
const ARMS: Record<FrogPose, [number, number, number, number][]> = {
  stand: [
    [76, 100, 53, 110],
    [124, 100, 147, 110],
  ],
  wave: [
    [76, 101, 48, 91],
    [124, 100, 147, 110],
  ],
  jump: [
    [78, 94, 44, 82],
    [122, 94, 156, 82],
  ],
};

/**
 * One brand sneaker in local units: heel at x = 0, toe pointing RIGHT, ground
 * at y = 0. Same parts as the number shoes (heel tab, collar dip, tongue with
 * a green bow, round toe box, pill sole), lowered to fit a frog foot, with a
 * single unit dot. 46 units long, 25 tall.
 */
const FROG_SHOE_UPPER =
  'M3.5 -6 C2 -10 2 -16 3 -19 C3.6 -21.6 5 -22.5 7.5 -22.5 C10 -22.5 10.5 -18.5 13 -18.5 C15 -18.5 14.8 -24 17.6 -24 C19.4 -24 20 -23 20.8 -21.6 C23 -17 24 -14.5 30 -14.5 C38 -14.5 43.5 -13.5 43.5 -8 L43.5 -6 Z';
/** a lace drawn as a cord: ink casing under a green core */
function FrogCord({ d }: { d: string }) {
  return (
    <>
      <path d={d} fill="none" stroke={SHOE.outline} strokeWidth={4.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={SHOE.lace} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}
function FrogShoe({ x, flip }: { x: number; flip?: boolean }) {
  const ink = SHOE.outline;
  return (
    <g data-part="frog-shoe" transform={`translate(${x} 0) scale(${flip ? -1 : 1} 1)`}>
      <rect x={2.4} y={-26} width={5.6} height={8} rx={2.4} fill={SHOE.upper} stroke={ink} strokeWidth={2.2} />
      <path d={FROG_SHOE_UPPER} fill={SHOE.upper} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
      <rect x={6} y={-13.4} width={33} height={5} rx={2.5} fill={NEUTRAL_LINE} />
      <circle cx={22.5} cy={-10.9} r={2.4} fill={MATH.one} stroke={MATH.oneRim} strokeWidth={1.3} />
      <rect x={1.5} y={-8.5} width={44} height={8} rx={4} fill={SHOE.sole} stroke={ink} strokeWidth={3} />
      <FrogCord d="M21.4 -22 L26.2 -16.6 M21.9 -16.4 L25.7 -22.2" />
      <g transform="translate(17.6 -25)">
        <FrogCord d="M0 0 C-2.4 -4.6 -8 -5 -7.6 -1.4 C-7.3 1.4 -2.6 1.2 0 0" />
        <FrogCord d="M0 0 C2.4 -4.6 8 -5 7.6 -1.4 C7.3 1.4 2.6 1.2 0 0" />
        <circle r={2} fill={SHOE.lace} stroke={ink} strokeWidth={1.4} />
      </g>
    </g>
  );
}

/** a short round arm: a capsule between shoulder and hand */
function Arm({ x1, y1, x2, y2, wave }: { x1: number; y1: number; x2: number; y2: number; wave?: boolean }) {
  return (
    <line
      className={wave ? 'frog__wave' : undefined}
      // the wave turns the arm around its shoulder
      style={wave ? { transformOrigin: `${x1}px ${y1}px` } : undefined}
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={FROG}
      strokeWidth={17}
      strokeLinecap="round"
    />
  );
}

function Face({ mood, marks }: { mood: FrogMood; marks: boolean }) {
  return (
    <>
      <path d={HEAD} fill={FROG} />
      {mood === 'breathe' && (
        // round, full cheeks: flat pale circles (no blush gradient)
        <g fill={CHEEK}>
          <ellipse cx={27} cy={55} rx={8} ry={6.5} />
          <ellipse cx={93} cy={55} rx={8} ry={6.5} />
        </g>
      )}
      <Eyes mood={mood} />
      <Mouth mood={mood} />
      <Marks mood={mood} show={marks} />
    </>
  );
}

export function FrogMascot({ mood = 'default', size = 96, title, className, marks = false, pose, shoes = false, lively = true, still = false }: FrogMascotProps) {
  const ref = useRef<SVGSVGElement>(null);
  const motion = useMotionAllowed();
  // join the idle rhythm only while motion is allowed (the CSS is gated the same way)
  // a body frog and a head are different <svg> roots: register again when it changes
  const body = !!pose;
  useEffect(() => (motion && !still && ref.current ? registerFrog(ref.current) : undefined), [motion, still, body]);
  const a11y = {
    role: title ? 'img' : undefined,
    'aria-label': title,
    'aria-hidden': title ? undefined : true,
    focusable: 'false' as const,
    'data-mood': mood,
  };
  if (pose) {
    // jumping: everything lifts 8 units, leaving a smaller shadow below
    const lift = pose === 'jump' ? -8 : 0;
    // sneakers have soles: the frog stands 2 units lower on its shadow
    const ground = shoes ? 2 : 0;
    return (
      <svg
        ref={ref}
        className={['frog', 'frog--body', 'frog--alive', className].filter(Boolean).join(' ')}
        width={size}
        height={(size * 168) / 200}
        viewBox="0 -8 200 168"
        data-pose={pose}
        data-shoes={shoes ? 'true' : undefined}
        data-lively={lively && pose !== 'jump' ? 'true' : undefined}
        {...a11y}
      >
        <ellipse className="frog__shadow" cx={100} cy={(pose === 'jump' ? 158 : 150) + ground} rx={pose === 'jump' ? 34 : shoes ? 52 : 44} ry={4.5} fill={GROUND} />
        {/* the hop wrapper carries no transform attribute, so the CSS hop never replaces the drawing's own */}
        <g className="frog__hop">
          {ARMS[pose].map(([x1, y1, x2, y2], i) => (
            <Arm key={i} x1={x1} y1={y1} x2={x2} y2={y2} wave={i === 0} />
          ))}
          <g transform={`translate(0 ${lift})`}>
            <path d={BODY} fill={FROG} />
            <ellipse cx={100} cy={114} rx={15} ry={14} fill={BELLY} />
            {shoes && (
              <g transform={`translate(0 ${150 + ground - 1.5})`}>
                <FrogShoe x={96} flip />
                <FrogShoe x={104} />
              </g>
            )}
          </g>
          <g transform={`translate(31 ${lift - 4}) scale(1.15)`}>
            <Face mood={mood} marks={marks} />
          </g>
        </g>
      </svg>
    );
  }
  return (
    <svg ref={ref} className={['frog', 'frog--alive', className].filter(Boolean).join(' ')} width={size} height={(size * 92) / 124} viewBox="0 0 124 92" {...a11y}>
      <Face mood={mood} marks={marks} />
    </svg>
  );
}
