import { Link, useParams } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import type { Showcase } from './showcase';
import './studio.css';

// Asset studio: the character library and every illustrated asset, rendered
// live from code. Sections register themselves (see showcase.ts).
const modules = import.meta.glob<{ showcase?: Showcase }>('/src/**/*.showcase.tsx', { eager: true });
const SECTIONS: Showcase[] = Object.values(modules)
  .map((m) => m.showcase)
  .filter((s): s is Showcase => Boolean(s))
  .sort((a, b) => a.order - b.order);

export function StudioPage() {
  const { sectionId } = useParams();
  const shown = sectionId ? SECTIONS.filter((s) => s.id === sectionId) : SECTIONS;
  return (
    <main id="main" className="studio" data-studio={sectionId ?? 'all'}>
      {!sectionId && (
        <header className="studio__head">
          <h1>
            <Zh>{'數鞋素材庫'}</Zh>
          </h1>
          <nav aria-label="sections">
            <ul className="studio__toc">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <Link to={`/studio/${s.id}`}>
                    <Zh>{s.title}</Zh>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
      )}
      {shown.map((s) => (
        <section key={s.id} className="studio__section" id={s.id} aria-labelledby={`studio-${s.id}`}>
          <h2 id={`studio-${s.id}`}>
            <Zh>{s.title}</Zh>
          </h2>
          <s.Component />
        </section>
      ))}
      {shown.length === 0 && <p className="num">{sectionId}</p>}
    </main>
  );
}
