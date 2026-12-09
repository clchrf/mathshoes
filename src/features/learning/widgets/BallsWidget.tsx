import { BallGroup, type Arrangement } from '../../../components/math/BallGroup';
import { ITEM_WORDS, type ItemKind } from '../../../components/math/Item';
import { Stepper, Segmented } from '../../../components/accessibility/Controls';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { Button } from '../../../components/accessibility/Button';
import { numberToChinese, clamp } from '../../../engine/math/numbers';
import { useSettings } from '../../settings/SettingsContext';
import type { WidgetProps } from './types';

export const widgetType = 'balls';

export interface BallsWidgetProps {
  initial?: number;
  min?: number;
  max?: number;
  /** show − / + buttons */
  controls?: boolean;
  /** each ball is a button that gets a check mark when counted */
  tapToCount?: boolean;
  /** arrangements the child can switch between (first = default) */
  arrangements?: Arrangement[];
  kind?: ItemKind;
  /** when to show the numeral: always, after every item was tapped, or never */
  showNumeral?: 'always' | 'after-count' | 'never';
}

const ARRANGEMENT_LABELS: Record<Arrangement, string> = {
  line: '排一排',
  frame: '十格排法',
  dice: '骰子排法',
  scatter: '散開',
  pairs: '兩個一組',
  column: '直直排',
};

export interface BallsState {
  count: number;
  arrangement: Arrangement;
  counted: number[];
  allCounted: boolean;
  changed: boolean;
  [k: string]: unknown;
}

/**
 * 圓球數量探索: add/remove balls with big − / + buttons (decrease LEFT,
 * increase RIGHT), tap balls one by one (one-to-one correspondence), switch
 * arrangements (the number never changes when only the layout changes).
 */
export default function BallsWidget({ props, state, setState, hintLevel }: WidgetProps<BallsWidgetProps>) {
  const { settings } = useSettings();
  const min = props.min ?? 0;
  const max = props.max ?? 10;
  const arrangements = props.arrangements ?? ['line'];
  const kind = props.kind ?? 'ball';
  const s: BallsState = {
    count: clamp(props.initial ?? 3, min, max),
    arrangement: arrangements[0],
    counted: [],
    allCounted: false,
    changed: false,
    ...(state as Partial<BallsState>),
  };
  const words = ITEM_WORDS[kind];
  const size = settings.largeButtons ? 56 : 46;

  const commit = (patch: Partial<BallsState>) => {
    const next = { ...s, ...patch };
    next.counted = next.counted.filter((i) => i < next.count);
    next.allCounted = next.count > 0 && next.counted.length === next.count;
    setState(next);
  };

  const tap = (i: number) => {
    const counted = s.counted.includes(i) ? s.counted.filter((x) => x !== i) : [...s.counted, i];
    commit({ counted });
  };

  // Hint level 4: demonstrate ONE tap (never the whole count).
  const demoOne = () => {
    const first = Array.from({ length: s.count }, (_, i) => i).find((i) => !s.counted.includes(i));
    if (first !== undefined) commit({ counted: [...s.counted, first] });
  };

  const showNumeral =
    props.showNumeral === 'never' ? false : props.showNumeral === 'after-count' ? s.allCounted || hintLevel >= 3 : true;

  return (
    <div className="widget widget-balls">
      {arrangements.length > 1 && (
        <Segmented
          legend="排法"
          options={arrangements.map((a) => ({ value: a, label: ARRANGEMENT_LABELS[a] }))}
          value={s.arrangement}
          onChange={(a) => commit({ arrangement: a, changed: true })}
        />
      )}

      <div className="widget__canvas">
        {s.count === 0 ? (
          <p className="empty-note" data-speak="一顆也沒有，就是零" data-speak-kind="content">
            <Zh>一顆也沒有。</Zh>
          </p>
        ) : (
          <BallGroup
            count={s.count}
            kind={kind}
            arrangement={s.arrangement}
            size={size}
            seed={s.count * 7 + 3}
            counted={props.tapToCount ? s.counted : []}
            onTapItem={props.tapToCount ? tap : undefined}
          />
        )}
      </div>

      {props.tapToCount && s.count > 0 && (
        <p className="widget__status" aria-live="polite">
          <Zh>{s.allCounted ? `每一${words.measure}都點過了！` : `已經點了${s.counted.length}${words.measure}`}</Zh>
        </p>
      )}

      {showNumeral && (
        <p className="big-number" data-speak={`${s.count}`} data-speak-kind="content" aria-live="polite">
          <span className="num">{s.count}</span>
          <span className="big-number__word">
            <Zh>{numberToChinese(s.count)}</Zh>
          </span>
        </p>
      )}

      {props.controls && (
        <Stepper
          label={`${words.name}的數量`}
          value={s.count}
          min={min}
          max={max}
          onChange={(v) => commit({ count: v, changed: true })}
          decreaseLabel="拿走一顆"
          increaseLabel="放進一顆"
          size="lg"
        />
      )}

      {props.tapToCount && hintLevel >= 4 && !s.allCounted && s.count > 0 && (
        <Button label="示範點一顆" icon="eye" variant="ghost" onClick={demoOne} />
      )}
    </div>
  );
}
