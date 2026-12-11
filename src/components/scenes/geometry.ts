// Pure geometry for the scene illustrations (path strings and point sets).
// No React here, so the component files stay Fast-Refresh friendly.

export const f = (n: number) => +n.toFixed(2);

/**
 * A lily pad: an ellipse with a V notch. `dir` is the direction the notch
 * opens toward, in degrees (0 = right, 90 = down, 180 = left).
 */
export function lilyPadPath(cx: number, cy: number, rx: number, ry: number, dir = 180, half = 18): string {
  const a1 = ((dir + half) * Math.PI) / 180;
  const a2 = ((dir - half) * Math.PI) / 180;
  const p = (a: number) => `${f(cx + rx * Math.cos(a))} ${f(cy + ry * Math.sin(a))}`;
  return `M${p(a1)}A${rx} ${ry} 0 1 1 ${p(a2)}L${f(cx)} ${f(cy)}Z`;
}

/**
 * A crescent moon: the circle (cx, cy, r) minus a circle of radius `cut * r`
 * whose center is moved by (dx, dy) * r (default: toward the upper right).
 */
export function crescentPath(cx: number, cy: number, r: number, dx = 0.53, dy = -0.47, cut = 0.84): string {
  const ox = dx * r;
  const oy = dy * r;
  const r2 = cut * r;
  const d = Math.hypot(ox, oy);
  const a = (r * r - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(r * r - a * a);
  const ux = ox / d;
  const uy = oy / d;
  const px = cx + a * ux;
  const py = cy + a * uy;
  const q1 = `${f(px + h * uy)} ${f(py - h * ux)}`;
  const q2 = `${f(px - h * uy)} ${f(py + h * ux)}`;
  return `M${q1}A${r} ${r} 0 1 0 ${q2}A${f(r2)} ${f(r2)} 0 0 1 ${q1}Z`;
}

/** Points of a five-dot quincunx (dice five) around (cx, cy). */
export function quincunx(cx: number, cy: number, gap: number): Array<[number, number]> {
  return [
    [cx - gap, cy - gap],
    [cx + gap, cy - gap],
    [cx, cy],
    [cx - gap, cy + gap],
    [cx + gap, cy + gap],
  ];
}
