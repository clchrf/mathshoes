// 穿山甲「排排」 Pangolin. Head (viewBox -4 0 132 104): a round light face 88
// units across (x 18–106, y 24–100) with tiny round ears at eye level. The top
// of the head wears three rows of scales, light–dark–light, as a cap sitting
// just outside the face: its rim of round scale tips gives 排排 a bumpy crown
// in silhouette. Eyes are the shared ink ovals at 0.9 size (pangolins have
// small eyes), low (y 66) and 38 units apart, above a soft snout pad.
//
// Full body (viewBox 0 -26 240 186, ground y 146): walking upright the way real
// pangolins do, leaning a little forward (head scale 1.1, about the size of the
// body), with a long tapered tail resting on the ground behind. The body is covered in overlapping rows of scales that alternate
// light, dark, light, dark — and the tail plates repeat the same A-B pattern —
// so 排排's body is a pattern to continue ("找找規律"). Small arms are held
// together in front (shy). `curled` rolls the same scale rows into a ball with
// the banded tail wrapped across the front and the face peeking out: the
// calming-down pose (pair it with mood "breathe").
// Flat fills, no outlines; colors from CAST.pangolin only.
import { useId } from 'react';
import { CAST } from '../../design/palette';
import { CharacterSvg, Eyes, GroundShadow, Limb, Mouth, SoundArcs } from './face';
import type { CharacterMood, CharacterPose, CharacterProps } from './types';

const P = CAST.pangolin;
/** the repeating A-B pattern: light scale, dark scale */
const AB = [P.scale, P.scaleDark] as const;

export const PANGOLIN_HEAD_BOX = [-4, 0, 132, 104] as const;
export const PANGOLIN_BODY_BOX = [0, -26, 240, 186] as const;

const EYE_L = { x: 43, y: 66 };
const EYE_R = { x: 81, y: 66 };
const FACE = { cx: 62, cy: 62, rx: 44, ry: 38 };

/** the scale cap sits just outside the face, so its scalloped rim shows in silhouette */
const CAP = { cx: 62, cy: 62, rx: 46.5, ry: 40.5 };
const f = (v: number) => +v.toFixed(2);
const onCap = (a: number) => [f(CAP.cx + CAP.rx * Math.cos(a)), f(CAP.cy + CAP.ry * Math.sin(a))] as const;

/**
 * One row of the scale cap: the part of the cap above `edge`, its outer rim
 * made of small round scale tips and its lower edge scalloped.
 */
function capRow(edge: number, n: number) {
  const sin = (edge - CAP.cy) / CAP.ry;
  const a0 = Math.PI - Math.asin(sin);
  const a1 = 2 * Math.PI + Math.asin(sin);
  const tips = Math.max(2, Math.round(((a1 - a0) * (CAP.rx + CAP.ry)) / 2 / 13));
  const [xl, yl] = onCap(a0);
  const [xr] = onCap(a1);
  let d = `M${xl} ${yl}`;
  for (let j = 1; j <= tips; j++) {
    const [px, py] = onCap(a0 + ((a1 - a0) * j) / tips);
    const [qx, qy] = onCap(a0 + ((a1 - a0) * (j - 1)) / tips);
    const r = f(Math.hypot(px - qx, py - qy) * 0.62);
    d += `A${r} ${r} 0 0 1 ${px} ${py}`;
  }
  const w = (xr - xl) / n;
  for (let i = 1; i <= n; i++) d += `A${f(w / 2)} ${f(w * 0.42)} 0 0 1 ${f(xr - i * w)} ${edge}`;
  return `${d}Z`;
}

export function PangolinHead({ mood }: { mood: CharacterMood }) {
  return (
    <g>
      <circle cx={19} cy={64} r={7.5} fill={P.face} />
      <circle cx={105} cy={64} r={7.5} fill={P.face} />
      <ellipse cx={FACE.cx} cy={FACE.cy} rx={FACE.rx} ry={FACE.ry} fill={P.face} />
      <path d={capRow(47, 4)} fill={AB[0]} />
      <path d={capRow(36, 3)} fill={AB[1]} />
      <path d={capRow(27, 2)} fill={AB[0]} />
      {mood === 'breathe' && (
        <g fill={P.belly}>
          <ellipse cx={31} cy={83} rx={9} ry={7.5} />
          <ellipse cx={93} cy={83} rx={9} ry={7.5} />
        </g>
      )}
      <ellipse cx={62} cy={80} rx={11} ry={8} fill={P.belly} />
      <ellipse cx={62} cy={77} rx={5.5} ry={3.8} fill={P.scaleDark} />
      <Eyes mood={mood} l={EYE_L} r={EYE_R} k={0.9} />
      <Mouth mood={mood} x={62} y={88} k={0.85} />
      {mood === 'listening' && <SoundArcs x={104} y={14} />}
    </g>
  );
}

/** overlapping scale rows inside a clip shape, alternating A-B from the bottom up */
function ScaleRows({ clip, top, bottom, left, right, step = 14, w = 16 }: { clip: string; top: number; bottom: number; left: number; right: number; step?: number; w?: number }) {
  const rows = [];
  let i = 0;
  for (let edge = bottom - step; edge > top; edge -= step, i++) {
    const off = i % 2 === 0 ? 0 : w / 2;
    const x0 = left - w + off;
    const n = Math.ceil((right - x0) / w) + 1;
    let d = `M${x0} ${top - 4}H${x0 + n * w}V${edge}`;
    for (let k = 0; k < n; k++) d += `a${w / 2} ${w * 0.44} 0 0 1 ${-w} 0`;
    rows.push(<path key={edge} d={`${d}Z`} fill={AB[(i + 1) % 2]} />);
  }
  return (
    <g clipPath={`url(#${clip})`}>
      <rect x={left} y={top} width={right - left} height={bottom - top} fill={AB[0]} />
      {rows}
    </g>
  );
}

/**
 * A tapered tail covered in bands of scales that alternate A-B from the tip.
 * Each band's scalloped edge points to the tip, overlapping like roof tiles.
 */
function Tail({ clip, outline, tipX, baseX, top, bottom, step = 14, w = 12 }: { clip: string; outline: string; tipX: number; baseX: number; top: number; bottom: number; step?: number; w?: number }) {
  const bands = [];
  let i = 0;
  for (let edge = tipX + step; edge < baseX; edge += step, i++) {
    const off = i % 2 === 0 ? 0 : w / 2;
    const y0 = top - w + off;
    const n = Math.ceil((bottom - y0) / w) + 1;
    let d = `M${baseX + 20} ${y0}H${edge}`;
    for (let k = 0; k < n; k++) d += `a${w * 0.42} ${w / 2} 0 0 0 0 ${w}`;
    bands.push(<path key={edge} d={`${d}H${baseX + 20}Z`} fill={AB[(i + 1) % 2]} />);
  }
  return (
    <g data-part="tail">
      <clipPath id={clip}>
        <path d={outline} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={tipX - 10} y={top - 10} width={baseX - tipX + 30} height={bottom - top + 20} fill={AB[0]} />
        {bands}
      </g>
    </g>
  );
}

const TAIL_OUTLINE = 'M114 98C90 98 60 108 34 117C17 123 6 128 6 134C6 140 15 142 28 142L116 144Z';

/**
 * A curved tail along a quadratic curve (p0 → c → p1), tapering from w0 to w1,
 * cut into plates that alternate A-B. Each plate's tip-side edge bulges toward
 * the tip, overlapping the next plate like a scale; the last one rounds the tip.
 */
function CurvedTail({ p0, c, p1, w0, w1, n }: { p0: [number, number]; c: [number, number]; p1: [number, number]; w0: number; w1: number; n: number }) {
  const at = (t: number) => {
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0];
    const y = u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1];
    const tx = 2 * u * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]);
    const ty = 2 * u * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]);
    const len = Math.hypot(tx, ty) || 1;
    const w = (w0 + (w1 - w0) * t) / 2;
    return { x, y, tx: tx / len, ty: ty / len, nx: -ty / len, ny: tx / len, w };
  };
  const plates = [];
  for (let i = n - 1; i >= 0; i--) {
    const a = at(i / n);
    const b = at((i + 1) / n);
    const bulge = i === n - 1 ? b.w * 1.3 : b.w * 0.7;
    const d =
      `M${f(a.x + a.nx * a.w)} ${f(a.y + a.ny * a.w)}` +
      `L${f(b.x + b.nx * b.w)} ${f(b.y + b.ny * b.w)}` +
      `Q${f(b.x + b.tx * bulge * 2)} ${f(b.y + b.ty * bulge * 2)} ${f(b.x - b.nx * b.w)} ${f(b.y - b.ny * b.w)}` +
      `L${f(a.x - a.nx * a.w)} ${f(a.y - a.ny * a.w)}Z`;
    plates.push(<path key={i} d={d} fill={AB[i % 2]} />);
  }
  return <g data-part="tail">{plates}</g>;
}

type Arm = [number, number, number, number];
const ARMS: Record<Exclude<CharacterPose, 'sit'>, Arm[]> = {
  stand: [
    [142, 100, 152, 110],
    [150, 94, 160, 104],
  ],
  wave: [
    [142, 100, 152, 110],
    [152, 92, 174, 70],
  ],
  point: [
    [142, 100, 152, 110],
    [152, 96, 188, 92],
  ],
  jump: [
    [142, 94, 150, 70],
    [154, 92, 174, 72],
  ],
};

/** a short scaly arm with a soft light hand (no claws) */
function Arm({ arm: [x1, y1, x2, y2] }: { arm: Arm }) {
  return (
    <g>
      <Limb x1={x1} y1={y1} x2={x2} y2={y2} w={13} color={P.scale} />
      <circle cx={x2} cy={y2} r={6} fill={P.face} />
    </g>
  );
}

/** the head sits forward and up: scale 1.1, centred at (150, 44) */
const HEAD_AT = 'translate(81.8 -24.2) scale(1.1)';

function WalkingPangolin({ pose, mood, clip }: { pose: Exclude<CharacterPose, 'sit'>; mood: CharacterMood; clip: string }) {
  const lift = pose === 'jump' ? -14 : 0;
  return (
    <g transform={`translate(0 ${lift})`}>
      <g transform={pose === 'jump' ? 'rotate(-10 112 120)' : undefined}>
        <Tail clip={`${clip}-tail`} outline={TAIL_OUTLINE} tipX={4} baseX={118} top={96} bottom={146} />
      </g>
      <Limb x1={106} y1={128} x2={104} y2={138} w={18} color={P.scaleDark} />
      <Limb x1={134} y1={128} x2={136} y2={138} w={18} color={P.scaleDark} />
      <g transform="rotate(14 118 140)">
        <clipPath id={clip}>
          <ellipse cx={118} cy={96} rx={44} ry={46} />
        </clipPath>
        <ScaleRows clip={clip} top={50} bottom={146} left={70} right={166} />
        <ellipse cx={156} cy={108} rx={16} ry={30} fill={P.belly} clipPath={`url(#${clip})`} />
      </g>
      {ARMS[pose].map((arm, i) => (
        <Arm key={i} arm={arm} />
      ))}
      <g transform={HEAD_AT}>
        <PangolinHead mood={mood} />
      </g>
    </g>
  );
}

function SittingPangolin({ mood, clip }: { mood: CharacterMood; clip: string }) {
  return (
    <g>
      <CurvedTail p0={[96, 116]} c={[40, 142]} p1={[104, 141]} w0={24} w1={10} n={7} />
      <clipPath id={clip}>
        <ellipse cx={120} cy={106} rx={42} ry={40} />
      </clipPath>
      <ScaleRows clip={clip} top={66} bottom={146} left={76} right={164} />
      <ellipse cx={122} cy={116} rx={22} ry={26} fill={P.belly} clipPath={`url(#${clip})`} />
      <ellipse cx={106} cy={141} rx={11} ry={6} fill={P.scaleDark} />
      <ellipse cx={140} cy={141} rx={11} ry={6} fill={P.scaleDark} />
      <Arm arm={[106, 104, 116, 116]} />
      <Arm arm={[136, 104, 126, 116]} />
      <g transform="translate(51.8 -16.4) scale(1.1)">
        <PangolinHead mood={mood} />
      </g>
    </g>
  );
}

function CurledPangolin({ mood, clip }: { mood: CharacterMood; clip: string }) {
  const eyeL = { x: 118, y: 103 };
  const eyeR = { x: 134, y: 103 };
  return (
    <g data-part="curled">
      {/* the same scale rows as the body, wrapped round into a ball */}
      <g transform="rotate(-24 110 99)">
        <clipPath id={clip}>
          <circle cx={110} cy={99} r={47} />
        </clipPath>
        <ScaleRows clip={clip} top={44} bottom={160} left={56} right={164} step={13} />
      </g>
      <circle cx={126} cy={106} r={20} fill={P.face} />
      <ellipse cx={126} cy={113} rx={4.5} ry={3.2} fill={P.scaleDark} />
      <Eyes mood={mood} l={eyeL} r={eyeR} k={0.7} />
      {mood === 'listening' && <SoundArcs x={158} y={44} k={0.8} />}
      {/* the tail wraps across the front and tucks the chin in */}
      <CurvedTail p0={[78, 116]} c={[104, 162]} p1={[160, 100]} w0={26} w1={13} n={6} />
    </g>
  );
}

export interface PangolinProps extends CharacterProps {
  /** rolled into a ball (calming down); drawn in the full-body frame */
  curled?: boolean;
}

export function Pangolin({ mood = 'default', pose, size = 96, title, className, curled = false }: PangolinProps) {
  const clip = `pangolin-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  if (curled || pose) {
    return (
      <CharacterSvg
        name="pangolin"
        box={PANGOLIN_BODY_BOX}
        size={size}
        title={title}
        className={className}
        mood={mood}
        pose={pose}
        extra={curled ? { 'data-curled': 'true' } : undefined}
      >
        <GroundShadow cx={curled ? 112 : pose === 'sit' ? 112 : 100} rx={curled ? 50 : pose === 'sit' ? 62 : 86} pose={curled ? undefined : pose} />
        {curled ? (
          <CurledPangolin mood={mood} clip={clip} />
        ) : pose === 'sit' ? (
          <SittingPangolin mood={mood} clip={clip} />
        ) : (
          <WalkingPangolin pose={pose!} mood={mood} clip={clip} />
        )}
      </CharacterSvg>
    );
  }
  return (
    <CharacterSvg name="pangolin" box={PANGOLIN_HEAD_BOX} size={size} title={title} className={className} mood={mood}>
      <PangolinHead mood={mood} />
    </CharacterSvg>
  );
}
