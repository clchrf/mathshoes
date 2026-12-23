import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from './ErrorBoundary';
import { installChunkReload, isChunkLoadError } from './chunkLoad';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

function Broken(): never {
  throw new Error('bad saved state');
}

describe('a page that breaks shows a calm note, never a blank screen', () => {
  it('shows 再試一次 and 回到池塘, and a grown-up option that keeps the settings', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('mathshoes:v1:settings', '{"zhuyin":true}');
    localStorage.setItem('mathshoes:v1:progress', '{"version":1,"skills":"broken"}');
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    render(
      <ErrorBoundary scope="page">
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('heading', { name: '這一頁沒有順利打開' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '再試一次' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '清除學習紀錄' }));
    fireEvent.click(screen.getByRole('button', { name: '確定清除學習紀錄' }));
    expect(localStorage.getItem('mathshoes:v1:progress')).toBeNull();
    expect(localStorage.getItem('mathshoes:v1:settings')).not.toBeNull();
    expect(assign).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('a new address clears the error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <ErrorBoundary scope="page" resetKey="/a">
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('heading', { name: '這一頁沒有順利打開' })).toBeTruthy();
    rerender(
      <ErrorBoundary scope="page" resetKey="/b">
        <p>ok</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('ok')).toBeTruthy();
  });
});

describe('a page whose file could not be downloaded', () => {
  function Missing(): never {
    throw new TypeError('Failed to fetch dynamically imported module: https://example.test/assets/LessonPage-abc12345.js');
  }

  it('says it may be the network, and 再試一次 loads the page again (also for the whole app)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    for (const scope of ['page', 'app'] as const) {
      render(
        <ErrorBoundary scope={scope}>
          <Missing />
        </ErrorBoundary>,
      );
      expect(screen.getByText(/網路不太穩/)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: '再試一次' }));
      cleanup();
    }
    expect(reload).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });

  it('recognises the browsers’ wordings for a failed download, and nothing else', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: x'))).toBe(true); // Chromium
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module: x'))).toBe(true); // Firefox
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true); // Safari
    expect(isChunkLoadError(new Error('Unable to preload CSS for /assets/a.css'))).toBe(true); // Vite
    expect(isChunkLoadError(new Error('bad saved state'))).toBe(false);
    expect(isChunkLoadError('Failed to fetch dynamically imported module')).toBe(false);
  });
});

describe('installChunkReload', () => {
  it('reloads once per browser session when a file fails to load, then lets the error show', () => {
    sessionStorage.clear();
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    installChunkReload();
    const fire = () => {
      const e = new Event('vite:preloadError', { cancelable: true });
      window.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(fire()).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it('does not reload again in the same session', () => {
    sessionStorage.setItem('mathshoes:v1:chunk-reload', '1');
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    installChunkReload();
    const e = new Event('vite:preloadError', { cancelable: true });
    window.dispatchEvent(e);
    expect(reload).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });
});
