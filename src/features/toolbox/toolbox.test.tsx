import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { TOOLS, ToolboxPage } from './ToolboxPage';
import { visibleLabels } from './tools/numberline.tool';
import { partWhole } from './tools/partwhole.tool';
import { frameCounts } from './FrameTool';

function Providers({ children, path }: { children: ReactNode; path: string }) {
  return (
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="/grownups/tools" element={children} />
              <Route path="/grownups/tools/:toolId" element={children} />
            </Routes>
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const MY_TOOLS = ['dotcards', 'fiveframe', 'tenframe', 'numberrods', 'baseten', 'numberline', 'hundredchart', 'partwhole', 'placevalue'];

describe('toolbox', () => {
  it('collects every tool file, sorted by order', () => {
    const ids = TOOLS.map((t) => t.meta.id);
    for (const id of MY_TOOLS) expect(ids).toContain(id);
    const orders = TOOLS.map((t) => t.meta.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it('renders the index with a tile per tool', () => {
    render(
      <Providers path="/grownups/tools">
        <ToolboxPage />
      </Providers>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
    const links = screen.getAllByRole('link');
    expect(links.length).toBeGreaterThanOrEqual(MY_TOOLS.length);
    for (const id of MY_TOOLS) expect(links.some((a) => a.getAttribute('href') === `/grownups/tools/${id}`), id).toBe(true);
  });

  for (const id of MY_TOOLS) {
    it(`renders the ${id} tool and every enabled button can be pressed`, () => {
      render(
        <Providers path={`/grownups/tools/${id}`}>
          <ToolboxPage />
        </Providers>,
      );
      expect(document.querySelector('.activity-stage')).toBeTruthy();
      for (const b of screen.getAllByRole('button')) {
        if (!(b as HTMLButtonElement).disabled) fireEvent.click(b);
      }
      expect(document.querySelector('.activity-stage')).toBeTruthy();
    });
  }

  it('restores a tool from localStorage after a remount', () => {
    const { unmount } = render(
      <Providers path="/grownups/tools/placevalue">
        <ToolboxPage />
      </Providers>,
    );
    fireEvent.click(screen.getByRole('button', { name: '個位多一' }));
    unmount();
    render(
      <Providers path="/grownups/tools/placevalue">
        <ToolboxPage />
      </Providers>,
    );
    expect(screen.getAllByText('35').length).toBeGreaterThan(0);
  });

  it('shows a calm note for an unknown tool', () => {
    render(
      <Providers path="/grownups/tools/nope">
        <ToolboxPage />
      </Providers>,
    );
    expect(screen.getByRole('link', { name: /回到工具箱/ })).toBeTruthy();
  });
});

describe('tool helpers', () => {
  it('number line labels stay readable on long ranges', () => {
    expect(visibleLabels(10, 'all')).toHaveLength(11);
    expect(visibleLabels(100, 'all')).toEqual([0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
    expect(visibleLabels(20, 'ends')).toEqual([0, 20]);
    expect(visibleLabels(20, 'none')).toEqual([]);
  });

  it('part-whole always stays consistent', () => {
    expect(partWhole(7, 3)).toEqual({ whole: 7, left: 3, right: 4 });
    expect(partWhole(2, 5)).toEqual({ whole: 2, left: 2, right: 0 });
    expect(partWhole(30, 1)).toEqual({ whole: 20, left: 1, right: 19 });
  });

  it('counts frame cells', () => {
    expect(frameCounts(['solid', 'ring', 'empty', 'solid', 'empty'])).toEqual({ solid: 2, ring: 1, filled: 3, empty: 2 });
  });
});
