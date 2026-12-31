// 我做完了 records "done" only when the child did something in the activity
// during this visit (visitWork.ts). Before that it is not shown (its room is
// kept), and nothing is recorded.
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { Button } from '../../components/accessibility/Button';
import { ChoiceGroup, SpeakButton, Switch } from '../../components/accessibility/Controls';
import { ActivityExit, ActivityHeader } from '../toolbox/activityKit';
import { ACTIVITY_BY_ID } from '../../world/activities';
import { DoneBar } from './DoneBar';
import { isWorkPress, visitWorkKey } from './visitWork';

const BUS = ACTIVITY_BY_ID['town-bus'];

function Page() {
  return (
    <main>
      <ActivityHeader title="公車站" purpose="加入和拿走" done={<DoneBar activity={BUS} />} />
      <section className="activity-stage">
        <div data-scan-group="tools">
          <Button label="換一班公車" />
        </div>
        <Button label="提示" />
        <SpeakButton text="公車來了" label="聽" />
        <Switch label="顯示位值名稱" checked={false} onChange={() => {}} />
        <Button label="上車一位" disabled />
        <ChoiceGroup legend="現在車上有幾位？" options={[{ value: '3', label: '3' }]} selected={null} onSelect={() => {}} />
        <Button label="下車一位" />
      </section>
      <ActivityExit backTo="/place/town" backLabel="回到小鎮" />
    </main>
  );
}

function mount() {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={['/town/bus']}>
            <Routes>
              <Route path="/town/bus" element={<Page />} />
              <Route path="/place/town" element={<p>place</p>} />
            </Routes>
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>,
  );
}
const btn = (l: string) => document.querySelector<HTMLButtonElement>(`main button[data-speak="${l}"]`)!;
const doneBar = () => document.querySelector<HTMLElement>('.done-bar')!;
const logged = () => Object.keys(JSON.parse(localStorage.getItem('mathshoes:v1:progress') ?? '{}').activityLog ?? {});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

describe('我做完了 needs something done in this visit', () => {
  it('is not shown at first (its room is kept) and records nothing', () => {
    mount();
    expect(doneBar().dataset.ready).toBe('false');
    expect(doneBar().hasAttribute('inert')).toBe(true);
    fireEvent.click(btn('我做完了'));
    expect(logged()).toEqual([]);
    expect(document.querySelector('main')).not.toBeNull();
  });

  it('the page bar, skip rows, 提示, listening, switches and grey buttons are not doing the activity', () => {
    mount();
    for (const l of ['換一班公車', '提示', '聽', '上車一位', '這裡在學什麼？']) {
      const el = document.querySelector(`main [data-speak="${l}"]`);
      if (el) fireEvent.click(el);
    }
    fireEvent.click(document.querySelector('.switch input')!);
    expect(doneBar().dataset.ready).toBe('false');
  });

  it('a math control shows it; then it records the activity as done and goes back', () => {
    mount();
    act(() => btn('下車一位').click());
    expect(doneBar().dataset.ready).toBe('true');
    expect(doneBar().hasAttribute('inert')).toBe(false);
    expect(sessionStorage.getItem(`mathshoes:v1:${visitWorkKey(BUS.id)}`)).toBe('1');
    fireEvent.click(btn('我做完了'));
    expect(logged()).toEqual([BUS.id]);
    expect(document.body.textContent).toContain('place');
  });

  it('choosing an answer counts; a reload keeps it, leaving the page forgets it', () => {
    const first = mount();
    fireEvent.click(document.querySelector('main input[type="radio"]')!);
    expect(doneBar().dataset.ready).toBe('true');
    // a reload: the page is built again (the old one never unmounts)
    mount();
    expect(document.querySelectorAll('.done-bar')[1].getAttribute('data-ready')).toBe('true');
    first.unmount();
    cleanup();
    mount();
    expect(doneBar().dataset.ready).toBe('false');
  });
});

describe('isWorkPress', () => {
  it('is only a usable control inside main, outside the page’s own bar', () => {
    document.body.innerHTML = `
      <header class="site-header"><button id="menu">選單</button></header>
      <main>
        <div class="activity-head"><button id="back">返回</button></div>
        <button id="count">放一個</button>
        <button id="next" data-settle="advance">下一個</button>
        <button id="skip" data-settle="leave">換一個</button>
        <button id="off" disabled>拿回來</button>
        <button id="dim" aria-disabled="true">拿回來</button>
        <button id="listen" data-no-work="">聽</button>
        <span id="picture">圖</span>
      </main>`;
    const at = (id: string) => document.getElementById(id);
    expect(isWorkPress(at('count'))).toBe(true);
    for (const id of ['menu', 'back', 'next', 'skip', 'off', 'dim', 'listen', 'picture']) expect(isWorkPress(at(id)), id).toBe(false);
    document.body.innerHTML = '';
  });
});
