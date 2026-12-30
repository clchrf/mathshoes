import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BACKUP_VERSION,
  MAX_DEPTH,
  MAX_FILE_BYTES,
  MAX_KEYS,
  MAX_STRING,
  applyBackup,
  backupFileName,
  backupText,
  buildBackup,
  cleanJSON,
  isRecordKey,
  noPractice,
  readBackup,
  readFileText,
  summarize,
} from './backup';
import { loadChildList, replaceSaved, resetScope, saveJSON, setChildScope, setMemoryScope } from '../../engine/persistence/storage';
import { sanitizeProgress } from '../progress/sanitizeProgress';
import { DEFAULT_SETTINGS } from '../settings/settingsModel';

const P = 'mathshoes:v1:';
const NOW = new Date(2026, 11, 29, 15, 4).getTime();
const day = (d: number, h = 10) => new Date(2026, 11, d, h).getTime();

/** this browser's saved values, parsed, by full key */
const storageNow = () => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, JSON.parse(localStorage.getItem(k)!)]));
const put = (key: string, value: unknown) => localStorage.setItem(P + key, JSON.stringify(value));

/** a file around `data` (the right header unless overridden) */
const file = (data: unknown, header: Record<string, unknown> = {}) =>
  JSON.stringify({ app: 'mathshoes', kind: 'records', version: 1, exportedAt: new Date(NOW).toISOString(), data, ...header });

const PROGRESS = sanitizeProgress({
  version: 1,
  skills: {
    A1: { independent: 2, supported: 1, incorrect: 1, skipped: 0, lastAt: day(28), indDays: ['2026-12-20', '2026-12-28'], indContexts: ['game:number-match'], firstTry: 2 },
    B3: { independent: 0, supported: 0, incorrect: 0, skipped: 0 },
  },
  lessons: { 'make-ten': { stepIndex: 3, completed: false, doneSteps: ['s1', 's2'], widgetState: { s1: { n: 3 } }, hintLevels: { s2: 1 }, updatedAt: day(27) } },
  assessment: null,
  recent: [{ kind: 'lesson', id: 'make-ten', title: '十格板與湊十', path: '/learn/make-ten', at: day(27) }],
  games: { 'number-match': { state: { done: 2 }, updatedAt: day(28) } },
  activityLog: { 'number-match': { pieces: 1, lastAt: day(28) }, 'town-bus': { pieces: 2, lastAt: day(25) } },
});

/** a device that has played a little, with this device's own keys beside the records */
function seedDevice() {
  put('progress', PROGRESS);
  put('settings', { ...DEFAULT_SETTINGS, largeButtons: true, zhuyinMode: 'hard' });
  put('tool:beats', { count: 4 });
  put('town', { helps: { bus: 2 } });
  put('onepage', { v: 1, source: '1. 3＋4＝', problems: ['3＋4＝'] });
  put('c:k1:progress', PROGRESS); // a per-child key (being added in parallel)
  put('play-timer', { activeMs: 1000, lastTick: NOW, restStartedAt: null, remindAtMs: null });
  put('test:kit', { a: 1 });
  localStorage.setItem('another-site', '"keep"');
}

afterEach(() => {
  resetScope();
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('the one rule for what a records file carries', () => {
  it('carries learning records, settings and saved screens, per-child keys by pattern', () => {
    for (const k of ['progress', 'settings', 'tool:beats', 'town', 'town:shoes', 'town:bus:piece', 'play:space', 'lab:balls', 'print:story', 'onepage', 'onepage-place', 'worksheet-options', 'explore-run', 'journey', 'heard-lines', 'c:k1:progress', 'c:k1:tool:beats', 'children', 'today-assigned', 'c:k3x9ab:today-assigned', 'c:k3x9ab:settings', 'device:children', 'device:speech-voice'])
      expect(isRecordKey(k), k).toBe(true);
  });

  it('leaves out this device’s and this visit’s keys, for every child too', () => {
    for (const k of ['play-timer', 'chunk-reload', 'grownups-ok', 'backup-loaded', 'feedback-from', 'test:kit', 'shell:number-match', 'visit-work:town-bus', 'c:k1:play-timer', 'c:k1:test:kit', 'child', 'demo', 'c:k1:shell:number-match'])
      expect(isRecordKey(k), k).toBe(false);
  });

  it('refuses keys of any other shape: other prefixes, prototype names, odd characters, huge keys', () => {
    const bad = ['', '__proto__', 'constructor', 'prototype', 'c:k1:__proto__', 'mathshoes:v1:progress', 'mathshoes:v2:progress', 'MATHSHOES', 'a b', 'x/y', '../progress', ':progress', 'progress:', 'tool::beats', '<img src=x>', 'a"b', 'é', 'x'.repeat(121), 'a:b:c:d:e:f:g'];
    for (const k of bad) expect(isRecordKey(k), k).toBe(false);
  });
});

describe('download', () => {
  it('holds every record key with its parsed value, and nothing else', () => {
    seedDevice();
    localStorage.setItem(P + 'heard-lines', '{broken'); // a broken saved value is left out
    const f = buildBackup(NOW);
    expect(f).toMatchObject({ app: 'mathshoes', kind: 'records', version: BACKUP_VERSION, exportedAt: new Date(NOW).toISOString() });
    expect(Object.keys(f.data)).toEqual(['c:k1:progress', 'onepage', 'progress', 'settings', 'tool:beats', 'town']);
    expect(f.data.progress).toEqual(PROGRESS);
    expect(f.data['tool:beats']).toEqual({ count: 4 });
    expect(JSON.parse(backupText(f))).toEqual(f);
  });

  it('is named after this device’s date', () => {
    expect(backupFileName(NOW)).toBe('mathshoes-records-2026-12-29.json');
  });
});

describe('load: round trip', () => {
  it('download → clear → load gives back the same records; this device’s own keys are left alone', () => {
    seedDevice();
    const before = storageNow();
    const text = backupText(buildBackup(NOW));
    localStorage.clear();
    put('play-timer', { activeMs: 5, lastTick: 1, restStartedAt: null, remindAtMs: null });
    localStorage.setItem('another-site', '"keep"');
    const r = readBackup(text, NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.backup.skipped).toBe(0);
    expect(applyBackup(r.backup)).toBe(true);
    const after = storageNow();
    // every record is back, exactly
    for (const k of Object.keys(before).filter((k) => k.startsWith(P) && isRecordKey(k.slice(P.length)))) expect(after[k], k).toEqual(before[k]);
    // this device's play timer and keys outside the site's prefix are untouched; test keys never come in
    expect(after[P + 'play-timer']).toEqual({ activeMs: 5, lastTick: 1, restStartedAt: null, remindAtMs: null });
    expect(after['another-site']).toBe('keep');
    expect(after[P + 'test:kit']).toBeUndefined();
  });

  it('replaces this device’s records: keys that are not in the file are gone', () => {
    put('progress', PROGRESS);
    const text = backupText(buildBackup(NOW));
    put('tool:hands', { up: 3 });
    put('lab:balls', { n: 2 });
    put('test:kit', { keep: true });
    const r = readBackup(text, NOW);
    if (!r.ok) throw new Error(r.problem);
    applyBackup(r.backup);
    expect(localStorage.getItem(P + 'tool:hands')).toBeNull();
    expect(localStorage.getItem(P + 'lab:balls')).toBeNull();
    expect(JSON.parse(localStorage.getItem(P + 'test:kit')!)).toEqual({ keep: true });
  });

  it('keeps this device’s settings when the file has none, and replaces them when it has', () => {
    const mine = { ...DEFAULT_SETTINGS, textScale: 1.3 };
    put('settings', mine);
    const without = readBackup(file({ progress: PROGRESS }), NOW);
    if (!without.ok) throw new Error(without.problem);
    expect(without.backup.summary.hasSettings).toBe(false);
    applyBackup(without.backup);
    expect(JSON.parse(localStorage.getItem(P + 'settings')!)).toEqual(mine);

    const theirs = { ...DEFAULT_SETTINGS, largeButtons: true };
    const withSettings = readBackup(file({ progress: PROGRESS, settings: theirs }), NOW);
    if (!withSettings.ok) throw new Error(withSettings.problem);
    applyBackup(withSettings.backup);
    expect(JSON.parse(localStorage.getItem(P + 'settings')!)).toEqual(theirs);
  });

  it('writes all or nothing: a full storage puts every key back', () => {
    seedDevice();
    const before = storageNow();
    const real = Storage.prototype.setItem;
    let writes = 0;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (++writes === 2) throw new DOMException('full', 'QuotaExceededError');
      real.call(this, k, v);
    });
    expect(replaceSaved(['progress', 'tool:beats'], { progress: { version: 1 }, town: { helps: {} }, 'tool:hands': { up: 1 } })).toBe(false);
    vi.restoreAllMocks();
    expect(storageNow()).toEqual(before);
  });
});

describe('several children on one device (features/profiles)', () => {
  const LIST = { v: 1, children: [{ id: 'first', animal: 'rabbit' }, { id: 'k3x9ab', animal: 'fox' }] };
  function seedTwo() {
    put('device:children', LIST);
    put('progress', PROGRESS);
    put('settings', { ...DEFAULT_SETTINGS, largeButtons: true });
    put('c:k3x9ab:progress', PROGRESS);
    put('c:k3x9ab:settings', DEFAULT_SETTINGS);
    put('c:k3x9ab:today-assigned', { day: '2026-12-29', ids: ['number-match'] });
    put('c:k3x9ab:play-timer', { activeMs: 1, lastTick: NOW, restStartedAt: null, remindAtMs: null });
  }

  it('a file carries every child and the list of children; a new device gets them all', () => {
    seedTwo();
    const f = buildBackup(NOW);
    expect(Object.keys(f.data)).toEqual(['c:k3x9ab:progress', 'c:k3x9ab:settings', 'c:k3x9ab:today-assigned', 'device:children', 'progress', 'settings']);
    const text = backupText(f);
    localStorage.clear();
    const r = readBackup(text, NOW);
    if (!r.ok) throw new Error(r.problem);
    expect(applyBackup(r.backup)).toBe(true);
    expect(loadChildList()).toEqual(LIST.children);
    expect(JSON.parse(localStorage.getItem(P + 'c:k3x9ab:today-assigned')!)).toEqual({ day: '2026-12-29', ids: ['number-match'] });
    // the summary counts both children's records
    expect(r.backup.summary.activities).toBe(4);
  });

  it('a file never writes who plays in this tab or 大人示範', () => {
    const r = readBackup(file({ progress: PROGRESS, child: 'k3x9ab', demo: '1' }), NOW);
    if (!r.ok) throw new Error(r.problem);
    expect(Object.keys(r.backup.records)).toEqual(['progress']);
    expect(r.backup.skipped).toBe(2);
  });

  it('大人示範: the file holds the real records, never the demo’s; loading writes nothing', () => {
    seedTwo();
    const before = storageNow();
    setMemoryScope('demo');
    saveJSON('progress', { demo: true });
    saveJSON('tool:beats', { count: 9 });
    const f = buildBackup(NOW);
    expect(f.data['tool:beats']).toBeUndefined();
    expect(f.data.progress).toEqual(PROGRESS);
    const r = readBackup(file({ progress: PROGRESS }), NOW);
    if (!r.ok) throw new Error(r.problem);
    expect(applyBackup(r.backup)).toBe(false);
    expect(storageNow()).toEqual(before);
    // with a child chosen it works again
    setChildScope('k3x9ab');
    expect(applyBackup(r.backup)).toBe(true);
  });
});

describe('load: a hostile or broken file is refused or cleaned', () => {
  const problem = (text: string) => {
    const r = readBackup(text, NOW);
    return r.ok ? 'ok' : r.problem;
  };

  it('refuses what is not a mathshoes records file', () => {
    expect(problem('')).toBe('not-json');
    expect(problem('hello')).toBe('not-json');
    expect(problem('<html><script>alert(1)</script></html>')).toBe('not-json');
    expect(problem('[]')).toBe('not-ours');
    expect(problem('"mathshoes"')).toBe('not-ours');
    expect(problem(file({ progress: PROGRESS }, { app: 'othershoes' }))).toBe('not-ours');
    expect(problem(file({ progress: PROGRESS }, { kind: 'settings' }))).toBe('not-ours');
  });

  it('refuses a file from a newer version kindly (its own problem, not "broken")', () => {
    expect(problem(file({ progress: PROGRESS }, { version: 2 }))).toBe('newer');
    expect(problem(file({ progress: PROGRESS }, { version: 99 }))).toBe('newer');
  });

  it('refuses a file whose header or data is broken', () => {
    for (const v of [0, '1', null, 1.5]) expect(problem(file({ progress: PROGRESS }, { version: v })), String(v)).toBe('broken');
    expect(problem(JSON.stringify({ app: 'mathshoes', kind: 'records', version: 1 }))).toBe('broken');
    expect(problem(file([1, 2]))).toBe('broken');
    const many = Object.fromEntries(Array.from({ length: MAX_KEYS + 1 }, (_, i) => [`tool:t${i}`, 1]));
    expect(problem(file(many))).toBe('broken');
  });

  it('refuses a file that is too big, before parsing it', () => {
    const parse = vi.spyOn(JSON, 'parse');
    expect(problem(file({ onepage: { v: 1, source: 'x'.repeat(MAX_FILE_BYTES), problems: [] } }))).toBe('too-big');
    expect(parse).not.toHaveBeenCalled();
  });

  it('refuses a file with nothing loadable in it', () => {
    expect(problem(file({}))).toBe('empty');
    expect(problem(file({ 'play-timer': { activeMs: 1 }, 'test:kit': 1, 'mathshoes:v1:progress': PROGRESS }))).toBe('empty');
  });

  it('drops keys with other prefixes or odd shapes, and never writes outside the site’s own keys', () => {
    const r = readBackup(file({ progress: PROGRESS, 'mathshoes:v1:settings': {}, '../evil': 1, 'a b': 1, __proto__x: 1, ['x'.repeat(200)]: 1, 'play-timer': { activeMs: 9 } }), NOW);
    if (!r.ok) throw new Error(r.problem);
    expect(Object.keys(r.backup.records)).toEqual(['progress']);
    expect(r.backup.skipped).toBe(6);
    applyBackup(r.backup);
    expect(Object.keys(localStorage).sort()).toEqual([P + 'progress']);
  });

  it('a __proto__ key, at the top or deep inside, never reaches an object’s prototype', () => {
    const text = `{"app":"mathshoes","kind":"records","version":1,"exportedAt":"2026-12-29T00:00:00Z","data":{"__proto__":{"polluted":1},"tool:beats":{"count":2,"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"deep":[{"__proto__":{"polluted":1}}]},"progress":{"version":1,"skills":{"__proto__":{"independent":1}},"games":{"g":{"updatedAt":1,"state":{"__proto__":{"polluted":1}}}}}}}`;
    const r = readBackup(text, NOW);
    if (!r.ok) throw new Error(r.problem);
    expect(Object.keys(r.backup.records).sort()).toEqual(['progress', 'tool:beats']);
    expect(r.backup.records['tool:beats']).toEqual({ count: 2, deep: [{}] });
    expect(Object.getPrototypeOf(r.backup.records['tool:beats'])).toBe(Object.prototype);
    applyBackup(r.backup);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(localStorage.getItem(P + 'tool:beats')).toBe('{"count":2,"deep":[{}]}');
    expect(localStorage.getItem(P + 'progress')).not.toContain('__proto__');
  });

  it('a value nested too deep or too long is left out whole (even a million levels deep)', () => {
    let deep: unknown = 1;
    for (let i = 0; i <= MAX_DEPTH + 1; i++) deep = [deep];
    const r = readBackup(file({ progress: PROGRESS, 'tool:deep': deep, 'tool:long': 'x'.repeat(MAX_STRING + 1) }), NOW);
    if (!r.ok) throw new Error(r.problem);
    expect(Object.keys(r.backup.records)).toEqual(['progress']);
    expect(r.backup.skipped).toBe(2);
    const huge = `{"app":"mathshoes","kind":"records","version":1,"data":{"progress":${JSON.stringify(PROGRESS)},"tool:x":${'['.repeat(500_000)}${']'.repeat(500_000)}}}`;
    const h = readBackup(huge, NOW);
    expect(h.ok && Object.keys(h.backup.records)).toEqual(['progress']);
  });

  it('progress, settings and 一題一頁 go through the same checks the site uses', () => {
    const r = readBackup(
      file({
        progress: {
          version: 1,
          skills: { A1: { independent: 'lots', supported: -2, incorrect: 1, skipped: 0 }, B1: 'broken' },
          lessons: { x: [] },
          recent: [{ kind: 'lesson', id: 'a', title: 'A', path: 'https://example.com', at: 1 }],
          games: 5,
        },
        settings: { largeButtons: 'yes', textScale: 99, zhuyinMode: 'off', speechVoice: 'x'.repeat(400) },
        onepage: { v: 1, source: 3, problems: ['1+1', 7] },
        'onepage-place': { index: -4, circle: 'yes' },
      }),
      NOW,
    );
    if (!r.ok) throw new Error(r.problem);
    const rec = r.backup.records;
    expect(rec.progress).toEqual({ version: 1, skills: { A1: { independent: 0, supported: 0, incorrect: 1, skipped: 0 } }, lessons: {}, assessment: null, recent: [], games: {}, activityLog: {} });
    expect(rec.settings).toEqual({ ...DEFAULT_SETTINGS, zhuyinMode: 'off', shortPieces: false });
    expect(rec.onepage).toEqual({ v: 1, source: '', problems: ['1+1'] });
    expect(rec['onepage-place']).toEqual({ index: 0, circle: false });
  });

  it('a per-child progress gets the progress checks too', () => {
    const r = readBackup(file({ 'c:k2:progress': { version: 1, skills: { A1: { independent: 'x' } } } }), NOW);
    if (!r.ok) throw new Error(r.problem);
    expect(r.backup.records['c:k2:progress']).toEqual({ version: 1, skills: { A1: { independent: 0, supported: 0, incorrect: 0, skipped: 0 } }, lessons: {}, assessment: null, recent: [], games: {}, activityLog: {} });
  });
});

describe('cleanJSON', () => {
  it('keeps plain JSON data as it is', () => {
    const v = { a: [1, 'x', null, true, { b: 2.5 }], c: {} };
    expect(cleanJSON(v)).toEqual(v);
  });
  it('refuses what JSON cannot hold', () => {
    expect(cleanJSON({ a: Infinity })).toBeUndefined();
    expect(cleanJSON({ a: () => 1 })).toBeUndefined();
    expect(cleanJSON(undefined)).toBeUndefined();
  });
});

describe('what the page tells the grown-up before loading', () => {
  it('counts skills, lessons, activities and days, and says whether settings come along', () => {
    const s = summarize({ progress: PROGRESS, settings: DEFAULT_SETTINGS, 'tool:beats': { count: 1 }, town: { helps: {} } }, NOW, NOW);
    expect(s).toEqual({
      exportedAt: NOW,
      lastPracticeAt: day(28),
      // the 20th (a past success day), 25th, 27th and 28th
      practiceDays: 4,
      skills: 1,
      lessons: 1,
      activities: 2,
      hasSettings: true,
      otherSaved: 2,
    });
    expect(noPractice(s)).toBe(false);
  });

  it('ignores dates that cannot be right, and says when there is no practice yet', () => {
    const odd = sanitizeProgress({ version: 1, skills: { A1: { independent: 1, supported: 0, incorrect: 0, skipped: 0, lastAt: 1e20, indDays: ['9999-01-01', 'legacy'] } }, activityLog: { x: { pieces: 1, lastAt: 5 } } });
    const s = summarize({ progress: odd }, null, NOW);
    expect(s.lastPracticeAt).toBeNull();
    expect(s.practiceDays).toBe(0);
    expect(s.exportedAt).toBeNull();
    expect(noPractice(summarize({ progress: sanitizeProgress(null) }, NOW, NOW))).toBe(true);
  });

  it('counts the practice days the one-page summary keeps, once each, and only possible ones', () => {
    const p = sanitizeProgress({ ...PROGRESS, practiceDays: { 'game:lily-pad': ['2026-12-01', '2026-12-28'], explore: ['2026-12-01', '2023-05-05', '2027-06-01'] } });
    // the 1st is new; the 28th is already counted; 2023 and 2027 cannot be right
    expect(summarize({ progress: p }, NOW, NOW).practiceDays).toBe(5);
  });

  it('a missing or impossible save time reads as unknown', () => {
    for (const exportedAt of [undefined, 'soon', '1999-01-01T00:00:00Z', '2999-01-01T00:00:00Z']) {
      const r = readBackup(file({ progress: PROGRESS }, { exportedAt }), NOW);
      expect(r.ok && r.backup.summary.exportedAt, String(exportedAt)).toBeNull();
    }
  });
});

describe('reading the chosen file', () => {
  it('uses FileReader where Blob.text() is missing', async () => {
    const blob = new Blob(['{"a":"數鞋"}'], { type: 'application/json' });
    Object.defineProperty(blob, 'text', { value: undefined });
    expect(await readFileText(blob)).toBe('{"a":"數鞋"}');
  });
});
