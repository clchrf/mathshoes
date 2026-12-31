import { useState } from 'react';
import { Item, ITEM_WORDS, type ItemKind } from '../../../components/math/Item';
import { Equation } from '../../../components/math/Equation';
import { Stepper } from '../../../components/accessibility/Controls';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { useMotionAllowed, useSettings } from '../../settings/SettingsContext';
import { clamp } from '../../../engine/math/numbers';
import { allSplitsFound, countWord, moveOne, nearestMissingSplit, recordSplit, splitEquation } from '../../../engine/math/composition';
import type { WidgetProps } from './types';
import './composition.css';

export const widgetType = 'partwhole';

export interface PartWholeProps {
  /** the whole (default 7) */
  total?: number;
  /** balls in the left part at the start (default: half, rounded down) */
  initialLeft?: number;
  kind?: ItemKind;
  /** show the list of splits found so far (default true) */
  showFound?: boolean;
  /** show the part–whole diagram (default true) */
  showDiagram?: boolean;
  /** show the equation card (default true) */
  showEquation?: boolean;
  /** let the child change the whole with − / + (default: on in lab/toolbox) */
  totalControl?: boolean;
  maxTotal?: number;
  /** cover the right part (missing-part questions: 7 = 5 + ?) — moving is off */
  hideRight?: boolean;
}

export interface PartWholeState {
  total: number;
  left: number;
  right: number;
  /** left parts of every split seen so far, ordered 0 → total */
  found: number[];
  foundCount: number;
  allFound: boolean;
  /** "3+4" — handy for goals */
  split: string;
  moves: number;
  moved: boolean;
  demoUsed: boolean;
  [k: string]: unknown;
}

function derive(total: number, left: number, found: number[], extra: Partial<PartWholeState>, prev?: PartWholeState): PartWholeState {
  const nextFound = recordSplit(found, left);
  return {
    moves: 0,
    moved: false,
    demoUsed: false,
    ...prev,
    ...extra,
    total,
    left,
    right: total - left,
    found: nextFound,
    foundCount: nextFound.length,
    allFound: allSplitsFound(nextFound, total),
    split: `${left}+${total - left}`,
  };
}

/**
 * 數字組合實驗室: a whole split into two trays. Big buttons move ONE ball at a
 * time between the trays; the equation (7 = 3 + 4) and a part–whole diagram
 * update together, and every split found is kept in an ordered list, so the
 * child can see the whole never changes while the parts do.
 */
export default function PartWholeWidget({ props, state, setState, hintLevel, mode }: WidgetProps<PartWholeProps>) {
  const { settings } = useSettings();
  const motion = useMotionAllowed();
  const { assessment } = useSpeechScope();
  const maxTotal = props.maxTotal ?? 10;
  const kind = props.kind ?? 'ball';
  const words = ITEM_WORDS[kind];
  const initialTotal = clamp(props.total ?? 7, 1, maxTotal);
  const initialLeft = clamp(props.initialLeft ?? Math.floor(initialTotal / 2), 0, initialTotal);
  const s: PartWholeState = state && typeof state.total === 'number' ? (state as PartWholeState) : derive(initialTotal, initialLeft, [], {});
  const hideRight = props.hideRight ?? false;
  const showFound = (props.showFound ?? true) && !hideRight;
  const showDiagram = props.showDiagram ?? true;
  const showEquation = props.showEquation ?? true;
  const totalControl = props.totalControl ?? (mode === 'lab' || mode === 'toolbox');
  // transient: which tray just received a ball (for a one-off arrival animation)
  const [arrived, setArrived] = useState<'left' | 'right' | null>(null);
  const size = settings.largeButtons ? 36 : 30;

  const move = (dir: 'left' | 'right', demo = false) => {
    const next = moveOne({ left: s.left, right: s.right }, dir);
    if (next.left === s.left) return;
    setArrived(dir);
    setState(derive(s.total, next.left, s.found, { moves: s.moves + 1, moved: true, demoUsed: s.demoUsed || demo }, s));
  };

  const changeTotal = (t: number) => {
    const left = Math.min(s.left, t);
    setArrived(null);
    setState(derive(t, left, [], { moves: 0, moved: false }, s));
  };

  // Hint level 4: move ONE ball toward the nearest split not found yet.
  const missing = nearestMissingSplit(s.found, s.total, s.left);
  const demo = () => {
    if (missing === null) return;
    move(missing < s.left ? 'right' : 'left', true);
  };

  const ballsSpeech = (side: string, n: number) => (assessment ? `${side}的盤子` : `${side}有${countWord(n)}${words.measure}`);

  const tray = (side: 'left' | 'right', n: number) => (
    <div
      className="comp-tray tray"
      role="img"
      aria-label={assessment ? `${side === 'left' ? '左邊' : '右邊'}的盤子` : `${side === 'left' ? '左邊' : '右邊'}${n}${words.measure}${words.name}`}
      data-speak={ballsSpeech(side === 'left' ? '左邊' : '右邊', n)}
      data-speak-kind="content"
    >
      {n === 0 ? (
        <span className="comp-tray__empty" aria-hidden="true">
          <Zh>空的</Zh>
        </span>
      ) : (
        Array.from({ length: n }, (_, i) => (
          <span key={i} className={`comp-ball ${motion && arrived === side && i === n - 1 ? 'comp-arrive' : ''}`}>
            <Item kind={kind} size={size} />
          </span>
        ))
      )}
    </div>
  );

  const eq = hideRight ? `${s.total} = ${s.left} + ?` : splitEquation(s.total, s.left);
  const rightText = hideRight ? '?' : String(s.right);
  const showMissingSlots = hintLevel >= 3;

  return (
    <div className="widget comp-widget comp-partwhole">
      {totalControl && (
        <Stepper label="全部的數量" value={s.total} min={1} max={maxTotal} onChange={changeTotal} decreaseLabel="少一顆" increaseLabel="多一顆" />
      )}

      {showEquation && (
        <div className="math-card comp-eq-card" aria-live="polite">
          <Equation text={eq} size="xl" />
        </div>
      )}

      <div className="comp-sides">
        <div className="comp-side">
          {tray('left', s.left)}
          <p className="comp-side__count num" aria-hidden="true">
            {s.left}
          </p>
          {!hideRight && <Button label="移到左邊" icon="arrow-left" size="lg" onClick={() => move('left')} disabled={s.right === 0} speak="移一顆到左邊" />}
        </div>
        <div className="comp-side">
          {hideRight ? (
            <div className="comp-tray tray comp-tray--covered" role="img" aria-label="蓋起來的盤子" data-speak="蓋起來的盤子" data-speak-kind="content">
              <span className="num" aria-hidden="true">
                ?
              </span>
            </div>
          ) : (
            tray('right', s.right)
          )}
          <p className="comp-side__count num" aria-hidden="true">
            {rightText}
          </p>
          {!hideRight && <Button label="移到右邊" iconAfter="arrow-right" size="lg" onClick={() => move('right')} disabled={s.left === 0} speak="移一顆到右邊" />}
        </div>
      </div>

      {showDiagram && (
        <div
          className="comp-diagram"
          role="img"
          aria-label={`整體是${s.total}，兩個部分是${s.left}和${rightText}`}
          data-speak={`整體是${s.total}，兩個部分是${s.left}和${hideRight ? '多少' : s.right}`}
          data-speak-kind="content"
        >
          <div className="comp-diagram__whole">
            <span className="comp-diagram__tag">
              <Zh>整體</Zh>
            </span>
            <span className="num">{s.total}</span>
          </div>
          <svg className="comp-diagram__lines" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M50 0 L25 24 M50 0 L75 24" fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="comp-diagram__parts">
            <div className="comp-diagram__part">
              <span className="comp-diagram__tag">
                <Zh>部分</Zh>
              </span>
              <span className="num">{s.left}</span>
            </div>
            <div className="comp-diagram__part">
              <span className="comp-diagram__tag">
                <Zh>部分</Zh>
              </span>
              <span className="num">{rightText}</span>
            </div>
          </div>
        </div>
      )}

      {showFound && (
        <section className="comp-found" aria-label="找到的拆法">
          <h3 className="comp-found__title">
            <Zh>{s.allFound ? `全部找到了！一共${s.found.length}種拆法` : `已經找到${s.found.length}種拆法`}</Zh>
          </h3>
          <ol className="comp-found__list">
            {Array.from({ length: s.total + 1 }, (_, a) => a)
              .filter((a) => showMissingSlots || s.found.includes(a))
              .map((a) => {
                const isFound = s.found.includes(a);
                const isNow = a === s.left;
                return (
                  <li key={a} className={`comp-found__item ${isFound ? '' : 'is-missing'} ${isNow ? 'is-current' : ''}`}>
                    {isFound ? (
                      <Equation text={splitEquation(s.total, a)} size="md" />
                    ) : (
                      <span className="equation equation--md num" aria-label="還沒找到">
                        {`${s.total} = ? + ?`}
                      </span>
                    )}
                    {isNow && (
                      <span className="comp-found__now">
                        <Zh>現在</Zh>
                      </span>
                    )}
                  </li>
                );
              })}
          </ol>
        </section>
      )}

      {hintLevel >= 4 && !hideRight && missing !== null && !s.demoUsed && (
        <Button label="示範移一顆" icon="eye" variant="ghost" onClick={demo} />
      )}
    </div>
  );
}
