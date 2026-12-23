// Load a page (or a town place, a playground game…) the first time it is
// opened, so the pond home downloads as little as possible. While the file
// loads, <Preparing> (Preparing.tsx) holds its place.
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

// Any component; the real props come from the module's own type.
type AnyComponent = ComponentType<any>;

/** When `import()` resolves to nothing, the page is reloading itself (chunkLoad.ts): keep waiting quietly. */
const never = () => new Promise<never>(() => {});

/** React.lazy for a named export: `lazyNamed(() => import('./LessonPage'), 'LessonPage')`. */
export function lazyNamed<M extends Record<K, AnyComponent>, K extends keyof M & string>(
  load: () => Promise<M>,
  name: K,
): LazyExoticComponent<M[K]> {
  return lazy(() => load().then((mod) => (mod ? { default: mod[name] } : never())));
}

/** React.lazy for a default export, with the same quiet reload handling. */
export function lazyDefault<C extends AnyComponent>(load: () => Promise<{ default: C }>): LazyExoticComponent<C> {
  return lazy(() => load().then((mod) => mod ?? never()));
}
