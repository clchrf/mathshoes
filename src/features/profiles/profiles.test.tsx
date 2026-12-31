// Several children on one device and 大人示範: the model (profiles.ts) and the
// whole-site switch (ProfilesProvider remounting settings and progress).
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SettingsProvider, useSettings } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider, useProgress } from '../progress/ProgressContext';
import { DEFAULT_SETTINGS, sanitizeSettings } from '../settings/settingsModel';
import { FIRST_CHILD_ID, childKeys, currentScope, loadChildList, resetScope } from '../../engine/persistence/storage';
import { ANIMALS } from './animals';
import { addChild, enterStartScope, loadChildren, pickerSettings, removeChild } from './profiles';
import { ProfilesProvider, useProfiles } from './ProfilesContext';
import { ChildrenPage } from './ChildrenPage';
import { GrownupsRoutes } from '../grownups/GrownupsRoutes';
import { rememberGate } from '../grownups/gate';
import { Route, Routes } from 'react-router-dom';

const LIST = 'mathshoes:v1:device:children';
const progressOf = (skills: string[]) =>
  JSON.stringify({ version: 1, skills: Object.fromEntries(skills.map((s) => [s, { independent: 1, supported: 0, incorrect: 0, skipped: 0, lastAt: 1 }])), lessons: {}, assessment: null, recent: [], games: {}, activityLog: {} });

/** Everything in both storages, exactly. */
const snapshot = () => {
  const all = (s: Storage) => Object.fromEntries(Array.from({ length: s.length }, (_, i) => s.key(i)!).map((k) => [k, s.getItem(k)]));
  return JSON.stringify({ local: all(localStorage), session: all(sessionStorage) });
};

afterEach(() => {
  cleanup();
  resetScope();
  localStorage.clear();
  sessionStorage.clear();
});

describe('children (pure)', () => {
  it('adding to a one-child device keeps the first child on the old keys and gives the new one a prefix', () => {
    localStorage.setItem('mathshoes:v1:progress', progressOf(['A1']));
    expect(addChild([], 'fox')).toBeNull(); // the child already here needs an animal too
    expect(addChild([], 'fox', 'fox')).toBeNull(); // two children never share one
    const list = addChild([], 'fox', 'rabbit')!;
    expect(list.map((c) => c.animal)).toEqual(['rabbit', 'fox']);
    expect(list[0].id).toBe(FIRST_CHILD_ID);
    expect(list[1].id).toMatch(/^[a-z0-9]{6}$/);
    // nothing of the first child moved
    expect(localStorage.getItem('mathshoes:v1:progress')).toBe(progressOf(['A1']));
    expect(addChild(list, 'rabbit')).toBeNull();
    // ids and animals only: no name anywhere
    const saved = JSON.parse(localStorage.getItem(LIST)!);
    for (const c of saved.children) expect(Object.keys(c).sort()).toEqual(['animal', 'id']);
  });

  it('as many children as animals, at most', () => {
    let list = addChild([], ANIMALS[1].id, ANIMALS[0].id)!;
    for (const a of ANIMALS.slice(2)) list = addChild(list, a.id)!;
    expect(list).toHaveLength(ANIMALS.length);
    expect(new Set(list.map((c) => c.animal)).size).toBe(ANIMALS.length);
  });

  it('removing a child removes only their keys; the last child cannot be removed', () => {
    const list = addChild(addChild([], 'fox', 'rabbit')!, 'pig')!;
    const [first, fox, pig] = list;
    localStorage.setItem('mathshoes:v1:progress', progressOf(['A1']));
    localStorage.setItem(`mathshoes:v1:c:${fox.id}:progress`, progressOf(['B1']));
    localStorage.setItem(`mathshoes:v1:c:${fox.id}:settings`, '{}');
    localStorage.setItem(`mathshoes:v1:c:${pig.id}:progress`, progressOf(['C1']));
    const next = removeChild(list, fox.id)!;
    expect(next.map((c) => c.animal)).toEqual(['rabbit', 'pig']);
    expect(childKeys(fox.id)).toEqual([]);
    expect(localStorage.getItem('mathshoes:v1:progress')).toBe(progressOf(['A1']));
    expect(localStorage.getItem(`mathshoes:v1:c:${pig.id}:progress`)).toBe(progressOf(['C1']));
    const one = removeChild(next, first.id)!;
    expect(one).toEqual([pig]);
    expect(localStorage.getItem('mathshoes:v1:progress')).toBeNull();
    expect(removeChild(one, pig.id)).toBeNull();
    expect(loadChildren()).toEqual([pig]);
  });

  it('「誰要玩？」 uses every help any child uses, so each child can choose', () => {
    const a = sanitizeSettings({ largeButtons: true, zhuyinMode: 'off', speechMode: 'manual' });
    const b = sanitizeSettings({ scanMode: 'auto', scanKeys: 'digits', textScale: 1.5, speechMode: 'all', motion: 'off' });
    const s = pickerSettings([a, b]);
    expect(s).toMatchObject({ largeButtons: true, scanMode: 'auto', scanKeys: 'digits', textScale: 1.5, speechMode: 'all', zhuyinMode: 'all', motion: 'off', breakReminder: false });
    expect(pickerSettings([])).toEqual(DEFAULT_SETTINGS);
  });

  it('chooses the scope a tab starts in', () => {
    expect(enterStartScope([])).toEqual({ mode: 'child', childId: FIRST_CHILD_ID });
    const list = addChild([], 'fox', 'rabbit')!;
    expect(enterStartScope(list)).toEqual({ mode: 'picking', childId: null });
    expect(currentScope().kind).toBe('picking');
    sessionStorage.setItem('mathshoes:v1:child', list[1].id);
    expect(enterStartScope(list)).toEqual({ mode: 'child', childId: list[1].id });
    sessionStorage.setItem('mathshoes:v1:demo', '1');
    expect(enterStartScope(list).mode).toBe('demo');
  });
});

function Probe() {
  const { settings, update } = useSettings();
  const { progress, recordSkills } = useProgress();
  const p = useProfiles();
  return (
    <div>
      <p data-testid="who">{`${p.mode}:${p.current?.animal ?? '-'}`}</p>
      <p data-testid="large">{String(settings.largeButtons)}</p>
      <p data-testid="skills">{Object.keys(progress.skills).sort().join(',')}</p>
      <button type="button" onClick={() => recordSkills(['Z9'], 'independent')}>
        record
      </button>
      <button type="button" onClick={() => update({ largeButtons: !settings.largeButtons, textScale: 1.25 })}>
        toggle
      </button>
      <p data-testid="voice">{settings.speechVoice}</p>
      <button type="button" onClick={() => update({ speechVoice: 'Mei-Jia' })}>
        voice
      </button>
      {p.children.map((c) => (
        <button type="button" key={c.id} onClick={() => p.choose(c.id)}>{`choose-${c.animal}`}</button>
      ))}
      <button type="button" onClick={p.startDemo}>
        demo
      </button>
      <button type="button" onClick={p.endDemo}>
        end
      </button>
    </div>
  );
}

function renderSite() {
  return render(
    <ProfilesProvider>
      <SettingsProvider>
        <SpeechProvider>
          <ProgressProvider>
            <MemoryRouter>
              <Probe />
            </MemoryRouter>
          </ProgressProvider>
        </SpeechProvider>
      </SettingsProvider>
    </ProfilesProvider>,
  );
}

const text = (id: string) => screen.getByTestId(id).textContent;
const click = (name: string) => act(() => void fireEvent.click(screen.getByRole('button', { name })));

describe('switching child', () => {
  it('a one-child device: no question, the old keys, nothing new written', () => {
    localStorage.setItem('mathshoes:v1:progress', progressOf(['A1']));
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ largeButtons: true }));
    renderSite();
    expect(text('who')).toBe('child:-');
    expect(text('skills')).toBe('A1');
    expect(text('large')).toBe('true');
    click('record');
    click('toggle');
    expect(Object.keys(localStorage).filter((k) => k.startsWith('mathshoes:')).sort()).toEqual(['mathshoes:v1:progress', 'mathshoes:v1:settings']);
    expect(JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).skills.Z9).toBeTruthy();
  });

  it('re-reads progress and settings when the child changes, without a reload', () => {
    const list = addChild([], 'fox', 'rabbit')!;
    const fox = list[1];
    localStorage.setItem('mathshoes:v1:progress', progressOf(['A1']));
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ largeButtons: true }));
    localStorage.setItem(`mathshoes:v1:c:${fox.id}:progress`, progressOf(['B2']));
    renderSite();
    // nobody chosen in this tab yet: 「誰要玩？」, in memory (large buttons: one child uses them)
    expect(text('who')).toBe('picking:-');
    expect(text('skills')).toBe('');
    expect(text('large')).toBe('true');

    click('choose-fox');
    expect(text('who')).toBe('child:fox');
    expect(text('skills')).toBe('B2');
    expect(text('large')).toBe('false');
    click('record');
    expect(JSON.parse(localStorage.getItem(`mathshoes:v1:c:${fox.id}:progress`)!).skills.Z9).toBeTruthy();

    click('choose-rabbit');
    expect(text('who')).toBe('child:rabbit');
    expect(text('skills')).toBe('A1');
    expect(text('large')).toBe('true');
    // the fox's work stayed the fox's
    expect(JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).skills.Z9).toBeUndefined();
    expect(sessionStorage.getItem('mathshoes:v1:child')).toBe(FIRST_CHILD_ID);
  });

  it('大人示範 starts fresh, writes nothing, and ends back at the child', () => {
    localStorage.setItem('mathshoes:v1:progress', progressOf(['A1']));
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ largeButtons: true }));
    renderSite();
    click('demo');
    expect(text('who')).toBe('demo:-');
    expect(text('skills')).toBe('');
    expect(text('large')).toBe('false');
    const before = JSON.stringify(Object.entries(localStorage).sort());
    click('record');
    click('toggle');
    expect(text('skills')).toBe('Z9');
    expect(text('large')).toBe('true');
    expect(JSON.stringify(Object.entries(localStorage).sort())).toBe(before);
    expect(sessionStorage.getItem('mathshoes:v1:demo')).toBe('1');

    click('end');
    expect(text('who')).toBe('child:-');
    expect(text('skills')).toBe('A1');
    expect(text('large')).toBe('true');
    expect(sessionStorage.getItem('mathshoes:v1:demo')).toBeNull();
  });

  it('the reading voice: inside settings on a one-child device, shared by every child once there are two', () => {
    renderSite();
    click('voice');
    expect(localStorage.getItem('mathshoes:v1:device:speech-voice')).toBeNull();
    expect(JSON.parse(localStorage.getItem('mathshoes:v1:settings')!).speechVoice).toBe('Mei-Jia');
    cleanup();
    resetScope();
    localStorage.clear();

    addChild([], 'fox', 'rabbit');
    renderSite();
    click('choose-fox');
    expect(text('voice')).toBe('');
    click('voice');
    expect(JSON.parse(localStorage.getItem('mathshoes:v1:device:speech-voice')!)).toBe('Mei-Jia');
    click('choose-rabbit');
    expect(text('voice')).toBe('Mei-Jia');
  });

  it('a reload during 大人示範 keeps it on, fresh', () => {
    localStorage.setItem('mathshoes:v1:progress', progressOf(['A1']));
    renderSite();
    click('demo');
    click('record');
    const before = snapshot();
    cleanup();
    resetScope();
    renderSite();
    expect(text('who')).toBe('demo:-');
    expect(text('skills')).toBe('');
    expect(snapshot()).toBe(before);
  });
});

describe('孩子和示範 (grown-ups)', () => {
  function renderAdmin() {
    return render(
      <ProfilesProvider>
        <SettingsProvider>
          <SpeechProvider>
            <ProgressProvider>
              <MemoryRouter>
                <ChildrenPage />
              </MemoryRouter>
            </ProgressProvider>
          </SpeechProvider>
        </SettingsProvider>
      </ProfilesProvider>,
    );
  }
  const button = (speak: string) => [...document.querySelectorAll('button')].find((b) => b.getAttribute('data-speak') === speak)!;
  /** the animal's radio in the n-th list (0: the child already here, 1: the new child) */
  const radio = (animal: string, n = 0) => document.querySelectorAll('fieldset')[n]?.querySelector<HTMLInputElement>(`label[data-animal="${animal}"] input`) ?? undefined;

  it('has no name field: a child is chosen as an animal, nothing is typed', () => {
    renderAdmin();
    fireEvent.click(button('加一個孩子'));
    expect(document.querySelectorAll('input:not([type="radio"]), textarea, [contenteditable]')).toHaveLength(0);
    expect(document.querySelectorAll('input[type="radio"]').length).toBeGreaterThan(0);
  });

  it('adds a second child (both pick an animal) and removes one after asking', () => {
    localStorage.setItem('mathshoes:v1:progress', progressOf(['A1']));
    renderAdmin();
    fireEvent.click(button('加一個孩子'));
    expect(button('加進來').disabled).toBe(true);
    fireEvent.click(radio('rabbit', 0)!);
    // the new child's list no longer offers the rabbit
    expect(radio('rabbit', 1)).toBeUndefined();
    fireEvent.click(radio('fox', 1)!);
    fireEvent.click(button('加進來'));
    const list = loadChildList();
    expect(list.map((c) => c.animal)).toEqual(['rabbit', 'fox']);
    expect(document.body.textContent).toMatch(/加好了/);

    fireEvent.click(button('刪除小狐狸的紀錄'));
    expect(screen.getByRole('alert').textContent).toMatch(/不能復原/);
    fireEvent.click(button('取消'));
    expect(loadChildList()).toHaveLength(2);
    fireEvent.click(button('刪除小狐狸的紀錄'));
    fireEvent.click(button('確定刪除'));
    expect(loadChildList().map((c) => c.animal)).toEqual(['rabbit']);
    expect(localStorage.getItem('mathshoes:v1:progress')).toBe(progressOf(['A1']));
  });
});

describe('the rest of 家長角落 with several children and in 大人示範', () => {
  function renderCorner(path: string) {
    rememberGate();
    return render(
      <ProfilesProvider>
        <SettingsProvider>
          <SpeechProvider>
            <ProgressProvider>
              <MemoryRouter initialEntries={[path]}>
                <Routes>
                  <Route path="/grownups/*" element={<GrownupsRoutes />} />
                </Routes>
              </MemoryRouter>
            </ProgressProvider>
          </SpeechProvider>
        </SettingsProvider>
      </ProfilesProvider>,
    );
  }
  const speaks = (name: string) => document.querySelector(`main button[data-speak="${name}"]`);
  const said = () => [...document.querySelectorAll('.sr-only')].map((e) => e.textContent).join('');

  it('says whose records the pages show, and the backup file holds every child', () => {
    const list = addChild([], 'fox', 'rabbit')!;
    sessionStorage.setItem('mathshoes:v1:child', list[1].id);
    renderCorner('/grownups/backup');
    expect(said()).toContain('這裡看到的是小狐狸的紀錄和設定');
    expect(said()).toContain('這台裝置有 2 個孩子');
    expect(speaks('下載紀錄檔')).not.toBeNull();
  });

  it('one child: no line about whose records', () => {
    renderCorner('/grownups/backup');
    expect(said()).not.toContain('這裡看到的是');
    expect(said()).not.toContain('個孩子：檔案裡');
  });

  it('大人示範: no download and no load; it says why and can end the demo', () => {
    sessionStorage.setItem('mathshoes:v1:demo', '1');
    renderCorner('/grownups/backup');
    expect(speaks('下載紀錄檔')).toBeNull();
    expect(speaks('從檔案載入')).toBeNull();
    expect(document.querySelector('input[type="file"]')).toBeNull();
    expect(said()).toContain('不能下載紀錄檔，也不能載入紀錄檔');
    act(() => void fireEvent.click(speaks('結束示範')!));
    expect(speaks('下載紀錄檔')).not.toBeNull();
    expect(sessionStorage.getItem('mathshoes:v1:demo')).toBeNull();
  });
});
