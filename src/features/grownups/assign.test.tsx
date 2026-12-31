// 指定今天的冒險 (家長角落 › assign): behind 大人確認; up to two checkbox
// cards in groups by place; 試用中 ones disabled with the reason; saved
// through the storage layer in the order chosen; 清除指定 clears.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { WORLD_PLACES } from '../../world/places';
import { ACTIVITIES } from '../../world/activities';
import { loadAssigned, saveAssigned } from '../world/assignedStore';
import { rememberGate } from './gate';
import { GrownupsRoutes } from './GrownupsRoutes';

/** what a <Zh> run says (its screen-reader text, written once) */
const said = (el: Element | null | undefined) => el?.querySelector('.sr-only')?.textContent ?? '';
const box = (id: string) => document.querySelector<HTMLInputElement>(`[data-activity="${id}"] input[type="checkbox"]`)!;
const card = (id: string) => document.querySelector<HTMLElement>(`[data-activity="${id}"]`)!;
const button = (label: string) => document.querySelector<HTMLButtonElement>(`main button[data-speak="${label}"]`);

function mount(path = '/grownups/assign') {
  return render(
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
    </SettingsProvider>,
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

describe('指定今天的冒險', () => {
  it('is behind 大人確認', () => {
    mount();
    expect(document.querySelector('[data-gate-words]')).toBeTruthy();
    expect(document.querySelector('[data-activity]')).toBeNull();
  });

  it('lists every activity once, in a group per place, each with its purpose line', () => {
    rememberGate();
    mount();
    expect(said(document.querySelector('h1'))).toBe('指定今天的冒險');
    const groups = [...document.querySelectorAll<HTMLDetailsElement>('details.as-place')];
    expect(groups.map((g) => g.id)).toEqual(WORLD_PLACES.map((p) => `assign-${p.id}`));
    // closed until needed: nothing is chosen yet
    expect(groups.every((g) => !g.open)).toBe(true);
    for (const g of groups) expect(g.getAttribute('data-scan-block')).toBeTruthy();
    const listed = [...document.querySelectorAll<HTMLElement>('[data-activity]')].map((el) => el.dataset.activity);
    expect([...listed].sort()).toEqual(ACTIVITIES.map((a) => a.id).sort());
    expect(said(card('column-add').querySelector('.as-pick__purpose'))).toBe('直式加法與進位。');
    // the checkbox is named by the activity, described by its purpose
    const input = box('column-add');
    expect(said(document.getElementById(input.getAttribute('aria-labelledby')!))).toBe('直式加法');
    expect(input.getAttribute('aria-describedby')).toContain(card('column-add').querySelector('.as-pick__purpose')!.id);
  });

  it('試用中 activities are shown disabled, with the reason, and say it when tapped', () => {
    rememberGate();
    mount();
    for (const id of ['thousands', 'write-division', 'cut-fractions']) {
      expect(box(id).disabled).toBe(true);
      expect(said(card(id).querySelector('.as-pick__why'))).toContain('還沒有人審過數學和注音');
      expect(said(card(id).querySelector('.as-pick__tag'))).toBe('試用中');
      expect(card(id).getAttribute('data-speak')).toContain('還沒有人審過數學和注音');
    }
    // listed after the reviewed ones of its place
    const town = [...document.querySelectorAll<HTMLElement>('#assign-town [data-activity]')].map((el) => el.dataset.activity);
    expect(town.slice(-2)).toEqual(['write-division', 'cut-fractions']);
    fireEvent.click(box('thousands'));
    expect(loadAssigned()).toEqual([]);
  });

  it('choosing saves in the order chosen; two at most; 清除指定 clears', () => {
    rememberGate();
    mount();
    expect(button('清除指定')!.disabled).toBe(true);
    fireEvent.click(box('measure'));
    fireEvent.click(box('calendar'));
    expect(loadAssigned()).toEqual(['measure', 'calendar']);
    expect(box('measure').checked).toBe(true);
    expect(said(card('measure').querySelector('.as-pick__tag--order'))).toBe('排第 1 個');
    expect(said(card('calendar').querySelector('.as-pick__tag--order'))).toBe('排第 2 個');
    expect(said(document.querySelector('[role="status"]'))).toBe('「月曆」排第 2 個。');
    // the summary lists them in order
    expect([...document.querySelectorAll('.as-now__name')].map((el) => said(el))).toEqual(['量一量', '月曆']);

    // full: the others wait (and say why), the chosen ones can still be taken off
    expect(box('coin-purse').disabled).toBe(true);
    expect(card('coin-purse').getAttribute('data-speak')).toContain('先取消一個');
    expect(box('calendar').disabled).toBe(false);
    fireEvent.click(box('calendar'));
    expect(loadAssigned()).toEqual(['measure']);
    expect(box('coin-purse').disabled).toBe(false);
    fireEvent.click(box('coin-purse'));
    expect(loadAssigned()).toEqual(['measure', 'coin-purse']);
    expect(said(card('coin-purse').querySelector('.as-pick__tag--order'))).toBe('排第 2 個');

    fireEvent.click(button('清除指定')!);
    expect(loadAssigned()).toEqual([]);
    expect(localStorage.getItem('mathshoes:v1:today-assigned')).toBeNull();
    expect(box('measure').checked).toBe(false);
    expect(said(document.querySelector('[role="status"]'))).toContain('已經清除指定');
  });

  it('a saved pick that is 試用中 or gone now is left out; its place opens when one is chosen there', () => {
    saveAssigned(['thousands', 'nope', 'calendar']);
    rememberGate();
    mount();
    expect(box('calendar').checked).toBe(true);
    expect(box('thousands').checked).toBe(false);
    expect([...document.querySelectorAll('.as-now__name')].map((el) => said(el))).toEqual(['月曆']);
    expect(document.querySelector<HTMLDetailsElement>('#assign-garden')!.open).toBe(true);
    expect(document.querySelector<HTMLDetailsElement>('#assign-path')!.open).toBe(false);
  });

  it('the corner’s hub and nav lead here, with a small note of what is chosen', () => {
    saveAssigned(['calendar', 'measure']);
    rememberGate();
    mount('/grownups');
    const link = document.querySelector('.gu-cards a[href="/grownups/assign"]');
    expect(link).toBeTruthy();
    expect(said(link!.querySelector('.gu-card__title'))).toBe('指定今天的冒險');
    expect(said(link!.querySelector('.gu-card__extra'))).toBe('現在指定：月曆、量一量');
    expect(document.querySelector('.gu-nav a[href="/grownups/assign"]')).toBeTruthy();
  });
});
