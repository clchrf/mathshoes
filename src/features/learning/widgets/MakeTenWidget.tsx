import { TenFrame } from '../../../components/math/TenFrame';
import { Equation } from '../../../components/math/Equation';
import { Stepper } from '../../../components/accessibility/Controls';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { useSettings } from '../../settings/SettingsContext';
import { clamp } from '../../../engine/math/numbers';
import { isMakeTenPair, makeTenLines, moveBackToSecond, moveIntoFirst } from '../../../engine/math/composition';
import { makeTenPlan } from '../../../engine/math/operations';
import type { WidgetProps } from './types';
import './composition.css';

export const widgetType = 'maketen';

export interface MakeTenProps {
  /** first addend, shown solid in the first ten-frame (default 8) */
  a?: number;
  /** second addend, shown ring-style in the second ten-frame (default 5) */
  b?: number;
  /** allow moving balls in this step (default true) */
  allowMove?: boolean;
  /** how many lines of 8＋5 → 8＋2＋3 → 10＋3 → 13 may be written in this step (default: all) */
  maxLine?: number;
  /** let the child pick the two numbers (default: on in lab/toolbox) */
  controls?: boolean;
}

export interface MakeTenState {
  a: number;
  b: number;
  first: number;
  second: number;
  moved: number;
  /** the first frame holds exactly ten */
  tenFull: boolean;
  /** every ball that can go in has gone in (tenFull, or nothing left to move) */
  moveDone: boolean;
  /** lines of the story written so far (1 = only "8＋5") */
  linesShown: number;
  allLines: boolean;
  demoUsed: boolean;
  [k: string]: unknown;
}

function fresh(a: number, b: number): MakeTenState {
  return derive({ a, b, first: a, second: b, linesShown: 1, demoUsed: false });
}

function derive(p: Pick<MakeTenState, 'a' | 'b' | 'first' | 'second' | 'linesShown' | 'demoUsed'>): MakeTenState {
  const lines = makeTenLines(p.a, p.b);
  const tenFull = p.first === 10;
  return {
    ...p,
    moved: p.first - p.a,
    tenFull,
    moveDone: tenFull || p.second === 0,
    allLines: p.linesShown >= lines.length,
  };
}

/**
 * 十格板與湊十: 8 (solid) in the first ten-frame, 5 (ring) in the second.
 * The child moves balls one tap at a time into the first frame until it is
 * full, then writes the story line by line: 8＋5 → 8＋2＋3 → 10＋3 → 13.
 * Nothing is animated for the child; every step is the child's own button press.
 */
export default function MakeTenWidget({ props, state, setState, hintLevel, mode }: WidgetProps<MakeTenProps>) {
  const { settings } = useSettings();
  const { assessment } = useSpeechScope();
  const controls = props.controls ?? (mode === 'lab' || mode === 'toolbox');
  let a0 = clamp(Math.round(props.a ?? 8), 1, 9);
  let b0 = clamp(Math.round(props.b ?? 5), 1, 9);
  if (!controls && !isMakeTenPair(a0, b0)) {
    a0 = 8;
    b0 = 5;
  }
  const s: MakeTenState = state && typeof state.first === 'number' ? (state as MakeTenState) : fresh(a0, b0);
  const lines = makeTenLines(s.a, s.b);
  const isPair = isMakeTenPair(s.a, s.b);
  const plan = isPair ? makeTenPlan(s.a, s.b) : null;
  const allowMove = props.allowMove ?? true;
  const maxLine = Math.min(lines.length, props.maxLine ?? lines.length);
  const size = settings.largeButtons ? 34 : 30;
  const canWrite = s.moveDone && s.linesShown < maxLine;

  const update = (patch: Partial<MakeTenState>) => setState(derive({ ...s, ...patch }));
  const put = (demo = false) => {
    const f = moveIntoFirst({ first: s.first, second: s.second });
    if (f.first === s.first) return;
    update({ first: f.first, second: f.second, demoUsed: s.demoUsed || demo });
  };
  const back = () => {
    const f = moveBackToSecond({ first: s.first, second: s.second }, s.a);
    update({ first: f.first, second: f.second });
  };

  // Explanation under each written line (by line index)
  const explain = (i: number): string => {
    if (!plan) return i === 0 ? '' : `${s.a}和${s.b}合起來是${s.a + s.b}`;
    switch (i) {
      case 1:
        return `把${plan.b}拆成${plan.fill}和${plan.rest}`;
      case 2:
        return `${plan.a}和${plan.fill}湊成10`;
      case 3:
        return `10和${plan.rest}合起來是${plan.sum}`;
      default:
        return '';
    }
  };

  // Captions never give away the next answer: the second frame's count only
  // appears after the child has written the line that names it.
  const firstCaption = s.linesShown >= 3 && plan ? '10' : s.moved > 0 ? `${s.a}＋${s.moved}` : `${s.a}`;
  const secondCaption = s.moved === 0 ? `${s.b}` : s.linesShown >= 2 ? `${s.second}` : '';
  const frameLabel = (n: 1 | 2) => (n === 1 ? '第一個十格板' : '第二個十格板');

  return (
    <div className="widget comp-widget comp-maketen">
      {controls && (
        <div className="comp-controls">
          <Stepper label="第一個數" value={s.a} min={1} max={9} onChange={(v) => setState(fresh(v, s.b))} />
          <Stepper label="第二個數" value={s.b} min={1} max={9} onChange={(v) => setState(fresh(s.a, v))} />
          {!isPair && (
            <p className="muted">
              <Zh>合起來沒有超過十，全部都放得進第一個十格板。</Zh>
            </p>
          )}
        </div>
      )}

      <div className="comp-frames">
        <figure className={`comp-frame ${s.linesShown >= 3 && plan ? 'is-ten' : ''}`}>
          <figcaption className="comp-frame__name">
            <Zh>第一個</Zh>
          </figcaption>
          <TenFrame solid={s.a} ring={s.moved} size={size} label={frameLabel(1)} highlightEmpty={hintLevel >= 3 && !s.tenFull} />
          <p className="comp-frame__caption num" aria-live="polite">
            {firstCaption}
          </p>
          {s.tenFull && (
            <p className="comp-badge">
              <Zh>滿了！</Zh>
            </p>
          )}
        </figure>
        <figure className="comp-frame">
          <figcaption className="comp-frame__name">
            <Zh>第二個</Zh>
          </figcaption>
          <TenFrame solid={0} ring={s.second} size={size} label={frameLabel(2)} />
          <p className="comp-frame__caption num" aria-live="polite">
            {secondCaption}
          </p>
        </figure>
      </div>

      {allowMove && (
        <div className="comp-move-row">
          <Button label="拿回一顆" icon="undo" variant="ghost" onClick={back} disabled={s.moved === 0 || s.linesShown > 1} speak="拿回一顆到第二個十格板" />
          <Button
            label="放進十格板"
            icon="arrow-left"
            variant="primary"
            size="lg"
            onClick={() => put()}
            disabled={s.moveDone}
            speak="放一顆進第一個十格板"
          />
        </div>
      )}
      {allowMove && s.tenFull && s.linesShown === 1 && (
        <p className="widget__status" aria-live="polite">
          <Zh>第一個十格板滿了，不能再放了。</Zh>
        </p>
      )}

      <div className="math-card comp-lines" aria-label="算式">
        <ol className="comp-lines__list">
          {lines.map((line, i) => {
            const shown = i < s.linesShown;
            return (
              <li key={i} className={`comp-lines__item ${shown ? '' : 'is-hidden'}`}>
                {shown ? (
                  <span className="comp-lines__text">
                    <Equation text={i === 0 ? line : `＝${line}`} size={i === lines.length - 1 ? 'xl' : 'lg'} />
                    {explain(i) && (
                      <span className="comp-lines__explain">
                        <Zh speak={assessment ? undefined : explain(i)}>{explain(i)}</Zh>
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="comp-lines__blank">
                    <span aria-hidden="true">{'　'}</span>
                    <span className="sr-only">還沒寫</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {maxLine > 1 && !s.allLines && (
          <Button
            label="寫下一步"
            icon="check"
            variant={canWrite ? 'primary' : 'secondary'}
            onClick={() => update({ linesShown: s.linesShown + 1 })}
            disabled={!canWrite}
          />
        )}
        {maxLine > 1 && !s.moveDone && (
          <p className="muted comp-lines__note">
            <Zh>先把第一個十格板裝滿，再寫算式。</Zh>
          </p>
        )}
      </div>

      {hintLevel >= 4 && allowMove && !s.demoUsed && !s.moveDone && (
        <Button label="示範放一顆" icon="eye" variant="ghost" onClick={() => put(true)} />
      )}
    </div>
  );
}
