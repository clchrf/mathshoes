// The 小劇場 stage: one 480 × 360 SVG per frame. Flat, low-saturation sets
// (SCENE / TONE washes only) keep detail in the top and bottom bands so the
// middle stays calm for the one thing the frame is about (ART_DIRECTION §1).
// The cast stand on the floor line in shared world units, so the bear is
// always taller than the frog, in every frame.
import type { ReactNode } from 'react';
import { CAST_BY_ID, type CastId } from '../../../components/characters/cast';
import { Pangolin } from '../../../components/characters/Pangolin';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import type { CharacterMood, CharacterPose } from '../../../components/characters/types';
import { SignShoe } from '../../../components/scenes/draw';
import { TONE } from '../../../components/scenes/sceneTones';
import { FROG, NEUTRAL, SCENE } from '../../../design/palette';
import type { SetId } from '../types';

export const STAGE_W = 480;
export const STAGE_H = 360;
/** where feet touch the ground in every set */
export const FLOOR = 300;

/** x of each character's feet inside its full-body viewBox (the ground shadow's centre) */
const FEET: Record<CastId, number> = { frog: 100, leopardCat: 104, bear: 104, pangolin: 100, magpie: 128 };

export interface ActorProps {
  who: CastId;
  /** feet centre */
  x: number;
  /** ground line (default FLOOR) */
  y?: number;
  /** world units → stage units (0.72 default: the frog is about 100 units tall) */
  s?: number;
  mood?: CharacterMood;
  pose?: CharacterPose;
  /** face left instead of right */
  flip?: boolean;
  /** 排排 rolled into a ball */
  curled?: boolean;
  /** the frog in its number shoes */
  shoes?: boolean;
}

/** A cast member standing on the stage floor (decorative: the caption says what happens). */
export function Actor({ who, x, y = FLOOR, s = 0.72, mood = 'default', pose = 'stand', flip, curled, shoes }: ActorProps) {
  const c = CAST_BY_ID[who];
  const [bx, by, bw] = c.bodyBox;
  const size = bw * s;
  const tx = x - (FEET[who] - bx) * s;
  const ty = y - (146 - by) * s;
  let body: ReactNode;
  if (who === 'pangolin' && curled) body = <Pangolin curled mood={mood} size={size} />;
  else if (who === 'frog' && shoes) body = <FrogMascot pose={pose === 'wave' || pose === 'jump' ? pose : 'stand'} shoes mood={mood} size={size} />;
  else body = <c.Component mood={mood} pose={pose} size={size} />;
  return (
    <g data-actor={who} data-mood={mood} transform={flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>
      <g transform={`translate(${tx} ${ty})`}>{body}</g>
    </g>
  );
}

/** A small shoe standing on (x, y) = bottom centre; w = length. */
export function Shoe({ x, y, w = 40, flip }: { x: number; y: number; w?: number; flip?: boolean }) {
  const h = (w / 18) * 12;
  return (
    <g transform={flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>
      <SignShoe x={x - w / 2} y={y - h} w={w} />
    </g>
  );
}

function Window({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={84} height={70} rx={10} fill={NEUTRAL.surface} />
      <rect x={x + 7} y={y + 7} width={33} height={56} rx={5} fill={TONE.skyDeep} />
      <rect x={x + 44} y={y + 7} width={33} height={56} rx={5} fill={TONE.skyDeep} />
    </g>
  );
}

function Hills({ y, color }: { y: number; color: string }) {
  return <path d={`M0 ${y + 20}C80 ${y - 6} 150 ${y - 8} 230 ${y + 10}S380 ${y - 10} 480 ${y + 6}V${y + 60}H0Z`} fill={color} />;
}

function Cloud({ x, y, k = 1, fill = NEUTRAL.surface }: { x: number; y: number; k?: number; fill?: string }) {
  return (
    <g fill={fill} transform={`translate(${x} ${y}) scale(${k})`}>
      <circle cx={-18} cy={4} r={14} />
      <circle cx={2} cy={-6} r={19} />
      <circle cx={22} cy={4} r={13} />
      <rect x={-32} y={4} width={66} height={14} rx={7} />
    </g>
  );
}

/** Rain as short slanted strokes: drawn once, never animated. */
function Rain() {
  const drops: ReactNode[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 9; c++) {
      const x = 22 + c * 54 + (r % 2) * 27;
      const y = 92 + r * 46;
      drops.push(<path key={`${r}-${c}`} d={`M${x} ${y}l-5 13`} />);
    }
  }
  return (
    <g stroke={TONE.roof} strokeWidth={3} strokeLinecap="round" data-part="rain">
      {drops}
    </g>
  );
}

/** The flat background of a frame. */
export function SetPiece({ set }: { set: SetId }) {
  switch (set) {
    case 'shop':
      return (
        <g data-set="shop">
          <rect width={STAGE_W} height={STAGE_H} fill={SCENE.sky} />
          {/* a shelf of shoes along the top band */}
          <rect x={24} y={62} width={250} height={8} rx={4} fill={TONE.woodDark} />
          <Shoe x={60} y={62} w={40} />
          <Shoe x={120} y={62} w={34} />
          <Shoe x={174} y={62} w={28} />
          <Shoe x={226} y={62} w={22} />
          <Window x={370} y={22} />
          <rect y={FLOOR} width={STAGE_W} height={STAGE_H - FLOOR} fill={SCENE.wood} />
          <rect y={FLOOR} width={STAGE_W} height={5} fill={TONE.woodDeep} />
        </g>
      );
    case 'storeroom':
      return (
        <g data-set="storeroom">
          <rect width={STAGE_W} height={STAGE_H} fill={SCENE.path} />
          <rect width={STAGE_W} height={16} fill={TONE.woodDeep} />
          <rect x={30} y={16} width={10} height={FLOOR - 16} fill={TONE.pathDeep} />
          <rect x={440} y={16} width={10} height={FLOOR - 16} fill={TONE.pathDeep} />
          <rect y={FLOOR} width={STAGE_W} height={STAGE_H - FLOOR} fill={SCENE.wood} />
          <rect y={FLOOR} width={STAGE_W} height={5} fill={TONE.woodDeep} />
        </g>
      );
    case 'outside':
    case 'garden':
      return (
        <g data-set={set}>
          <rect width={STAGE_W} height={STAGE_H} fill={SCENE.sky} />
          <Cloud x={70} y={40} k={0.9} />
          <Cloud x={400} y={56} k={0.7} />
          <Hills y={FLOOR - 52} color={TONE.grassDeep} />
          <rect y={FLOOR - 14} width={STAGE_W} height={STAGE_H - FLOOR + 14} fill={SCENE.grass} />
          {set === 'outside' ? (
            <ellipse cx={420} cy={FLOOR + 34} rx={90} ry={18} fill={SCENE.pond} />
          ) : (
            <rect x={0} y={FLOOR + 22} width={STAGE_W} height={STAGE_H - FLOOR - 22} fill={TONE.woodDeep} />
          )}
        </g>
      );
    case 'rain':
      return (
        <g data-set="rain">
          <rect width={STAGE_W} height={STAGE_H} fill={TONE.skyDeep} />
          <Cloud x={90} y={44} k={1.2} />
          <Cloud x={300} y={36} k={1} />
          <Cloud x={420} y={60} k={0.8} />
          <Rain />
          <rect y={FLOOR - 14} width={STAGE_W} height={STAGE_H - FLOOR + 14} fill={TONE.grassDeep} />
          <ellipse cx={360} cy={FLOOR + 30} rx={70} ry={12} fill={SCENE.pondDeep} />
          <ellipse cx={90} cy={FLOOR + 40} rx={46} ry={9} fill={SCENE.pondDeep} />
        </g>
      );
    case 'sunny':
      return (
        <g data-set="sunny">
          <rect width={STAGE_W} height={STAGE_H} fill={SCENE.sky} />
          <circle cx={404} cy={64} r={30} fill={FROG.belly} />
          <Cloud x={90} y={48} k={0.8} />
          <Hills y={FLOOR - 52} color={TONE.grassDeep} />
          <rect y={FLOOR - 14} width={STAGE_W} height={STAGE_H - FLOOR + 14} fill={SCENE.grass} />
        </g>
      );
  }
}

/** One frame's picture: the set, then the scene. */
export function StageSvg({ set, label, children }: { set: SetId; label: string; children: ReactNode }) {
  return (
    <svg className="theater-stage" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <SetPiece set={set} />
      {children}
    </svg>
  );
}
