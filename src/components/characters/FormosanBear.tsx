// 台灣黑熊「包包」 Formosan black bear. Head (viewBox -4 0 132 112): a broad
// round head 100 units across (x 12–112, y 20–108) with two round ears on top.
// Ink eyes would vanish on a black coat, so the tan muzzle grows up into one
// rounded face (x 24–100, y 44–104) under a black crown, like a soft hood; the
// eyes sit low (y 62) and wide (40 units apart) inside it, over a big dark
// nose. (A two-lobed face and light eye rings were tried: they read as goggles.)
//
// Full body (viewBox 0 -64 220 224, ground y 146): the biggest of the cast,
// about 1.4 times the frog. Head scale 1.3 on a pear-shaped body of the same
// width (head ≈ body). The cream V on the chest is the species' mark and is
// never covered. 包包 carries a soft cloth tote in its left paw whose
// front holds ten unit dots in two rows of five: "十個一包" (ten make one bag).
// Flat fills, no outlines; colors from CAST.bear (+ the green counting balls on the ten bag).
import { CAST, FROG } from '../../design/palette';
import { CharacterSvg, Eyes, GroundShadow, Limb, Mouth, SoundArcs } from './face';
import type { CharacterMood, CharacterPose, CharacterProps } from './types';

const B = CAST.bear;

export const BEAR_HEAD_BOX = [-4, 0, 132, 112] as const;
export const BEAR_BODY_BOX = [0, -64, 220, 224] as const;

const EYE_L = { x: 42, y: 62 };
const EYE_R = { x: 82, y: 62 };

const FACE = 'M62 44C86 44 100 56 100 74C100 94 84 104 62 104C40 104 24 94 24 74C24 56 38 44 62 44Z';

export function BearHead({ mood }: { mood: CharacterMood }) {
  const puff = mood === 'breathe';
  return (
    <g>
      <circle cx={24} cy={28} r={16} fill={B.coat} />
      <circle cx={100} cy={28} r={16} fill={B.coat} />
      <ellipse cx={62} cy={64} rx={50} ry={44} fill={B.coat} />
      {/* the light face: one rounded tan shape under a black crown */}
      <g fill={B.muzzle}>
        <path d={FACE} />
        {puff && (
          <>
            <circle cx={33} cy={86} r={13} />
            <circle cx={91} cy={86} r={13} />
          </>
        )}
      </g>
      <path d="M54 73Q62 70 70 73Q69 80 62 82Q55 80 54 73Z" fill={B.nose} />
      <Eyes mood={mood} l={EYE_L} r={EYE_R} />
      <Mouth mood={mood} x={62} y={88} />
      {mood === 'listening' && <SoundArcs x={112} y={44} />}
    </g>
  );
}

/** a soft cloth tote (56 x 40) with a ten-frame of unit dots (2 × 5) on its front */
function TenBag({ x, y }: { x: number; y: number }) {
  const dots = [];
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 5; i++)
      dots.push(<circle key={`${row}-${i}`} cx={x + 8 + i * 10} cy={y + 16 + row * 11} r={3.9} fill={FROG.body} stroke={FROG.rim} strokeWidth={1.5} />);
  return (
    <g data-part="ten-bag">
      <path d={`M${x + 2} ${y + 4}Q${x + 28} ${y} ${x + 54} ${y + 4}L${x + 56} ${y + 33}Q${x + 56} ${y + 40} ${x + 49} ${y + 40}H${x + 7}Q${x} ${y + 40} ${x} ${y + 33}Z`} fill={B.chestV} />
      {dots}
    </g>
  );
}

type Arm = [number, number, number, number];
/** the left arm always carries the bag; the right arm waves, points or cheers */
const ARMS: Record<Exclude<CharacterPose, 'sit'>, { left: Arm; right: Arm; bag: [number, number] }> = {
  stand: { left: [64, 80, 48, 100], right: [156, 80, 172, 112], bag: [18, 105] },
  wave: { left: [64, 80, 48, 100], right: [156, 80, 190, 42], bag: [18, 105] },
  point: { left: [64, 80, 48, 100], right: [156, 82, 204, 74], bag: [18, 105] },
  jump: { left: [64, 78, 40, 94], right: [156, 78, 192, 42], bag: [10, 99] },
};

const BODY =
  'M66 44C50 70 38 98 40 122C41 138 52 146 72 146C88 146 98 142 103 134Q110 124 117 134C122 142 132 146 148 146C168 146 179 138 180 122C182 98 170 70 154 44Z';
const HEAD_AT = 'translate(29.4 -67.6) scale(1.3)';

function StandingBear({ pose, mood }: { pose: Exclude<CharacterPose, 'sit'>; mood: CharacterMood }) {
  const lift = pose === 'jump' ? -12 : 0;
  const { left, right, bag } = ARMS[pose];
  const paw = { x: left[2], y: left[3] };
  return (
    <g transform={`translate(0 ${lift})`}>
      <path d={BODY} fill={B.coat} />
      {/* the cream V on the chest */}
      <path d="M80 76Q96 98 110 104Q124 98 140 76" fill="none" stroke={B.chestV} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
      <Limb x1={right[0]} y1={right[1]} x2={right[2]} y2={right[3]} w={26} color={B.coat} />
      {/* the bag hangs from the left paw by its handle */}
      <path d={`M${bag[0] + 14} ${bag[1] + 3}Q${paw.x} ${paw.y - 26} ${bag[0] + 42} ${bag[1] + 3}`} fill="none" stroke={B.muzzle} strokeWidth={4.5} strokeLinecap="round" />
      <TenBag x={bag[0]} y={bag[1]} />
      <Limb x1={left[0]} y1={left[1]} x2={left[2]} y2={left[3]} w={26} color={B.coat} />
      <g transform={HEAD_AT}>
        <BearHead mood={mood} />
      </g>
    </g>
  );
}

function SittingBear({ mood }: { mood: CharacterMood }) {
  return (
    <g>
      <ellipse cx={104} cy={106} rx={64} ry={40} fill={B.coat} />
      <path d="M78 98Q92 118 104 124Q116 118 130 98" fill="none" stroke={B.chestV} strokeWidth={12} strokeLinecap="round" />
      {/* legs forward, soft paw pads toward us */}
      {[60, 148].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={132} rx={25} ry={15} fill={B.coat} />
          <ellipse cx={cx} cy={134} rx={11} ry={8} fill={B.muzzle} />
          <circle cx={cx - 10} cy={123} r={3.6} fill={B.muzzle} />
          <circle cx={cx} cy={120} r={3.6} fill={B.muzzle} />
          <circle cx={cx + 10} cy={123} r={3.6} fill={B.muzzle} />
        </g>
      ))}
      {/* the bag rests on the ground beside 包包, one paw on it */}
      <TenBag x={160} y={106} />
      <Limb x1={60} y1={98} x2={50} y2={116} w={26} color={B.coat} />
      <Limb x1={150} y1={96} x2={172} y2={104} w={26} color={B.coat} />
      <g transform="translate(23.4 -43.6) scale(1.3)">
        <BearHead mood={mood} />
      </g>
    </g>
  );
}

export function FormosanBear({ mood = 'default', pose, size = 96, title, className }: CharacterProps) {
  if (pose) {
    return (
      <CharacterSvg name="formosan-bear" box={BEAR_BODY_BOX} size={size} title={title} className={className} mood={mood} pose={pose}>
        <GroundShadow cx={pose === 'sit' ? 118 : 104} rx={pose === 'sit' ? 92 : 76} pose={pose} />
        {pose === 'sit' ? <SittingBear mood={mood} /> : <StandingBear pose={pose} mood={mood} />}
      </CharacterSvg>
    );
  }
  return (
    <CharacterSvg name="formosan-bear" box={BEAR_HEAD_BOX} size={size} title={title} className={className} mood={mood}>
      <BearHead mood={mood} />
    </CharacterSvg>
  );
}
