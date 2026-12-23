import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { answerOf, storySheet, storyUnit } from '../../engine/math/storyProblems';
import { StorySheetPage } from './StorySheetPage';
import { nextSheetSeed, readStorySheetOptions } from './storySheetOptions';

const KEY = 'mathshoes:v1:print:story';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderSheet(saved?: Record<string, unknown>) {
  if (saved) localStorage.setItem(KEY, JSON.stringify(saved));
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <MemoryRouter>
          <StorySheetPage />
        </MemoryRouter>
      </SpeechProvider>
    </SettingsProvider>,
  );
}

/** the sr-only original text of each Zh inside `el` (the zhuyin layout is aria-hidden) */
const words = (el: Element) => [...el.querySelectorAll('.sr-only')].map((s) => s.textContent ?? '');

describe('故事題學習單 options', () => {
  it('reads saved choices, and anything odd falls back to the defaults', () => {
    expect(readStorySheetOptions({})).toEqual({ level: 0, count: 4, bars: 'frame', answers: true, seed: 1 });
    expect(readStorySheetOptions({ level: 9, count: 5, bars: 'odd' as never, answers: false, seed: -3 })).toEqual({ level: 3, count: 4, bars: 'frame', answers: false, seed: 1 });
    expect(readStorySheetOptions({ level: 2, count: 6, bars: 'filled', seed: 42 })).toEqual({ level: 2, count: 6, bars: 'filled', answers: true, seed: 42 });
    expect(nextSheetSeed(1)).toBe(2);
    expect(nextSheetSeed(999_999)).toBe(1);
  });
});

describe('故事題學習單 page', () => {
  it('shows the seed’s problems, empty frames, 算式 and 答 lines with the measure word, and the answers page', () => {
    renderSheet({ level: 1, count: 4, bars: 'frame', answers: true, seed: 12 });
    const tasks = storySheet(1, 4, 12);
    const items = document.querySelectorAll('.ss-item');
    expect(items).toHaveLength(4);
    items.forEach((item, i) => {
      const t = tasks[i];
      // the 答 line ends with the question's measure word
      expect(words(item.querySelectorAll('.ss-write')[1])).toEqual(['答：', storyUnit(t)]);
      // an empty frame: names only, no number and no ?
      expect(item.querySelectorAll('.ss-bars--frame .ss-seg')).toHaveLength(3);
      expect(item.querySelector('.ss-seg__num')).toBeNull();
    });
    // the answers page (no zhuyin needed: plain text): one line per problem with the solved equation and the answer
    const key = document.querySelector('section.ss-key')!;
    const answers = [...key.querySelectorAll('.ss-key__ans')].map((el) => el.textContent);
    expect(answers).toEqual(tasks.map((t) => `答：${answerOf(t.kind, t.p, t.q)} ${storyUnit(t)}`));
    // nothing anywhere counts right answers, scores or time
    expect(document.body.textContent).not.toMatch(/答對|分數|星星|分鐘|秒/);
  });

  it('換一批 moves to the next seed and saves it, so a reload shows the same set', () => {
    renderSheet();
    expect(document.querySelector('.ss-seed')?.textContent).toBe('mathshoes #1');
    fireEvent.click(screen.getByRole('button', { name: '換一批' }));
    expect(document.querySelector('.ss-seed')?.textContent).toBe('mathshoes #2');
    expect(JSON.parse(localStorage.getItem(KEY)!).seed).toBe(2);
  });

  it('6 題 prints on two pages of three; 印出長條圖 writes the known numbers and one ?; the answers page can go', () => {
    renderSheet({ level: 2, count: 6, bars: 'filled', answers: false, seed: 4 });
    const pages = document.querySelectorAll('section.ss');
    expect(pages).toHaveLength(2);
    expect([...pages].map((p) => p.querySelectorAll('.ss-item').length)).toEqual([3, 3]);
    for (const bars of document.querySelectorAll('.ss-bars--filled')) {
      const nums = [...bars.querySelectorAll('.ss-seg__num')].map((n) => n.textContent);
      expect(nums.filter((n) => n === '?')).toHaveLength(1);
    }
    expect(document.querySelector('section.ss-key')).toBeNull();
  });
});
