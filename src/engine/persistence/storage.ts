// Local-only persistence. No accounts, no network, no third-party tracking.
//
// Every feature saves through loadJSON / saveJSON / removeKey (localStorage)
// or loadSession / saveSession / removeSession (sessionStorage, this tab
// only). Which child the data belongs to is decided HERE, once, so no feature
// has to know about children and no feature can write outside its child.
//
// KEY LAYOUT (localStorage; every key starts with PREFIX = 'mathshoes:v1:')
//
//   mathshoes:v1:<key>           the FIRST child on this device. These are exactly
//                                the keys every device had before children existed:
//                                a family with one child keeps its records with zero
//                                migration (nothing is moved or renamed, ever).
//   mathshoes:v1:c:<id>:<key>    each child added later. <id> is a short random id
//                                (a–z, 0–9). Never a name: a child is an animal only.
//   mathshoes:v1:device:<name>   device-level, shared by every child (DEVICE_KEYS):
//                                  children      the list of children: { v: 1, children: [{ id, animal }] }
//                                  speech-voice  the reading voice chosen in 設定: voices belong to
//                                                the device, not the child (written only once a
//                                                second child exists; see SettingsContext)
//
// <key> is a feature's own key: progress, settings, journey, play-timer,
// explore-run, heard-lines, onepage, onepage-place, worksheet-options, print:*,
// tool:*, lab:*, play:*, piece:* … It never starts with 'c:' or 'device:'
// (reserved; a development build throws).
//
// Per child: by default EVERY key, settings included. Accessibility settings
// are per child on purpose: siblings or classmates on one tablet need
// different preferences (one uses big buttons and one-key scanning, another
// reads without zhuyin), and a preference must never be changed by another
// child's choice. The only shared ones are DEVICE_KEYS and the tab keys below.
//
// SESSIONSTORAGE (this tab only)
//   per child, with the same prefixes:  shell:<game> (a game's screen), visit-work:<activity>
//   tab-level (TAB_KEYS, never per child, never in demo memory):
//     mathshoes:v1:grownups-ok   the adult check was passed (features/grownups/gate.ts)
//     mathshoes:v1:chunk-reload  a page file failed to load once (app/chunkLoad.ts)
//     mathshoes:v1:child         who is playing in this tab (features/profiles)
//     mathshoes:v1:demo          大人示範 is on in this tab (features/profiles)
//     mathshoes:v1:backup-loaded a records file was just loaded (features/backup)
//     mathshoes:v1:feedback-from the page 意見回饋 was opened from (features/feedback)
//
// SCOPES (setChildScope / setMemoryScope): 'child' reads and writes the keys
// above. 'demo' (大人示範) and 'picking' (「誰要玩？」 before anyone is chosen)
// live in memory only: nothing at all is written to localStorage or to the
// per-child sessionStorage keys; device keys are still read from the device,
// but writes to them stay in memory too. A reload drops the memory.
//
// For backup / restore: a child's keys are the localStorage keys for which
// isChildKey(key, id) is true (childKeyPrefix(id) + <key>; for the first child
// minus the reserved 'c:' and 'device:' namespaces); listChildren() gives
// every child on the device. Device keys are DEVICE_NS + a DEVICE_KEYS value.
// listSaved / replaceSaved work on the whole device, every child at once
// (features/backup judges `c:<id>:<key>` by its <key>, and carries
// device:children, so moving to a new device brings every child). They read
// and write the real localStorage whatever the scope, except that
// replaceSaved writes nothing during 大人示範 or 「誰要玩？」.

export const PREFIX = 'mathshoes:v1:';
/** The child every device starts with: its keys have no child part (see above). */
export const FIRST_CHILD_ID = 'first';
const CHILD_NS = `${PREFIX}c:`;
export const DEVICE_NS = `${PREFIX}device:`;

/** Device-level localStorage keys (under DEVICE_NS), shared by every child. */
export const DEVICE_KEYS = {
  children: 'children',
  speechVoice: 'speech-voice',
} as const;

/** Tab-level sessionStorage keys (under PREFIX): never per child, never in memory. */
export const TAB_KEYS = {
  gate: 'grownups-ok',
  chunkReload: 'chunk-reload',
  child: 'child',
  demo: 'demo',
  backupLoaded: 'backup-loaded',
  feedbackFrom: 'feedback-from',
} as const;
const TAB_FULL = new Set(Object.values(TAB_KEYS).map((k) => PREFIX + k));

const RESERVED = /^(c|device):/;
const CHILD_ID = /^[a-z0-9]{1,16}$/;

/* ------------------------------------------------------------------ */
/* Storage areas                                                       */
/* ------------------------------------------------------------------ */

interface Area {
  get(k: string): string | null;
  set(k: string, v: string): void;
  remove(k: string): void;
  keys(): string[];
}

/** The browser's storage; blocked or missing storage (private mode) reads as empty. */
function web(name: 'localStorage' | 'sessionStorage'): Area {
  const store = (): Storage | undefined => globalThis[name] as Storage | undefined;
  return {
    get: (k) => {
      try {
        return store()?.getItem(k) ?? null;
      } catch {
        return null;
      }
    },
    set: (k, v) => {
      try {
        store()?.setItem(k, v);
      } catch {
        // storage full or blocked (private mode): the app keeps working in memory
      }
    },
    remove: (k) => {
      try {
        store()?.removeItem(k);
      } catch {
        /* ignore */
      }
    },
    keys: () => {
      try {
        const s = store();
        if (!s) return [];
        const out: string[] = [];
        for (let i = 0; i < s.length; i++) {
          const k = s.key(i);
          if (k) out.push(k);
        }
        return out;
      } catch {
        return [];
      }
    },
  };
}

function memory(seed: Record<string, string> = {}): Area {
  const m = new Map(Object.entries(seed));
  return {
    get: (k) => m.get(k) ?? null,
    set: (k, v) => void m.set(k, v),
    remove: (k) => void m.delete(k),
    keys: () => [...m.keys()],
  };
}

/** Reads fall through to `under` until a key is written or removed in memory; writes stay in memory. */
function overlay(under: Area): Area {
  const m = new Map<string, string | null>();
  return {
    get: (k) => (m.has(k) ? (m.get(k) ?? null) : under.get(k)),
    set: (k, v) => void m.set(k, v),
    remove: (k) => void m.set(k, null),
    keys: () => [...new Set([...under.keys(), ...m.keys()])].filter((k) => (m.has(k) ? m.get(k) !== null : true)),
  };
}

const LOCAL = web('localStorage');
const SESSION = web('sessionStorage');

/* ------------------------------------------------------------------ */
/* Children                                                            */
/* ------------------------------------------------------------------ */

/** Where a child's keys start (the first child: just PREFIX). */
export function childKeyPrefix(id: string): string {
  return id === FIRST_CHILD_ID ? PREFIX : `${CHILD_NS}${id}:`;
}

/** Whether a full storage key belongs to this child (not to another child, the device or the tab). */
export function isChildKey(fullKey: string, id: string): boolean {
  if (id !== FIRST_CHILD_ID) return fullKey.startsWith(childKeyPrefix(id));
  return fullKey.startsWith(PREFIX) && !fullKey.startsWith(CHILD_NS) && !fullKey.startsWith(DEVICE_NS) && !TAB_FULL.has(fullKey);
}

/** A valid child id: the first child, or a short a–z0–9 id. */
export const isChildId = (id: unknown): id is string => typeof id === 'string' && (id === FIRST_CHILD_ID || CHILD_ID.test(id));

/** One child as saved on the device: an id and an animal. Nothing else, never a name. */
export interface SavedChild {
  id: string;
  /** an animal id (features/profiles/animals); null for the first child before a second one was added */
  animal: string | null;
}

/** The saved list, sanitized: unknown fields (a name, say) are dropped, never kept. [] when none is saved. */
export function loadChildList(): SavedChild[] {
  const raw = readDevice(DEVICE_AREA(), DEVICE_KEYS.children);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [];
  const r = raw as Record<string, unknown>;
  if (r.v !== 1 || !Array.isArray(r.children)) return [];
  const out: SavedChild[] = [];
  for (const c of r.children.slice(0, 32)) {
    if (!c || typeof c !== 'object') continue;
    const { id, animal } = c as Record<string, unknown>;
    if (!isChildId(id) || out.some((o) => o.id === id)) continue;
    out.push({ id, animal: typeof animal === 'string' && /^[a-z-]{1,20}$/.test(animal) ? animal : null });
  }
  return out;
}

/** Save the list of children (ids and animals only). */
export function saveChildList(list: readonly SavedChild[]): void {
  DEVICE_AREA().set(DEVICE_NS + DEVICE_KEYS.children, JSON.stringify({ v: 1, children: list.map(({ id, animal }) => ({ id, animal })) }));
}

/** Every child on this device; a device that never added a second child has one: the first child. */
export function listChildren(): SavedChild[] {
  const list = loadChildList();
  return list.length ? list : [{ id: FIRST_CHILD_ID, animal: null }];
}

/** This child's localStorage keys (full keys), whatever scope is active. */
export function childKeys(id: string): string[] {
  return LOCAL.keys().filter((k) => isChildKey(k, id));
}

/** Read one key of one child straight from the device (e.g. every child's settings for 「誰要玩？」). */
export function readChildJSON<T>(id: string, key: string, fallback: T): T {
  const raw = LOCAL.get(childKeyPrefix(id) + key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Delete everything of one child (records, settings, this tab's screens). Other children and the device are untouched. */
export function removeChildData(id: string): void {
  for (const k of childKeys(id)) LOCAL.remove(k);
  for (const k of SESSION.keys().filter((key) => isChildKey(key, id))) SESSION.remove(k);
}

/* ------------------------------------------------------------------ */
/* The whole device at once (records file: features/backup)            */
/* ------------------------------------------------------------------ */

/**
 * Every saved key under the prefix (returned WITHOUT the prefix) with its raw
 * text, for the records file (src/features/backup): every child's keys
 * (`c:<id>:…`), the first child's and the device's. Always the real
 * localStorage, never 大人示範's memory. Blocked storage → [].
 */
export function listSaved(): Array<{ key: string; raw: string }> {
  const out: Array<{ key: string; raw: string }> = [];
  for (const k of LOCAL.keys()) {
    if (!k.startsWith(PREFIX)) continue;
    const raw = LOCAL.get(k);
    if (raw !== null) out.push({ key: k.slice(PREFIX.length), raw });
  }
  return out;
}

/**
 * Replace saved records in one go (loading a records file): remove `remove`,
 * then write every value of `write` (keys without the prefix). All or
 * nothing: if any write fails (storage full or blocked), every key touched is
 * put back as it was and the result is false. During 大人示範 (or before a
 * child is chosen) nothing is written and the result is false: demo writes
 * nothing, and a file must not land over a child unseen.
 */
export function replaceSaved(remove: readonly string[], write: Readonly<Record<string, unknown>>): boolean {
  if (scope.kind !== 'child') return false;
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

/* ------------------------------------------------------------------ */
/* Scope: whose data loadJSON & co. read and write                      */
/* ------------------------------------------------------------------ */

export type ScopeKind = 'child' | 'demo' | 'picking';

interface Scope {
  kind: ScopeKind;
  /** the child (kind 'child' only) */
  childId: string | null;
  /** two or more children use this device (set by features/profiles, which reads the list) */
  shared: boolean;
  local: Area;
  session: Area;
  device: Area;
  /** prefix of this scope's keys in local and session */
  prefix: string;
}

function childScope(id: string, shared = false): Scope {
  return { kind: 'child', childId: id, shared, local: LOCAL, session: SESSION, device: LOCAL, prefix: childKeyPrefix(id) };
}

let scope: Scope = childScope(FIRST_CHILD_ID);
const DEVICE_AREA = () => scope.device;

/**
 * Read and write this child's keys from now on. `shared`: two or more
 * children use this device (features/profiles knows; a page rendered without
 * it, such as a test, is the one child of a one-child device and never reads
 * the list of children).
 */
export function setChildScope(id: string, shared = false): void {
  scope = childScope(isChildId(id) ? id : FIRST_CHILD_ID, shared);
}

/**
 * Read and write in memory only (大人示範, or 「誰要玩？」 before a child is
 * chosen). `seed`: starting values by key (e.g. settings for the picker).
 * Every call starts a fresh, empty memory.
 */
export function setMemoryScope(kind: 'demo' | 'picking', seed: Record<string, unknown> = {}): void {
  const start: Record<string, string> = {};
  for (const [k, v] of Object.entries(seed)) start[PREFIX + k] = JSON.stringify(v);
  scope = { kind, childId: null, shared: kind === 'picking', local: memory(start), session: memory(), device: overlay(LOCAL), prefix: PREFIX };
}

/** What is active now. */
export function currentScope(): { kind: ScopeKind; childId: string | null; shared: boolean } {
  return { kind: scope.kind, childId: scope.childId, shared: scope.shared };
}

/** Back to the first child (tests, and a device that never added a child). */
export function resetScope(): void {
  scope = childScope(FIRST_CHILD_ID);
}

/* ------------------------------------------------------------------ */
/* The API every feature uses                                          */
/* ------------------------------------------------------------------ */

function fullKey(key: string): string {
  if (RESERVED.test(key) && import.meta.env?.DEV) throw new Error(`mathshoes storage: "${key}" uses a reserved namespace`);
  return scope.prefix + key;
}

function readDevice(area: Area, name: string): unknown {
  const raw = area.get(DEVICE_NS + name);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** This child's saved value (localStorage), or `fallback`. */
export function loadJSON<T>(key: string, fallback: T): T {
  const k = fullKey(key);
  try {
    const raw = scope.local.get(k);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown): void {
  const k = fullKey(key);
  try {
    scope.local.set(k, JSON.stringify(value));
  } catch {
    // a value that cannot be written as JSON is not saved
  }
}

export function removeKey(key: string): void {
  scope.local.remove(fullKey(key));
}

/** Remove every key of the current child only (settings are kept unless includeSettings). */
export function clearAll(includeSettings = false): void {
  const settings = scope.prefix + 'settings';
  const mine = scope.kind === 'child' ? (k: string) => isChildKey(k, scope.childId ?? FIRST_CHILD_ID) : () => true;
  for (const k of scope.local.keys()) if (mine(k) && (includeSettings || k !== settings)) scope.local.remove(k);
}

/** This child's value for this tab (sessionStorage: kept through a reload, gone with the tab). */
export function loadSession(key: string): string | null {
  return scope.session.get(fullKey(key));
}

export function saveSession(key: string, value: string): void {
  scope.session.set(fullKey(key), value);
}

export function removeSession(key: string): void {
  scope.session.remove(fullKey(key));
}

/** A device-level value (DEVICE_KEYS). In demo / picking, writes stay in memory. */
export function loadDeviceJSON<T>(name: string, fallback: T): T {
  const v = readDevice(scope.device, name);
  return v === null ? fallback : (v as T);
}

export function saveDeviceJSON(name: string, value: unknown): void {
  scope.device.set(DEVICE_NS + name, JSON.stringify(value));
}

/** A tab-level value (TAB_KEYS): real sessionStorage, whatever the scope. */
export function readTab(name: string): string | null {
  return SESSION.get(PREFIX + name);
}

/** Set a tab-level value; null removes it. */
export function writeTab(name: string, value: string | null): void {
  if (value === null) SESSION.remove(PREFIX + name);
  else SESSION.set(PREFIX + name, value);
}
