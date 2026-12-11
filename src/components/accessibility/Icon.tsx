// The icon every button and control uses. The drawings live in the v2 UI icon
// set (src/components/icons/UiIcon.tsx: 24 grid, 2.25 line, round caps,
// currentColor). Decorative by default: the accessible name always comes from
// the visible text label; pass `title` only when an icon stands alone.
import { UiIcon, type UiIconName } from '../icons/UiIcon';

/**
 * The v1 names (each is also a v2 name: same meaning, new drawing) plus every
 * v2 name. Listing the v1 names here keeps old callers honest: if UiIcon ever
 * renames one, `<UiIcon name={name}>` below stops compiling.
 * Note: `hint` is now a raised hand (舉手), not a lightbulb.
 */
export type IconName =
  | 'arrow-left'
  | 'arrow-right'
  | 'speaker'
  | 'pause'
  | 'play'
  | 'stop'
  | 'hint'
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
  | 'arrow-down'
  | UiIconName;

export function Icon({ name, size = 24, title }: { name: IconName; size?: number; title?: string }) {
  return <UiIcon name={name} size={size} title={title} className="icon" />;
}
