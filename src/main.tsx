import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-sans-tc/500.css';
import '@fontsource/noto-sans-tc/600.css';
import '@fontsource/noto-sans-tc/700.css';
import '@fontsource/noto-sans-tc/800.css';
import '@fontsource/noto-sans-tc/900.css';
// one type system on every page (DESIGN_SYSTEM.md): Noto for text and
// zhuyin, 粉圓 (Huninn) for display type, Nunito for numbers
import '@fontsource/huninn/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/zhuyin.css';
import './styles/components.css';
import './styles/math.css';
import './styles/shared.css';
import './styles/lesson.css';
import './styles/motion.css';
import './styles/forced-colors.css';
import { App } from './app/App';
import { installChunkReload } from './app/chunkLoad';
import { registerOffline } from './offline/registerOffline';
import { whenStyled } from './app/mainStyles';

// a page's file that fails to load (flaky network, new version) reloads once
installChunkReload();

// the first screen (index.html) stays until the site's styles are on; then the site replaces it
void whenStyled().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});

// the offline copy (published site only)
registerOffline();
