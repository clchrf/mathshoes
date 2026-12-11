import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { PlaygroundPage } from './PlaygroundPage';
import { GAMES } from './games';

function renderAt(path: string) {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="/play/:gameId" element={<PlaygroundPage />} />
              <Route path="/place/:placeId" element={<p>place</p>} />
            </Routes>
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>,
  );
}

function pressEverything() {
  for (const b of screen.getAllByRole('button')) {
    // 我玩好了 leaves the game; everything else is play
    if (!(b as HTMLButtonElement).disabled && !b.textContent?.includes('我玩好了') && b.getAttribute('aria-label') !== '我玩好了') fireEvent.click(b);
  }
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('playground pages', () => {
  it('has no retired games (space, fossil)', () => {
    expect(GAMES.map((g) => g.id)).not.toContain('space');
    expect(GAMES.map((g) => g.id)).not.toContain('fossil');
  });

  it('every game is a door in a place: back goes to the place, 我玩好了 logs it for today', () => {
    renderAt('/play/maketen');
    expect(screen.getByRole('link', { name: '回到熊熊倉庫' }).getAttribute('href')).toBe('/place/warehouse');
    fireEvent.click(screen.getByRole('button', { name: '我玩好了' }));
    const progress = JSON.parse(localStorage.getItem('mathshoes:v1:progress') ?? '{}');
    expect(progress.activityLog['make-ten-cards'].pieces).toBe(1);
    expect(screen.getByText('place')).toBeTruthy();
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
