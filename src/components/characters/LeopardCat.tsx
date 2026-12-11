// 石虎「點點」 Leopard cat. Head (viewBox -4 0 132 108): a wide, soft head
// 106 units across (x 9–115, y 26–105) with two big rounded ears. The ears are
// drawn from behind — dark with a pale spot — because that white spot behind
// the ear is what tells a leopard cat from a house cat. Two pale stripes run up
// the forehead from the inner eye corners. Eyes sit low (y 64, just under the
// middle of the face) and wide apart (40 units, ~38% of the head width), above
// a cream muzzle-and-chin with a small terracotta nose.
//
// Full body (viewBox 0 -28 240 188, ground y 146): a cat standing on four short
// legs, seen from the side with its head turned to us (head scale 1.05, so head
// and body are about the same size). The math lives on its flank: ten dark
// spots in two rows of five, exactly like a ten-frame — 點點's whole body says
// "一眼看出來" (see it at a glance). The tail ends in a dark tip. Wave and
// point lift the near front paw; sit is the classic side-view cat sit with the
// tail wrapped along the ground and the ten spots on the haunch.
// Flat fills, no outlines; colors from CAST.leopardCat only.
import { CAST } from '../../design/palette';
import { CharacterSvg, Eyes, GroundShadow, Limb, Mouth, SoundArcs } from './face';
import type { CharacterMood, CharacterPose, CharacterProps } from './types';

const C = CAST.leopardCat;

export const LEOPARD_CAT_HEAD_BOX = [-4, 0, 132, 108] as const;
export const LEOPARD_CAT_BODY_BOX = [0, -28, 240, 188] as const;

const EYE_L = { x: 42, y: 64 };
const EYE_R = { x: 82, y: 64 };

const HEAD = 'M62 26C94 26 114 42 115 66C116 90 94 105 62 105C30 105 8 90 9 66C10 42 30 26 62 26Z';
/** left ear, seen from behind; the right one is mirrored around x = 62 */
const EAR = 'M13 60C8 40 10 19 19 12C26 7 42 16 58 32Z';

function Ears() {
  return (
    <>
      {[false, true].map((mirror) => (
        <g key={String(mirror)} transform={mirror ? 'translate(124 0) scale(-1 1)' : undefined}>
          <path d={EAR} fill={C.earBack} />
          {/* 耳後白斑: the pale spot behind the ear */}
          <ellipse cx={25} cy={29} rx={6} ry={8} transform="rotate(-28 25 29)" fill={C.cream} />
        </g>
      ))}
    </>
  );
}

export function LeopardCatHead({ mood }: { mood: CharacterMood }) {
  const puff = mood === 'breathe' ? 2.5 : 0;
  return (
    <g>
      <Ears />
      <path d={HEAD} fill={C.coat} />
      {/* two pale forehead stripes, from the inner eye corners upward */}
      <g stroke={C.cream} strokeWidth={5} strokeLinecap="round">
        <line x1={54} y1={51} x2={56} y2={33} />
        <line x1={70} y1={51} x2={68} y2={33} />
      </g>
      {/* cream whisker pads and chin; they puff out when breathing */}
      <g fill={C.cream}>
        <ellipse cx={62} cy={95} rx={12} ry={8.5} />
        <circle cx={53.5 - puff} cy={85} r={11.5 + puff} />
        <circle cx={70.5 + puff} cy={85} r={11.5 + puff} />
      </g>
      <path d="M56.5 75Q62 73 67.5 75Q66 80.5 62 81.5Q58 80.5 56.5 75Z" fill={C.nose} />
      <Eyes mood={mood} l={EYE_L} r={EYE_R} />
      <Mouth mood={mood} x={62} y={85} />
      {mood === 'listening' && <SoundArcs x={113} y={34} />}
    </g>
  );
}

/** ten spots in two rows of five, like a ten-frame */
function TenSpots({ x, y, step = 14, r = 5 }: { x: number; y: number; step?: number; r?: number }) {
  const spots = [];
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 5; i++) spots.push(<circle key={`${row}-${i}`} cx={x + i * step} cy={y + row * step} r={r} />);
  return (
    <g fill={C.spot} data-part="ten-frame-spots">
      {spots}
    </g>
  );
}

type Leg = [number, number, number, number];
interface CatPose {
  lift: number;
  legs: Leg[];
  /** a raised paw is drawn in front of the head */
  paw?: Leg;
  tail: string;
  tailTip: string;
}

const STAND_TAIL = 'M50 98C26 96 15 74 21 54';
const STAND_TIP = 'M21 54C23 47 27 42 32 39';
const HIND: Leg[] = [
  [58, 118, 58, 138],
  [82, 118, 82, 138],
];

const POSES: Record<Exclude<CharacterPose, 'sit'>, CatPose> = {
  stand: {
    lift: 0,
    legs: [...HIND, [124, 118, 124, 138], [148, 118, 148, 138]],
    tail: STAND_TAIL,
    tailTip: STAND_TIP,
  },
  wave: {
    lift: 0,
    legs: [...HIND, [124, 118, 124, 138]],
    paw: [146, 118, 184, 104],
    tail: STAND_TAIL,
    tailTip: STAND_TIP,
  },
  point: {
    lift: 0,
    legs: [...HIND, [124, 118, 124, 138]],
    paw: [146, 120, 198, 116],
    tail: STAND_TAIL,
    tailTip: STAND_TIP,
  },
  jump: {
    lift: -16,
    legs: [
      [58, 120, 38, 136],
      [80, 120, 62, 138],
      [126, 120, 148, 134],
      [148, 118, 172, 128],
    ],
    tail: 'M50 98C28 92 20 70 28 50',
    tailTip: 'M28 50C31 44 35 40 40 38',
  },
};

/** head scale 1.05; the head is centred over the front legs */
const HEAD_STAND = 'translate(94.9 -12.5) scale(1.05)';

function StandingCat({ pose, mood }: { pose: Exclude<CharacterPose, 'sit'>; mood: CharacterMood }) {
  const p = POSES[pose];
  return (
    <g transform={`translate(0 ${p.lift})`}>
      <g fill="none" strokeLinecap="round" strokeWidth={14}>
        <path d={p.tail} stroke={C.coat} />
        <path d={p.tailTip} stroke={C.earBack} />
      </g>
      {p.legs.map(([x1, y1, x2, y2], i) => (
        <Limb key={i} x1={x1} y1={y1} x2={x2} y2={y2} w={17} color={C.coat} />
      ))}
      <rect x={44} y={76} width={118} height={58} rx={29} fill={C.coat} />
      <TenSpots x={57} y={92} step={13} />
      <g transform={HEAD_STAND}>
        <LeopardCatHead mood={mood} />
      </g>
      {p.paw && <Limb x1={p.paw[0]} y1={p.paw[1]} x2={p.paw[2]} y2={p.paw[3]} w={17} color={C.coat} />}
    </g>
  );
}

function SittingCat({ mood }: { mood: CharacterMood }) {
  return (
    <g>
      <ellipse cx={147} cy={100} rx={22} ry={30} fill={C.coat} />
      <Limb x1={136} y1={112} x2={136} y2={138} w={16} color={C.coat} />
      <Limb x1={158} y1={112} x2={158} y2={138} w={16} color={C.coat} />
      <ellipse cx={104} cy={120} rx={37} ry={26} fill={C.coat} />
      <TenSpots x={76} y={109} step={12} r={4.8} />
      {/* tail curled along the ground, its dark tip stopping short of the paws */}
      <g fill="none" strokeLinecap="round" strokeWidth={13}>
        <path d="M70 130C58 150 96 148 112 145" stroke={C.coat} />
        <path d="M112 145C117 144 121 143 125 141" stroke={C.earBack} />
      </g>
      <g transform="translate(84.9 -18.25) scale(1.05)">
        <LeopardCatHead mood={mood} />
      </g>
    </g>
  );
}

export function LeopardCat({ mood = 'default', pose, size = 96, title, className }: CharacterProps) {
  if (pose) {
    return (
      <CharacterSvg name="leopard-cat" box={LEOPARD_CAT_BODY_BOX} size={size} title={title} className={className} mood={mood} pose={pose}>
        <GroundShadow cx={pose === 'sit' ? 108 : 104} rx={pose === 'sit' ? 62 : 72} pose={pose} />
        {pose === 'sit' ? <SittingCat mood={mood} /> : <StandingCat pose={pose} mood={mood} />}
      </CharacterSvg>
    );
  }
  return (
    <CharacterSvg name="leopard-cat" box={LEOPARD_CAT_HEAD_BOX} size={size} title={title} className={className} mood={mood}>
      <LeopardCatHead mood={mood} />
    </CharacterSvg>
  );
}
