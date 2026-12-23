import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SettingsProvider } from './SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { SettingsPage } from './SettingsPage';
import { DIGIT_WORDS, GATE_KEY } from '../grownups/gate';

const plain = (s: string | null | undefined) => (s ?? '').replace(/[\u3100-\u312F˙ˊˇˋ]/g, '');

function renderPage() {
  return render(
    <MemoryRouter>
      <SettingsProvider>
        <SpeechProvider>
          <ProgressProvider>
            <SettingsPage />
          </ProgressProvider>
        </SpeechProvider>
      </SettingsProvider>
    </MemoryRouter>,
  );
}

const hasSwitch = (name: string) =>
  screen.queryAllByRole('switch').some((sw) => plain(sw.closest('label')?.textContent ?? sw.getAttribute('aria-label')).includes(name));
const button = (name: string) => screen.queryAllByRole('button').find((b) => b.getAttribute('data-speak') === name);

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

describe('settings: grown-up parts', () => {
  it('a child can change their own settings, but not rest reminders or clearing records', () => {
    renderPage();
    expect(hasSwitch('更大的按鈕')).toBe(true);
    expect(hasSwitch('提醒休息')).toBe(false);
    expect(button('清除學習紀錄')).toBeUndefined();
    expect(screen.getAllByRole('button').filter((b) => b.getAttribute('data-speak') === '請大人確認')).toHaveLength(2);
  });

  it('after the grown-up check both parts open', () => {
    renderPage();
    fireEvent.click(button('請大人確認')!);
    const words = plain(document.querySelector('[data-gate-words]')?.textContent).split('、');
    for (const w of words) fireEvent.keyDown(document, { key: String(DIGIT_WORDS.indexOf(w as (typeof DIGIT_WORDS)[number])) });
    expect(sessionStorage.getItem(GATE_KEY)).toBe('1');
    expect(hasSwitch('提醒休息')).toBe(true);
    expect(button('清除學習紀錄')).toBeTruthy();
  });

  it('going back from the check keeps the parts closed', () => {
    renderPage();
    fireEvent.click(button('請大人確認')!);
    fireEvent.click(button('回到學習設定')!);
    expect(hasSwitch('提醒休息')).toBe(false);
  });

  it('設定改回預設 does not change the rest reminder without a grown-up', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ breakReminder: false, largeButtons: true }));
    renderPage();
    fireEvent.click(button('設定改回預設')!);
    expect(JSON.parse(localStorage.getItem('mathshoes:v1:settings') ?? '{}').breakReminder).toBe(false);
  });
});
