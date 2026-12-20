import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from './ErrorBoundary';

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
