import { BallGroup } from '../../../components/math/BallGroup';
import { ITEM_WORDS, itemPhrase, type ItemKind } from '../../../components/math/Item';
import { TenFrame } from '../../../components/math/TenFrame';
import { Equation } from '../../../components/math/Equation';
import { Stepper, Segmented } from '../../../components/accessibility/Controls';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { useMotionAllowed, useSettings } from '../../settings/SettingsContext';
import { clamp } from '../../../engine/math/numbers';
import { dotGroups, partsExpression, type DotArrangement } from '../../../engine/math/numberSense';
import type { WidgetProps } from './types';
import './numberSense.css';

export const widgetType = 'dots';

export interface DotCardWidgetProps {
  /** number of dots (default 5) */
  count?: number;
  arrangement?: DotArrangement;
  /** item picture (default ball) */
  kind?: ItemKind;
  /** show the count stepper and arrangement buttons (default: on outside lessons) */
  controls?: boolean;
  /** arrangements offered when controls are on */
  arrangements?: DotArrangement[];
  min?: number;
  max?: number;
  /** offer the child-controlled 蓋起來 / 打開再看 button (default true) — never timed */
  coverable?: boolean;
  /** show part numbers under each group (e.g. 5 and 2) — never the total unless showEquation='full' */
  showParts?: boolean;
  /** show "5＋2" (parts) or "7＝5＋2" (full) under the card */
  showEquation?: 'none' | 'parts' | 'full';
  /** speak the total when the card is tapped (default: only outside lessons) */
  revealTotal?: boolean;
  seed?: number;
}

export interface DotCardState {
  count: number;
  arrangement: DotArrangement;
  /** the child switched on the group outlines */
  grouped: boolean;
  covered: boolean;
  /** covered and then looked again at least once */
  peeked: boolean;
  /** count or arrangement was changed */
  changed: boolean;
  [k: string]: unknown;
}

export const DOT_ARRANGEMENT_LABELS: Record<DotArrangement, string> = {
  dice: '骰子排法',
  frame: '十格板',
  line: '排一排',
  pairs: '兩個一組',
  scatter: '散開',
};

/**
 * 點數卡: a card of dots in dice / ten-frame / line / pairs / scattered
 * patterns. Children learn to see small groups (5 and 2 → 7) instead of
 * counting one by one. There is no timer: the child alone decides when to
 * cover the card and when to look again.
 */
export default function DotCardWidget({ props, state, setState, hintLevel, mode }: WidgetProps<DotCardWidgetProps>) {
  const { settings } = useSettings();
  const { assessment } = useSpeechScope();
  const motion = useMotionAllowed();
  const explore = mode === 'lab' || mode === 'toolbox';
  const min = props.min ?? 1;
  const max = props.max ?? 10;
  const arrangements = props.arrangements ?? ['dice', 'frame', 'line', 'pairs', 'scatter'];
  const controls = props.controls ?? explore;
  const coverable = props.coverable ?? true;
  const kind = props.kind ?? 'ball';
  const s: DotCardState = {
    count: clamp(props.count ?? 5, 0, max),
    arrangement: props.arrangement ?? (controls ? arrangements[0] : 'dice'),
    grouped: false,
    covered: false,
    peeked: false,
    changed: false,
    ...(state as Partial<DotCardState>),
  };
  const commit = (patch: Partial<DotCardState>) => setState({ ...s, ...patch });

  // Visual aid at hint level 3+: outline the small groups.
  const showOutlines = s.grouped || hintLevel >= 3;
  const groups = dotGroups(s.count, s.arrangement, showOutlines);
  const canGroup = dotGroups(s.count, s.arrangement, true).length > 1 && s.arrangement !== 'dice' && s.arrangement !== 'frame';
  // Part labels: on request, or demonstrate ONE part at hint level 4.
  const labelPart = (i: number) => (props.showParts ? groups.length > 1 : hintLevel >= 4 && i === 0 && groups.length > 1);
  const size = settings.largeButtons ? 40 : 34;
  const words = ITEM_WORDS[kind];
  const reveal = (props.revealTotal ?? explore) && !assessment;
  const cardSpeak = reveal ? `這裡有${itemPhrase(kind, s.count)}` : '點數卡';

  const renderGroups = () => {
    if (s.count === 0)
      return (
        <p className="empty-note">
          <Zh>一個點也沒有。</Zh>
        </p>
      );
    if (s.arrangement === 'frame') {
      const top = Math.min(5, s.count);
      return (
        <div className="dot-card__frame">
          <TenFrame solid={Math.min(10, s.count)} size={size} label={false} highlightEmpty={showOutlines} />
          {(props.showParts || hintLevel >= 4) && s.count > 5 && (
            <p className="dot-card__parts">
              <span className="dot-part-badge num" data-speak={`上面一排${top}個`} data-speak-kind="content">
                <Zh>{`上排 ${top}`}</Zh>
              </span>
              {props.showParts && (
                <span className="dot-part-badge num" data-speak={`下面一排${s.count - 5}個`} data-speak-kind="content">
                  <Zh>{`下排 ${s.count - 5}`}</Zh>
                </span>
              )}
            </p>
          )}
        </div>
      );
    }
    const sub = s.arrangement === 'dice' ? 'dice' : s.arrangement === 'pairs' ? 'column' : s.arrangement === 'scatter' ? 'scatter' : 'line';
    return groups.map((g, i) => (
      <div key={i} className={`dot-group ${showOutlines && groups.length > 1 && s.arrangement !== 'dice' ? 'is-outlined' : ''}`}>
        <BallGroup count={g} kind={kind} arrangement={sub} size={size} seed={(props.seed ?? 3) + s.count} groupLabel={false} />
        {labelPart(i) && (
          <span className="dot-part-badge num" data-speak={`這一組有${g}${words.measure}`} data-speak-kind="content">
            {g}
          </span>
        )}
      </div>
    ));
  };

  const equation =
    props.showEquation === 'full' ? partsExpression(dotGroups(s.count, s.arrangement, true), true) : props.showEquation === 'parts' ? partsExpression(dotGroups(s.count, s.arrangement, true)) : null;

  return (
    <div className="widget widget-dots">
      {controls && arrangements.length > 1 && (
        <Segmented
          legend="排法"
          options={arrangements.map((a) => ({ value: a, label: DOT_ARRANGEMENT_LABELS[a] }))}
          value={s.arrangement}
          onChange={(a) => commit({ arrangement: a, changed: true })}
        />
      )}

      <div
        className={`dot-card ${s.covered ? 'is-covered' : ''} ${motion ? 'can-animate' : ''}`}
        role="group"
        aria-label={s.covered ? '點數卡，蓋起來了' : '點數卡'}
        data-speak={s.covered ? '蓋起來了' : cardSpeak}
        data-speak-kind="content"
      >
        {s.covered ? (
          <div className="dot-card__cover">
            <Zh>蓋起來了</Zh>
          </div>
        ) : (
          <div className={`dot-card__groups dot-card__groups--${s.arrangement}`}>{renderGroups()}</div>
        )}
      </div>

      {equation && !s.covered && (
        <div className="math-card ns-equation">
          <Equation text={equation} size="lg" />
        </div>
      )}

      <div className="ns-actions">
        {canGroup && (
          <Button
            label={s.grouped ? '不分組' : '分組看看'}
            icon="eye"
            aria-pressed={s.grouped}
            onClick={() => commit({ grouped: !s.grouped })}
            size="lg"
          />
        )}
        {coverable && (
          <Button
            label={s.covered ? '打開再看' : '蓋起來'}
            icon={s.covered ? 'eye' : 'close'}
            onClick={() => commit(s.covered ? { covered: false, peeked: true } : { covered: true })}
            size="lg"
          />
        )}
      </div>

      {controls && (
        <Stepper
          label={`${words.name}的數量`}
          value={s.count}
          min={min}
          max={max}
          onChange={(v) => commit({ count: v, changed: true })}
          decreaseLabel="少一個"
          increaseLabel="多一個"
          size="lg"
        />
      )}
    </div>
  );
}
