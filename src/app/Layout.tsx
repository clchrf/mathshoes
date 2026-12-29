import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './ErrorBoundary';
import { Preparing } from './Preparing';
import { Logo, BRAND } from '../components/branding/Brand';
import { Zh } from '../components/zhuyin/ZhuyinText';
import { Icon, type IconName } from '../components/accessibility/Icon';
import { useSettings } from '../features/settings/SettingsContext';
import { ZhuyinToggle } from '../features/settings/ZhuyinToggle';
import { SpeechQuickToggle } from '../features/settings/SpeechQuickToggle';
import { BreakReminder } from '../features/wellbeing/BreakReminder';
import { ScanController } from '../components/accessibility/ScanController';
import { TapGuard } from '../components/accessibility/TapGuard';
import { settleAfterScreenChange } from '../engine/input/settle';
import { rememberPageForFeedback } from '../features/feedback/lastPage';
import { useProfiles } from '../features/profiles/ProfilesContext';
import { ChildSwitch, DemoNote, WhoIsPlayingDialog, WhoIsPlayingPage } from '../features/profiles/WhoIsPlaying';

export const NAV_ITEMS: Array<{ to: string; label: string; icon: IconName }> = [
  { to: '/', label: '池塘冒險', icon: 'home' },
  { to: '/learn', label: '我的學習', icon: 'map' },
  { to: '/lab', label: '數學實驗室', icon: 'lab' },
  { to: '/tools', label: '數學工具箱', icon: 'tools' },
  { to: '/start', label: '我喜歡的學習方式', icon: 'star' },
  { to: '/settings', label: '學習設定', icon: 'settings' },
];

export function Layout() {
  const { settings } = useSettings();
  const profiles = useProfiles();
  const picking = profiles.mode === 'picking';
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const demoRef = useRef<HTMLDivElement>(null);

  // Esc closes the menu (focus back on 選單); a click outside the header closes it too.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      toggleRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [menuOpen]);
  // Tell the page how much of the top the sticky header covers, so focusing a new
  // question (or scrolling to it) lands below the header instead of under it.
  // The 大人示範 note sticks above the header: the header sticks just under it.
  const demo = profiles.mode === 'demo';
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement;
    const update = () => {
      const note = demoRef.current;
      const noteH = note ? note.offsetHeight : 0;
      root.style.setProperty('--demo-h', `${noteH}px`);
      const covers = (getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0) + noteH;
      root.style.setProperty('--header-h', `${covers}px`);
    };
    update();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    ro?.observe(header);
    if (demoRef.current) ro?.observe(demoRef.current);
    window.addEventListener('resize', update);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', update);
      root.style.removeProperty('--demo-h');
    };
  }, [location.pathname, demo]);
  const inLesson = /^\/learn\/[^/]+/.test(location.pathname);
  const compact = inLesson && settings.focusMode;

  // Close the mobile menu on navigation; stop speech that belongs to the old page.
  // A new page: for a moment a stray tap cannot leave or skip (TapGuard 不跳走).
  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo?.(0, 0);
    settleAfterScreenChange();
    // 意見回饋 names the page a grown-up came from (its path only, this tab only)
    rememberPageForFeedback(location.pathname);
  }, [location.pathname]);

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        跳到主要內容
      </a>
      {demo && <DemoNote noteRef={demoRef} />}
      {/* the lesson look is set from the address, so the header does not jump when the lesson arrives */}
      <header className={`site-header${inLesson ? ' site-header--lesson' : ''}${profiles.current && !compact ? ' site-header--child' : ''}`} ref={headerRef}>
        <div className="site-header__inner">
          <Link to="/" className="site-header__logo" aria-label={`${BRAND.name} ${BRAND.nameZh} 首頁`} data-speak="回到首頁" data-speak-kind="ui">
            <Logo size={44} />
          </Link>
          {/* who is playing (two or more children on this device); pressing it asks 「誰要玩？」 */}
          {!compact && <ChildSwitch />}
          {!compact && !picking && (
            <>
              <button
                ref={toggleRef}
                type="button"
                className="btn btn--secondary btn--md menu-toggle"
                aria-expanded={menuOpen}
                aria-controls="site-nav"
                onClick={() => setMenuOpen((o) => !o)}
                data-speak="選單"
                data-speak-kind="ui"
              >
                <Icon name={menuOpen ? 'close' : 'menu'} />
                <Zh>選單</Zh>
              </button>
              <nav id="site-nav" className={`site-nav ${menuOpen ? 'is-open' : ''}`} aria-label="主要選單">
                <ul>
                  {NAV_ITEMS.map((item) => (
                    <li key={item.to}>
                      <NavLink to={item.to} end={item.to === '/'} className="site-nav__link" data-speak={item.label} data-speak-kind="ui">
                        <Icon name={item.icon} />
                        <Zh>{item.label}</Zh>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
            </>
          )}
          <div className="site-header__quick">
            {/* Lessons have their own 注音 toggle in the lesson bar. */}
            {!inLesson && <ZhuyinToggle />}
            <SpeechQuickToggle />
          </div>
        </div>
      </header>
      <BreakReminder />
      <ErrorBoundary scope="page" resetKey={location.pathname}>
        {/* pages load the first time they are opened (App.tsx) */}
        <Suspense fallback={<Preparing page />}>
          {/* two or more children and nobody chosen in this tab yet: ask first, then go straight on */}
          {picking ? <WhoIsPlayingPage /> : <Outlet />}
        </Suspense>
      </ErrorBoundary>
      {profiles.shared && <WhoIsPlayingDialog />}
      <ScanController />
      <TapGuard />
      {!inLesson && (
        <footer className="site-footer">
          <div className="site-footer__inner">
            <span className="site-footer__brand">
              <span className="num">mathshoes</span> <Zh noZhuyin>{BRAND.nameZh}</Zh>
            </span>
            <span className="muted">
              <Zh>{BRAND.tagline}</Zh>
            </span>
            <Link to="/about" data-speak="關於數鞋" data-speak-kind="ui">
              <Zh>關於數鞋</Zh>
            </Link>
            <Link to="/grownups" data-speak="家長角落" data-speak-kind="ui">
              <Zh>家長角落</Zh>
            </Link>
            {/* a grown-ups' page that explains first, never a bare mailto: on a child's screen */}
            <Link to="/grownups/feedback" data-speak="意見回饋" data-speak-kind="ui">
              <Zh>意見回饋</Zh>
            </Link>
            <span className="muted">
              <Zh>學習紀錄只存在這台裝置，不需要帳號。</Zh>
            </span>
          </div>
        </footer>
      )}
    </div>
  );
}
