import { useState } from 'react';
import { Item, ITEM_WORDS, type ItemKind } from '../../../components/math/Item';
import { FrogMascot } from '../../../components/branding/FrogMascot';
import { Stepper, Segmented } from '../../../components/accessibility/Controls';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { useMotionAllowed, useSettings } from '../../settings/SettingsContext';
import { clamp } from '../../../engine/math/numbers';
import { countWord, giveEachOne, giveTo, neediest, startShare, summarizeShare, takeBackFrom, type ShareState } from '../../../engine/math/composition';
import type { WidgetProps } from './types';
import './composition.css';

export const widgetType = 'fairshare';

export interface FairShareProps {
  /** how many items to share (default 6) */
  items?: number;
  /** 2 or 3 frogs (default 2) */
  groups?: 2 | 3;
  kind?: ItemKind;
  /** show the 每隻各給一片 button (default true) */
  eachButton?: boolean;
  /** show comparison text and the end summary (default true) */
  showStatus?: boolean;
  /** let the child change items / frogs (default: on in lab/toolbox) */
  controls?: boolean;
  maxItems?: number;
}

export interface FairShareState {
  items: number;
  groups: number;
  pile: number;
  shares: number[];
  /** everyone has the same number (and at least one) */
  equal: boolean;
  /** everyone has the same and no further round is possible */
  fairDone: boolean;
  /** what is left in the pile when fairDone (-1 otherwise) */
  leftover: number;
  /** what each receiver has when equal (-1 otherwise) */
  each: number;
  gives: number;
  demoUsed: boolean;
  [k: string]: unknown;
}

const POSITION = ['左邊', '中間', '右邊'];

function positionsFor(groups: number): string[] {
  return groups === 2 ? ['左邊', '右邊'] : POSITION;
}

function derive(share: ShareState, items: number, extra: Partial<FairShareState>, prev?: FairShareState): FairShareState {
  const sum = summarizeShare(share);
  return {
    gives: 0,
    demoUsed: false,
    ...prev,
    ...extra,
    items,
    groups: share.shares.length,
    pile: share.pile,
    shares: share.shares,
    equal: sum.equal && share.shares[0] > 0,
    fairDone: sum.fairDone,
    leftover: sum.fairDone ? sum.leftover : -1,
    each: sum.equal ? sum.each : -1,
  };
}

/**
 * 公平分配: give cookies one at a time to two (or three) frogs, take one back,
 * or give one to each. The child sees 一樣多 / 剩下 by looking and comparing —
 * there is no division formula.
 */
export default function FairShareWidget({ props, state, setState, hintLevel, mode }: WidgetProps<FairShareProps>) {
  const { settings } = useSettings();
  const motion = useMotionAllowed();
  const { assessment } = useSpeechScope();
  const maxItems = props.maxItems ?? 20;
  const kind = props.kind ?? 'cookie';
  const words = ITEM_WORDS[kind];
  const initialItems = clamp(props.items ?? 6, 0, maxItems);
  const initialGroups = props.groups === 3 ? 3 : 2;
  const s: FairShareState =
    state && Array.isArray(state.shares) ? (state as FairShareState) : derive(startShare(initialItems, initialGroups), initialItems, {});
  const showStatus = props.showStatus ?? true;
  const eachButton = props.eachButton ?? true;
  const controls = props.controls ?? (mode === 'lab' || mode === 'toolbox');
  const places = positionsFor(s.groups);
  const size = settings.largeButtons ? 34 : 28;
  const [arrived, setArrived] = useState<number | null>(null);
  // at hint level ≥ 3 the plates stack items in a column so heights can be compared
  const aligned = hintLevel >= 3;

  const commit = (next: ShareState, extra: Partial<FairShareState> = {}, landed: number | null = null) => {
    setArrived(landed);
    setState(derive(next, s.items, { gives: s.gives + 1, ...extra }, s));
  };
  const share: ShareState = { pile: s.pile, shares: s.shares };

  const reset = (items: number, groups: number) => {
    setArrived(null);
    setState(derive(startShare(items, groups), items, { gives: 0, demoUsed: false }, s));
  };

  const demo = () => commit(giveTo(share, neediest(s.shares)), { demoUsed: true }, neediest(s.shares));

  const plateLabel = (i: number) =>
    assessment ? `${places[i]}的青蛙的盤子` : `${places[i]}的青蛙有${countWord(s.shares[i])}${words.measure}${words.name}`;

  let status = '';
  if (showStatus) {
    const max = Math.max(...s.shares);
    const min = Math.min(...s.shares);
    if (max === 0) status = `還沒有分。`;
    else if (max === min) status = s.groups === 2 ? '兩隻青蛙一樣多。' : '三隻青蛙一樣多。';
    else {
      const most = s.shares.map((n, i) => (n === max ? places[i] : '')).filter(Boolean);
      status = `${most.join('和')}的青蛙比較多。`;
    }
  }

  return (
    <div className="widget cp-widget cp-fairshare">
      {controls && (
        <div className="cp-controls">
          <Stepper label={`${words.name}的數量`} value={s.items} min={0} max={maxItems} onChange={(v) => reset(v, s.groups)} decreaseLabel={`少一${words.measure}`} increaseLabel={`多一${words.measure}`} />
          <Segmented
            legend="幾隻青蛙"
            options={[
              { value: 2, label: '兩隻' },
              { value: 3, label: '三隻' },
            ]}
            value={s.groups}
            onChange={(g) => reset(s.items, g)}
          />
        </div>
      )}

      <div className="cp-pile">
        <span className="cp-pile__label">
          <Zh>{`還沒分的${words.name}`}</Zh>
        </span>
        <div
          className="cp-tray tray cp-pile__tray"
          role="img"
          aria-label={assessment ? `還沒分的${words.name}` : `還沒分的${words.name}：${s.pile}${words.measure}`}
          data-speak={assessment ? `還沒分的${words.name}` : `還沒分的${words.name}有${countWord(s.pile)}${words.measure}`}
          data-speak-kind="content"
        >
          {s.pile === 0 ? (
            <span className="cp-tray__empty" aria-hidden="true">
              <Zh>分完了</Zh>
            </span>
          ) : (
            Array.from({ length: s.pile }, (_, i) => (
              <span key={i} className="cp-ball">
                <Item kind={kind} size={size} />
              </span>
            ))
          )}
        </div>
        {eachButton && (
          <Button
            label={`${s.groups === 2 ? '兩' : '三'}隻各給一${words.measure}`}
            icon="plus"
            onClick={() => commit(giveEachOne(share))}
            disabled={s.pile < s.groups}
          />
        )}
      </div>

      <div className={`cp-frogs cp-frogs--${s.groups}`}>
        {s.shares.map((n, i) => (
          <div className="cp-frog" key={i}>
            <FrogMascot size={settings.largeButtons ? 64 : 56} mood={s.fairDone && s.shares[0] > 0 ? 'happy' : 'default'} />
            <span className="cp-frog__name">
              <Zh>{`${places[i]}的青蛙`}</Zh>
            </span>
            <div className={`cp-plate ${aligned ? 'is-aligned' : ''}`} role="img" aria-label={plateLabel(i)} data-speak={plateLabel(i)} data-speak-kind="content">
              {n === 0 ? (
                <span className="cp-tray__empty" aria-hidden="true">
                  <Zh>空的</Zh>
                </span>
              ) : (
                Array.from({ length: n }, (_, k) => (
                  <span key={k} className={`cp-ball ${motion && arrived === i && k === n - 1 ? 'cp-arrive' : ''}`}>
                    <Item kind={kind} size={size} />
                  </span>
                ))
              )}
            </div>
            <Button
              label={`給${places[i]}的青蛙`}
              display={`給 ${places[i]}的 青蛙`}
              icon="plus"
              block
              onClick={() => commit(giveTo(share, i), {}, i)}
              disabled={s.pile === 0}
            />
            <Button
              label="拿回來"
              icon="undo"
              variant="ghost"
              block
              speak={`從${places[i]}的青蛙拿回來`}
              // context goes in hidden text, not aria-label: the accessible name must
              // contain the visible label (WCAG 2.5.3), and zhuyin makes that check fail
              extra={<span className="sr-only">{`（從${places[i]}的青蛙）`}</span>}
              onClick={() => commit(takeBackFrom(share, i))}
              disabled={n === 0}
            />
          </div>
        ))}
      </div>

      {showStatus && (
        <div className="cp-status" aria-live="polite">
          <p className="widget__status">
            <Zh>{status}</Zh>
          </p>
          {s.fairDone && s.items > 0 && (
            <p className="cp-summary">
              <Zh>
                {s.leftover === 0
                  ? `${s.items}${words.measure}平均分給${s.groups}隻青蛙，每隻${s.each}${words.measure}，沒有剩下。`
                  : `${s.items}${words.measure}平均分給${s.groups}隻青蛙，每隻${s.each}${words.measure}，剩下${s.leftover}${words.measure}。`}
              </Zh>
            </p>
          )}
        </div>
      )}

      {hintLevel >= 4 && !s.demoUsed && s.pile > 0 && <Button label={`示範分一${words.measure}`} icon="eye" variant="ghost" onClick={demo} />}
    </div>
  );
}
