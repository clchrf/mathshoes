// A registry of files collected by name (import.meta.glob without `eager`):
// which ids exist is known at once from the file names, but a file is only
// downloaded the first time it is asked for. Used for games, theater episodes,
// animated explanations and toolbox tools.
import { use } from 'react';

export interface LazyRegistry<T> {
  /** every id, sorted (no file is loaded) */
  ids: string[];
  has(id: string): boolean;
  /**
   * The item, loading its file the first time. The same promise is returned on
   * every call (React's `use()` needs that), a failed one too: the error then
   * reaches the ErrorBoundary, whose 再試一次 reloads the page. (Forgetting a
   * failed load made every render start a new download: an endless loop of
   * requests behind 準備中…….)
   */
  load(id: string): Promise<T | undefined>;
  /** Load everything (tests, checks). */
  loadAll(): Promise<Record<string, T>>;
}

export function lazyRegistry<M, T>(
  loaders: Record<string, () => Promise<M>>,
  /** the id for a file path (e.g. the folder or the file name) */
  idOf: (path: string) => string | undefined,
  /** the item a loaded module provides */
  pick: (mod: M) => T | undefined,
): LazyRegistry<T> {
  const byId: Record<string, () => Promise<M>> = Object.create(null);
  for (const [path, load] of Object.entries(loaders)) {
    const id = idOf(path);
    if (id) byId[id] = load;
  }
  const ids = Object.keys(byId).sort();
  const has = (id: string) => id in byId;
  const loading = new Map<string, Promise<T | undefined>>();

  const load = (id: string): Promise<T | undefined> => {
    const known = loading.get(id);
    if (known) return known;
    const p = has(id)
      ? byId[id]().then((mod) => {
          // no module: the page is reloading itself (app/chunkLoad.ts); keep waiting quietly
          if (!mod) return new Promise<never>(() => {});
          return pick(mod);
        })
      : Promise.resolve(undefined);
    // React's use() reads a settled promise's `status`/`value` without suspending
    // again: mark ours, so a file that is already here renders at once
    const tracked = p as Promise<T | undefined> & { status?: string; value?: T | undefined; reason?: unknown };
    p.then(
      (value) => {
        tracked.status = 'fulfilled';
        tracked.value = value;
      },
      (reason: unknown) => {
        tracked.status = 'rejected';
        tracked.reason = reason;
      },
    );
    loading.set(id, p);
    return p;
  };

  return {
    ids,
    has,
    load,
    loadAll: async () => {
      const all: Record<string, T> = {};
      for (const id of ids) {
        const item = await load(id);
        if (item !== undefined) all[id] = item;
      }
      return all;
    },
  };
}

/** `./a/b/<name>.kind.tsx` → `<name>` */
export const fileId = (path: string) => path.split('/').pop()?.split('.')[0];
/** `./<folder>/<File>.kind.tsx` → `<folder>` */
export const folderId = (path: string) => path.split('/')[1];

/**
 * In a component: the item for `id`, suspending (nearest <Suspense>) while its
 * file loads the first time; undefined if there is no such id.
 */
export function useLazyItem<T>(registry: LazyRegistry<T>, id: string): T | undefined {
  if (!registry.has(id)) return undefined;
  // always through use() (React warns when a render that suspended stops calling it)
  return use(registry.load(id));
}
