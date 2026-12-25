// Shared building blocks for the three free-play areas (實驗室、遊樂場、工具箱):
// persisted per-item state, the index tile grid and the item page header.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton, Button } from '../../components/accessibility/Button';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { loadJSON, saveJSON } from '../../engine/persistence/storage';
import { useProgress, type RecentItem } from '../progress/ProgressContext';
import { useCardPreview } from './previews/CardPreview';
import { PREVIEWS } from './previews';
import './toolbox.css';

/**
 * useState that is saved to localStorage under `key`, so a refresh restores
 * the exact screen. Stored objects are merged over `initial` so new fields
 * added later always have a value.
 */
export function usePersistentState<T>(key: string, initial: T | (() => T)) {
  const [value, setValue] = useState<T>(() => {
    const fallback = typeof initial === 'function' ? (initial as () => T)() : initial;
    const loaded = loadJSON<unknown>(key, fallback);
    // a saved value of another shape (an older version, half-cleared storage) is not used
    if (fallback && typeof fallback === 'object' && !Array.isArray(fallback)) {
      if (!loaded || typeof loaded !== 'object' || Array.isArray(loaded)) return fallback;
      // keep only saved fields whose type matches the starting value's field
      const merged: Record<string, unknown> = { ...(fallback as Record<string, unknown>) };
      for (const [k, v] of Object.entries(loaded as Record<string, unknown>)) {
        if (!Object.prototype.hasOwnProperty.call(merged, k)) continue;
        const want = merged[k];
        const same =
          want === null || want === undefined
            ? true // an empty starting field ("nothing picked yet") can hold any saved value
            : v === null
              ? false
              : Array.isArray(want)
                ? Array.isArray(v)
                : typeof want === typeof v && (typeof v !== 'number' || Number.isFinite(v));
        if (same) merged[k] = v;
      }
      return merged as T;
    }
    if (Array.isArray(fallback)) return Array.isArray(loaded) ? (loaded as T) : fallback;
    return typeof loaded === typeof fallback ? (loaded as T) : fallback;
  });
  useEffect(() => {
    saveJSON(key, value);
  }, [key, value]);
  return [value, setValue] as const;
}

/** Record "recently opened" once per item visit. */
export function useRecordRecent(kind: RecentItem['kind'], id: string | undefined, title: string | undefined, path: string) {
  const { addRecent } = useProgress();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!id || !title || last.current === id) return;
    last.current = id;
    addRecent({ kind, id, title, path });
  }, [kind, id, title, path, addRecent]);
}

export interface IndexEntry {
  id: string;
  title: string;
  description: string;
  path: string;
  tag?: string;
}

/** Index page: heading, a calm intro and a grid of tiles. */
export function ActivityIndex({ title, intro, entries, listLabel }: { title: string; intro: string; entries: IndexEntry[]; listLabel: string }) {
  return (
    <>
      <header className="activity-index__head">
        <FrogMascot size={64} className="activity-frog is-decorative" />
        <div>
          <h1 className="activity-index__title">
            <Zh>{title}</Zh>
          </h1>
          <p className="activity-index__intro">
            <Zh speak>{intro}</Zh>
          </p>
        </div>
      </header>
      <ul className="grid-cards list-plain" aria-label={listLabel}>
        {entries.map((e) => (
          <li key={e.id}>
            <ActivityTile entry={e} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** One index tile, with its animated picture on top when it has one. */
function ActivityTile({ entry: e }: { entry: IndexEntry }) {
  // previews are keyed by the v1 paths (/tools/…); v2 moved the toolbox under /grownups
  const { tileProps, preview } = useCardPreview(PREVIEWS[e.path] ?? PREVIEWS[e.path.replace(/^\/grownups(?=\/)/, '')]);
  return (
    <Link
      className={`tile activity-tile ${preview ? 'activity-tile--preview' : ''}`}
      to={e.path}
      data-speak={`${e.title}。${e.description}`}
      data-speak-kind="ui"
      {...tileProps}
    >
      {preview}
      <span className="tile__title">
        <Zh>{e.title}</Zh>
      </span>
      {/* the math purpose is for grown-ups: spoken on tap and read by screen readers, not printed on the card */}
      <span className="sr-only">{e.description}</span>
      {e.tag && (
        <span className="tile__meta">
          <span className="tag">
            <Zh>{e.tag}</Zh>
          </span>
        </span>
      )}
    </Link>
  );
}

/** Item page header: title, one-sentence purpose; 重新開始 and 我做完了 at the
 *  top right. The way back is ActivityExit, at the bottom left of the page
 *  (CLAUDE.md §5, the same place as a pond game's exit). */
export function ActivityHeader({
  title,
  purpose,
  onReset,
  foldPurpose,
  done,
}: {
  title: string;
  purpose: string;
  onReset?: () => void;
  /** 我做完了 (world/DoneBar): at the top right, away from the activity's own
   *  buttons, so a double tap on them can never end the activity */
  done?: ReactNode;
  /** Children's pages: the math purpose (written for grown-ups) folds behind 「這裡在學什麼？」,
   *  so the activity — not a paragraph — is what the child sees first. */
  foldPurpose?: boolean;
}) {
  return (
    <header className="activity-head">
      {(onReset || done) && (
        <div className="activity-head__bar" data-scan-group="tools">
          {onReset && <Button label="重新開始" icon="replay" variant="secondary" onClick={onReset} />}
          {done}
        </div>
      )}
      <h1 className="activity-head__title">
        <Zh>{title}</Zh>
      </h1>
      {foldPurpose ? (
        <details className="activity-head__about">
          <summary data-speak="這裡在學什麼？" data-speak-kind="ui">
            <Zh>這裡在學什麼？</Zh>
          </summary>
          <p className="activity-head__purpose">
            <Zh speak>{purpose}</Zh>
          </p>
        </details>
      ) : (
        <p className="activity-head__purpose">
          <Zh speak>{purpose}</Zh>
        </p>
      )}
    </header>
  );
}

/** The way back from an item page: bottom left, a grey pill, the same as a
 *  pond game's 「← 回到…」 (GameShell). Reached after the task when scanning. */
export function ActivityExit({ backTo, backLabel }: { backTo: string; backLabel: string }) {
  return (
    <div className="activity-exit" data-scan-group="tools">
      <LinkButton to={backTo} label={backLabel} icon="arrow-left" size="lg" />
    </div>
  );
}

export function ItemNotFound({ backTo, backLabel }: { backTo: string; backLabel: string }) {
  return (
    <div className="panel activity-missing">
      <p>
        <Zh speak>找不到這個項目。</Zh>
      </p>
      <LinkButton to={backTo} label={backLabel} icon="arrow-left" variant="primary" />
    </div>
  );
}

/** A labelled white card for the main activity area. */
export function Stage({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <section className={['activity-stage', className].filter(Boolean).join(' ')} aria-label={label}>
      {children}
    </section>
  );
}

/** "重新開始" placed at the end of a tool/game. */
export function ResetRow({ onReset, label = '重新開始' }: { onReset: () => void; label?: string }) {
  return (
    <div className="activity-reset">
      <Button label={label} icon="replay" variant="secondary" onClick={onReset} />
    </div>
  );
}
