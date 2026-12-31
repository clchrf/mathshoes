import { FROG as FROG_PALETTE, NEUTRAL } from '../../../design/palette';

import { BALL_EDGE } from '../../../components/math/Item';
import { useId } from 'react';
import { ChoiceGroup, Segmented, Stepper } from '../../../components/accessibility/Controls';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { useMotionAllowed } from '../../settings/SettingsContext';
import { clamp } from '../../../engine/math/numbers';
import {
  rowExtent,
  rowLayout,
  rowRelation,
  SIZE_LEVELS,
  SPACING_LEVELS,
  type RowArrangement,
  type RowLayout,
  type RowStyle,
} from '../../../engine/math/numberSense';
import type { WidgetProps } from './types';
import './numberSense.css';

export const widgetType = 'conservation';

export interface ConservationWidgetProps {
  /** balls in the top row (default 5) */
  top?: number;
  /** balls in the bottom row (default 5) */
  bottom?: number;
  /** fixed look of the top row */
  topStyle?: Partial<RowStyle>;
  /** starting look of the bottom row (the one the child changes) */
  bottomStyle?: Partial<RowStyle>;
  /** spacing / size / arrangement buttons for the bottom row (default true) */
  controls?: boolean;
  /** 拿走一顆 / 放進一顆 for the bottom row (default: on outside lessons) */
  countControl?: boolean;
  /** guided: predict first, then check and see the explanation (default: on in lessons) */
  predict?: boolean;
  /** free exploration: show the relation live (default: on outside lessons) */
  live?: boolean;
}

export interface ConservationState {
  top: number;
  bottom: number;
  arrangement: RowArrangement;
  spacing: number;
  size: number;
  /** 'top' | 'same' | 'bottom' — for goals */
  relation: string;
  changed: boolean;
  /** prediction: selected (not yet confirmed) and confirmed */
  selected: string | null;
  predicted: string | null;
  /** pairing lines drawn and explanation shown */
  explained: boolean;
  rounds: number;
  [k: string]: unknown;
}

const ARRANGEMENT_LABELS: Record<RowArrangement, string> = {
  line: '排一排',
  scatter: '散開',
  pairs: '兩個一組',
  circle: '圍成一圈',
};

export const PREDICT_OPTIONS = [
  { value: 'top', label: '上面比較多' },
  { value: 'same', label: '一樣多' },
  { value: 'bottom', label: '下面比較多' },
];
const RELATION_TEXT: Record<string, string> = { top: '上面比較多', same: '上面和下面一樣多', bottom: '下面比較多' };

const FROG = FROG_PALETTE.body;
const DARK = FROG_PALETTE.deep;
const INK = NEUTRAL.ink;
const GREY = '#A8ACA4';
const LINK_GAP = 70;
const MIN_W = 560;

/** − level + with visible words: decrease LEFT, increase RIGHT (no slider, no drag). */
function LevelStepper({ label, value, max, onChange, decreaseLabel, increaseLabel }: { label: string; value: number; max: number; onChange: (v: number) => void; decreaseLabel: string; increaseLabel: string }) {
  const id = useId();
  return (
    <div className="stepper stepper--lg level-stepper" role="group" aria-labelledby={id}>
      <span id={id} className="stepper__label">
        <Zh>{label}</Zh>
      </span>
      <div className="stepper__controls">
        <Button label={decreaseLabel} icon="minus" disabled={value <= 1} onClick={() => onChange(value - 1)} />
        <span className="level-pips" role="img" aria-label={`${label}：第${value}級，共${max}級`}>
          {Array.from({ length: max }, (_, i) => (
            <span key={i} className={`level-pip ${i < value ? 'is-on' : ''}`} />
          ))}
        </span>
        <Button label={increaseLabel} icon="plus" disabled={value >= max} onClick={() => onChange(value + 1)} />
      </div>
    </div>
  );
}

function Balls({ layout, dy, variant, motion, ring }: { layout: RowLayout; dy: number; variant: 'solid' | 'ring'; motion: boolean; ring?: Set<number> }) {
  const r = layout.radius;
  return (
    <g>
      {layout.points.map((p, i) => (
        <g key={i} className={`cons-ball ${motion ? 'can-animate' : ''}`} style={{ transform: `translate(${p.x}px, ${p.y + dy}px)` }}>
          {variant === 'solid' ? (
            <circle r={r - 1} fill={FROG} stroke={BALL_EDGE} strokeWidth={2} />
          ) : (
            <>
              <circle r={r - 1.5} fill={NEUTRAL.surface} stroke={DARK} strokeWidth={3} />
              <circle r={Math.max(3, r * 0.24)} fill={DARK} />
            </>
          )}
          {ring?.has(i) && <circle r={r + 6} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="5 4" />}
        </g>
      ))}
    </g>
  );
}

/**
 * 數量守恆實驗室: two rows of balls. The child changes the spacing, size and
 * arrangement of the bottom row with buttons, predicts which row has more,
 * then checks by pairing the balls one-to-one. Changing how a row looks
 * never changes how many balls there are.
 */
export default function ConservationWidget({ props, state, setState, hintLevel, mode }: WidgetProps<ConservationWidgetProps>) {
  const { assessment } = useSpeechScope();
  const motion = useMotionAllowed();
  const explore = mode === 'lab' || mode === 'toolbox';
  const controls = props.controls ?? true;
  const countControl = props.countControl ?? explore;
  const predict = (props.predict ?? !explore) && mode !== 'assessment';
  const live = (props.live ?? explore) && !assessment;

  const topInit = clamp(props.top ?? 5, 0, 10);
  const bottomInit = clamp(props.bottom ?? 5, 0, 10);
  const base: ConservationState = {
    top: topInit,
    bottom: bottomInit,
    arrangement: props.bottomStyle?.arrangement ?? 'line',
    spacing: props.bottomStyle?.spacing ?? 2,
    size: props.bottomStyle?.size ?? 2,
    relation: rowRelation(topInit, bottomInit),
    changed: false,
    selected: null,
    predicted: null,
    explained: false,
    rounds: 0,
  };
  const s: ConservationState = { ...base, ...(state as Partial<ConservationState>) };

  const commit = (patch: Partial<ConservationState>) => {
    const next = { ...s, ...patch };
    next.relation = rowRelation(next.top, next.bottom);
    setState(next);
  };
  /** the row changed: a new round starts (prediction and check are cleared) */
  const change = (patch: Partial<ConservationState>) =>
    commit({ ...patch, changed: true, ...(predict ? { selected: null, predicted: null, explained: false, rounds: s.explained ? s.rounds + 1 : s.rounds } : {}) });

  const topStyle: RowStyle = { arrangement: 'line', spacing: 2, size: 2, ...props.topStyle };
  const bottomStyle: RowStyle = { arrangement: s.arrangement, spacing: s.spacing, size: s.size };
  const topL = rowLayout(s.top, topStyle, 1);
  const botL = rowLayout(s.bottom, bottomStyle, 7);
  const W = Math.max(MIN_W, topL.width, botL.width);
  const botY = topL.height + LINK_GAP;
  const H = botY + botL.height;
  const pairs = Math.min(s.top, s.bottom);

  // Lines: all pairs once checked (or in live mode on request); one pair at hint 4 (demonstrate one part).
  const lineCount = s.explained ? pairs : hintLevel >= 4 ? Math.min(1, pairs) : 0;
  const unmatchedTop = new Set<number>(s.explained ? Array.from({ length: s.top }, (_, i) => i).filter((i) => i >= pairs) : []);
  const unmatchedBottom = new Set<number>(s.explained ? Array.from({ length: s.bottom }, (_, i) => i).filter((i) => i >= pairs) : []);
  const showPredict = predict && !s.explained && (s.changed || !controls);
  const canCheck = predict ? s.predicted !== null : true;

  const explanation = () => {
    const rel = s.relation;
    const looksLonger = rowExtent(botL) > rowExtent(topL) + 1 ? 'bottom' : rowExtent(topL) > rowExtent(botL) + 1 ? 'top' : null;
    const lines: string[] = [];
    if (rel === 'same') {
      lines.push('每一顆都有配對，上面和下面一樣多。');
      lines.push('圓球只是換了位置，沒有多也沒有少。');
    } else {
      const more = rel === 'top' ? '上面' : '下面';
      lines.push(`${more}有${Math.abs(s.top - s.bottom)}顆沒有配對，所以${more}比較多。`);
      if (looksLonger && looksLonger !== rel) lines.push(`${looksLonger === 'top' ? '上面' : '下面'}看起來比較長，可是圓球比較少。`);
    }
    if (predict && s.predicted) lines.push(s.predicted === rel ? '和你猜的一樣。' : '檢查以後，我們就知道了。');
    return lines;
  };

  const label = (y: number) => ({ top: `${(y / H) * 100}%` });

  return (
    <div className="widget widget-conservation">
      <div className="cons-board">
        <div className="cons-labels" aria-hidden="true">
          <span className="cons-label" style={label(topL.height / 2)}>
            <Zh>上面</Zh>
          </span>
          <span className="cons-label" style={label(botY + botL.height / 2)}>
            <Zh>下面</Zh>
          </span>
        </div>
        <svg
          className="cons-svg"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMinYMin meet"
          role="img"
          aria-label={s.explained ? `上面一排和下面一排，配對線連起來了` : '上面一排圓球，下面一排圓球'}
          data-speak={s.explained || live ? `上面${s.top}顆，下面${s.bottom}顆` : '上面一排圓球，下面一排圓球'}
          data-speak-kind="content"
        >
          {hintLevel >= 3 &&
            !s.explained &&
            topL.points.map((p, i) => <line key={`g${i}`} x1={p.x} y1={p.y + topL.radius} x2={p.x} y2={botY} stroke={GREY} strokeWidth={2} strokeDasharray="3 6" />)}
          {Array.from({ length: lineCount }, (_, i) => (
            <line key={`l${i}`} x1={topL.points[i].x} y1={topL.points[i].y + topL.radius} x2={botL.points[i].x} y2={botL.points[i].y + botY - botL.radius} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          ))}
          <Balls layout={topL} dy={0} variant="solid" motion={motion} ring={unmatchedTop} />
          <Balls layout={botL} dy={botY} variant="ring" motion={motion} ring={unmatchedBottom} />
        </svg>
      </div>

      {live && (
        <p className="relation-chip" aria-live="polite" data-speak={RELATION_TEXT[s.relation]} data-speak-kind="content">
          <Zh>{RELATION_TEXT[s.relation]}</Zh>
        </p>
      )}

      {controls && (
        <div className="cons-controls">
          <LevelStepper label="下面的間距" value={s.spacing} max={SPACING_LEVELS} onChange={(v) => change({ spacing: v })} decreaseLabel="靠近一點" increaseLabel="拉開一點" />
          <LevelStepper label="下面的大小" value={s.size} max={SIZE_LEVELS} onChange={(v) => change({ size: v })} decreaseLabel="變小" increaseLabel="變大" />
          <Segmented
            legend="下面的排法"
            options={(Object.keys(ARRANGEMENT_LABELS) as RowArrangement[]).map((a) => ({ value: a, label: ARRANGEMENT_LABELS[a] }))}
            value={s.arrangement}
            onChange={(a) => change({ arrangement: a })}
          />
          {countControl && (
            <Stepper label="下面的圓球" value={s.bottom} min={0} max={10} onChange={(v) => change({ bottom: v })} decreaseLabel="拿走一顆" increaseLabel="放進一顆" size="lg" />
          )}
        </div>
      )}

      {showPredict && (
        <div className="cons-predict">
          <p className="cons-predict__q">
            <Zh speak>先猜一猜：現在哪一排比較多？</Zh>
          </p>
          <ChoiceGroup
            legend="先猜一猜：現在哪一排比較多？"
            options={PREDICT_OPTIONS}
            selected={s.selected}
            onSelect={(v) => commit({ selected: v })}
            disabled={s.predicted !== null}
          />
          <div className="choice-task__actions">
            <Button label="重新選" icon="reselect" variant="ghost" onClick={() => commit({ selected: null, predicted: null })} disabled={s.selected === null} />
            <Button label="確定" icon="check" variant="primary" onClick={() => commit({ predicted: s.selected })} disabled={s.selected === null || s.predicted !== null} />
          </div>
        </div>
      )}

      {(live || (predict && !s.explained && canCheck)) && (
        <div className="ns-actions">
          {predict && s.predicted && (
            <p className="widget__status">
              <Zh>{`你猜的是：${PREDICT_OPTIONS.find((o) => o.value === s.predicted)?.label ?? ''}`}</Zh>
            </p>
          )}
          <Button
            label={live && s.explained ? '收起配對線' : '一個對一個檢查'}
            icon="swap"
            variant={predict ? 'primary' : 'secondary'}
            size="lg"
            onClick={() => commit({ explained: !s.explained })}
          />
        </div>
      )}

      {s.explained && !live && (
        <div className="cons-explain" aria-live="polite">
          <p className="cons-counts">
            <span className="dot-part-badge">
              <Zh>{`上面 ${s.top} 顆`}</Zh>
            </span>
            <span className="dot-part-badge">
              <Zh>{`下面 ${s.bottom} 顆`}</Zh>
            </span>
          </p>
          {explanation().map((t) => (
            <p key={t}>
              <Zh speak>{t}</Zh>
            </p>
          ))}
          {predict && <Button label="再試一次" icon="replay" variant="ghost" onClick={() => commit({ selected: null, predicted: null, explained: false, rounds: s.rounds + 1 })} />}
        </div>
      )}
    </div>
  );
}
