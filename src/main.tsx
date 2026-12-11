import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fonts (all self-hosted, OFL; files are split by unicode-range, so a browser
// only downloads the pieces a page actually uses). See DESIGN_SYSTEM.md §2.
// Body and small UI text, and every zhuyin column:
import '@fontsource/noto-sans-tc/500.css';
import '@fontsource/noto-sans-tc/600.css';
import '@fontsource/noto-sans-tc/700.css';
import '@fontsource/noto-sans-tc/800.css';
import '@fontsource/noto-sans-tc/900.css';
// Child-facing large text (jf open 粉圓 has a single weight):
import '@fontsource/huninn/400.css';
// Numerals:
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/zhuyin.css';
import './styles/components.css';
import './styles/math.css';
import './styles/lesson.css';
import './styles/motion.css';
import { App } from './app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
