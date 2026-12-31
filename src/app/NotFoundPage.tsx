import { FrogSays } from '../components/branding/Brand';
import { LinkButton } from '../components/accessibility/Button';

export function NotFoundPage() {
  return (
    <main id="main" className="page not-found">
      <h1 className="sr-only">找不到這一頁</h1>
      <div className="not-found__card">
        <FrogSays mood="thinking" size={96}>
          咦？這裡沒有東西。我們回到首頁吧。
        </FrogSays>
        <LinkButton to="/" label="回到首頁" icon="home" variant="primary" size="lg" />
      </div>
    </main>
  );
}
