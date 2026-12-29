// 今天的冒險 with a grown-up's picks (大人指定練習): they are the first stones,
// called 練一練 like any other stop; the child's screen never says a grown-up
// chose them; a saved plan is made again when the picks change, and kept
// while they stay the same.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { planDay, type DayPlan } from '../../world/journey';
import { availableActivities } from './available';
import { ASSIGNED_KEY, clearAssigned, loadAssigned, saveAssigned } from './assignedStore';
import { TodayPage } from './TodayPage';

const plain = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/[\u3100-\u312F˙ˊˇˋ]/g, '');
/** what a <Zh> run says (its screen-reader text, written once) */
const said = (el: Element | null | undefined) => el?.querySelector('.sr-only')?.textContent ?? '';
const stones = () => [...document.querySelectorAll<HTMLElement>('.today-stone')];
const stoneSpeech = () => stones().map((s) => s.querySelector('button')!.getAttribute('data-speak') ?? '');
const savedPlan = (): DayPlan => JSON.parse(localStorage.getItem('mathshoes:v1:journey')!).plan;

function mount() {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={['/today']}>
            <Routes>
              <Route path="/today" element={<TodayPage />} />
            </Routes>
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>,
  );
}

function saveDay(plan: DayPlan, endedAt: number | null = null) {
  localStorage.setItem('mathshoes:v1:journey', JSON.stringify({ plan, endedAt, capOverride: false }));
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('the saved picks', () => {
  it('go through the storage layer, are read defensively, and clear', () => {
    expect(loadAssigned()).toEqual([]);
    saveAssigned(['calendar', 'calendar', 'measure']);
    expect(JSON.parse(localStorage.getItem(`mathshoes:v1:${ASSIGNED_KEY}`)!)).toEqual({ ids: ['calendar', 'measure'] });
    expect(loadAssigned()).toEqual(['calendar', 'measure']);
    saveAssigned([]);
    expect(localStorage.getItem(`mathshoes:v1:${ASSIGNED_KEY}`)).toBeNull();
    localStorage.setItem(`mathshoes:v1:${ASSIGNED_KEY}`, '{"ids":"calendar"}');
    expect(loadAssigned()).toEqual([]);
    localStorage.setItem(`mathshoes:v1:${ASSIGNED_KEY}`, 'not json');
    expect(loadAssigned()).toEqual([]);
    saveAssigned(['calendar']);
    clearAssigned();
    expect(loadAssigned()).toEqual([]);
  });
});

describe('今天的冒險 with picks', () => {
  it('the picks are the first stones, called 練一練, and the frog starts there', () => {
    saveAssigned(['calendar', 'measure']);
    mount();
    expect(stones().map((s) => s.dataset.kind)).toEqual(['assigned', 'assigned', 'choice', 'ending']);
    const speech = stoneSpeech();
    expect(speech[0]).toBe('第1站：練一練，月曆，小青蛙在這裡');
    expect(speech[1]).toBe('第2站：練一練，量一量');
    expect(plain(stones()[0])).toContain('練一練');
    // the card shows the first pick, and its 出發 goes there from today's route
    expect(said(document.querySelector('.today-card__title'))).toBe('練一練');
    expect(said(document.querySelector('.today-card__name'))).toBe('月曆');
    expect(document.querySelector('.today-card a[href="/go/calendar?from=today"]')).toBeTruthy();
    expect(plain(document.querySelector('.today__frog'))).toContain('今天的冒險開始囉！我們先去規律花園練一練。');
  });

  it('nothing on the child’s screen says a grown-up chose them', () => {
    saveAssigned(['calendar', 'measure', 'coin-purse']);
    mount();
    expect(stones().map((s) => s.dataset.kind)).toEqual(['assigned', 'assigned', 'assigned', 'ending']);
    const words = [plain(document.body), ...[...document.querySelectorAll('[data-speak]')].map((el) => el.getAttribute('data-speak') ?? '')];
    for (const w of words) expect(w).not.toMatch(/指定|大人|老師|爸爸|媽媽|一定要|必須/);
  });

  it('a 試用中 or unknown pick is left out quietly', () => {
    saveAssigned(['thousands', 'nope', 'measure']);
    mount();
    expect(stoneSpeech()[0]).toBe('第1站：練一練，量一量，小青蛙在這裡');
    expect(stones().map((s) => s.dataset.kind)).toEqual(['assigned', 'main', 'choice', 'ending']);
    expect(plain(document.body)).not.toContain('千的倉庫');
  });

  it('with no picks the day is planned as usual', () => {
    mount();
    expect(stones().map((s) => s.dataset.kind)).toEqual(['warmup', 'main', 'choice', 'ending']);
    expect(savedPlan().assigned).toEqual([]);
  });
});

describe('a saved plan and changed picks', () => {
  const plan = (assigned?: string[]) => planDay({ now: Date.now(), activities: availableActivities(), skills: {}, activityLog: {}, assigned });

  it('picks set after today’s plan was made: the route is planned again, the day’s end stays', () => {
    const before = plan();
    saveDay(before, Date.now() - 1000);
    saveAssigned(['measure']);
    mount();
    expect(stoneSpeech()[0]).toContain('練一練，量一量');
    const after = savedPlan();
    expect(after.assigned).toEqual(['measure']);
    expect(JSON.parse(localStorage.getItem('mathshoes:v1:journey')!).endedAt).toBeTypeOf('number');
  });

  it('picks cleared: back to the usual plan', () => {
    saveDay(plan(['measure']));
    mount();
    expect(stones()[0].dataset.kind).toBe('warmup');
    expect(savedPlan().assigned).toEqual([]);
  });

  it('the same picks: today’s saved plan is kept as it was (a reload keeps the route)', () => {
    const made = plan(['measure']);
    // mark the saved one so it can be told apart from a new plan
    const main = made.stops.find((s) => s.kind === 'main')!;
    main.activityIds = ['compare'];
    saveDay(made);
    saveAssigned(['measure']);
    mount();
    expect(stoneSpeech()[1]).toBe('第2站：新的一步，比一比');
  });

  it('a plan saved before picks existed (no assigned field) is kept while there are none', () => {
    const old = plan();
    delete old.assigned;
    old.stops[0].activityIds = ['compare'];
    saveDay(old);
    mount();
    expect(stoneSpeech()[0]).toContain('先暖身，比一比');
  });
});
