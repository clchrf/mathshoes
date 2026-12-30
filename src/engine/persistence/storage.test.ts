// The storage layer decides whose data a key is (see the layout at the top of
// storage.ts): the first child keeps the old keys, children added later get a
// prefix, 大人示範 writes nothing at all, and removing a child removes only theirs.
import { afterEach, describe, expect, it } from 'vitest';
import {
  FIRST_CHILD_ID,
  childKeyPrefix,
  childKeys,
  clearAll,
  currentScope,
  isChildKey,
  listChildren,
  loadChildList,
  loadDeviceJSON,
  loadJSON,
  loadSession,
  readChildJSON,
  removeChildData,
  removeKey,
  removeSession,
  resetScope,
  saveChildList,
  saveDeviceJSON,
  saveJSON,
  saveSession,
  setChildScope,
  setMemoryScope,
  writeTab,
} from './storage';

/** Everything in both storages, exactly. */
const snapshot = () => {
  const all = (s: Storage) => Object.fromEntries(Array.from({ length: s.length }, (_, i) => s.key(i)!).map((k) => [k, s.getItem(k)]));
  return JSON.stringify({ local: all(localStorage), session: all(sessionStorage) });
};

afterEach(() => {
  resetScope();
  localStorage.clear();
  sessionStorage.clear();
});

describe('key scoping', () => {
  it('the first child (every device before children existed) uses exactly the old keys', () => {
    expect(currentScope()).toEqual({ kind: 'child', childId: FIRST_CHILD_ID, shared: false });
    saveJSON('progress', { a: 1 });
    saveSession('shell:bus', 'x');
    expect(localStorage.getItem('mathshoes:v1:progress')).toBe('{"a":1}');
    expect(sessionStorage.getItem('mathshoes:v1:shell:bus')).toBe('x');
    expect(childKeyPrefix(FIRST_CHILD_ID)).toBe('mathshoes:v1:');
  });

  it('a child added later gets a prefix, and each child sees only their own', () => {
    saveJSON('progress', 'first');
    setChildScope('k3x9');
    expect(loadJSON('progress', null)).toBeNull();
    saveJSON('progress', 'second');
    saveSession('visit-work:bus', '1');
    expect(localStorage.getItem('mathshoes:v1:c:k3x9:progress')).toBe('"second"');
    expect(sessionStorage.getItem('mathshoes:v1:c:k3x9:visit-work:bus')).toBe('1');
    expect(loadSession('visit-work:bus')).toBe('1');
    setChildScope(FIRST_CHILD_ID);
    expect(loadJSON('progress', null)).toBe('first');
    expect(loadSession('visit-work:bus')).toBeNull();
    expect(readChildJSON('k3x9', 'progress', null)).toBe('second');
  });

  it('isChildKey tells the first child, other children, the device and the tab apart', () => {
    expect(isChildKey('mathshoes:v1:progress', FIRST_CHILD_ID)).toBe(true);
    expect(isChildKey('mathshoes:v1:c:k3x9:progress', FIRST_CHILD_ID)).toBe(false);
    expect(isChildKey('mathshoes:v1:device:children', FIRST_CHILD_ID)).toBe(false);
    expect(isChildKey('mathshoes:v1:grownups-ok', FIRST_CHILD_ID)).toBe(false);
    expect(isChildKey('mathshoes:v1:c:k3x9:progress', 'k3x9')).toBe(true);
    expect(isChildKey('mathshoes:v1:c:k3x9z:progress', 'k3x9')).toBe(false);
    expect(isChildKey('other-site:progress', FIRST_CHILD_ID)).toBe(false);
  });

  it('a feature cannot use the reserved namespaces', () => {
    expect(() => saveJSON('c:k3x9:progress', 1)).toThrow();
    expect(() => loadJSON('device:children', null)).toThrow();
  });

  it('clearAll clears only the current child and keeps their settings', () => {
    saveJSON('progress', 1);
    saveJSON('settings', { largeButtons: true });
    setChildScope('k3x9');
    saveJSON('progress', 2);
    saveJSON('settings', {});
    saveDeviceJSON('children', { v: 1, children: [] });
    clearAll(false);
    expect(childKeys('k3x9')).toEqual(['mathshoes:v1:c:k3x9:settings']);
    expect(localStorage.getItem('mathshoes:v1:progress')).toBe('1');
    expect(localStorage.getItem('mathshoes:v1:device:children')).not.toBeNull();
    setChildScope(FIRST_CHILD_ID);
    clearAll(false);
    expect(localStorage.getItem('mathshoes:v1:progress')).toBeNull();
    expect(localStorage.getItem('mathshoes:v1:settings')).not.toBeNull();
    expect(localStorage.getItem('mathshoes:v1:c:k3x9:settings')).not.toBeNull();
    expect(localStorage.getItem('mathshoes:v1:device:children')).not.toBeNull();
  });
});

describe('removing a child', () => {
  it('removes only that child (records, settings, this tab’s screens)', () => {
    saveJSON('progress', 'first');
    saveSession('shell:bus', 'first');
    writeTab('grownups-ok', '1');
    setChildScope('k3x9');
    saveJSON('progress', 'second');
    saveJSON('settings', {});
    saveSession('shell:bus', 'second');
    setChildScope('m2');
    saveJSON('progress', 'third');
    saveDeviceJSON('speech-voice', 'v');
    localStorage.setItem('another-site', 'keep');

    removeChildData('k3x9');
    expect(childKeys('k3x9')).toEqual([]);
    expect(sessionStorage.getItem('mathshoes:v1:c:k3x9:shell:bus')).toBeNull();
    expect(localStorage.getItem('mathshoes:v1:progress')).toBe('"first"');
    expect(localStorage.getItem('mathshoes:v1:c:m2:progress')).toBe('"third"');
    expect(sessionStorage.getItem('mathshoes:v1:shell:bus')).toBe('first');

    removeChildData(FIRST_CHILD_ID);
    expect(localStorage.getItem('mathshoes:v1:progress')).toBeNull();
    expect(sessionStorage.getItem('mathshoes:v1:shell:bus')).toBeNull();
    // other children, the device, the tab and other sites stay
    expect(localStorage.getItem('mathshoes:v1:c:m2:progress')).toBe('"third"');
    expect(localStorage.getItem('mathshoes:v1:device:speech-voice')).toBe('"v"');
    expect(sessionStorage.getItem('mathshoes:v1:grownups-ok')).toBe('1');
    expect(localStorage.getItem('another-site')).toBe('keep');
  });
});

describe('大人示範 and 「誰要玩？」 write nothing', () => {
  it('every write stays in memory; localStorage and sessionStorage are unchanged byte for byte', () => {
    saveJSON('progress', { skills: { A1: 1 } });
    saveJSON('settings', { largeButtons: true });
    saveSession('shell:bus', 'x');
    saveChildList([
      { id: FIRST_CHILD_ID, animal: 'rabbit' },
      { id: 'k3x9', animal: 'fox' },
    ]);
    saveDeviceJSON('speech-voice', 'device voice');
    const before = snapshot();

    setMemoryScope('demo');
    expect(currentScope().kind).toBe('demo');
    // a brand-new child: nothing of anyone's
    expect(loadJSON('progress', null)).toBeNull();
    expect(loadJSON('settings', null)).toBeNull();
    expect(loadSession('shell:bus')).toBeNull();
    // the device is still read (the voice, the list of children)
    expect(loadDeviceJSON('speech-voice', null)).toBe('device voice');
    expect(loadChildList()).toHaveLength(2);

    saveJSON('progress', { skills: { B1: 2 } });
    saveJSON('journey', { plan: 1 });
    removeKey('settings');
    saveSession('visit-work:bus', '1');
    removeSession('shell:bus');
    saveDeviceJSON('speech-voice', 'demo voice');
    saveChildList([]);
    clearAll(true);
    saveJSON('heard-lines', ['嗨']);

    // read back from memory
    expect(loadJSON('heard-lines', null)).toEqual(['嗨']);
    expect(loadSession('visit-work:bus')).toBe('1');
    expect(loadDeviceJSON('speech-voice', null)).toBe('demo voice');
    expect(snapshot()).toBe(before);

    // a new demo starts fresh
    setMemoryScope('demo');
    expect(loadJSON('heard-lines', null)).toBeNull();
    expect(loadDeviceJSON('speech-voice', null)).toBe('device voice');
    expect(snapshot()).toBe(before);
  });

  it('the picker scope starts from its seed and forgets everything', () => {
    setMemoryScope('picking', { settings: { largeButtons: true } });
    expect(loadJSON('settings', null)).toEqual({ largeButtons: true });
    saveJSON('progress', 1);
    expect(localStorage.length).toBe(0);
    resetScope();
    expect(loadJSON('progress', null)).toBeNull();
  });
});

describe('the list of children', () => {
  it('keeps ids and animals only: a name (or anything else) is never kept', () => {
    localStorage.setItem(
      'mathshoes:v1:device:children',
      JSON.stringify({
        v: 1,
        children: [
          { id: FIRST_CHILD_ID, animal: 'rabbit', name: 'Amy', age: 5 },
          { id: 'k3x9', animal: 'fox', photo: 'data:' },
          { id: 'k3x9', animal: 'dog' },
          { id: '../x', animal: 'pig' },
          { id: 'q1', animal: '<b>' },
        ],
      }),
    );
    const list = loadChildList();
    expect(list).toEqual([
      { id: FIRST_CHILD_ID, animal: 'rabbit' },
      { id: 'k3x9', animal: 'fox' },
      { id: 'q1', animal: null },
    ]);
    saveChildList(list);
    const saved = JSON.parse(localStorage.getItem('mathshoes:v1:device:children')!);
    for (const c of saved.children) expect(Object.keys(c).sort()).toEqual(['animal', 'id']);
  });

  it('a device that never added a child has one: the first child', () => {
    expect(loadChildList()).toEqual([]);
    expect(listChildren()).toEqual([{ id: FIRST_CHILD_ID, animal: null }]);
    localStorage.setItem('mathshoes:v1:device:children', 'not json');
    expect(listChildren()).toEqual([{ id: FIRST_CHILD_ID, animal: null }]);
  });
});
