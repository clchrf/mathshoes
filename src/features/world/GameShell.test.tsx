// The shell around every v2 game keeps the screen steady: one host for the
// whole visit (only the words change), and a new task takes focus to its
// question when the button that had focus is gone.
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { Button } from '../../components/accessibility/Button';
import { ACTIVITY_BY_ID } from '../../world/activities';
import type { GameApi, GameDef } from '../games/types';
import { GameShell } from './GameShell';
import { taskKeyOf } from './taskKey';

/** A tiny game: a question, and 下一個 that goes on to the next task (and then disappears for a moment). */
function Tiny({ state, setState, say, finishPiece }: GameApi) {
  const done = typeof state?.done === 'number' ? state.done : 0;
  const solved = state?.solved === true;
  return (
    <div className="tiny">
      <h2>{`第 ${done + 1} 題`}</h2>
      {!solved ? (
        <Button key="ok" label="答對了" onClick={() => (setState({ done, solved: true }), say('對！', 'happy'))} />
      ) : (
        <Button key="next" label="下一個" variant="primary" onClick={() => (setState({ done: done + 1, solved: false }), say('再一題。'))} />
      )}
      <Button label="提示" onClick={() => say('先看上面那一排。', 'hint')} />
      <Button label="做完" onClick={() => finishPiece('一樣多就是一樣多。')} />
    </div>
  );
}
const TINY: GameDef = { id: 'number-match', Component: Tiny, levels: ['1'] };

function mount() {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter>
            <GameShell activity={ACTIVITY_BY_ID['number-match']} game={TINY} />
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>,
  );
}
const byLabel = (l: string) => document.querySelector<HTMLButtonElement>(`button[data-speak="${l}"]`)!;

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

describe('GameShell', () => {
  it('keeps one host for the whole visit: a new line changes only the words', () => {
    mount();
    const figure = document.querySelector('.game-shell__host .host-line__figure');
    const live = document.querySelector('.game-shell__host .host-line__text');
    act(() => byLabel('答對了').click());
    expect(document.querySelector('.game-shell__host .host-line__figure')).toBe(figure);
    expect(document.querySelector('.game-shell__host .host-line__text')).toBe(live);
    expect(live?.textContent).toContain('對！');
  });

  it('a new task (下一個) takes focus to the new question, never to the page', () => {
    mount();
    act(() => byLabel('答對了').click());
    byLabel('下一個').focus();
    fireEvent.click(byLabel('下一個'), { detail: 0 });
    const active = document.activeElement as HTMLElement;
    expect(active.tagName).toBe('H2');
    expect(active.textContent).toBe('第 2 題');
    expect(active.getAttribute('tabindex')).toBe('-1');
  });
});

describe('GameShell after a reload', () => {
  // A reload: the page is built again while the old one is gone without
  // unmounting (nothing it did on leaving runs), so the second mount stands for it.
  it('the end of a piece is still showing, with its finding', () => {
    mount();
    act(() => byLabel('做完').click());
    expect(document.querySelector('#game-end-title')?.textContent).toContain('一樣多就是一樣多');
    mount();
    const ends = document.querySelectorAll('#game-end-title');
    expect(ends).toHaveLength(2);
    expect(ends[1].textContent).toContain('剛剛你發現了：一樣多就是一樣多');
  });

  it('the host says the line it was on (a hint), not its invitation again', () => {
    mount();
    act(() => byLabel('提示').click());
    mount();
    const lines = [...document.querySelectorAll('.game-shell__host .host-line__text')].map((e) => e.textContent);
    expect(lines[1]).toContain('先看上面那一排');
    expect(lines[1]).not.toContain(ACTIVITY_BY_ID['number-match'].invite);
  });

  it('再一小段 ends the end card for good; leaving the game forgets the screen', () => {
    const first = mount();
    act(() => byLabel('做完').click());
    act(() => byLabel('再一小段').click());
    expect(document.querySelector('#game-end-title')).toBeNull();
    first.unmount();
    expect(sessionStorage.getItem('mathshoes:v1:shell:number-match')).toBeNull();
    mount();
    expect(document.querySelector('#game-end-title')).toBeNull();
    expect(document.querySelector('.game-shell__host .host-line__text')?.textContent).toContain(ACTIVITY_BY_ID['number-match'].invite);
  });
});

describe('taskKeyOf', () => {
  it('changes only when the game shows another task', () => {
    const a = taskKeyOf({ level: 0, done: 1, task: { n: 3 }, selected: null });
    expect(taskKeyOf({ level: 0, done: 1, task: { n: 3 }, selected: '4', confirmed: '4' })).toBe(a);
    expect(taskKeyOf({ level: 0, done: 2, task: { n: 5 } })).not.toBe(a);
    expect(taskKeyOf({ level: 0, index: 1 })).not.toBe(taskKeyOf({ level: 0, index: 2 }));
    expect(taskKeyOf(undefined)).toBe('');
  });
});

/** A game that records answers: 錯 (a wrong 確定), 對 (right), 下一個 (a new task). */
function Recorder({ state, setState, record }: GameApi) {
  const done = typeof state?.done === 'number' ? state.done : 0;
  return (
    <div className="tiny">
      <h2>{`第 ${done + 1} 題`}</h2>
      <Button label="錯" onClick={() => record(['B7'], 'incorrect')} />
      <Button label="對" onClick={() => record(['B7'], 'supported')} />
      <Button label="下一個" variant="primary" onClick={() => setState({ done: done + 1 })} />
    </div>
  );
}

describe('GameShell records (owner decision 2026-12-25)', () => {
  const firstTry = () => JSON.parse(localStorage.getItem('mathshoes:v1:progress')!).skills.B7.firstTry ?? 0;
  it('a right answer after a wrong 確定 on the same task does not count toward the next rung; on a new task it does', () => {
    render(
      <SettingsProvider>
        <SpeechProvider>
          <ProgressProvider>
            <MemoryRouter>
              <GameShell activity={ACTIVITY_BY_ID['number-match']} game={{ id: 'number-match', Component: Recorder, levels: ['1'] }} />
            </MemoryRouter>
          </ProgressProvider>
        </SpeechProvider>
      </SettingsProvider>,
    );
    act(() => byLabel('錯').click());
    act(() => byLabel('對').click());
    expect(firstTry()).toBe(0);
    act(() => byLabel('下一個').click());
    act(() => byLabel('對').click());
    expect(firstTry()).toBe(1);
  });
});
