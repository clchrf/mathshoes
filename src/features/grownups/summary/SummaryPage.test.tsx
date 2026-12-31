// 給老師、治療師看的一頁: the page around the builder (buildSummary.test.ts).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { ProgressProvider, useProgress } from '../../progress/ProgressContext';
import { rememberGate } from '../gate';
import { GrownupsRoutes } from '../GrownupsRoutes';

/** visible text without the zhuyin beside each character */
const plain = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/[\u3100-\u312F˙ˊˇˋ]/g, '');

const day = (m: number, d: number) => new Date(2026, m - 1, d, 10).getTime();
const RECORD = {
  version: 1,
  skills: {
    A1: { independent: 3, supported: 0, incorrect: 0, skipped: 0, lastAt: day(11, 10), indDays: ['2026-11-03', '2026-11-10'], indContexts: ['game:shoe-path', 'lesson:balls-explore'], masteredOn: '2026-11-10' },
    C2: { independent: 1, supported: 3, incorrect: 0, skipped: 0, lastAt: day(12, 15), indDays: ['2026-12-15'], indContexts: ['game:shoe-trains'] },
  },
  lessons: {},
  assessment: null,
  recent: [],
  games: {},
  activityLog: {},
  practiceDays: { 'game:shoe-path': ['2026-11-03', '2026-11-10'], 'game:shoe-trains': ['2026-12-15'], 'game:thousands': ['2026-12-16'] },
};

function wrap(path: string, extra?: React.ReactNode) {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          {extra}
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
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe('給老師、治療師看的一頁', () => {
  it('no records: says so kindly, and offers no print and no empty page', () => {
    rememberGate();
    wrap('/grownups/summary');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 2, name: '還沒有紀錄' })).toBeTruthy();
    expect(document.querySelector('.sum-sheet')).toBeNull();
    expect(document.querySelector('button[data-speak="列印這一頁"]')).toBeNull();
  });

  it('with records: the sections, preferences only after the switch, and 列印這一頁 prints', () => {
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify(RECORD));
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ largeButtons: true }));
    rememberGate();
    wrap('/grownups/summary');
    const sheet = document.querySelector('.sum-sheet')!;
    expect(sheet).toBeTruthy();
    const titles = [...sheet.querySelectorAll('h3')].map((h) => plain(h));
    expect(titles).toEqual(['最近學會的', '正在練習的', '常用提示的地方', '玩過的活動', '老師、治療師的觀察']);
    const text = plain(sheet);
    expect(text).toContain('紀錄期間：2026 年 11 月 3 日～12 月 16 日，有練習的日子：4 天');
    expect(text).toContain('一眼看出少量11 月 10 日');
    expect(text).toContain('這些地方常用提示，可以多陪一下。');
    expect(text).toContain('千的倉庫（試用中）');
    // the paper is for adults: no zhuyin on it
    expect(sheet.querySelector('.zy-col')).toBeNull();

    // preferences: off by default, listed after the switch
    expect(text).not.toContain('使用的偏好');
    const sw = screen.getByRole('switch', { name: /列出使用的偏好/ });
    expect((sw as HTMLInputElement).checked).toBe(false);
    fireEvent.click(sw);
    expect(plain(sheet)).toContain('使用的偏好');
    expect(plain(sheet)).toContain('大按鈕');

    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    fireEvent.click(document.querySelector('button[data-speak="列印這一頁"]')!);
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('is linked from the grown-ups home and from 孩子在學什麼', () => {
    localStorage.setItem('mathshoes:v1:progress', JSON.stringify(RECORD));
    rememberGate();
    wrap('/grownups');
    expect(document.querySelector('main a.gu-card[href="/grownups/summary"]')).toBeTruthy();
    cleanup();
    wrap('/grownups/learning');
    expect(document.querySelector('main a[href="/grownups/summary"]')).toBeTruthy();
  });

  it('answers and finished pieces are kept as practice days for it', () => {
    let ctx: ReturnType<typeof useProgress> | null = null;
    function Grab() {
      ctx = useProgress();
      return null;
    }
    rememberGate();
    wrap('/grownups/summary', <Grab />);
    expect(document.querySelector('.sum-sheet')).toBeNull();
    act(() => {
      ctx!.recordSkills(['A1'], 'independent', 'game:lily-pad');
      ctx!.logActivity('town-bus');
    });
    const saved = JSON.parse(localStorage.getItem('mathshoes:v1:progress')!);
    expect(Object.keys(saved.practiceDays).sort()).toEqual(['game:lily-pad', 'town-bus']);
    // the page follows the record at once
    const text = plain(document.querySelector('.sum-sheet'));
    expect(text).toContain('跳到荷葉');
    expect(text).toContain('公車站');
  });
});
