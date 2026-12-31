import { FrogMascot, type FrogMood, type FrogPose } from '../components/branding/FrogMascot';
import { Logo } from '../components/branding/Brand';
import { Zh } from '../components/zhuyin/ZhuyinText';
import { Button } from '../components/accessibility/Button';
import { Equation } from '../components/math/Equation';
import { BallGroup } from '../components/math/BallGroup';
import { TenFrame } from '../components/math/TenFrame';
import { FROG, NEUTRAL } from '../design/palette';

const MOODS: Array<{ mood: FrogMood; label: string }> = [
  { mood: 'default', label: '自然微笑' },
  { mood: 'thinking', label: '引導思考' },
  { mood: 'hint', label: '提供提示' },
  { mood: 'happy', label: '完成學習' },
  { mood: 'listening', label: '朗讀聆聽' },
];

const POSES: Array<{ pose: FrogPose; mood: FrogMood; label: string }> = [
  { pose: 'stand', mood: 'default', label: '站著' },
  { pose: 'wave', mood: 'default', label: '揮手' },
  { pose: 'jump', mood: 'happy', label: '跳起來' },
];

const COLORS = [
  [NEUTRAL.surface, '白色'],
  [NEUTRAL.canvas, '背景淺灰'],
  [NEUTRAL.ink, '墨黑'],
  [FROG.body, '品牌青蛙綠'],
  [FROG.soft, '淺綠'],
  [NEUTRAL.line, '邊框灰'],
  [NEUTRAL.ink2, '次要文字'],
  [FROG.deep, '深綠'],
];

/** Candidate zhuyin sizes shown side by side for the brand decision. */
const ZHUYIN_SIZES = [
  { id: 'A', scale: 0.55 },
  { id: 'B', scale: 0.65 },
  { id: 'C', scale: 0.75 },
];

/** Zhuyin layout test cases (README → 注音測試). */
export const ZHUYIN_CASES: Array<{ label: string; text: string }> = [
  { label: '單一注音符號', text: '五一二' },
  { label: '兩個注音符號', text: '數字青蛙' },
  { label: '三個注音符號', text: '關係裝箱' },
  { label: '一聲到四聲', text: '一學五四' },
  { label: '輕聲', text: '我們的東西' },
  { label: '破音字', text: '數學・數一數' },
  { label: '中英混合', text: '歡迎來到 mathshoes 數學實驗室' },
  { label: '中文與數學符號', text: '八加五是 8＋5＝13' },
  {
    label: '多行中文',
    text: '每一顆圓球只數一次，最後數到的數字就是一共有幾顆。換一種排法，數量不會改變。',
  },
];

/** Living style guide: brand, frog moods, buttons, math objects, zhuyin cases. */
export function DesignShowcasePage() {
  return (
    <main id="main" className="page stack design-page">
      <h1>
        <Zh>設計系統</Zh>
      </h1>

      <section className="panel stack" aria-labelledby="ds-brand">
        <h2 id="ds-brand">
          <Zh>品牌</Zh>
        </h2>
        <Logo size={72} />
        <div className="row">
          {MOODS.map((m) => (
            <figure key={m.mood} className="ds-frog">
              <FrogMascot mood={m.mood} size={120} title={m.label} />
              <figcaption>
                <Zh>{m.label}</Zh>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="row">
          {POSES.map((p) => (
            <figure key={p.pose} className="ds-frog">
              <FrogMascot mood={p.mood} pose={p.pose} size={140} title={`全身青蛙：${p.label}`} />
              <figcaption>
                <Zh>{p.label}</Zh>
              </figcaption>
            </figure>
          ))}
        </div>
        <ul className="ds-swatches list-plain">
          {COLORS.map(([hex, name]) => (
            <li key={hex}>
              <span className="ds-swatch" style={{ background: hex }} aria-hidden="true" />
              <Zh>{name}</Zh>
              <span className="num muted">{hex}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel stack" aria-labelledby="ds-ui">
        <h2 id="ds-ui">
          <Zh>按鈕與數學物件</Zh>
        </h2>
        <div className="row">
          <Button label="上一步" icon="arrow-left" size="lg" />
          <Button label="開始" icon="play" variant="primary" size="lg" />
          <Button label="下一步" iconAfter="arrow-right" size="lg" />
        </div>
        <div className="math-card">
          <Equation text="7 = 3 + 4" size="xl" />
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <span className="tray">
            <BallGroup count={3} />
          </span>
          <span className="tray">
            <BallGroup count={4} />
          </span>
        </div>
        <TenFrame solid={8} ring={2} size={36} />
      </section>

      <section className="panel stack" aria-labelledby="ds-zhuyin-size">
        <h2 id="ds-zhuyin-size">
          <Zh>注音大小比較</Zh>
        </h2>
        <div className="ds-size-grid">
          {ZHUYIN_SIZES.map((o) => (
            <figure key={o.id} className="ds-size" data-testid={`zy-size-${o.id}`} style={{ ['--zy-scale' as string]: String(o.scale) }}>
              <figcaption className="tag tag--accent">
                <span className="num">{o.id}</span>
                <Zh noZhuyin>{`注音是中文字的 ${Math.round(o.scale * 100)}%`}</Zh>
              </figcaption>
              <p className="ds-zhuyin-sample">
                <Zh>{'數一數，池塘裡有幾片荷葉？'}</Zh>
              </p>
              <p className="ds-zhuyin-sample">
                <Zh>{'小青蛙往前跳三格。'}</Zh>
              </p>
            </figure>
          ))}
        </div>
      </section>

      <section className="panel stack" aria-labelledby="ds-zhuyin">
        <h2 id="ds-zhuyin">
          <Zh>注音排版測試</Zh>
        </h2>
        <ul className="list-plain stack ds-zhuyin-cases">
          {ZHUYIN_CASES.map((c) => (
            <li key={c.label} data-testid={`zy-${c.label}`}>
              <span className="tag">
                <Zh noZhuyin>{c.label}</Zh>
              </span>
              <p className="ds-zhuyin-sample">
                <Zh speak>{c.text}</Zh>
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
