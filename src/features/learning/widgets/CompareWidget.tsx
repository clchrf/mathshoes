import { BallGroup, type Arrangement } from '../../../components/math/BallGroup';
import { Item, ITEM_WORDS, itemPhrase, type ItemKind } from '../../../components/math/Item';
import { Stepper } from '../../../components/accessibility/Controls';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { clamp } from '../../../engine/math/numbers';
import { pairUp } from '../../../engine/math/numberSense';
import type { WidgetProps } from './types';
import './numberSense.css';

export const widgetType = 'compare';

export type ItemSize = 'small' | 'medium' | 'large';

export interface CompareSide {
  count?: number;
  size?: ItemSize;
  /** 0.5 = tight … 2.5 = spread out */
  spacing?: number;
  arrangement?: Extract<Arrangement, 'line' | 'scatter' | 'pairs' | 'column'>;
  seed?: number;
}

export interface CompareWidgetProps {
  left?: CompareSide;
  right?: CompareSide;
  kind?: ItemKind;
  /** count steppers for both sides (default: on outside lessons) */
  controls?: boolean;
  /** when the one-to-one 配對 tool is offered (default 'hint' = from hint level 3) */
  pairButton?: 'always' | 'hint' | 'never';
  /** show the relation in words, live (default: on outside lessons) */
  showRelation?: boolean;
  max?: number;
}

export interface CompareState {
  left: number;
  right: number;
  /** 'left' | 'same' | 'right' — for goals */
  relation: string;
  pairing: boolean;
  pairsShown: number;
  /** every possible pair has been drawn */
  paired: boolean;
  /** lab: which preset layout is shown */
  layout: number;
  changed: boolean;
  [k: string]: unknown;
}

const SIZES: Record<ItemSize, number> = { small: 22, medium: 32, large: 44 };

/** Lab presets: size and spacing vary so space taken ≠ how many. */
const PRESETS: Array<{ left: CompareSide; right: CompareSide }> = [
  { left: { size: 'medium', spacing: 1 }, right: { size: 'medium', spacing: 1 } },
  { left: { size: 'large', spacing: 2.5 }, right: { size: 'small', spacing: 0.5 } },
  { left: { size: 'small', spacing: 0.5 }, right: { size: 'large', spacing: 2.5 } },
  { left: { size: 'medium', spacing: 1, arrangement: 'scatter', seed: 3 }, right: { size: 'medium', spacing: 1, arrangement: 'line' } },
];

const RELATION_TEXT: Record<string, string> = {
  left: '左邊比較多',
  same: '兩邊一樣多',
  right: '右邊比較多',
};

/**
 * 數量比較: two sets side by side (left set ↔ 左邊 option, right set ↔ 右邊).
 * Size, spacing and arrangement differ so the child cannot judge by the
 * space a set takes. The one-to-one pairing tool lines the items up and the
 * child adds the pairs one by one.
 */
export default function CompareWidget({ props, state, setState, hintLevel, mode }: WidgetProps<CompareWidgetProps>) {
  const { assessment } = useSpeechScope();
  const motion = useMotionAllowed();
  const explore = mode === 'lab' || mode === 'toolbox';
  const max = props.max ?? 10;
  const kind = props.kind ?? 'ball';
  const controls = props.controls ?? explore;
  const showRelation = (props.showRelation ?? explore) && !assessment;
  const words = ITEM_WORDS[kind];

  const leftInit = clamp(props.left?.count ?? 6, 0, max);
  const rightInit = clamp(props.right?.count ?? 7, 0, max);
  const base: CompareState = {
    left: leftInit,
    right: rightInit,
    relation: pairUp(leftInit, rightInit).more,
    pairing: false,
    pairsShown: 0,
    paired: false,
    layout: controls ? 1 : 0,
    changed: false,
  };
  const s: CompareState = { ...base, ...(state as Partial<CompareState>) };
  const pairing = pairUp(s.left, s.right);

  const commit = (patch: Partial<CompareState>) => {
    const next = { ...s, ...patch };
    const p = pairUp(next.left, next.right);
    next.relation = p.more;
    next.pairsShown = clamp(next.pairsShown, 0, p.pairs);
    next.paired = next.pairing && next.pairsShown >= p.pairs;
    setState(next);
  };

  const preset = controls ? PRESETS[s.layout % PRESETS.length] : null;
  const sideSpec = (side: 'left' | 'right'): CompareSide => ({ ...(preset ? preset[side] : {}), ...(controls ? {} : props[side]) });

  const pairOffered = props.pairButton === 'always' || (props.pairButton !== 'never' && (hintLevel >= 3 || explore));
  const reveal = explore && !assessment;

  const renderSide = (side: 'left' | 'right') => {
    const spec = sideSpec(side);
    const count = s[side];
    const name = side === 'left' ? '左邊' : '右邊';
    return (
      <section
        className={`compare__side compare__side--${side}`}
        aria-label={name}
        data-speak={reveal ? `${name}有${itemPhrase(kind, count)}` : name}
        data-speak-kind="content"
      >
        <h3 className="compare__label">
          <Zh>{name}</Zh>
        </h3>
        <div className="compare__items">
          {count === 0 ? (
            <p className="muted">
              <Zh>一個也沒有</Zh>
            </p>
          ) : (
            <BallGroup
              count={count}
              kind={kind}
              arrangement={spec.arrangement ?? 'line'}
              size={SIZES[spec.size ?? 'medium']}
              spacing={spec.spacing ?? 1}
              seed={spec.seed ?? (side === 'left' ? 2 : 5)}
              ringCount={side === 'right' ? count : 0}
              groupLabel={false}
            />
          )}
        </div>
      </section>
    );
  };

  const rows = Math.max(s.left, s.right);
  const renderPairs = () => (
    <div className={`pair-view ${motion ? 'can-animate' : ''}`} role="group" aria-label="一個對一個配對">
      <div className="pair-view__head" aria-hidden="true">
        <Zh>左邊</Zh>
        <span />
        <Zh>右邊</Zh>
      </div>
      {Array.from({ length: rows }, (_, i) => {
        const hasL = i < s.left;
        const hasR = i < s.right;
        const linked = hasL && hasR && i < s.pairsShown;
        return (
          <div key={i} className={`pair-row ${linked ? 'is-linked' : ''}`}>
            <span className={`pair-slot ${hasL ? '' : 'is-empty'}`}>{hasL && <Item kind={kind} size={28} />}</span>
            <span className="pair-link" aria-hidden="true">
              {linked && <span className="pair-link__line" />}
            </span>
            <span className={`pair-slot ${hasR ? '' : 'is-empty'}`}>{hasR && <Item kind={kind} variant="ring" size={28} />}</span>
          </div>
        );
      })}
      <p className="widget__status" aria-live="polite">
        <Zh>{s.paired ? `配好了${s.pairsShown}對，每一對都連起來了。` : `已經配了${s.pairsShown}對`}</Zh>
      </p>
    </div>
  );

  return (
    <div className="widget widget-compare">
      {s.pairing ? (
        renderPairs()
      ) : (
        <div className="compare">
          {renderSide('left')}
          {renderSide('right')}
        </div>
      )}

      {showRelation && (
        <p className="relation-chip" aria-live="polite" data-speak={RELATION_TEXT[s.relation]} data-speak-kind="content">
          <Zh>{RELATION_TEXT[s.relation]}</Zh>
        </p>
      )}

      <div className="ns-actions">
        {s.pairing ? (
          <>
            <Button label="配一對" icon="plus" onClick={() => commit({ pairsShown: s.pairsShown + 1 })} disabled={s.pairsShown >= pairing.pairs} size="lg" />
            <Button label="全部配好" icon="check" onClick={() => commit({ pairsShown: pairing.pairs })} disabled={s.pairsShown >= pairing.pairs} />
            <Button label="回到原來的樣子" icon="undo" variant="ghost" onClick={() => commit({ pairing: false, pairsShown: 0 })} />
          </>
        ) : (
          pairOffered &&
          (hintLevel >= 4 && props.pairButton !== 'always' ? (
            <Button label="示範配一對" icon="eye" onClick={() => commit({ pairing: true, pairsShown: 1 })} size="lg" />
          ) : (
            <Button label="一個對一個配對" icon="swap" onClick={() => commit({ pairing: true, pairsShown: 0 })} size="lg" />
          ))
        )}
        {controls && !s.pairing && <Button label="換一種擺法" icon="replay" variant="ghost" onClick={() => commit({ layout: s.layout + 1, changed: true })} />}
      </div>

      {controls && (
        <div className="compare__steppers">
          <Stepper label={`左邊的${words.name}`} value={s.left} min={0} max={max} onChange={(v) => commit({ left: v, changed: true })} decreaseLabel="少一個" increaseLabel="多一個" />
          <Stepper label={`右邊的${words.name}`} value={s.right} min={0} max={max} onChange={(v) => commit({ right: v, changed: true })} decreaseLabel="少一個" increaseLabel="多一個" />
        </div>
      )}
    </div>
  );
}
