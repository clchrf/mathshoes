// 紀錄備份和搬家: a grown-up saves this device's records to a file and loads
// them on another device (a new phone, a tablet, after clearing the browser).
// There is no server: the file goes wherever the grown-up keeps it, and
// nothing is uploaded. Loading treats the file as hostile: its size, its
// shape, every key and every value are checked before anything is written,
// and nothing from it is ever shown as HTML or run. The summary shown before
// loading is made of counts and dates this code works out, never of the
// file's own words.
import { listSaved, replaceSaved } from '../../engine/persistence/storage';
import { dayKey } from '../../engine/assessment/skillStatus';
import { isObj, sanitizeProgress } from '../progress/sanitizeProgress';
import type { Progress } from '../progress/ProgressContext';
import { sanitizeSettings } from '../settings/settingsModel';
import { sanitizePlace, sanitizeSet } from '../onepage/store';

export const BACKUP_APP = 'mathshoes';
export const BACKUP_KIND = 'records';
export const BACKUP_VERSION = 1;

/** A records file is a few kB to a few hundred kB; anything over this is not one. */
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
/** saved keys in one file (the site saves a few dozen) */
export const MAX_KEYS = 2000;
export const MAX_KEY_LENGTH = 120;
/** nesting of one saved value (the deepest the site saves is about 8) */
export const MAX_DEPTH = 32;
/** values, arrays and objects inside one saved value */
export const MAX_NODES = 200_000;
/** longer than any text the site saves (一題一頁 keeps up to 200 000 characters) */
export const MAX_STRING = 250_000;

export interface BackupFile {
  app: typeof BACKUP_APP;
  kind: typeof BACKUP_KIND;
  version: typeof BACKUP_VERSION;
  /** when the file was made (ISO 8601) */
  exportedAt: string;
  /** saved values by key, the 'mathshoes:v1:' prefix left off */
  data: Record<string, unknown>;
}

/** keys that must never become an object property or a saved key */
const UNSAFE = new Set(['__proto__', 'constructor', 'prototype']);

/** Up to six segments joined by ':', each of letters, digits, '.', '_' or '-' (no spaces, slashes, quotes). */
const KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}(?::[A-Za-z0-9][A-Za-z0-9._-]{0,63}){0,5}$/;

/** A per-child key, `c:<id>:<key>`: it is judged and checked as <key>. */
const CHILD_PREFIX = /^c:[A-Za-z0-9_-]{1,40}:/;
export const baseKey = (key: string): string => key.replace(CHILD_PREFIX, '');

/** Keys about this device or this visit, not about the child (see isRecordKey). */
const DEVICE_KEYS = new Set(['chunk-reload', 'grownups-ok', 'play-timer', 'backup-loaded', 'feedback-from', 'child', 'demo']);
const DEVICE_FAMILIES = ['test:', 'shell:', 'visit-work:'];

/**
 * THE rule for what a records file carries (download) and may write (load).
 * `key` is a saved key without the 'mathshoes:v1:' prefix. This is the only
 * place the rule lives; extend it here.
 *
 * In: every key under the prefix: learning records (progress), settings,
 * saved screens of tools, town places and games, print choices, 一題一頁,
 * the grown-ups' 指定練習 (today-assigned) ...
 * Per-child keys `c:<id>:<key>` come along by pattern: they are judged by
 * the <key> after `c:<id>:`, so a child's progress is carried like progress
 * and a child's play timer is left out like the play timer. A key that lists
 * the children (whatever its name) is carried like any other record.
 * The layout is storage.ts's (features/profiles): the first child keeps the
 * plain keys, `device:children` lists every child (carried, so a new device
 * gets every child) and `device:speech-voice` is the voice all children share
 * (carried, like the voice inside settings; a device without that voice
 * falls back to its own).
 *
 * Out: keys about this device or this visit, never about the child:
 * - play-timer: the rest reminder's running clock on this device;
 * - chunk-reload, grownups-ok, backup-loaded, feedback-from, child (who
 *   plays in this tab), demo (大人示範 is on), shell:*, visit-work:* live in
 *   sessionStorage (this visit only); they are listed so a file can never
 *   write them either;
 * - test:*: left behind by tests.
 *
 * Every key must also have a strict shape (KEY_PATTERN, at most
 * MAX_KEY_LENGTH characters), and may not carry a prefix of its own
 * ('mathshoes:…') or be an object-prototype name.
 */
export function isRecordKey(key: string): boolean {
  if (typeof key !== 'string' || key.length > MAX_KEY_LENGTH || !KEY_PATTERN.test(key)) return false;
  const base = baseKey(key);
  if (!base || UNSAFE.has(base) || UNSAFE.has(key) || /^mathshoes(?::|$)/i.test(base)) return false;
  if (DEVICE_KEYS.has(base)) return false;
  return !DEVICE_FAMILIES.some((family) => base.startsWith(family));
}

/**
 * Plain JSON data rebuilt from parsed JSON: null, booleans, finite numbers,
 * strings, arrays and plain objects only, with bounded depth, size and string
 * length. Keys named __proto__ / constructor / prototype are dropped.
 * Returns undefined when the value is out of bounds (the whole value is then
 * left out, never half of it).
 */
export function cleanJSON(value: unknown): unknown {
  let nodes = 0;
  let ok = true;
  const walk = (x: unknown, depth: number): unknown => {
    if (!ok) return null;
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) {
      ok = false;
      return null;
    }
    if (x === null || typeof x === 'boolean') return x;
    if (typeof x === 'number') {
      if (!Number.isFinite(x)) ok = false;
      return x;
    }
    if (typeof x === 'string') {
      if (x.length > MAX_STRING) ok = false;
      return x;
    }
    if (Array.isArray(x)) return x.map((y) => walk(y, depth + 1));
    if (isObj(x)) {
      const out: Record<string, unknown> = {};
      for (const k of Object.keys(x)) {
        if (UNSAFE.has(k)) continue;
        if (k.length > MAX_STRING) {
          ok = false;
          return null;
        }
        out[k] = walk(x[k], depth + 1);
      }
      return out;
    }
    ok = false; // functions, undefined, symbols: never in JSON
    return null;
  };
  const out = walk(value, 0);
  return ok ? out : undefined;
}

/**
 * Values the site already has a check for: the file's value goes through
 * the same check the site uses when it reads that value back (by base key,
 * so a child's own progress gets the progress check). Every other value is
 * read back by its own page with its own checks (usePersistentState keeps
 * only fields of the right type, for example).
 */
const SANITIZERS: Record<string, (v: unknown) => unknown> = {
  progress: sanitizeProgress,
  settings: sanitizeSettings,
  // saved with a version mark (store.ts saveSet)
  onepage: (v) => ({ v: 1, ...sanitizeSet(v) }),
  'onepage-place': sanitizePlace,
};

/* ------------------------------------------------------------------ */
/* Download                                                            */
/* ------------------------------------------------------------------ */

/** This device's records as a records file (keys sorted, so the same records make the same file). */
export function buildBackup(now = Date.now()): BackupFile {
  const data: Record<string, unknown> = {};
  const entries = listSaved()
    .filter((e) => isRecordKey(e.key))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  for (const { key, raw } of entries) {
    try {
      data[key] = JSON.parse(raw);
    } catch {
      /* a broken saved value is left out; the site ignores it too */
    }
  }
  return { app: BACKUP_APP, kind: BACKUP_KIND, version: BACKUP_VERSION, exportedAt: new Date(now).toISOString(), data };
}

/**
 * mathshoes-records-2026-12-29.json (the date on this device's calendar).
 * Plain ASCII on purpose: Chromium replaced a Chinese name (數鞋紀錄-….json),
 * and any other non-ASCII name, with a bare "download" with no extension
 * whenever the system locale was not UTF-8 (seen in Linux Chromium under the
 * C locale; kept as asked under C.UTF-8). A file without ".json" is hard to
 * find and may be greyed out in the load dialog, and the old browsers the
 * site supports could not be tried, so the name that works everywhere wins.
 */
export const backupFileName = (now = Date.now()): string => `mathshoes-records-${dayKey(now)}.json`;

export const backupText = (file: BackupFile): string => JSON.stringify(file);

/**
 * Save the file through the browser's own download (Blob + object URL +
 * <a download>): works in every browser the site supports (iOS 15 Safari,
 * Chrome 87) and needs no change to the Content-Security-Policy (a download
 * is not a resource the page loads). Returns false if the browser cannot.
 */
export function downloadText(text: string, fileName: string): boolean {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    a.hidden = true;
    // some older browsers only follow a link that is in the page
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Safari may still be reading the file a moment later
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Load                                                                */
/* ------------------------------------------------------------------ */

export type LoadProblem =
  /** larger than MAX_FILE_BYTES */
  | 'too-big'
  /** not text / not JSON */
  | 'not-json'
  /** JSON, but not a mathshoes records file */
  | 'not-ours'
  /** made by a newer version of the site */
  | 'newer'
  /** a mathshoes records file whose parts are missing or broken */
  | 'broken'
  /** nothing in it that could be loaded (loading it would only empty this device) */
  | 'empty';

export interface BackupSummary {
  /** when the file was made, or null if it does not say */
  exportedAt: number | null;
  /** the latest practice in the records */
  lastPracticeAt: number | null;
  /** days with practice that the records show (a lower bound: not every day leaves a date) */
  practiceDays: number;
  /** skills with something recorded */
  skills: number;
  /** lessons started */
  lessons: number;
  /** games and activities played */
  activities: number;
  hasSettings: boolean;
  /** other saved things: tool and town screens, print choices, 一題一頁 ... */
  otherSaved: number;
}

/** No practice at all in the file (made on a device nobody has played on yet?): the page says so plainly. */
export const noPractice = (s: BackupSummary): boolean => s.skills + s.lessons + s.activities === 0;

export interface LoadedBackup {
  /** checked values to write, by key (without the prefix) */
  records: Record<string, unknown>;
  /** entries in the file that are left out (this device's own keys, unknown shapes, out of bounds) */
  skipped: number;
  summary: BackupSummary;
}

export type ReadResult = { ok: true; backup: LoadedBackup } | { ok: false; problem: LoadProblem };

const EARLIEST = Date.UTC(2024, 0, 1);
/** The same, as a local day key (indDays, practiceDays). */
const FIRST_DAY = '2024-01-01';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Check a records file's text. Nothing is written here. */
export function readBackup(text: string, now = Date.now()): ReadResult {
  // a UTF-16 length never exceeds the UTF-8 byte count, so this is a safe first gate
  if (typeof text !== 'string' || text.length > MAX_FILE_BYTES) return { ok: false, problem: 'too-big' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return { ok: false, problem: 'not-json' };
  }
  if (!isObj(parsed) || parsed.app !== BACKUP_APP || parsed.kind !== BACKUP_KIND) return { ok: false, problem: 'not-ours' };
  const version = parsed.version;
  if (typeof version === 'number' && Number.isInteger(version) && version > BACKUP_VERSION) return { ok: false, problem: 'newer' };
  if (version !== BACKUP_VERSION || !isObj(parsed.data)) return { ok: false, problem: 'broken' };
  const keys = Object.keys(parsed.data);
  if (keys.length > MAX_KEYS) return { ok: false, problem: 'broken' };

  const records: Record<string, unknown> = {};
  let skipped = 0;
  for (const key of keys) {
    if (!isRecordKey(key)) {
      skipped++;
      continue;
    }
    const clean = cleanJSON(parsed.data[key]);
    if (clean === undefined) {
      skipped++;
      continue;
    }
    const check = SANITIZERS[baseKey(key)];
    records[key] = check ? check(clean) : clean;
  }
  if (!Object.keys(records).length) return { ok: false, problem: 'empty' };

  const at = typeof parsed.exportedAt === 'string' ? Date.parse(parsed.exportedAt) : NaN;
  const exportedAt = Number.isFinite(at) && at >= EARLIEST && at <= now + DAY_MS ? at : null;
  return { ok: true, backup: { records, skipped, summary: summarize(records, exportedAt, now) } };
}

/** What a file holds, in counts and dates (never the file's own words). */
export function summarize(records: Readonly<Record<string, unknown>>, exportedAt: number | null, now = Date.now()): BackupSummary {
  const latest = (exportedAt ?? now) + DAY_MS;
  const plausible = (t: unknown): t is number => typeof t === 'number' && Number.isFinite(t) && t >= EARLIEST && t <= latest;
  const days = new Set<string>();
  let last: number | null = null;
  const lastDay = dayKey(latest);
  const day = (d: string) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d >= FIRST_DAY && d <= lastDay) days.add(d);
  };
  const saw = (t: unknown) => {
    if (!plausible(t)) return;
    days.add(dayKey(t));
    if (last === null || t > last) last = t;
  };
  let skills = 0;
  let lessons = 0;
  let activities = 0;
  let hasSettings = false;
  let otherSaved = 0;
  for (const [key, value] of Object.entries(records)) {
    const base = baseKey(key);
    if (base === 'settings') {
      hasSettings = true;
      continue;
    }
    if (base !== 'progress') {
      otherSaved++;
      continue;
    }
    // already checked by sanitizeProgress
    const p = value as Progress;
    for (const s of Object.values(p.skills)) {
      if (s.independent + s.supported + s.incorrect + s.skipped === 0) continue;
      skills++;
      saw(s.lastAt);
      for (const d of s.indDays ?? []) day(d);
    }
    // the days the one-page summary counts (already checked by sanitizeProgress)
    for (const list of Object.values(p.practiceDays ?? {})) for (const d of list) day(d);
    for (const l of Object.values(p.lessons)) {
      if (!(l.completed || l.stepIndex > 0 || l.doneSteps.length > 0)) continue;
      lessons++;
      saw(l.updatedAt);
    }
    const played = new Set([...Object.keys(p.activityLog), ...Object.keys(p.games)]);
    activities += played.size;
    for (const a of Object.values(p.activityLog)) saw(a.lastAt);
    for (const g of Object.values(p.games)) saw(g.updatedAt);
  }
  return { exportedAt, lastPracticeAt: last, practiceDays: days.size, skills, lessons, activities, hasSettings, otherSaved };
}

/**
 * Replace this device's records with the file's, all or nothing. Keys the
 * rule leaves out (this device's own) are never touched. If the file has no
 * settings, this device's settings stay as they are.
 */
export function applyBackup(backup: LoadedBackup): boolean {
  const fileHasSettings = Object.keys(backup.records).some((k) => baseKey(k) === 'settings');
  const remove = listSaved()
    .map((e) => e.key)
    .filter((k) => isRecordKey(k) && (fileHasSettings || baseKey(k) !== 'settings'));
  return replaceSaved(remove, backup.records);
}

/** Read a chosen file as text: Blob.text() where it exists, FileReader otherwise. */
export function readFileText(file: Blob): Promise<string> {
  if (typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('not text')));
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.readAsText(file, 'utf-8');
  });
}

/* ------------------------------------------------------------------ */
/* "Loaded" note across the reload                                     */
/* ------------------------------------------------------------------ */

/** Start the site again, so every page reads the loaded records from the start. */
export function reloadApp(): void {
  window.location.reload();
}

/** sessionStorage: this visit only (excluded from files by isRecordKey). */
export const LOADED_KEY = 'mathshoes:v1:backup-loaded';

export function markLoaded(): void {
  try {
    globalThis.sessionStorage?.setItem(LOADED_KEY, '1');
  } catch {
    /* no sessionStorage: the page simply does not say it after the reload */
  }
}

/** A file was just loaded (before the reload). Read-only: forgetLoaded() clears it once shown. */
export function wasLoaded(): boolean {
  try {
    return globalThis.sessionStorage?.getItem(LOADED_KEY) === '1';
  } catch {
    return false;
  }
}

export function forgetLoaded(): void {
  try {
    globalThis.sessionStorage?.removeItem(LOADED_KEY);
  } catch {
    /* nothing to forget */
  }
}
