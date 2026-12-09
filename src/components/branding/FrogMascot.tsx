// The mathshoes frog, drawn from the brand reference: one smooth bright-green
// head whose two eye bumps flow into the face, solid black round eyes and a
// simple smile. The three playful lines at the upper right are optional
// (`marks`, off by default); the listening mood always shows sound arcs.
// Five moods share the exact same silhouette. The frog never looks angry or sad.
//
// Optional full body (`pose`): the same head, a little bell-shaped body tucked
// right under it whose bottom splits into two round feet, short round arms
// with no fingers, and a cream belly spot. Flat fills, no outlines. Use the
// full body where the frog has room (welcome, finished, pause, about); keep
// the head alone in small places (logo, prompts, feedback, number line).
export type FrogMood = 'default' | 'thinking' | 'hint' | 'happy' | 'listening';
export type FrogPose = 'stand' | 'wave' | 'jump';

const INK = '#171A16';
const FROG = '#91D63B';
const BELLY = '#FFF1A8';
const GROUND = '#ECEEE9';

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
}

function Eyes({ mood }: { mood: FrogMood }) {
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
    <g fill={INK}>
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
    default:
      return <path d="M48 57 Q60 71 72 57" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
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

/** a short round arm: a capsule between shoulder and hand */
function Arm({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={FROG} strokeWidth={17} strokeLinecap="round" />;
}

function Face({ mood, marks }: { mood: FrogMood; marks: boolean }) {
  return (
    <>
      <path d={HEAD} fill={FROG} />
      <Eyes mood={mood} />
      <Mouth mood={mood} />
      <Marks mood={mood} show={marks} />
    </>
  );
}

export function FrogMascot({ mood = 'default', size = 96, title, className, marks = false, pose }: FrogMascotProps) {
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
    return (
      <svg className={['frog', 'frog--body', className].filter(Boolean).join(' ')} width={size} height={(size * 168) / 200} viewBox="0 -8 200 168" data-pose={pose} {...a11y}>
        <ellipse cx={100} cy={pose === 'jump' ? 158 : 150} rx={pose === 'jump' ? 34 : 44} ry={4.5} fill={GROUND} />
        {ARMS[pose].map(([x1, y1, x2, y2], i) => (
          <Arm key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
        ))}
        <g transform={`translate(0 ${lift})`}>
          <path d={BODY} fill={FROG} />
          <ellipse cx={100} cy={114} rx={15} ry={14} fill={BELLY} />
        </g>
        <g transform={`translate(31 ${lift - 4}) scale(1.15)`}>
          <Face mood={mood} marks={marks} />
        </g>
      </svg>
    );
  }
  return (
    <svg className={['frog', className].filter(Boolean).join(' ')} width={size} height={(size * 92) / 124} viewBox="0 0 124 92" {...a11y}>
      <Face mood={mood} marks={marks} />
    </svg>
  );
}
