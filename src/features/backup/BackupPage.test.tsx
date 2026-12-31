import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { GrownupsRoutes } from '../grownups/GrownupsRoutes';
import { rememberGate } from '../grownups/gate';
import { LOADED_KEY } from './backup';
import { PROBLEM_TEXT } from './words';

// the reload after loading is the browser's; here it is only counted
const reload = vi.hoisted(() => vi.fn());
vi.mock('./backup', async (original) => ({ ...(await original<typeof import('./backup')>()), reloadApp: reload }));

const P = 'mathshoes:v1:';
/** the words as read out (<Zh> keeps them in a screen-reader span beside the zhuyin) */
const plain = (el: Element | null | undefined) => {
  const said = [...(el?.querySelectorAll('.sr-only') ?? [])].map((s) => s.textContent).join('');
  return said || (el?.textContent ?? '');
};
const button = (name: string) => document.querySelector<HTMLButtonElement>(`main button[data-speak="${name}"]`)!;

function renderBackup() {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={['/grownups/backup']}>
            <Routes>
              <Route path="/grownups/*" element={<GrownupsRoutes />} />
            </Routes>
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>,
  );
}

/** choose a file in the (hidden) file input, as the file dialog would */
async function choose(text: string, name = 'mathshoes-records-2026-12-29.json') {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  const f = new File([text], name, { type: 'application/json' });
  Object.defineProperty(input, 'files', { value: [f], configurable: true });
  await act(async () => {
    fireEvent.change(input);
  });
}

const RECORDS = JSON.stringify({
  app: 'mathshoes',
  kind: 'records',
  version: 1,
  exportedAt: '2026-12-28T07:30:00.000Z',
  data: {
    progress: { version: 1, skills: { A1: { independent: 2, supported: 0, incorrect: 0, skipped: 0, lastAt: Date.UTC(2026, 11, 27, 4) } }, lessons: {}, assessment: null, recent: [], games: {}, activityLog: {} },
    'tool:beats': { count: 3 },
  },
});

beforeEach(() => reload.mockClear());
afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

describe('紀錄備份和搬家 page', () => {
  it('is behind the adult check', () => {
    renderBackup();
    expect(plain(screen.getByRole('heading', { level: 1 }))).toBe('大人確認');
    expect(document.querySelector('input[type="file"]')).toBeNull();
  });

  it('downloads one JSON file with the records, named after the date', () => {
    rememberGate();
    localStorage.setItem(P + 'tool:beats', JSON.stringify({ count: 3 }));
    localStorage.setItem(P + 'test:kit', JSON.stringify({ a: 1 }));
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((b: Blob) => {
      blobs.push(b);
      return 'blob:test';
    });
    URL.revokeObjectURL = vi.fn();
    const clicked: HTMLAnchorElement[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this);
    });
    renderBackup();
    expect(plain(screen.getByRole('heading', { level: 1 }))).toBe('紀錄備份和搬家');
    fireEvent.click(button('下載紀錄檔'));
    expect(clicked).toHaveLength(1);
    expect(clicked[0].download).toMatch(/^mathshoes-records-\d{4}-\d{2}-\d{2}\.json$/);
    expect(clicked[0].getAttribute('href')).toBe('blob:test');
    expect(clicked[0].isConnected).toBe(false); // removed again
    expect(blobs[0].type).toBe('application/json');
    expect(plain(document.querySelector('.backup__note--ok'))).toContain('已經存成');
    click.mockRestore();
  });

  it('shows what a file holds and changes nothing until the grown-up says yes', async () => {
    rememberGate();
    localStorage.setItem(P + 'tool:hands', JSON.stringify({ up: 2 }));
    renderBackup();
    await choose(RECORDS);
    const title = await screen.findByRole('heading', { level: 3 });
    expect(plain(title)).toBe('這個紀錄檔裡有');
    await waitFor(() => expect(document.activeElement).toBe(title));
    const lines = [...document.querySelectorAll('.backup__summary li')].map((li) => plain(li));
    expect(lines).toContain('有紀錄的能力：1 項');
    expect(lines).toContain('學習設定：沒有，這台裝置的設定會留著。');
    expect(plain(document.querySelector('.backup__warn'))).toContain('這台裝置上現在的學習紀錄會被換掉');
    // nothing changed yet
    expect(localStorage.getItem(P + 'tool:hands')).not.toBeNull();

    fireEvent.click(button('不要換'));
    expect(document.querySelector('.backup__confirm')).toBeNull();
    expect(document.activeElement).toBe(button('從檔案載入'));
    expect(localStorage.getItem(P + 'tool:hands')).not.toBeNull();
    expect(reload).not.toHaveBeenCalled();

    await choose(RECORDS);
    await screen.findByRole('heading', { level: 3 });
    fireEvent.click(button('換成這個檔案的紀錄'));
    expect(localStorage.getItem(P + 'tool:hands')).toBeNull();
    expect(JSON.parse(localStorage.getItem(P + 'tool:beats')!)).toEqual({ count: 3 });
    expect(JSON.parse(localStorage.getItem(P + 'progress')!).skills.A1.independent).toBe(2);
    expect(sessionStorage.getItem(LOADED_KEY)).toBe('1');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('a broken file gets a kind message and nothing changes', async () => {
    rememberGate();
    localStorage.setItem(P + 'tool:hands', JSON.stringify({ up: 2 }));
    renderBackup();
    const before = { ...localStorage };
    await choose('{"app":"mathshoes",', 'broken.json');
    expect(plain(document.querySelector('.backup__note--problem'))).toBe(PROBLEM_TEXT['not-json']);
    expect(document.querySelector('.backup__confirm')).toBeNull();
    await choose(JSON.stringify({ app: 'mathshoes', kind: 'records', version: 3, data: {} }));
    expect(plain(document.querySelector('.backup__note--problem'))).toBe(PROBLEM_TEXT.newer);
    expect({ ...localStorage }).toEqual(before);
    expect(reload).not.toHaveBeenCalled();
  });

  it('after the reload: a calm note once, where reading starts', async () => {
    rememberGate();
    sessionStorage.setItem(LOADED_KEY, '1');
    renderBackup();
    const note = document.querySelector('.backup__note--ok')!;
    expect(plain(note)).toContain('紀錄已經載入了');
    await waitFor(() => expect(document.activeElement).toBe(note));
    expect(sessionStorage.getItem(LOADED_KEY)).toBeNull();
  });
});
