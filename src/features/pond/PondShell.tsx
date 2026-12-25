// 池塘冒險 (Sam's world) lives inside 探險: this wraps its pages in the pond
// page background. Colours and type are the whole site's (tokens.css).
import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Preparing } from '../../app/Preparing';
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
