// Simple, consistent line icons (2.5px stroke, round caps). Decorative by
// default: the accessible name always comes from the visible text label.
// The original icons below keep their look everywhere, except 提示 (hint),
// which is always the raised hand from the pond world's set so the whole site
// has one hint icon; names that exist only
// in the pond world's icon set (src/components/icons/UiIcon.tsx) are drawn by
// UiIcon, so every page keeps the icons it always had.
import { UiIcon, type UiIconName } from '../icons/UiIcon';

type BaseIconName =
  | 'arrow-left'
  | 'arrow-right'
  | 'speaker'
  | 'pause'
  | 'play'
  | 'stop'
  | 'home'
  | 'settings'
  | 'check'
  | 'plus'
  | 'minus'
  | 'undo'
  | 'close'
  | 'menu'
  | 'print'
  | 'replay'
  | 'skip'
  | 'map'
  | 'lab'
  | 'play-area'
  | 'tools'
  | 'star'
  | 'box'
  | 'unbox'
  | 'eye'
  | 'swap'
  | 'arrow-up'
  | 'arrow-down';

export type IconName = BaseIconName | UiIconName;

const PATHS: Record<BaseIconName, string> = {
  'arrow-left': 'M15 5l-7 7 7 7M8 12h12',
  'arrow-right': 'M9 5l7 7-7 7M16 12H4',
  speaker: 'M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 5l12 7-12 7z',
  stop: 'M6 6h12v12H6z',
  home: 'M3 11l9-7 9 7M5 9.5V20h5v-6h4v6h5V9.5',
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 4v6M10 14v6',
  check: 'M4 12.5l5 5L20 6.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  close: 'M6 6l12 12M18 6L6 18',
  menu: 'M4 7h16M4 12h16M4 17h16',
  print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',
  replay: 'M4 12a8 8 0 108-8H8M8 1L5 4l3 3',
  skip: 'M5 5l8 7-8 7M17 5v14',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  lab: 'M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 006 21h12a1.7 1.7 0 001.5-2.5L14 9V3M7 15h10',
  'play-area': 'M12 3a9 9 0 100 18 9 9 0 000-18zM10 8.5l5 3.5-5 3.5z',
  tools: 'M3 7h18v13H3zM8 7V4h8v3M3 12h18',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z',
  box: 'M3 8l9-4 9 4v9l-9 4-9-4zM3 8l9 4 9-4M12 12v9',
  unbox: 'M3 10l9 4 9-4M3 10v8l9 4 9-4v-8M7 4l5 2 5-2',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  swap: 'M4 8h14l-4-4M20 16H6l4 4',
  'arrow-up': 'M5 11l7-7 7 7M12 4v16',
  'arrow-down': 'M5 13l7 7 7-7M12 20V4',
};

export function Icon({ name, size = 24, title }: { name: IconName; size?: number; title?: string }) {
  if (!(name in PATHS)) return <UiIcon name={name as UiIconName} size={size} title={title} className="icon" />;
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      aria-label={title}
      focusable="false"
    >
      <path d={PATHS[name as BaseIconName]} />
    </svg>
  );
}
