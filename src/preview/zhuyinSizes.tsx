// Dev-only preview (not part of the production build): zhuyin readability check
// across the text styles the site actually uses.
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-sans-tc/500.css';
import '@fontsource/noto-sans-tc/600.css';
import '@fontsource/noto-sans-tc/700.css';
import '@fontsource/noto-sans-tc/800.css';
import '@fontsource/noto-sans-tc/900.css';
import '@fontsource/huninn/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/zhuyin.css';
import '../styles/components.css';
import { SettingsProvider } from '../features/settings/SettingsContext';
import { Zh } from '../components/zhuyin/ZhuyinText';
import { Button } from '../components/accessibility/Button';

const OPTIONS = [
  { id: 'A', scale: 0.35, note: '課本比例：三個符號約等於一個字高' },
  { id: 'B', scale: 0.42, note: '' },
  { id: 'C', scale: 0.5, note: '目前' },
  { id: 'D', scale: 0.58, note: '' },
];

function Preview() {
  return (
    <main className="page" id="sizes" style={{ maxWidth: 1400 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {OPTIONS.map((o) => (
          <section key={o.id} className="panel stack" style={{ ['--zy-scale' as string]: String(o.scale), ['--zy-min' as string]: '0px' }}>
            <p className="tag tag--accent" style={{ fontSize: '1.1rem', alignSelf: 'flex-start' }}>
              <span className="num">
                {o.id}　{Math.round(o.scale * 100)}%
              </span>
              {o.note && <span>　{o.note}</span>}
            </p>
            <h2 style={{ margin: 0 }}>
              <Zh>數一數，池塘裡有幾片荷葉？</Zh>
            </h2>
            <p style={{ margin: 0 }}>
              <Zh>小青蛙往前跳三格，再往回跳一格。八加五可以先湊成十。</Zh>
            </p>
            <div className="row">
              <Button label="上一步" icon="arrow-left" />
              <Button label="下一步" variant="primary" iconAfter="arrow-right" />
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <SettingsProvider>
    <Preview />
  </SettingsProvider>,
);
