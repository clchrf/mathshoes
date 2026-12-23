import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { FACT_FRIENDS_PIECE } from '../../../engine/math/factFriends';
import type { GameApi } from '../types';
import { game, newFriendPiece, readFriendState, type FriendState } from './FactFriends.game';

type State = Record<string, unknown> | undefined;

function mount(opts: { state?: State; level?: number } = {}) {
  const box = { state: opts.state, record: vi.fn(), say: vi.fn(), finishPiece: vi.fn() };
  function Harness() {
    const [state, setState] = useState<State>(opts.state);
    const api: GameApi = {
      state,
      setState: (next) => {
        box.state = next;
        setState(next);
      },
      level: opts.level ?? 0,
      record: box.record,
      say: box.say,
      finishPiece: box.finishPiece,
    };
    return <game.Component {...api} />;
  }
  const utils = render(
    <SettingsProvider>
      <SpeechProvider>
        <main>
          <Harness />
        </main>
      </SpeechProvider>
    </SettingsProvider>,
  );
  return { ...utils, box };
}

const btn = (speak: string) => document.querySelector<HTMLButtonElement>(`button[data-speak="${speak}"]`)!;
const st = (box: { state: State }) => box.state as FriendState;
const pick = (v: number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newFriendPiece(level, seed) as unknown as State;

/** What a screen reader or 點擊朗讀 could give, outside the number options. */
function exposed(container: HTMLElement): string {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices').forEach((e) => e.remove());
  const parts = [clone.textContent ?? ''];
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts.join(' | ');
}
const names = (text: string, k: number) => new RegExp(`(?<!\\d)${k}(?!\\d)`).test(text);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('算式好朋友 (fact-friends)', () => {
  it('registers with four rungs and picks the rung from skill records', () => {
    expect(game.id).toBe('fact-friends');
    expect(game.levels).toHaveLength(4);
    expect(game.pickLevel?.(() => 'unexplored')).toBe(0);
    expect(game.pickLevel?.((id) => (id === 'D2' ? 'independent' : 'emerging'))).toBe(2);
    expect(game.pickLevel?.(() => 'independent')).toBe(3);
  });

  it('shows the known fact and the new fact, and three numbers small → large', () => {
    const { container } = mount({ state: at(0, 7) });
    const t = st({ state: at(0, 7) }).task;
    expect(container.textContent).toContain(`${t.known.a}＋${t.known.b}＝${t.known.sum}`);
    expect(container.textContent).toContain(`${t.a}＋${t.b}＝?`);
    const values = (screen.getAllByRole('radio') as HTMLInputElement[]).map((r) => Number(r.value));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(values).toContain(t.answer);
  });

  it('does not expose the answer before it is found, even with hints 1–4 open', () => {
    for (const level of [0, 1, 2]) {
      for (let seed = 1; seed <= 6; seed++) {
        const { container, unmount, box } = mount({ state: at(level, seed), level });
        const t = st(box).task;
        expect(names(exposed(container), t.answer), `${level}/${seed}`).toBe(false);
        for (let h = 1; h <= 4; h++) {
          fireEvent.click(btn('提示'));
          expect(names(exposed(container), t.answer), `${level}/${seed} hint ${h}`).toBe(false);
        }
        unmount();
      }
    }
  });

  it('hint 3 draws the groups as ten-frames', () => {
    const { container } = mount({ state: { ...at(2, 4), hint: 2 } as State, level: 2 });
    expect(container.querySelector('.ff__picture')).toBeNull();
    fireEvent.click(btn('提示'));
    expect(container.querySelector('.ff__picture')).not.toBeNull();
  });

  it('a wrong confirm records once and keeps the task; the right one is supported after that', () => {
    const { box } = mount({ state: at(1, 3), level: 1 });
    const t = st(box).task;
    const wrong = t.options.find((k) => k !== t.answer)!;
    pick(wrong);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(wrong);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledTimes(1);
    expect(box.record).toHaveBeenLastCalledWith(['D2'], 'incorrect');
    fireEvent.click(btn('重新選'));
    pick(t.answer);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(['D2'], 'supported');
  });

  it('a short piece is four tasks, then the shell gets the finding', () => {
    const { box } = mount({ state: at(3, 9), level: 3 });
    for (let i = 0; i < FACT_FRIENDS_PIECE; i++) {
      const t = st(box).task;
      pick(t.answer);
      fireEvent.click(btn('確定'));
      expect(box.record).toHaveBeenLastCalledWith(['D6'], 'independent');
      fireEvent.click(btn(i === FACT_FRIENDS_PIECE - 1 ? '完成這一小段' : '下一個'));
    }
    expect(box.finishPiece).toHaveBeenCalledTimes(1);
    expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
  });

  it('a saved state of another shape starts over', () => {
    expect(readFriendState(undefined)).toBeNull();
    expect(readFriendState({ v: 1, task: { kind: 'boom' } })).toBeNull();
    expect(readFriendState({ v: 1, task: { ...newFriendPiece(0, 1).task, options: [1, 2] } })).toBeNull();
    expect(readFriendState(newFriendPiece(2, 5) as unknown as Record<string, unknown>)).not.toBeNull();
    mount({ state: { v: 1, task: { kind: 'double-up', a: 'x' } } });
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });
});
