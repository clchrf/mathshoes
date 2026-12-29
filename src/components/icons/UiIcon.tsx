// mathshoes UI icons, v2. Hand-built on a 24 x 24 grid.
//
// Construction rules (keep every new icon inside them):
// - One stroke weight for the whole set: 2.25 units, round caps, round joins.
//   At 24px that is a 2.25px line; it scales with `size` so a 48px icon keeps
//   the same proportions.
// - Live area: centerlines stay inside 3.5..20.5 (strokes reach about 2.4..21.6),
//   so every icon has the same optical padding inside its button.
// - Keylines: circle r = 8.5 at (12, 12); square 15 x 15 (4.5..19.5); wide
//   shapes 17 x 13; tall shapes 13 x 17. Corner radius about 2 so nothing is
//   sharp. Small solid dots (r 1.4-1.7) are the only fills, plus the footprints.
// - currentColor only, so an icon always matches the text beside it.
// - Direction follows CLAUDE.md §5: back/previous points left, next points
//   right; in pairs, decrease sits left of increase. Icons that show travel
//   (skip, motion, path) travel left -> right.
// - Decorative by default (aria-hidden): the accessible name comes from the
//   visible label next to the icon. Pass `title` only when the icon stands alone.
//
// The hint icon is a raised hand ("I'd like some help"): see the note on `hint`.
import type { ReactNode } from 'react';

export const UI_ICON_STROKE = 2.25;

/** Small solid dot (eye pupil, fireflies, windows). */
function Dot({ x, y, r = 1.5 }: { x: number; y: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} fill="currentColor" stroke="none" />;
}

/** Rounded five-point star path (the round joins soften the tips). */
function starPath(cx: number, cy: number, outer: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = ((-90 + i * 36) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

// The speaker body is shared by speaker / sound-on / sound-off.
const SPEAKER_BODY = 'M4 10.2a1.2 1.2 0 0 1 1.2-1.2h2.6l4.1-3.4a.7.7 0 0 1 1.1.55v11.7a.7.7 0 0 1-1.1.55L7.8 15H5.2A1.2 1.2 0 0 1 4 13.8z';
const SPEAKER_WAVES = 'M15.6 9.3a3.8 3.8 0 0 1 0 5.4M17.9 6.8a7.3 7.3 0 0 1 0 10.4';
// The "off" grammar for settings: the activity marks are replaced by a small x.
const OFF_X = 'M16 9.75l4.5 4.5M20.5 9.75l-4.5 4.5';
// A ball for motion on/off: it sits right; its trail (or the x) sits left.
const BALL = { x: 16, y: 12, r: 4.5 };

const GLYPHS = {
  // --- direction ---------------------------------------------------------
  'arrow-left': <path d="M19 12H5.5M11 6l-6 6 6 6" />,
  'arrow-right': <path d="M5 12h13.5M13 6l6 6-6 6" />,
  'arrow-up': <path d="M12 19V5.5M6 11l6-6 6 6" />,
  'arrow-down': <path d="M12 5v13.5M6 13l6 6 6-6" />,

  // --- sound & media -----------------------------------------------------
  speaker: (
    <>
      <path d={SPEAKER_BODY} />
      <path d={SPEAKER_WAVES} />
    </>
  ),
  'sound-on': (
    <>
      <path d={SPEAKER_BODY} />
      <path d={SPEAKER_WAVES} />
    </>
  ),
  'sound-off': (
    <>
      <path d={SPEAKER_BODY} />
      <path d={OFF_X} />
    </>
  ),
  play: <path d="M8.5 6.3v11.4a1.1 1.1 0 0 0 1.66.94l9.1-5.7a1.1 1.1 0 0 0 0-1.88l-9.1-5.7A1.1 1.1 0 0 0 8.5 6.3z" />,
  pause: <path d="M9 6v12M15 6v12" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2.5" />,
  replay: (
    // "Go around again": a counter-clockwise loop whose head points left
    // (back to the start), so it never competes with the → next arrow.
    <path d="M5.9 9.5A7 7 0 1 0 12 6M14.5 3.5L12 6l2.5 2.5" />
  ),
  skip: (
    // 先跳過: hop over the dot, left -> right, like the frog on the path.
    <>
      <path d="M4 16.5Q11.5 1.5 19 16.5M19.7 12.1L19 16.5l-4-2.1" />
      <Dot x={11.5} y={18.6} r={1.6} />
    </>
  ),

  // --- choosing & checking -----------------------------------------------
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  confirm: (
    // 確定: the same check, closed in a circle = "this is my answer".
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8 12.3l2.8 2.8 5.2-5.6" />
    </>
  ),
  reselect: (
    // 重新選: an eraser lifting off a line. Children know "erase it and
    // choose again" from paper; it is a concrete object, not an abstract
    // arrow, so it never looks like undo (↩) or replay (↺).
    <>
      <path d="M13.9 4.6l5.5 5.5a1.6 1.6 0 0 1 0 2.26l-6.6 6.6a1.6 1.6 0 0 1-2.26 0l-5.5-5.5a1.6 1.6 0 0 1 0-2.26l6.6-6.6a1.6 1.6 0 0 1 2.26 0z" />
      <path d="M8.3 8.6l7.1 7.1" />
      <path d="M14.5 20.5h6" />
    </>
  ),
  undo: <path d="M8.5 13L4.5 9l4-4M4.5 9H14a5 5 0 0 1 0 10h-3" />,
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  minus: <path d="M5.5 12h13" />,
  swap: <path d="M5 8.5h13.5M15.5 5.5l3 3-3 3M19 15.5H5.5M8.5 12.5l-3 3 3 3" />,
  hint: (
    // 提示 = a raised hand. Pre-readers do not decode a lightbulb ("idea")
    // or a "?" glyph, but every Taiwanese kindergartner knows 舉手: you put
    // your hand up when you want the teacher's help. The icon shows the
    // child's own action, so pressing it means "I'd like some help", with
    // no sense of failure. Four single-stroke fingers (round caps = finger
    // tips) are the only way a hand stays legible at 24px with a 2.25 line.
    <path d="M9.1 13.6V7.2M9.1 13.6L7.8 12.3a1.55 1.55 0 0 0-2.3 2.1l3.4 4.3c1.1 1.4 2.6 2.3 4.4 2.3h.9a5.9 5.9 0 0 0 5.9-5.9V8.8M12.3 12.6V5.3M15.5 12.6V5.9" />
  ),
  eye: (
    // 示範 / look: an almond eye with a solid pupil, like the characters' eyes.
    <>
      <path d="M3.5 12C5.6 8 8.5 6 12 6s6.4 2 8.5 6c-2.1 4-5 6-8.5 6S5.6 16 3.5 12z" />
      <Dot x={12} y={12} r={2.6} />
    </>
  ),
  star: <path d={starPath(12, 12.7, 8.7, 4.2)} />,

  // --- packing tens --------------------------------------------------------
  box: (
    // 裝一箱: a closed box (a ten is packed).
    <path d="M12 3.8l8 3.6v9.2L12 20.2l-8-3.6V7.4zM4 7.4l8 3.6 8-3.6M12 11v9.2" />
  ),
  unbox: (
    // 拆開一箱: the same box, open, with ones coming out of it.
    <>
      <path d="M4.5 10.6L12 7.2l7.5 3.4M4.5 10.6L12 14l7.5-3.4v6.6L12 20.6l-7.5-3.4zM12 14v6.6" />
      <Dot x={9.4} y={3.9} r={1.5} />
      <Dot x={14.6} y={3.9} r={1.5} />
    </>
  ),

  // --- navigation & places in the app -------------------------------------
  home: <path d="M4 11.2L12 4.5l8 6.7M6.5 9.4V18a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2V9.4M10.25 20v-3.75a1.75 1.75 0 0 1 3.5 0V20" />,
  map: (
    // 地圖: a folded paper map with a little path on it.
    <>
      <path d="M3.5 6.8L9 4.5l6 2.3 5.5-2.3v12.7L15 19.5l-6-2.3-5.5 2.3z" />
      <path d="M9 4.5v12.7M15 6.8v12.7" />
    </>
  ),
  menu: <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />,
  settings: (
    // Two sliders, not a gear: calm, no spikes, and it is what the page holds.
    <>
      <path d="M4 8h2.5M11.5 8H20M4 16h8.5M17.5 16H20" />
      <circle cx="9" cy="8" r="2.5" />
      <circle cx="15" cy="16" r="2.5" />
    </>
  ),
  print: <path d="M7.5 8.5v-4h9v4M7.5 17H5.5a2 2 0 0 1-2-2v-4.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-2M7.5 13.5h9V20h-9z" />,
  page: (
    // 一頁: one sheet (the tall keyline) with a few lines of writing, the last one short.
    <>
      <rect x="5.5" y="3.5" width="13" height="17" rx="2" />
      <path d="M9 8.5h6M9 12h6M9 15.5h3.5" />
    </>
  ),
  lab: <path d="M9 3.5h6M10 3.5v5.8L5 17.7A1.9 1.9 0 0 0 6.7 20.5h10.6a1.9 1.9 0 0 0 1.7-2.8L14 9.3V3.5M7.3 15h9.4" />,
  'play-area': (
    // 遊樂場: a swing. Every 4-year-old knows a playground swing.
    <path d="M4 20.5L7.8 4.5h8.4l3.8 16M10 4.5v10.5M14 4.5v10.5M8.5 15h7" />
  ),
  tools: (
    <>
      <rect x="3.5" y="8" width="17" height="11.5" rx="2" />
      <path d="M9 8V5.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V8M3.5 13h17" />
    </>
  ),
  parent: (
    // 家長: a grown-up next to a child, head-and-shoulders only, no hair,
    // clothes or other gender cues.
    <>
      <circle cx="8.5" cy="7.3" r="3" />
      <path d="M3.5 20a5 5 0 0 1 10 0" />
      <circle cx="17.3" cy="12.4" r="2.2" />
      <path d="M14.4 20a2.9 2.9 0 0 1 5.8 0" />
    </>
  ),
  children: (
    // 幾個孩子: two children side by side, the same size (no one first), head-and-
    // shoulders only, like 家長: no hair, clothes or other gender cues.
    <>
      <circle cx="7.5" cy="9.2" r="2.6" />
      <path d="M3.3 20a4.2 4.2 0 0 1 8.4 0" />
      <circle cx="16.5" cy="9.2" r="2.6" />
      <path d="M12.3 20a4.2 4.2 0 0 1 8.4 0" />
    </>
  ),
  story: (
    // 故事: a little stage with curtains and a play triangle.
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M7.5 4.5c0 3-1.3 5.3-4 6.2M16.5 4.5c0 3 1.3 5.3 4 6.2" />
      <path d="M10.6 10.6v4.8a.6.6 0 0 0 .9.5l3.8-2.4a.6.6 0 0 0 0-1l-3.8-2.4a.6.6 0 0 0-.9.5z" />
    </>
  ),
  shoe: (
    // 數鞋: a simple sneaker, toe to the right (the way the path goes): tall
    // heel, laces sloping down to a round toe, a thick sole band.
    <>
      <path d="M4 17V7.6a1 1 0 0 1 1.3-.95L9 7.9l5.6 3.1c.75.4 1.5.7 2.3.9 2 .5 3.6 1.7 3.6 3.3V17a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
      <path d="M4 14.6h16.5M11 9.3l-.9 1.7M13.6 10.7l-.9 1.7" />
    </>
  ),
  footsteps: (
    // Two shoe prints (sole + heel), left then right, walking forward.
    <g fill="currentColor" stroke="none">
      <g transform="translate(7.7 14.4) rotate(-10)">
        <ellipse cx="0" cy="-2.2" rx="2.9" ry="3.8" />
        <ellipse cx="0" cy="3.9" rx="2.15" ry="1.85" />
      </g>
      <g transform="translate(16.3 9.6) rotate(10)">
        <ellipse cx="0" cy="-2.2" rx="2.9" ry="3.8" />
        <ellipse cx="0" cy="3.9" rx="2.15" ry="1.85" />
      </g>
    </g>
  ),
  break: (
    // 休息一下: a warm cup (not a moon: the moon belongs to the night sky).
    <path d="M5 9.5h11V14a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 14zM16 10.8h1.1a2.2 2.2 0 0 1 0 4.4H16M8.6 3.6c-.9 1 .9 1.7 0 2.8M12.4 3.6c-.9 1 .9 1.7 0 2.8M4 21h13" />
  ),
  mail: (
    // 意見回饋 › 用電子郵件寄出: a closed envelope (wide keyline).
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M4.5 7.2l7.5 5.6 7.5-5.6" />
    </>
  ),
  copy: (
    // 複製內容: two sheets, the copy in front (lower right).
    <>
      <rect x="9" y="8.5" width="11.5" height="12" rx="2" />
      <path d="M15 8.5V5.5a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2H9" />
    </>
  ),

  // --- reading & display preferences --------------------------------------
  zhuyin: (
    // ㄅ drawn as two strokes (丿 then 𠃌 with its hook), not a font glyph.
    <path d="M10.3 3.8L7 9.2M8.9 6.9h7.3c.5 0 .8.35.8.8v8c0 2.6-1.7 4.1-4.6 3.6" />
  ),
  'font-size': (
    // Aa: a big A and a small single-storey a (the way children learn to write it).
    <>
      <path d="M3.5 19L7.8 5.5 12.1 19M5.1 14.3h5.4" />
      <circle cx="17.2" cy="16" r="3" />
      <path d="M20.2 12.6V19" />
    </>
  ),
  'motion-on': (
    <>
      <circle cx={BALL.x} cy={BALL.y} r={BALL.r} />
      <path d="M6 8.6h3.4M3.5 12h5.9M6 15.4h3.4" />
    </>
  ),
  'motion-off': (
    <>
      <circle cx={BALL.x} cy={BALL.y} r={BALL.r} />
      <path d="M3.8 9.75l4.5 4.5M8.3 9.75l-4.5 4.5" />
    </>
  ),

  // --- the five places + the frog's shop ----------------------------------
  'place-path': (
    // 數鞋步道: equal stepping stones in a straight row with two hops from
    // stone to stone, left -> right: the number-line jumps the path is for.
    // (skip is ONE big hop over a dot; this is a rhythm of hops along a row.)
    <>
      <g fill="currentColor" stroke="none">
        <rect x="2.6" y="15.2" width="4.4" height="3" rx="1.2" />
        <rect x="9.8" y="15.2" width="4.4" height="3" rx="1.2" />
        <rect x="17" y="15.2" width="4.4" height="3" rx="1.2" />
      </g>
      <path d="M4.8 11.6C5.6 5.4 11.2 5.4 12 11.6M12 11.6c.8-6.2 6.4-6.2 7.2 0M17.1 9.7l2.1 1.9 1.5-2.4" />
    </>
  ),
  'place-night': (
    // 螢火蟲夜空: a crescent moon and fireflies.
    <>
      <path d="M10.09 5.56A7.5 7.5 0 1 0 18.26 14.89A6.3 6.3 0 0 1 10.09 5.56Z" />
      <Dot x={16.9} y={4.9} r={1.4} />
      <Dot x={20.1} y={8.4} r={1.4} />
    </>
  ),
  'place-warehouse': (
    // 熊熊倉庫: a wide shed with a big roll-up door.
    <path d="M3.5 10L12 4.5l8.5 5.5M5.5 9v9.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9M8.5 19.5V13h7v6.5M8.5 16.2h7" />
  ),
  'place-garden': (
    // 規律花園: flowers in a repeating round / tulip / round row.
    <>
      <path d="M3.5 20.5h17M5.5 20.5v-8M12 20.5v-8M18.5 20.5v-8" />
      <circle cx="5.5" cy="9.3" r="2.3" />
      <path d="M9.9 6.4v2.8a2.1 2.1 0 0 0 4.2 0V6.4l-1.05 1.05L12 6.4l-1.05 1.05z" />
      <circle cx="18.5" cy="9.3" r="2.3" />
    </>
  ),
  'place-town': (
    // 小鎮: two houses of different heights side by side.
    <>
      <path d="M3.5 13.2L8 9.3l4.5 3.9M4.9 12v8.5h6.2V12" />
      <path d="M12.6 20.5V8.2L16.4 5l3.9 3.2v12.3" />
      <path d="M2.8 20.5h18.4" />
      <Dot x={16.4} y={11} r={1.3} />
      <Dot x={16.4} y={15.4} r={1.3} />
    </>
  ),
  'place-shop': (
    // 小鞋店: a shop front with a scalloped awning.
    <path d="M6 4.5h12l2.5 5H3.5zM3.5 9.5a2.13 2.13 0 0 0 4.25 0 2.13 2.13 0 0 0 4.25 0 2.13 2.13 0 0 0 4.25 0 2.13 2.13 0 0 0 4.25 0M5 13v6.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V13M13.5 20.5v-4.6h3v4.6M7.3 14.8h3.4v2.6H7.3z" />
  ),
} satisfies Record<string, ReactNode>;

export type UiIconName = keyof typeof GLYPHS;

/** Every icon name, in showcase order. */
export const ALL_UI_ICONS = Object.keys(GLYPHS) as UiIconName[];

export interface UiIconProps {
  name: UiIconName;
  /** rendered width and height in CSS px (default 24) */
  size?: number;
  /** accessible name; omit when a visible label sits next to the icon */
  title?: string;
  className?: string;
}

export function UiIcon({ name, size = 24, title, className }: UiIconProps) {
  return (
    <svg
      className={className ? `ui-icon ${className}` : 'ui-icon'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={UI_ICON_STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-icon={name}
    >
      {GLYPHS[name]}
    </svg>
  );
}
