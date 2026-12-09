import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { PlaygroundPage } from './PlaygroundPage';
import { GAMES } from './games';
import { LabPage } from '../laboratory/LabPage';
import { LAB_ITEMS } from '../laboratory/labItems';

function renderAt(path: string) {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="/play" element={<PlaygroundPage />} />
              <Route path="/play/:gameId" element={<PlaygroundPage />} />
              <Route path="/lab" element={<LabPage />} />
              <Route path="/lab/:itemId" element={<LabPage />} />
            </Routes>
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>,
  );
}

function pressEverything() {
  for (const b of screen.getAllByRole('button')) {
    if (!(b as HTMLButtonElement).disabled) fireEvent.click(b);
  }
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('playground pages', () => {
  it('lists every game', () => {
    renderAt('/play');
    for (const g of GAMES) expect(screen.getByRole('link', { name: new RegExp(g.title) })).toBeTruthy();
  });

  for (const g of GAMES) {
    it(`plays ${g.id} without errors`, () => {
      renderAt(`/play/${g.id}`);
      expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(g.title.slice(0, 1));
      pressEverything();
      pressEverything();
    });
  }

  it('frog jump writes the path as an expression', () => {
    renderAt('/play/frogjump');
    fireEvent.click(screen.getByRole('button', { name: '跳 5' }));
    fireEvent.click(screen.getByRole('button', { name: '跳 2' }));
    expect(screen.getByText('3＋5＋2＝10')).toBeTruthy();
  });

  it('apple packing names tens and ones', () => {
    renderAt('/play/applebox');
    const pack = screen.getByRole('button', { name: /裝一箱/ });
    fireEvent.click(pack);
    fireEvent.click(pack);
    fireEvent.click(pack);
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: '多一箱' }));
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: '多一顆' }));
    fireEvent.click(screen.getByRole('button', { name: '確定' }));
    expect(screen.getByText('34＝30＋4')).toBeTruthy();
  });

  it('shop describes the payment', () => {
    renderAt('/play/shop');
    fireEvent.click(screen.getByRole('button', { name: '放一個十元' }));
    fireEvent.click(screen.getByRole('button', { name: '放一個十元' }));
    for (let i = 0; i < 7; i++) fireEvent.click(screen.getByRole('button', { name: '放一個一元' }));
    expect(document.body.textContent).toContain('剛好 27 元');
  });
});

describe('lab pages', () => {
  it('lists every lab item', () => {
    renderAt('/lab');
    for (const item of LAB_ITEMS) expect(screen.getByRole('link', { name: new RegExp(item.title) })).toBeTruthy();
  });

  for (const item of LAB_ITEMS) {
    it(`opens ${item.id} (widget or a calm 準備中 note)`, () => {
      renderAt(`/lab/${item.id}`);
      expect(document.querySelector('.lab-stage')).toBeTruthy();
      pressEverything();
    });
  }
});
