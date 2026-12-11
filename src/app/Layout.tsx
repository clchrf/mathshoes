// The child's frame (BLUEPRINT §4.2): no text menu. A slim top bar with home
// on the left and a small 大人 door on the right. Lessons and v2 games bring
// their own bar / exit, and the grown-ups corner has its own layout, so the
// kid bar stays out of their way. The skip link, scanning (一個按鍵也能玩),
// the tap guard and the play-time reminder are always mounted.
import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { BRAND } from '../components/branding/Brand';
import { UiIcon } from '../components/icons/UiIcon';
import { Zh } from '../components/zhuyin/ZhuyinText';
import { BreakReminder } from '../features/wellbeing/BreakReminder';
import { ScanController } from '../components/accessibility/ScanController';
import { TapGuard } from '../components/accessibility/TapGuard';
import './layout.css';

/** Pages that bring their own top bar or exit. */
function ownsChrome(pathname: string): boolean {
  return /^\/learn\/[^/]+/.test(pathname) || /^\/go\//.test(pathname) || /^\/grownups(\/|$)/.test(pathname);
}

function KidBar({ atHome }: { atHome: boolean }) {
  return (
    <header className="site-header kid-bar">
      <div className="kid-bar__inner">
        {atHome ? (
          <span className="kid-bar__brand" role="img" aria-label={`${BRAND.name} ${BRAND.nameZh}`}>
            <span className="kid-bar__word" aria-hidden="true">
              {BRAND.name}
            </span>
            <span className="kid-bar__zh" aria-hidden="true">
              <Zh noZhuyin>{BRAND.nameZh}</Zh>
            </span>
          </span>
        ) : (
          <Link to="/" className="btn btn--secondary btn--md kid-bar__home" data-speak="回到首頁" data-speak-kind="ui">
            <UiIcon name="home" />
            <Zh>首頁</Zh>
          </Link>
        )}
        <Link to="/grownups" className="btn btn--quiet btn--md kid-bar__grownups" data-speak="大人" data-speak-kind="ui">
          <UiIcon name="parent" />
          <Zh>大人</Zh>
        </Link>
      </div>
    </header>
  );
}

export function Layout() {
  const { pathname } = useLocation();

  // a new page starts at the top
  useEffect(() => {
    window.scrollTo?.(0, 0);
  }, [pathname]);

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        跳到主要內容
      </a>
      {!ownsChrome(pathname) && <KidBar atHome={pathname === '/'} />}
      <BreakReminder />
      <Outlet />
      <ScanController />
      <TapGuard />
    </div>
  );
}
