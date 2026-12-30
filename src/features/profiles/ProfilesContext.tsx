// Who is playing on this device, for the whole site (see profiles.ts).
//
// Switching child (or starting / ending 大人示範) changes the storage scope and
// then remounts everything under this provider, so settings, progress, the
// speech preferences and every page read the new child's data afresh — no
// reload. It happens in two steps: first the old child's pages unmount (their
// last cleanups still belong to the old child), then the scope changes and
// the pages mount again for the new one.
import { Fragment, createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { FIRST_CHILD_ID, TAB_KEYS, setChildScope, writeTab } from '../../engine/persistence/storage';
import type { AnimalId } from './animals';
import { addChild, enterChild, enterDemo, enterStartScope, leaveDemo, loadChildren, removeChild, type ChildProfile, type PlayMode, type PlayState } from './profiles';

export interface ProfilesValue {
  /** the children on this device ([] = one child who never needed an animal) */
  children: readonly ChildProfile[];
  mode: PlayMode;
  /** the child playing in this tab when two or more children share the device; else null */
  current: ChildProfile | null;
  /** two or more children share this device */
  shared: boolean;
  /** 「誰要玩？」 opened from the top bar (to switch child) */
  pickerOpen: boolean;
  openPicker: () => void;
  closePicker: () => void;
  /** this child plays now */
  choose: (id: string) => void;
  /** add a child (grown-ups); on a one-child device `firstAnimal` is the animal of the child already here */
  add: (animal: AnimalId, firstAnimal?: AnimalId) => boolean;
  /** remove a child and all their records (grown-ups) */
  remove: (id: string) => boolean;
  startDemo: () => void;
  endDemo: () => void;
}

const noop = () => {};
/** Without a provider (unit tests of a single page): one child, no switching. */
const ONE_CHILD: ProfilesValue = {
  children: [],
  mode: 'child',
  current: null,
  shared: false,
  pickerOpen: false,
  openPicker: noop,
  closePicker: noop,
  choose: noop,
  add: () => false,
  remove: () => false,
  startDemo: noop,
  endDemo: noop,
};

const ProfilesContext = createContext<ProfilesValue>(ONE_CHILD);

interface Pending {
  /** runs after the old pages have unmounted: change the scope, say who plays now */
  apply: () => PlayState;
}

export function ProfilesProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<ChildProfile[]>(loadChildren);
  const [play, setPlay] = useState<PlayState & { version: number }>(() => ({ ...enterStartScope(loadChildren()), version: 0 }));
  const [pending, setPending] = useState<Pending | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // step two of a switch: the old pages are gone; now change whose data it is
  useEffect(() => {
    if (!pending) return;
    const next = pending.apply();
    setPlay((p) => ({ ...next, version: p.version + 1 }));
    setPending(null);
  }, [pending]);

  const switchTo = useCallback((apply: () => PlayState) => {
    setPickerOpen(false);
    setPending({ apply });
  }, []);

  const choose = useCallback(
    (id: string) => {
      if (play.mode === 'child' && play.childId === id) {
        setPickerOpen(false);
        return;
      }
      if (!list.some((c) => c.id === id)) return;
      switchTo(() => enterChild(id));
    },
    [play.mode, play.childId, list, switchTo],
  );

  const add = useCallback(
    (animal: AnimalId, firstAnimal?: AnimalId) => {
      const next = addChild(list, animal, firstAnimal);
      if (!next) return false;
      // the child of this tab stays chosen through a reload (no question for them now)
      if (play.mode === 'child') {
        writeTab(TAB_KEYS.child, play.childId ?? FIRST_CHILD_ID);
        // same keys; storage now knows the device is shared (the voice moves to the device key)
        setChildScope(play.childId ?? FIRST_CHILD_ID, true);
      }
      setList(next);
      return true;
    },
    [list, play.mode, play.childId],
  );

  const remove = useCallback(
    (id: string) => {
      if (list.length < 2 || !list.some((c) => c.id === id)) return false;
      if (play.mode === 'child' && play.childId === id) {
        // the child of this tab: unmount their pages first, so nothing of theirs is written after the removal
        switchTo(() => {
          const next = removeChild(list, id) ?? list;
          setList(next);
          return enterStartScope(next);
        });
        return true;
      }
      const next = removeChild(list, id);
      if (!next) return false;
      if (play.mode === 'child') setChildScope(play.childId ?? FIRST_CHILD_ID, next.length >= 2);
      setList(next);
      return true;
    },
    [list, play.mode, play.childId, switchTo],
  );

  const startDemo = useCallback(() => switchTo(enterDemo), [switchTo]);
  const endDemo = useCallback(() => switchTo(() => leaveDemo(list)), [list, switchTo]);
  const openPicker = useCallback(() => setPickerOpen(true), []);
  const closePicker = useCallback(() => setPickerOpen(false), []);

  const shared = list.length >= 2;
  const current = shared && play.mode === 'child' ? (list.find((c) => c.id === play.childId) ?? null) : null;
  const value = useMemo<ProfilesValue>(
    () => ({ children: list, mode: play.mode, current, shared, pickerOpen, openPicker, closePicker, choose, add, remove, startDemo, endDemo }),
    [list, play.mode, current, shared, pickerOpen, openPicker, closePicker, choose, add, remove, startDemo, endDemo],
  );
  return <ProfilesContext.Provider value={value}>{pending ? null : <Fragment key={play.version}>{children}</Fragment>}</ProfilesContext.Provider>;
}

export function useProfiles(): ProfilesValue {
  return useContext(ProfilesContext);
}
