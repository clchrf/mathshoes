// Studio section for the base visual system (src/styles): colour tokens, the
// three typefaces, zhuyin beside the display face at every size, and the base
// components. Everything renders from the real tokens and components, so a
// change in src/styles shows up here first. Spec: DESIGN_SYSTEM.md.
import { useState, type CSSProperties, type ReactNode } from 'react';
import type { Showcase } from '../app/studio/showcase';
import { Zh } from '../components/zhuyin/ZhuyinText';
import { Button } from '../components/accessibility/Button';
import { ChoiceGroup, Segmented, Stepper, Switch } from '../components/accessibility/Controls';
import { FrogSays, Logo } from '../components/branding/Brand';
import { NumberPath } from '../components/shoes/NumberPath';
import './type.showcase.css';

function Note({ children }: { children: string }) {
  return (
    <p className="studio-note">
      <Zh>{children}</Zh>
    </p>
  );
}

function Part({ note, children, id }: { note: string; children: ReactNode; id: string }) {
  return (
    <div className="ts-part" data-part={id}>
      <Note>{note}</Note>
      {children}
    </div>
  );
}

// [CSS variable, contrast note] — values come from tokens.css (= palette.ts).
const SWATCHES: Array<[string, string]> = [
  ['--c-canvas', ''],
  ['--c-surface', ''],
  ['--c-sunken', ''],
  ['--c-line', ''],
  ['--c-border', ''],
  ['--c-grid', '3.3'],
  ['--c-ink2', '6.4'],
  ['--c-ink', '15.7'],
  ['--c-frog', ''],
  ['--c-frog-soft', ''],
  ['--c-frog-rim', '3.4'],
  ['--c-frog-deep', '5.2'],
  ['--math-one', ''],
  ['--math-one-rim', '3.5'],
  ['--math-ten', ''],
  ['--math-ten-rim', '5.4'],
  ['--math-hundred', ''],
  ['--math-hundred-rim', '4.8'],
  ['--scene-pond', ''],
  ['--scene-grass', ''],
  ['--scene-sky', ''],
  ['--scene-path', ''],
  ['--scene-wood', ''],
  ['--scene-dusk', ''],
];

const ZY_SIZES = ['1rem', '1.3rem', '1.75rem', '2.4rem', '3rem'];

function Swatches() {
  return (
    <ul className="ts-swatches">
      {SWATCHES.map(([v, ratio]) => (
        <li key={v}>
          <span className="ts-swatch" style={{ background: `var(${v})` }} />
          <span className="ts-swatch__name num">{v.slice(2)}</span>
          {ratio && <span className="ts-swatch__ratio num">{ratio}:1</span>}
        </li>
      ))}
    </ul>
  );
}

function Choices() {
  const [sel, setSel] = useState<string | null>('5');
  return (
    <ChoiceGroup
      legend="選一個數字"
      options={['4', '5', '6'].map((n) => ({ value: n, label: n, numeric: true }))}
      selected={sel}
      onSelect={setSel}
    />
  );
}

function Controls() {
  const [mode, setMode] = useState<'a' | 'b'>('a');
  const [on, setOn] = useState(true);
  const [n, setN] = useState(7);
  return (
    <div className="ts-row ts-row--top">
      <Segmented
        legend="一次看幾個"
        options={[
          { value: 'a', label: '一個' },
          { value: 'b', label: '全部' },
        ]}
        value={mode}
        onChange={setMode}
      />
      <div style={{ minWidth: 'min(100%, 280px)' }}>
        <Switch label="動畫" checked={on} onChange={setOn} />
      </div>
      <Stepper label="圓球" value={n} min={0} max={10} onChange={setN} />
    </div>
  );
}

function TypeShowcase() {
  return (
    <div className="ts">
      <Part id="colour" note="顏色：一個顏色只有一個意思。數字是和白色的對比。">
        <Swatches />
      </Part>

      <Part id="type" note="三種字：大字用粉圓，小字用思源黑體，數字用 Nunito。">
        <div className="ts-type">
          <p className="ts-type__label num">--font-display · Huninn</p>
          <p className="font-display" style={{ fontSize: 'var(--fs-hero)', lineHeight: 1.3, margin: 0 }}>
            <Zh>{'今天想去哪裡？'}</Zh>
          </p>
          <p className="ts-type__label num">--font-zh · Noto Sans TC</p>
          <p style={{ margin: 0 }}>
            <Zh>{'學習紀錄只存在這台裝置。'}</Zh>
          </p>
          <p className="ts-type__label num">--font-num · Nunito</p>
          <p className="num" style={{ fontSize: 'var(--fs-num-xl)', lineHeight: 1.1, margin: 0 }}>
            8 + 5 = 13
          </p>
          <NumberPath from={0} to={10} current={5} stepPx={32} />
        </div>
      </Part>

      <Part id="zhuyin" note="注音放在字的右邊，粗體，不會被切到。每一種大小都要看。">
        <div className="ts-zy">
          {ZY_SIZES.map((size) => (
            <div key={size} className="ts-zy__row" data-sample={size} style={{ fontSize: size } as CSSProperties}>
              <span className="ts-type__label num">{size}</span>
              <p className="font-display" style={{ margin: 0, maxWidth: 'none' }}>
                <Zh>{'數一數，我們跳 3 格。'}</Zh>
              </p>
            </div>
          ))}
        </div>
      </Part>

      <Part id="buttons" note="按鈕：綠色是出發，一個畫面只有一個。">
        <div className="ts-row">
          <Button label="出發" iconAfter="arrow-right" variant="primary" size="xl" />
          <Button label="下一步" iconAfter="arrow-right" variant="primary" size="lg" />
          <Button label="提示" icon="hint" variant="ghost" size="lg" />
          <Button label="上一步" icon="arrow-left" size="lg" />
        </div>
        <div className="ts-row">
          <Button label="再聽一次" icon="speaker" />
          <Button label="重新選" icon="reselect" variant="ghost" />
          <Button label="選單" icon="menu" variant="quiet" />
          <Button label="注音" aria-pressed extra={<span className="toggle-state">開</span>} />
          <Button label="確定" icon="check" variant="primary" disabled />
          <Button label="關閉" icon="close" iconOnly />
        </div>
        <div className="ts-row" style={{ ['--btn-min' as string]: '64px' }}>
          <span className="ts-type__label num">--btn-min: 64px</span>
          <Button label="上一步" icon="arrow-left" />
          <Button label="下一步" iconAfter="arrow-right" variant="primary" />
          <Button label="關閉" icon="close" iconOnly />
        </div>
      </Part>

      <Part id="choices" note="選答案：先選，再確定。選到的有勾勾和「已選」，不只靠顏色。">
        <Choices />
        <Controls />
      </Part>

      <Part id="cards" note="卡片：白色、細邊、大圓角，沒有陰影。">
        <div className="ts-cards">
          <div className="card">
            <h3 style={{ margin: 0 }}>
              <Zh>{'卡片'}</Zh>
            </h3>
            <p className="muted" style={{ margin: 0 }}>
              <Zh>{'放一件事。'}</Zh>
            </p>
          </div>
          <div className="card card--well">
            <p style={{ margin: 0 }}>
              <Zh>{'凹下去的托盤'}</Zh>
            </p>
          </div>
          <FrogSays mood="default" size={56}>
            {'我們出發吧！'}
          </FrogSays>
          <Logo size={44} />
        </div>
      </Part>
    </div>
  );
}

export const showcase: Showcase = { id: 'type', title: '字型與基本樣式', order: 5, Component: TypeShowcase };
