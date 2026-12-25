// The Suspense fallback while a page, game or tool loads the first time: a
// calm stand-in. Nothing moves or spins (no animation at all, whatever the
// motion settings); a short 準備中…… appears only if loading takes a moment.
import { useEffect, useState } from 'react';
import { Zh } from '../components/zhuyin/ZhuyinText';
import { settleAfterScreenChange } from '../engine/input/settle';

/** How long loading may take before 準備中…… is shown (a quick load shows nothing at all). */
export const PREPARING_DELAY_MS = 400;

/**
 * The Suspense fallback. `page`: stands in for a whole page (a <main> that keeps
 * the footer where it was); otherwise a block inside a page (a game stage, a tool).
 */
export function Preparing({ page = false }: { page?: boolean }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setShow(true), PREPARING_DELAY_MS);
    return () => {
      window.clearTimeout(t);
      // the page has arrived: for a moment a stray tap cannot leave or skip (TapGuard 不跳走)
      settleAfterScreenChange();
    };
  }, []);
  const note = (
    <p className="preparing muted" role="status">
      {show && <Zh>準備中……</Zh>}
    </p>
  );
  return page ? (
    <main id="main" className="page preparing-page">
      {note}
    </main>
  ) : (
    note
  );
}
