import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import type { GameApi } from '../types';
import { loadGame } from '../registry';
import { game } from './LilyPad.game';
import { taskState } from './lilyPadState';
import { lilySkills, type LilyTask } from '../../../engine/math/lilyPad';

type State = Record<string, unknown> | undefined;

function mount(level = 0, initial: State = undefined) {
  const store: { state: State } = { state: initial };
  const record = vi.fn();
  const say = vi.fn();
  const finishPiece = vi.fn();
  const Game = game.Component;
  function Harness() {
    const [state, set] = useState<State>(store.state);
    const api: GameApi = {
      state,
      setState: (next) => {
        store.state = next;
        set(next);
      },
      level,
      record,
      say,
      finishPiece,
    };
    return <Game {...api} />;
  }
  const tree = () => (
    <SettingsProvider>
      <SpeechProvider>
        <Harness />
      </SpeechProvider>
    </SettingsProvider>
  );
  const r = render(tree());
  return { store, record, say, finishPiece, remount: () => (r.unmount(), render(tree())) };
}

const root = () => document.querySelector<HTMLElement>('.lp')!;
const press = (name: string) => fireEvent.click(screen.getAllByRole('button', { name })[0]);
const labels = () => [...document.querySelectorAll('.lp-label')].map((el) => el.textContent);
const pointerAt = () => document.querySelector<HTMLElement>('.lp-pointer')?.style.left;

const L0: LilyTask[] = [
  { kind: 'place', n: 7, start: 2 },
  { kind: 'place', n: 3, start: 8 },
  { kind: 'place', n: 9, start: 1 },
  { kind: 'place', n: 4, start: 9 },
  { kind: 'place', n: 6, start: 1 },
];
const L1: LilyTask[] = [
  { kind: 'place', n: 13, start: 4 },
  { kind: 'place', n: 6, start: 16 },
  { kind: 'read', n: 12, options: [4, 12, 18] },
  { kind: 'place', n: 2, start: 14 },
  { kind: 'read', n: 17, options: [3, 10, 17] },
];
const at = (level: number, tasks: LilyTask[], index = 0) => taskState({ v: 1, level: level as 0 | 1 | 2, tasks, index, last: null }) as unknown as State;

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

describe('registration', () => {
  it('is registered with three rungs', async () => {
    const g = (await loadGame('lily-pad'))!;
    expect(g).toBe(game);
    expect(g.levels).toHaveLength(3);
    const pick = g.pickLevel!;
    expect(pick(() => 'unexplored')).toBe(0);
    expect(pick((id) => (id === 'B5' ? 'independent' : 'emerging'))).toBe(1);
  });

  it('a fresh piece is saved at once and the target is said once', () => {
    vi.useFakeTimers();
    const { store, say } = mount();
    expect(store.state).toBeDefined();
    act(() => void vi.runAllTimers());
    expect(say).toHaveBeenCalledTimes(1);
    expect(say.mock.calls[0][0]).toMatch(/^荷葉在 \d+。青蛙要跳到哪裡？$/);
  });
});

describe('placing (L0, 0–10)', () => {
  it('the line shows only its ends before 確定; the marker number is never labelled', () => {
    mount(0, at(0, L0));
    expect(labels()).toEqual(['0', '10']);
    expect(root().dataset.target).toBeUndefined();
    press('往右 1 步');
    expect(pointerAt()).toBe('30%');
    expect(labels()).toEqual(['0', '10']);
    expect(document.body.textContent).not.toMatch(/差/);
  });

  it('a spot on the pad is independent; the gap is information after 確定', () => {
    const { record, say } = mount(0, at(0, L0));
    for (let i = 0; i < 5; i++) press('往右 1 步');
    press('確定');
    expect(record).toHaveBeenCalledWith(lilySkills('place', 0), 'independent');
    expect(root().dataset.phase).toBe('placed');
    expect(say.mock.calls.at(-1)?.[0]).toMatch(/^剛剛好在荷葉上！/);
    expect(document.activeElement?.textContent).toMatch(/下/);
  });

  it('far away: incorrect once, 再試一次 is practice and not recorded again', () => {
    const { record } = mount(0, at(0, L0));
    press('確定'); // frog still on 2, pad on 7
    expect(record).toHaveBeenCalledWith(lilySkills('place', 0), 'incorrect');
    expect(document.body.textContent).toMatch(/差 5 步/);
    press('再試一次');
    expect(root().dataset.phase).toBe('place');
    for (let i = 0; i < 5; i++) press('往右 1 步');
    press('確定');
    expect(record).toHaveBeenCalledTimes(1);
  });

  it('resumes where the frog stood after a remount', () => {
    const m = mount(0, at(0, L0));
    press('往右 1 步');
    press('往右 1 步');
    m.remount();
    expect(root().dataset.phase).toBe('place');
    expect(pointerAt()).toBe('40%');
  });

  it('decrease is left of increase, and every control is a button', () => {
    mount(0, at(0, L0));
    const moves = [...document.querySelectorAll('.lp__moves button')].map((b) => b.textContent);
    expect(moves).toHaveLength(2);
    expect(
      screen.getAllByRole('button', { name: '往左 1 步' })[0].compareDocumentPosition(screen.getAllByRole('button', { name: '往右 1 步' })[0]) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    for (const b of document.querySelectorAll<HTMLButtonElement>('.lp button')) expect(b.tabIndex).toBe(0);
  });
});

describe('reading (L1, 0–20)', () => {
  it('「這是幾？」 never names the number before 確定', () => {
    const { say } = mount(1, at(1, L1, 2));
    expect(root().dataset.kind).toBe('read');
    expect(root().dataset.target).toBeUndefined();
    expect(labels()).toEqual(['0', '20']);
    expect(say).not.toHaveBeenCalled();
    // only the option itself may say 12 (the pad, line and banner do not)
    const speakers = [...document.querySelectorAll('[data-speak*="12"]')].filter((el) => !el.closest('.pick-confirm'));
    expect(speakers).toEqual([]);
  });

  it('a wrong pick is incorrect and shows where it is; the right one after is supported', () => {
    vi.useFakeTimers();
    const { record, say } = mount(1, at(1, L1, 2));
    fireEvent.click(screen.getByRole('radio', { name: '18' }));
    press('確定');
    expect(record).toHaveBeenLastCalledWith(lilySkills('read', 1), 'incorrect');
    act(() => void vi.runAllTimers());
    expect(say).toHaveBeenLastCalledWith('18 在這裡，和荷葉差 6 步。再看看！', 'thinking');
    fireEvent.click(screen.getByRole('radio', { name: '12' }));
    press('確定');
    expect(record).toHaveBeenLastCalledWith(lilySkills('read', 1), 'supported');
    expect(root().dataset.phase).toBe('read-done');
  });

  it('the last task ends the piece with a finding about where the number sits', () => {
    const { finishPiece } = mount(1, at(1, L1, 4));
    fireEvent.click(screen.getByRole('radio', { name: '17' }));
    press('確定');
    press('下一步');
    expect(finishPiece).toHaveBeenCalledWith(expect.stringMatching(/^17 在 /));
  });
});
