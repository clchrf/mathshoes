import { useMemo } from 'react';
import { Item, ITEM_WORDS, itemPhrase, type ItemKind, type ItemVariant } from './Item';
import { useSpeechScope } from '../speech/SpeechProvider';

export type Arrangement = 'line' | 'frame' | 'dice' | 'scatter' | 'pairs' | 'column';

/** Deterministic pseudo-random generator so scatter layouts are stable. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Grid-cell positions (in %) for scattered items, no overlaps. */
export function scatterCols(count: number): number {
  return Math.min(5, Math.max(3, Math.ceil(Math.sqrt(count * 1.5))));
}
export function scatterRows(count: number): number {
  return Math.max(3, Math.ceil(count / scatterCols(count)) + 1);
}
export function scatterPositions(count: number, seed = 1): Array<{ x: number; y: number; row: number; col: number }> {
  const cols = scatterCols(count);
  const rows = scatterRows(count);
  const rand = mulberry32(seed);
  const cells = Array.from({ length: cols * rows }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.slice(0, count).map((c) => {
    const col = c % cols;
    const row = Math.floor(c / cols);
    return {
      x: ((col + 0.5 + (rand() - 0.5) * 0.16) / cols) * 100,
      y: ((row + 0.5 + (rand() - 0.5) * 0.16) / rows) * 100,
      row,
      col,
    };
  });
}

/** Dice/domino-style patterns that support conceptual subitizing (e.g. 7 = 5 + 2). */
const DICE: Record<number, Array<[number, number]>> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

export interface BallGroupProps {
  count: number;
  kind?: ItemKind;
  arrangement?: Arrangement;
  /** item size in px (before large-button scaling) */
  size?: number;
  /** spacing multiplier: 1 = normal, 2 = spread out, 0.5 = tight */
  spacing?: number;
  seed?: number;
  /** how many of the items use the 'ring' variant (shown last) */
  ringCount?: number;
  /** indices marked as counted (one-to-one correspondence) */
  counted?: number[];
  /** make each item a button (tap to mark counted) */
  onTapItem?: (index: number) => void;
  /** accessible label for the whole group; set false in exploration tasks to avoid leaking totals */
  groupLabel?: string | false;
  className?: string;
}

/**
 * A set of countable items. In lesson mode the group speaks its total when
 * clicked ("這裡有五顆圓球"). Inside SpeechScope(assessment) it never speaks
 * or exposes the total — single items just say their name.
 */
export function BallGroup({
  count,
  kind = 'ball',
  arrangement = 'line',
  size = 40,
  spacing = 1,
  seed = 1,
  ringCount = 0,
  counted = [],
  onTapItem,
  groupLabel,
  className,
}: BallGroupProps) {
  const { assessment } = useSpeechScope();
  const words = ITEM_WORDS[kind];
  const positions = useMemo(() => (arrangement === 'scatter' ? scatterPositions(count, seed) : []), [arrangement, count, seed]);
  const label = groupLabel === false || assessment ? undefined : (groupLabel ?? `這裡有${itemPhrase(kind, count)}`);
  const gap = Math.round(8 * spacing);
  const countedSet = new Set(counted);

  const renderItem = (i: number) => {
    const variant: ItemVariant = i >= count - ringCount ? 'ring' : 'solid';
    const isCounted = countedSet.has(i);
    const visual = <Item kind={kind} variant={variant} size={size} counted={isCounted} />;
    if (onTapItem) {
      return (
        <button
          type="button"
          className={`item-btn ${isCounted ? 'is-counted' : ''}`}
          aria-pressed={isCounted}
          aria-label={`${words.name}${isCounted ? '，已點過' : ''}`}
          data-speak={words.name}
          data-speak-kind="content"
          onClick={() => onTapItem(i)}
        >
          {visual}
        </button>
      );
    }
    return <span className="item-static">{visual}</span>;
  };

  const common = {
    className: ['ball-group', `ball-group--${arrangement}`, className].filter(Boolean).join(' '),
    role: label && !onTapItem ? 'img' : 'group',
    'aria-label': label ?? (onTapItem ? `${words.name}` : undefined),
    'data-speak': label,
    'data-speak-kind': 'content',
  } as const;

  if (arrangement === 'scatter') {
    // Each grid cell is at least one item (or its 48px button) wide, so items never overlap.
    const cols = scatterCols(count);
    const rows = scatterRows(count);
    const cell = Math.max(size, onTapItem ? 48 : 0) + 20;
    return (
      <div {...common} style={{ position: 'relative', width: '100%', minWidth: cols * cell, maxWidth: cols * (size + 16) * Math.max(1, spacing), height: rows * cell * Math.max(1, spacing * 0.9) }}>
        {positions.map((p, i) => (
          <span key={i} style={{ position: 'absolute', left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}>
            {renderItem(i)}
          </span>
        ))}
      </div>
    );
  }

  if (arrangement === 'dice' && count <= 10) {
    // up to 6: one dice face; 7–10: a full 5 face plus the rest (5 as anchor)
    const faces = count <= 6 ? [count] : [5, count - 5];
    let index = 0;
    return (
      <div {...common} style={{ display: 'flex', gap: gap * 3, flexWrap: 'wrap', justifyContent: 'center' }}>
        {faces.map((n, f) => (
          <div key={f} className="dice-face" style={{ display: 'grid', gridTemplateColumns: `repeat(3, ${size}px)`, gridTemplateRows: `repeat(3, ${size}px)`, gap }}>
            {DICE[n].map(([c, r]) => {
              const i = index++;
              return (
                <span key={i} style={{ gridColumn: c + 1, gridRow: r + 1 }}>
                  {renderItem(i)}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  const columns = arrangement === 'frame' ? 5 : arrangement === 'pairs' ? 2 : arrangement === 'column' ? 1 : undefined;
  if (columns) {
    const style =
      arrangement === 'pairs'
        ? { display: 'grid', gridAutoFlow: 'column' as const, gridTemplateRows: `repeat(2, ${size}px)`, gap }
        : { display: 'grid', gridTemplateColumns: `repeat(${columns}, ${size}px)`, gap };
    return (
      <div {...common} style={style}>
        {Array.from({ length: count }, (_, i) => (
          <span key={i}>{renderItem(i)}</span>
        ))}
      </div>
    );
  }

  return (
    <div {...common} style={{ display: 'flex', flexWrap: 'wrap', gap, alignItems: 'center' }}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i}>{renderItem(i)}</span>
      ))}
    </div>
  );
}
