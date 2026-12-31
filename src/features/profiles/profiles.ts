// Several children on one device, and 大人示範 (no records). The data side:
// which children exist (an id and an animal each, nothing else), who plays
// in this tab, and which storage scope that means (engine/persistence/storage.ts
// owns the key layout). The React side is ProfilesContext.tsx.
//
// - One child (the device never added a second): nothing changes, no question,
//   the old keys. The child list is not even saved.
// - Two or more: each tab asks 「誰要玩？」 once (sessionStorage remembers the
//   answer through a reload); until then storage is in memory, so nothing is
//   written for nobody.
// - 大人示範: in memory, fresh, default settings; a sessionStorage flag keeps it
//   on through a reload (fresh again).
import {
  FIRST_CHILD_ID,
  TAB_KEYS,
  loadChildList,
  readChildJSON,
  readTab,
  removeChildData,
  saveChildList,
  setChildScope,
  setMemoryScope,
  writeTab,
  type SavedChild,
} from '../../engine/persistence/storage';
import { DEFAULT_SETTINGS, sanitizeSettings, type Settings } from '../settings/settingsModel';
import { ANIMALS, ANIMAL_BY_ID, isAnimalId, type AnimalId } from './animals';

/** A child on this device: an id and the animal they picked. Never a name. */
export interface ChildProfile {
  id: string;
  animal: AnimalId;
}

export type PlayMode = 'child' | 'demo' | 'picking';

export interface PlayState {
  mode: PlayMode;
  /** the child playing (mode 'child'); for a one-child device, the first child */
  childId: string | null;
}

/** As many children as there are animals: two children never share one. */
export const MAX_CHILDREN = ANIMALS.length;

/** The saved children with a known animal; [] = a one-child device that never added another. */
export function loadChildren(): ChildProfile[] {
  const out: ChildProfile[] = [];
  for (const c of loadChildList()) {
    if (!isAnimalId(c.animal) || out.some((o) => o.animal === c.animal)) continue;
    out.push({ id: c.id, animal: c.animal });
  }
  return out;
}

function save(list: readonly ChildProfile[]): void {
  saveChildList(list.map((c): SavedChild => ({ id: c.id, animal: c.animal })));
}

/** A short random id for a new child (a–z, 0–9), unlike every id in use. */
export function newChildId(taken: readonly string[], random: () => number = Math.random): string {
  for (;;) {
    let id = '';
    for (let i = 0; i < 6; i++) id += 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(random() * 36)];
    if (id !== FIRST_CHILD_ID && !taken.includes(id)) return id;
  }
}

export const animalName = (a: AnimalId) => ANIMAL_BY_ID[a].name;

/** Animals nobody on this device has yet, in the fixed order. */
export function freeAnimals(list: readonly ChildProfile[]): AnimalId[] {
  return ANIMALS.map((a) => a.id).filter((id) => !list.some((c) => c.animal === id));
}

/**
 * Add a child. On a one-child device the child who was already here needs an
 * animal too (`firstAnimal`); their records stay exactly where they were.
 * Returns the new list, or null when the animals are taken or invalid.
 */
export function addChild(list: readonly ChildProfile[], animal: AnimalId, firstAnimal?: AnimalId): ChildProfile[] | null {
  let next = [...list];
  if (next.length === 0) {
    if (!firstAnimal || firstAnimal === animal) return null;
    next = [{ id: FIRST_CHILD_ID, animal: firstAnimal }];
  }
  if (next.length >= MAX_CHILDREN || next.some((c) => c.animal === animal)) return null;
  next.push({ id: newChildId(next.map((c) => c.id)), animal });
  save(next);
  return next;
}

/** Remove a child and every record of theirs. The last child cannot be removed (清除學習紀錄 is for that). */
export function removeChild(list: readonly ChildProfile[], id: string): ChildProfile[] | null {
  if (list.length < 2 || !list.some((c) => c.id === id)) return null;
  const next = list.filter((c) => c.id !== id);
  removeChildData(id);
  save(next);
  return next;
}

/**
 * The settings 「誰要玩？」 is shown with, before anyone is chosen: every
 * child must be able to choose themselves, so each help any child uses is on
 * (bigger buttons and text, zhuyin, reading aloud, one-key scanning, slips
 * ignored). Never saved.
 */
export function pickerSettings(all: readonly Settings[]): Settings {
  if (!all.length) return DEFAULT_SETTINGS;
  const any = (f: (s: Settings) => boolean) => all.some(f);
  const max = (f: (s: Settings) => number) => Math.max(...all.map(f));
  const speechOrder = ['off', 'manual', 'content', 'all'] as const;
  const zhuyinOrder = ['off', 'hard', 'all'] as const;
  const scanner = all.find((s) => s.scanMode !== 'off');
  return {
    ...DEFAULT_SETTINGS,
    zhuyinMode: zhuyinOrder[max((s) => zhuyinOrder.indexOf(s.zhuyinMode))],
    zhuyinScale: max((s) => s.zhuyinScale),
    zhuyinStroke: max((s) => s.zhuyinStroke),
    textScale: max((s) => s.textScale),
    speechMode: speechOrder[max((s) => speechOrder.indexOf(s.speechMode))],
    speechRate: Math.min(...all.map((s) => s.speechRate)),
    speechVolume: max((s) => s.speechVolume),
    soundEffects: all.every((s) => s.soundEffects),
    motion: any((s) => s.motion === 'off') ? 'off' : 'auto',
    largeButtons: any((s) => s.largeButtons),
    highContrast: any((s) => s.highContrast),
    buttonSpacing: any((s) => s.buttonSpacing),
    tapGuard: any((s) => s.tapGuard),
    tapGuardMs: max((s) => (s.tapGuard ? s.tapGuardMs : 0)) || DEFAULT_SETTINGS.tapGuardMs,
    // switch users choose themselves too: the first child who scans sets how
    scanMode: scanner?.scanMode ?? 'off',
    scanKeys: scanner?.scanKeys ?? DEFAULT_SETTINGS.scanKeys,
    scanSeconds: scanner?.scanSeconds ?? DEFAULT_SETTINGS.scanSeconds,
    // 「誰要玩？」 is a moment, not play time
    breakReminder: false,
  };
}

/** Every child's saved settings, read from the device. */
function everyonesSettings(list: readonly ChildProfile[]): Settings[] {
  return list.map((c) => sanitizeSettings(readChildJSON<unknown>(c.id, 'settings', null)));
}

/** Point storage at this tab's player and say who that is. Call once at start, and after any change. */
export function enterStartScope(list: readonly ChildProfile[]): PlayState {
  if (readTab(TAB_KEYS.demo) === '1') {
    setMemoryScope('demo');
    return { mode: 'demo', childId: null };
  }
  if (list.length < 2) {
    const id = list[0]?.id ?? FIRST_CHILD_ID;
    setChildScope(id);
    return { mode: 'child', childId: id };
  }
  const chosen = readTab(TAB_KEYS.child);
  if (chosen && list.some((c) => c.id === chosen)) {
    setChildScope(chosen, true);
    return { mode: 'child', childId: chosen };
  }
  setMemoryScope('picking', { settings: pickerSettings(everyonesSettings(list)) });
  return { mode: 'picking', childId: null };
}

/** This child plays in this tab from now on. */
export function enterChild(id: string): PlayState {
  writeTab(TAB_KEYS.child, id);
  // only offered (「誰要玩？」) when two or more children share the device
  setChildScope(id, true);
  return { mode: 'child', childId: id };
}

/** 大人示範 starts (fresh, in memory). */
export function enterDemo(): PlayState {
  writeTab(TAB_KEYS.demo, '1');
  setMemoryScope('demo');
  return { mode: 'demo', childId: null };
}

/** 結束示範: back to the child of this tab (or 「誰要玩？」). */
export function leaveDemo(list: readonly ChildProfile[]): PlayState {
  writeTab(TAB_KEYS.demo, null);
  return enterStartScope(list);
}
