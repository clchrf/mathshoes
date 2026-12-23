// 池塘冒險 (Sam's world) lives inside 探險: this wraps its pages in the pond
// theme (scoped colours and type) so the rest of the site keeps its look.
import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Preparing } from '../../app/Preparing';
import '@fontsource/huninn/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './pond.theme.css';

export function PondShell() {
  return (
    <div className="pond-theme">
      {/* pond pages load the first time they are opened (App.tsx) */}
      <Suspense fallback={<Preparing page />}>
        <Outlet />
      </Suspense>
    </div>
  );
}
