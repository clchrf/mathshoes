// Countable objects. Two visual variants so two sets can be told apart
// without relying on colour: 'solid' (filled) and 'ring' (outlined, with a dot).
import { FROG as FROG_PALETTE, NEUTRAL } from '../../design/palette';

export type ItemKind = 'ball' | 'apple' | 'leaf' | 'cookie' | 'counter';
export type ItemVariant = 'solid' | 'ring';

const INK = NEUTRAL.ink;
const FROG = FROG_PALETTE.body;
/** mid-green edge on solid balls: 3.4:1 against white (WCAG 1.4.11), softer than black */
export const BALL_EDGE = FROG_PALETTE.rim;
/** the second group's ring and dot (hollow + dot): 5.2:1 */
export const BALL_RING = FROG_PALETTE.deep;
const DARK = BALL_RING;
const WHITE = NEUTRAL.surface;

export const ITEM_WORDS: Record<ItemKind, { name: string; measure: string }> = {
  ball: { name: '圓球', measure: '顆' },
  apple: { name: '蘋果', measure: '顆' },
  leaf: { name: '荷葉', measure: '片' },
  cookie: { name: '餅乾', measure: '片' },
  counter: { name: '方塊', measure: '個' },
};

/** "這裡有五顆圓球" style phrase (numbers become words in speech automatically). */
export function itemPhrase(kind: ItemKind, n: number): string {
  const w = ITEM_WORDS[kind];
  return `${n}${w.measure}${w.name}`;
}

export function Item({ kind = 'ball', variant = 'solid', size = 40, counted = false }: { kind?: ItemKind; variant?: ItemVariant; size?: number; counted?: boolean }) {
  const fill = variant === 'solid' ? FROG : WHITE;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false" className="item-svg">
      {kind === 'ball' &&
        (variant === 'solid' ? (
          <circle cx={20} cy={20} r={16} fill={FROG} stroke={BALL_EDGE} strokeWidth={2} />
        ) : (
          <circle cx={20} cy={20} r={15.5} fill={WHITE} stroke={DARK} strokeWidth={3} />
        ))}
      {kind === 'counter' && <rect x={5} y={5} width={30} height={30} rx={6} fill={fill} stroke={INK} strokeWidth={2.5} />}
      {kind === 'apple' && (
        <g>
          <path d="M20 12c-4-3-13-2-13 9 0 8 6 14 9 14 2 0 3-1 4-1s2 1 4 1c3 0 9-6 9-14 0-11-9-12-13-9z" fill={fill} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M20 12c0-3 1-6 3-7" fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
          <path d="M22 8c3-3 7-2 8-1-2 3-5 3-8 1z" fill={INK} />
        </g>
      )}
      {kind === 'leaf' && (
        <path d="M20 4a16 16 0 1016 16H20z" fill={fill} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      )}
      {kind === 'cookie' && (
        <g>
          <circle cx={20} cy={20} r={16} fill={variant === 'solid' ? FROG_PALETTE.soft : WHITE} stroke={INK} strokeWidth={2.5} />
          <circle cx={14} cy={15} r={2.2} fill={INK} />
          <circle cx={25} cy={14} r={2.2} fill={INK} />
          <circle cx={19} cy={24} r={2.2} fill={INK} />
          <circle cx={27} cy={25} r={2.2} fill={INK} />
        </g>
      )}
      {variant === 'ring' && kind !== 'cookie' && <circle cx={20} cy={kind === 'apple' ? 23 : 20} r={4} fill={kind === 'ball' ? DARK : INK} />}
      {counted && <path d="M12 21l6 6 11-13" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
