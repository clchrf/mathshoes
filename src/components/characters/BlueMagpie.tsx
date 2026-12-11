// 台灣藍鵲「查查」 Taiwan blue magpie. Head (viewBox -4 0 132 104), turned a
// little toward the right (the side the content is on): a round black head 88
// units across (x 12–100, y 17–99) keeps the bird's black crown, nape and chin.
// As with the bear, ink eyes cannot show on black, so a pale cobalt face disc
// (x 35–93, y 37–87), set toward the facing side, holds the family's standard
// ink-oval eyes (y 58, 30 units apart — a little closer because the head is
// turned). A small rounded red beak points sideways and pokes past the head
// outline, so even the head alone has a bird silhouette; its gape line is the
// cast's ink smile, curling up at the base. The beak opens a little to hint,
// wider to chirp, and the line goes wavy when puzzled.
//
// Full body (viewBox 0 -24 250 184, ground y 146): a cobalt egg-shaped body a
// little wider than the head (head scale 0.92), a short black collar, wings
// held like arms, red legs, and a very long tail swept out behind. The tail is
// cut into five feather segments by black-and-white chevrons — the real bird's
// ladder pattern — so there are five tips to count in order, "第一、第二……第五"
// (ordinal position; 查查 checks things in order).
// Flat fills, no outlines; colors from CAST.magpie plus one local face tint.
import { useId } from 'react';
import { CAST } from '../../design/palette';
import { CharacterSvg, Eyes, GroundShadow, INK, Limb, SoundArcs } from './face';
import type { CharacterMood, CharacterPose, CharacterProps } from './types';

const M = CAST.magpie;

/**
 * LOCAL COLOR (not in palette.ts): the magpie's pale face disc, CAST.magpie.body
 * (#2F6FD3) mixed about 80% with white — same hue as the cobalt, so it reads as
 * "the bird's light face", not as the place-value blue MATH.tenSoft.
 */
export const MAGPIE_FACE = '#D2E0F6';

export const MAGPIE_HEAD_BOX = [-4, 0, 132, 104] as const;
export const MAGPIE_BODY_BOX = [0, -24, 250, 184] as const;

const EYE_L = { x: 47, y: 58 };
const EYE_R = { x: 77, y: 58 };

/**
 * The beak carries the mood the way the others' mouths do. Closed, the two
 * halves read as one small rounded red beak, and the shared ink smile starts
 * on the face and runs a short way along the gape (not to the tip, so it never
 * reads as a stripe); it opens a little to hint or breathe out, wider to
 * chirp, and the line goes wavy when stuck. Base at x ≈ 83, tip at x ≈ 113.
 */
const UPPER = 'M86 65.5C97 65 107 69 112 75Q113.5 78 110 79.3C102 79.6 94 79.5 83 79.5Q82 71 86 65.5Z';
const LOWER = 'M84 79.5C95 79.5 102 79.5 107 79.5C102 84 94 86 87 85.5Q83.5 84 84 79.5Z';
const BASE = '84 79.5';
function Beak({ mood }: { mood: CharacterMood }) {
  const gape = { fill: 'none', stroke: INK, strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const open = (deg: number, hole: number) => (
    <g>
      <ellipse cx={95} cy={80.5} rx={10} ry={hole} fill={INK} />
      <path d={LOWER} transform={`rotate(${deg} ${BASE})`} fill={M.beak} />
      <path d={UPPER} fill={M.beak} />
    </g>
  );
  switch (mood) {
    case 'happy':
      return open(24, 6.5);
    case 'hint':
      return open(13, 4);
    case 'breathe':
      return open(9, 3);
    case 'thinking':
      return (
        <g transform={`rotate(-7 ${BASE})`}>
          <path d={LOWER} fill={M.beak} />
          <path d={UPPER} fill={M.beak} />
          <path d="M85 79L98 78.6" {...gape} />
        </g>
      );
    case 'stuck':
      return (
        <g>
          <path d={LOWER} fill={M.beak} />
          <path d={UPPER} fill={M.beak} />
          <path d="M79 79.5q4.5 -3.5 9 0t9 0" {...gape} />
        </g>
      );
    default:
      return (
        <g>
          <path d={LOWER} fill={M.beak} />
          <path d={UPPER} fill={M.beak} />
          <path d="M77 73Q80 79.5 87 79.6L97 79.5" {...gape} />
        </g>
      );
  }
}

export function MagpieHead({ mood }: { mood: CharacterMood }) {
  return (
    <g>
      <ellipse cx={56} cy={58} rx={44} ry={41} fill={M.head} />
      <g fill={MAGPIE_FACE}>
        <ellipse cx={64} cy={62} rx={29} ry={25} />
        {mood === 'breathe' && (
          // round, full cheeks: the face disc puffs out a little at both sides
          <>
            <circle cx={44} cy={74} r={12} />
            <circle cx={82} cy={77} r={11} />
          </>
        )}
      </g>
      <Eyes mood={mood} l={EYE_L} r={EYE_R} />
      <Beak mood={mood} />
      {mood === 'listening' && <SoundArcs x={104} y={10} />}
    </g>
  );
}

/** tail length (units from the base to the tip) and the five segment length */
const TAIL_LEN = 126;
const SEG = 24;

/**
 * The long tail, drawn pointing left from its base at (0, 0): a tapered cobalt
 * blade cut into five segments by chevrons that point to the tip, each a black
 * band then a white band; the fifth white band is the white tail tip.
 */
function Tail({ clip, x, y, angle }: { clip: string; x: number; y: number; angle: number }) {
  const blade = `M6 -13C-40 -13 -96 -10 -${TAIL_LEN - 8} -8A8 8 0 0 0 -${TAIL_LEN - 8} 8C-96 10 -40 13 6 13Z`;
  const chevron = (x0: number, x1: number) => `M${x0} -16L${x0 - 6} 0L${x0} 16H${x1}L${x1 - 6} 0L${x1} -16Z`;
  const bands = [];
  for (let i = 1; i <= 5; i++) {
    const end = -SEG * i;
    bands.push(
      <g key={i} data-part="tail-segment" data-order={i}>
        <path d={chevron(end + 10, end + 5)} fill={M.head} />
        <path d={chevron(end + 5, i === 5 ? -TAIL_LEN - 10 : end)} fill={M.tailTip} />
      </g>,
    );
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} data-part="tail">
      <clipPath id={clip}>
        <path d={blade} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={-TAIL_LEN - 6} y={-16} width={TAIL_LEN + 14} height={32} fill={M.body} />
        {bands}
      </g>
    </g>
  );
}

/** a folded wing hanging from the shoulder at (0, 0), pointing down before rotation */
function Wing({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d="M-12 0C-16 18 -10 34 0 44C10 34 16 18 12 0Z" fill={M.body} />
      {/* feather ends: the same black band and white tip as the tail */}
      <path d="M-9 29Q0 34 9 29C7 34 4 39 0 44C-4 39 -7 34 -9 29Z" fill={M.head} />
      <path d="M-5 38Q0 40 5 38C3 41 2 42 0 44C-2 42 -3 41 -5 38Z" fill={M.tailTip} />
    </g>
  );
}

const WINGS: Record<CharacterPose, [number, number]> = {
  stand: [24, -24],
  wave: [150, -24],
  point: [24, -98],
  jump: [128, -128],
  sit: [28, -28],
};
/** tail droop in degrees (negative tips the end down) */
const TAIL_ANGLE: Record<CharacterPose, number> = { stand: -9, wave: -9, point: -9, jump: 4, sit: -3 };

export function BlueMagpie({ mood = 'default', pose, size = 96, title, className }: CharacterProps) {
  const clip = `magpie-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  if (pose) {
    const lift = pose === 'jump' ? -12 : pose === 'sit' ? 10 : 0;
    const [wl, wr] = WINGS[pose];
    return (
      <CharacterSvg name="blue-magpie" box={MAGPIE_BODY_BOX} size={size} title={title} className={className} mood={mood} pose={pose}>
        <GroundShadow cx={128} rx={pose === 'sit' ? 92 : 86} pose={pose} />
        <g transform={`translate(0 ${lift})`}>
          <Tail clip={clip} x={138} y={114} angle={TAIL_ANGLE[pose]} />
          {pose !== 'sit' &&
            [150, 170].map((x) => (
              <g key={x}>
                <Limb x1={x} y1={126} x2={x} y2={pose === 'jump' ? 136 : 140} w={6} color={M.beak} />
                <Limb x1={x - 6} y1={pose === 'jump' ? 138 : 142} x2={x + 6} y2={pose === 'jump' ? 138 : 142} w={6} color={M.beak} />
              </g>
            ))}
          <ellipse cx={160} cy={99} rx={44} ry={36} fill={M.body} />
          {/* the black of the head runs down into a short collar */}
          <ellipse cx={160} cy={83} rx={25} ry={11} fill={M.head} />
          <Wing x={122} y={90} angle={wl} />
          <Wing x={198} y={90} angle={wr} />
          <g transform="translate(108.5 -4.4) scale(0.92)">
            <MagpieHead mood={mood} />
          </g>
        </g>
      </CharacterSvg>
    );
  }
  return (
    <CharacterSvg name="blue-magpie" box={MAGPIE_HEAD_BOX} size={size} title={title} className={className} mood={mood}>
      <MagpieHead mood={mood} />
    </CharacterSvg>
  );
}
