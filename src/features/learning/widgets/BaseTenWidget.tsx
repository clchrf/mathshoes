import { useState } from 'react';
import { Item, ITEM_WORDS } from '../../../components/math/Item';
import { TenBox, TenRod } from '../../../components/math/BaseTen';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { useMotionAllowed, useSettings } from '../../settings/SettingsContext';
import { clamp, numberToChinese } from '../../../engine/math/numbers';
import { countWord, packOne, tensOnesSpeech, tensOnesText, unpackOne, valueOf, type TensOnes } from '../../../engine/math/composition';
import type { WidgetProps } from './types';
import './composition.css';

export const widgetType = 'baseten';

export interface BaseTenProps {
  /** boxes of ten at the start (default 0) */
  tens?: number;
  /** loose ones at the start (default 12) */
  ones?: number;
  kind?: 'apple' | 'ball';
  /** show 放進／拿走 steppers for loose ones and boxes (default: on in lab/toolbox) */
  controls?: boolean;
  /** show the numeral, "2個十和3個一" and the place-value table (default true) */
  showNumber?: boolean;
  /** a number to build; shown as a goal card */
  targetNumber?: number;
}

export interface BaseTenState {
  tens: number;
  ones: number;
  value: number;
  /** "2,3" = 2 tens and 3 ones (goal key) */
  tensOnes: string;
  /** fewer than ten loose ones: the table shows a proper two-digit number */
  packedOK: boolean;
  packed: boolean;
  unpacked: boolean;
  /** value equals targetNumber and everything that can be boxed is boxed */
  matchesTarget: boolean;
  demoUsed: boolean;
  [k: string]: unknown;
}

const MAX_VALUE = 99;

function derive(t: TensOnes, target: number | undefined, extra: Partial<BaseTenState>, prev?: BaseTenState): BaseTenState {
  const value = valueOf(t);
  return {
    packed: false,
    unpacked: false,
    demoUsed: false,
    ...prev,
    ...extra,
    tens: t.tens,
    ones: t.ones,
    value,
    tensOnes: `${t.tens},${t.ones}`,
    packedOK: t.ones < 10,
    matchesTarget: target !== undefined && value === target && t.ones < 10,
  };
}

/**
 * 十進位裝箱: ten loose apples can be packed into one box (裝成一箱) and a box
 * can be opened into ten (拆開一箱). Tens on the LEFT, ones on the RIGHT; the
 * numeral, "2個十和3個一" and the 十位｜個位 table always match the objects,
 * and packing never changes the number.
 */
export default function BaseTenWidget({ props, state, setState, hintLevel, mode }: WidgetProps<BaseTenProps>) {
  const { settings } = useSettings();
  const motion = useMotionAllowed();
  const { assessment } = useSpeechScope();
  const kind = props.kind ?? 'apple';
  const words = ITEM_WORDS[kind];
  const target = props.targetNumber;
  const initTens = clamp(props.tens ?? 0, 0, 9);
  const initOnes = clamp(props.ones ?? 12, 0, MAX_VALUE - initTens * 10);
  const s: BaseTenState = state && typeof state.tens === 'number' ? (state as BaseTenState) : derive({ tens: initTens, ones: initOnes }, target, {});
  const controls = props.controls ?? (mode === 'lab' || mode === 'toolbox');
  const showNumber = props.showNumber ?? true;
  const [flash, setFlash] = useState<'tens' | 'ones' | null>(null);
  const size = settings.largeButtons ? 34 : 28;
  const boxName = kind === 'apple' ? '箱' : '條';

  const commit = (t: TensOnes, extra: Partial<BaseTenState> = {}, where: 'tens' | 'ones' | null = null) => {
    setFlash(where);
    setState(derive(t, target, extra, s));
  };
  const pack = (demo = false) => {
    if (s.ones < 10) return;
    commit(packOne(s), { packed: true, demoUsed: s.demoUsed || demo }, 'tens');
  };
  const unpack = () => {
    if (s.tens < 1) return;
    commit(unpackOne(s), { unpacked: true }, 'ones');
  };

  const tensSpeech = assessment ? `一${boxName}一${boxName}的${words.name}` : `${countWord(s.tens)}${boxName}，${countWord(s.tens)}個十`;
  const onesSpeech = assessment ? `沒有裝${boxName}的${words.name}` : `${countWord(s.ones)}${words.measure}，${countWord(s.ones)}個一`;
  const groupHint = hintLevel >= 3 && s.ones >= 10;

  return (
    <div className="widget cp-widget cp-baseten">
      {target !== undefined && (
        <p className="cp-target">
          <Zh>{`做出 ${target}`}</Zh>
          {s.matchesTarget && (
            <span className="cp-target__done">
              <Zh>做到了！</Zh>
            </span>
          )}
        </p>
      )}

      {showNumber && (
        <div className="math-card cp-bt-number" aria-live="polite">
          <span className="cp-bt-number__value num" data-speak={numberToChinese(s.value)} data-speak-kind="content">
            {s.value}
          </span>
          <Zh className="cp-bt-number__words" speak={tensOnesSpeech(s)}>
            {tensOnesText(s)}
          </Zh>
        </div>
      )}

      <div className="cp-bt-areas">
        <section className="cp-bt-area cp-bt-area--tens" aria-label="十：一整箱">
          <h3 className="cp-bt-area__title">
            <Zh>十</Zh>
            <Zh className="cp-bt-area__sub">{kind === 'apple' ? '一箱一箱' : '一條一條'}</Zh>
          </h3>
          <div
            className={`cp-bt-tens ${motion && flash === 'tens' ? 'cp-arrive' : ''}`}
            role="img"
            aria-label={tensSpeech}
            data-speak={tensSpeech}
            data-speak-kind="content"
          >
            {s.tens === 0 ? (
              <span className="cp-tray__empty" aria-hidden="true">
                <Zh>還沒有</Zh>
              </span>
            ) : (
              Array.from({ length: s.tens }, (_, i) => (kind === 'apple' ? <TenBox key={i} size={settings.largeButtons ? 60 : 52} /> : <TenRod key={i} size={12} />))
            )}
          </div>
        </section>
        <section className="cp-bt-area cp-bt-area--ones" aria-label="一：散裝的">
          <h3 className="cp-bt-area__title">
            <Zh>一</Zh>
            <Zh className="cp-bt-area__sub">一顆一顆</Zh>
          </h3>
          <div className={`cp-bt-ones ${motion && flash === 'ones' ? 'cp-arrive' : ''}`} role="img" aria-label={onesSpeech} data-speak={onesSpeech} data-speak-kind="content">
            {s.ones === 0 ? (
              <span className="cp-tray__empty" aria-hidden="true">
                <Zh>沒有</Zh>
              </span>
            ) : (
              Array.from({ length: s.ones }, (_, i) => (
                <span key={i} className={`cp-bt-one ${groupHint && i < 10 ? 'is-group' : ''}`}>
                  <Item kind={kind} size={size} />
                </span>
              ))
            )}
          </div>
          {groupHint && (
            <p className="cp-hint-note">
              <Zh>{`框起來的十${words.measure}，可以裝成一${boxName}。`}</Zh>
            </p>
          )}
        </section>
      </div>

      <div className="cp-bt-actions">
        <Button label={kind === 'apple' ? '裝成一箱' : '換成一條'} display={kind === 'apple' ? '裝成 一箱' : '換成 一條'} icon="box" variant={s.ones >= 10 ? 'primary' : 'secondary'} size="lg" onClick={() => pack()} disabled={s.ones < 10} />
        <Button label={kind === 'apple' ? '拆開一箱' : '拆開一條'} display={kind === 'apple' ? '拆開 一箱' : '拆開 一條'} icon="unbox" size="lg" onClick={unpack} disabled={s.tens < 1} />
      </div>
      {s.ones < 10 && s.tens === 0 && s.ones > 0 && (
        <p className="muted cp-center">
          <Zh>{`要有十${words.measure}，才能裝成一${boxName}。`}</Zh>
        </p>
      )}

      {controls && (
        <div className="cp-adjust-grid">
          <div className="cp-adjust" role="group" aria-label={`一${boxName}一${boxName}的${words.name}`}>
            <Button label={`拿走一${boxName}`} icon="minus" onClick={() => commit({ tens: s.tens - 1, ones: s.ones })} disabled={s.tens <= 0} />
            <Button label={`放進一${boxName}`} icon="plus" onClick={() => commit({ tens: s.tens + 1, ones: s.ones })} disabled={s.value + 10 > MAX_VALUE} />
          </div>
          <div className="cp-adjust" role="group" aria-label={`散裝的${words.name}`}>
            <Button label={`拿走一${words.measure}`} icon="minus" onClick={() => commit({ tens: s.tens, ones: s.ones - 1 })} disabled={s.ones <= 0} />
            <Button label={`放進一${words.measure}`} icon="plus" onClick={() => commit({ tens: s.tens, ones: s.ones + 1 })} disabled={s.value + 1 > MAX_VALUE} />
          </div>
        </div>
      )}

      {showNumber && (
        <table className="cp-pv-table">
          <caption className="sr-only">位值表</caption>
          <thead>
            <tr>
              <th scope="col">
                <Zh>十位</Zh>
              </th>
              <th scope="col">
                <Zh>個位</Zh>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="num" data-speak={`十位是${numberToChinese(s.tens)}`} data-speak-kind="content">
                {s.tens}
              </td>
              <td className={`num ${s.ones >= 10 ? 'is-over' : ''}`} data-speak={`個位有${numberToChinese(s.ones)}`} data-speak-kind="content">
                {s.ones}
              </td>
            </tr>
          </tbody>
        </table>
      )}
      {showNumber && s.ones >= 10 && (
        <p className="cp-hint-note">
          <Zh>{`個位最多只能寫到9。散裝的有${s.ones}${words.measure}，可以先裝成一${boxName}。`}</Zh>
        </p>
      )}

      {hintLevel >= 4 && !s.demoUsed && s.ones >= 10 && <Button label={kind === 'apple' ? '示範裝一箱' : '示範換一條'} display={kind === 'apple' ? '示範 裝一箱' : '示範 換一條'} icon="eye" variant="ghost" onClick={() => pack(true)} />}
    </div>
  );
}
