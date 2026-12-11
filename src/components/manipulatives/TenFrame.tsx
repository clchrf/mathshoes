import { FROG, NEUTRAL } from '../../design/palette';
import {
  DEFAULT_UNIT,
  TEN_GAP,
  cellStroke,
  fiveStroke,
  frameBox,
  frameCell,
  framePad,
  frameSlots,
  frameStroke,
  pitchOf,
  r2,
  svgA11y,
  type FrameKind,
  type UnitCounts,
} from './geometry';
import { Units } from './units';

// TenFrame (v2). Construction (p = pitch = cell side):
//   ten:    2×5 cells. The five-anchor in a 2×5 frame is the ROW, so the
//           line between the two rows is the heaviest line (fiveStroke),
//           the border is medium (frameStroke), column lines light (cellStroke).
//   five:   1×5 (preschool five-frame).
//   strip:  1×10 ten-strip, heavy line after the 5th cell. Exactly as long as
//           a horizontal TenBar, so "10 ones = 1 ten" lines up cell for cell.
//   double: two ten-frames side by side, ten-gap apart (a twenty-frame).
// Fill order is textbook order: top row left→right, then the bottom row;
// in a double frame the first frame fills completely before the second
// (so a + b continuing across shows "make ten"). Lines are NEUTRAL.grid
// (3.3:1, WCAG 1.4.11) on a white frame; dots are inset 1/7 pitch per side.

export interface TenFrameProps extends UnitCounts {
  /** 'ten' (2×5, default), 'five' (1×5), 'strip' (1×10), 'double' (2×(2×5)) */
  kind?: FrameKind;
  /** shorthand for kind="double" */
  double?: boolean;
  /** double frame: start B on the second frame instead of continuing A's frame */
  bOnSecond?: boolean;
  /** dot diameter in CSS px (default 28); the cell is 9/7 of it */
  unit?: number;
  /** hint: mark empty cells (green wash + dashed inset, not color alone) */
  highlightEmpty?: boolean;
  title?: string;
  speak?: string;
  className?: string;
}

/** Frame lines (outer border, cell lines, five-anchor) as an SVG group at (ox, oy). */
export function FrameLines({ kind, p, ox = 0, oy = 0 }: { kind: FrameKind; p: number; ox?: number; oy?: number }) {
  const W = frameStroke(p);
  const w = cellStroke(p);
  const F = fiveStroke(p);
  const rx = r2(p * 0.18);
  const frames = kind === 'double' ? [0, 1] : [0];
  const cols = kind === 'strip' ? 10 : 5;
  const rows = kind === 'ten' || kind === 'double' ? 2 : 1;
  return (
    <g data-frame={kind}>
      {frames.map((f) => {
        const x0 = ox + f * (5 + TEN_GAP) * p;
        const width = cols * p;
        const height = rows * p;
        const lines = [];
        for (let c = 1; c < cols; c++) {
          const x = r2(x0 + c * p);
          const heavy = kind === 'strip' && c === 5;
          lines.push(<line key={`c${c}`} x1={x} y1={r2(oy)} x2={x} y2={r2(oy + height)} stroke={NEUTRAL.grid} strokeWidth={r2(heavy ? F : w)} data-five={heavy ? '' : undefined} />);
        }
        if (rows === 2) {
          const y = r2(oy + p);
          lines.push(<line key="mid" x1={r2(x0)} y1={y} x2={r2(x0 + width)} y2={y} stroke={NEUTRAL.grid} strokeWidth={r2(F)} data-five="" />);
        }
        return (
          <g key={f}>
            <rect x={r2(x0)} y={r2(oy)} width={r2(width)} height={r2(height)} rx={rx} fill={NEUTRAL.surface} />
            {lines}
            <rect x={r2(x0)} y={r2(oy)} width={r2(width)} height={r2(height)} rx={rx} fill="none" stroke={NEUTRAL.grid} strokeWidth={r2(W)} />
          </g>
        );
      })}
    </g>
  );
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

/** Which cell each unit goes to, listed A, then B, then ghosts (the order
 *  Units draws them in), plus the counts clamped to what fits. */
export function frameFill(kind: FrameKind, a: number, b: number, ghost: number, bOnSecond?: boolean) {
  const total = frameSlots(kind);
  if (kind === 'double' && bOnSecond) {
    // A and its ghosts (taken-away A units) stay in frame 1; B starts frame 2
    const A = Math.min(10, a);
    const G = Math.min(10 - A, ghost);
    const B = Math.min(10, b);
    return { cells: [...range(0, A), ...range(10, 10 + B), ...range(A, A + G)], a: A, b: B, ghost: G };
  }
  const A = Math.min(total, a);
  const B = Math.min(total - A, b);
  const G = Math.min(total - A - B, ghost);
  return { cells: range(0, A + B + G), a: A, b: B, ghost: G };
}

/** Frame + units as an SVG group, origin at (ox, oy) = top-left of the cells. */
export function TenFrameShape({
  a,
  b = 0,
  ghost = 0,
  counted,
  crossed,
  kind = 'ten',
  bOnSecond,
  unit = DEFAULT_UNIT,
  highlightEmpty,
  ox = 0,
  oy = 0,
}: Omit<TenFrameProps, 'title' | 'speak' | 'className' | 'double'> & { ox?: number; oy?: number }) {
  const p = pitchOf(unit);
  const total = frameSlots(kind);
  const fill = frameFill(kind, a, b, ghost, bOnSecond);
  const cellAt = (slot: number) => {
    const c = frameCell(slot, kind, p, 0);
    return { x: ox + c.x, y: oy + c.y };
  };
  const points = fill.cells.map(cellAt);
  const used = new Set(fill.cells);
  const inset = p * 0.16;
  return (
    <g>
      <FrameLines kind={kind} p={p} ox={ox} oy={oy} />
      {highlightEmpty &&
        Array.from({ length: total }, (_, s) => s)
          .filter((s) => !used.has(s))
          .map((s) => {
            const c = cellAt(s);
            return (
              <rect
                key={`e${s}`}
                data-empty-hint=""
                x={r2(c.x - p / 2 + inset)}
                y={r2(c.y - p / 2 + inset)}
                width={r2(p - inset * 2)}
                height={r2(p - inset * 2)}
                rx={r2(p * 0.12)}
                fill={FROG.soft}
                stroke={FROG.rim}
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
            );
          })}
      <Units points={points} counts={{ a: fill.a, b: fill.b, ghost: fill.ghost, counted, crossed }} d={unit} />
    </g>
  );
}

/** Ten-frame, five-frame, ten-strip or twenty-frame. */
export function TenFrame({ double, kind, title, speak, className, unit = DEFAULT_UNIT, ...rest }: TenFrameProps) {
  const k: FrameKind = double ? 'double' : (kind ?? 'ten');
  const p = pitchOf(unit);
  const pad = framePad(p);
  const box = frameBox(k, p, pad);
  const w = r2(box.width);
  const h = r2(box.height);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} {...svgA11y(title, speak)}>
      <TenFrameShape {...rest} kind={k} unit={unit} ox={pad} oy={pad} />
    </svg>
  );
}
