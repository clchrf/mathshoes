import { NavLink, Outlet } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton } from '../../components/accessibility/Button';
import { UiIcon } from '../../components/icons/UiIcon';
import { GROWNUPS_SECTIONS, grownupsPath } from './sections';
import './grownups.css';

/**
 * Frame for every grown-ups page: a way back to the child's world, the
 * section nav, and <main>. Pages render their content only (no <main>).
 * No <header> element here: the site already has a banner landmark.
 */
export function GrownupsLayout() {
  return (
    <div className="gu">
      <div className="gu-bar no-print">
        <div className="gu-bar__inner">
          <LinkButton to="/" label="回到孩子的世界" icon="arrow-left" variant="quiet" />
          <p className="gu-bar__title">
            <UiIcon name="parent" size={22} />
            <Zh>家長角落</Zh>
          </p>
        </div>
        <nav className="gu-nav" aria-label="家長角落">
          <ul>
            {GROWNUPS_SECTIONS.map((s) => (
              <li key={s.path}>
                <NavLink to={grownupsPath(s.path)} end={s.path === ''} className="gu-nav__link" data-speak={s.label} data-speak-kind="ui">
                  <UiIcon name={s.icon} size={20} />
                  <Zh>{s.label}</Zh>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <main id="main" className="page gu-main">
        <Outlet />
      </main>
    </div>
  );
}
