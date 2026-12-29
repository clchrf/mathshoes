// Local-only persistence. No accounts, no network, no third-party tracking.
const PREFIX = 'mathshoes:v1:';

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown): void {
  try {
    globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // storage full or blocked (private mode) — the app keeps working in memory
  }
}

export function removeKey(key: string): void {
  try {
    globalThis.localStorage?.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

/**
 * Every saved key under the prefix (returned WITHOUT the prefix) with its raw
 * text, for the records file (src/features/backup). Blocked storage → [].
 */
export function listSaved(): Array<{ key: string; raw: string }> {
  const out: Array<{ key: string; raw: string }> = [];
  try {
    const ls = globalThis.localStorage;
    if (!ls) return out;
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (!k || !k.startsWith(PREFIX)) continue;
      const raw = ls.getItem(k);
      if (raw !== null) out.push({ key: k.slice(PREFIX.length), raw });
    }
  } catch {
    /* storage blocked: nothing to list */
  }
  return out;
}

/**
 * Replace saved records in one go (loading a records file): remove `remove`,
 * then write every value of `write` (keys without the prefix). All or
 * nothing: if any write fails (storage full or blocked), every key touched is
 * put back as it was and the result is false.
 */
export function replaceSaved(remove: readonly string[], write: Readonly<Record<string, unknown>>): boolean {
  const touched = [...new Set([...remove, ...Object.keys(write)])];
  let ls: Storage;
  const before = new Map<string, string | null>();
  try {
    const found = globalThis.localStorage;
    if (!found) return false;
    ls = found;
    // read everything first: if storage cannot be read, nothing is changed
    for (const k of touched) before.set(k, ls.getItem(PREFIX + k));
  } catch {
    return false;
  }
  try {
    for (const k of remove) ls.removeItem(PREFIX + k);
    for (const [k, v] of Object.entries(write)) ls.setItem(PREFIX + k, JSON.stringify(v));
    return true;
  } catch {
    try {
      // clear first, so the old values have the room they had before
      for (const k of touched) ls.removeItem(PREFIX + k);
      for (const [k, raw] of before) if (raw !== null) ls.setItem(PREFIX + k, raw);
    } catch {
      /* cannot even put it back: nothing more to do */
    }
    return false;
  }
}

/** Remove every mathshoes key (settings are kept unless includeSettings). */
export function clearAll(includeSettings = false): void {
  try {
    const ls = globalThis.localStorage;
    if (!ls) return;
    const keys: string[] = [];
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (k && k.startsWith(PREFIX) && (includeSettings || k !== PREFIX + 'settings')) keys.push(k);
    }
    keys.forEach((k) => ls.removeItem(k));
  } catch {
    /* ignore */
  }
}
