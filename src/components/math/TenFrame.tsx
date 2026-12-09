import { useSpeechScope } from '../speech/SpeechProvider';
import { Item } from './Item';

export interface TenFrameProps {
  /** number of solid items (filled first, left→right, top row first) */
  solid: number;
  /** number of ring items after the solid ones */
  ring?: number;
  /** 10 (ten-frame) or 5 (five-frame) */
  cells?: 5 | 10;
  size?: number;
  /** make empty/filled cells buttons */
  onCellClick?: (index: number) => void;
  label?: string | false;
  /** highlight these empty cells (hint: "these are still empty") */
  highlightEmpty?: boolean;
}

/**
 * Ten-frame (2×5) or five-frame (1×5). Solid vs ring items show the two
 * addends without relying on colour. Filling order follows textbook
 * convention: top row left→right, then bottom row.
 */
export function TenFrame({ solid, ring = 0, cells = 10, size = 44, onCellClick, label, highlightEmpty }: TenFrameProps) {
  const { assessment } = useSpeechScope();
  const filled = solid + ring;
  const empty = Math.max(0, cells - filled);
  const name = cells === 10 ? '十格板' : '五格板';
  const autoLabel = assessment ? `${name}` : `${name}：裝了${Math.min(filled, cells)}個，還有${empty}格是空的`;
  const finalLabel = label === false ? undefined : (label ?? autoLabel);
  return (
    <div
      className={`ten-frame ten-frame--${cells}`}
      role={onCellClick ? 'group' : 'img'}
      aria-label={finalLabel}
      data-speak={finalLabel}
      data-speak-kind="content"
      style={{ gridTemplateColumns: `repeat(5, ${size + 12}px)` }}
    >
      {Array.from({ length: cells }, (_, i) => {
        const content =
          i < solid ? <Item kind="ball" size={size} /> : i < filled ? <Item kind="ball" variant="ring" size={size} /> : null;
        const isEmpty = i >= filled;
        const cls = `ten-frame__cell ${isEmpty && highlightEmpty ? 'is-hinted' : ''}`;
        if (onCellClick) {
          return (
            <button
              key={i}
              type="button"
              className={cls}
              aria-label={isEmpty ? '空格' : '有圓球的格子'}
              data-speak={isEmpty ? '空格' : '圓球'}
              data-speak-kind="content"
              onClick={() => onCellClick(i)}
              style={{ width: size + 12, height: size + 12 }}
            >
              {content}
            </button>
          );
        }
        return (
          <span key={i} className={cls} style={{ width: size + 12, height: size + 12 }}>
            {content}
          </span>
        );
      })}
    </div>
  );
}
