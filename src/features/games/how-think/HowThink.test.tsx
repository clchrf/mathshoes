import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import type { GameApi } from '../types';
import { loadGame } from '../registry';
import { answerOf, ideaSteps, problemAt, strategiesFor, TASKS_PER_PIECE } from '../../../engine/math/howThink';
import { game, readState } from './HowThink.game';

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
  const r = render(
    <SettingsProvider>
      <SpeechProvider>
        <Harness />
      </SpeechProvider>
    </SettingsProvider>,
  );
  return { store, record, say, finishPiece, unmount: r.unmount };
}

const button = (name: string) => screen.getAllByRole('button', { name })[0];
const phase = () => document.querySelector('.ht')?.getAttribute('data-phase');
const pick = (n: number) => fireEvent.click(screen.getByRole('radio', { name: String(n) }));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('how-think registration', () => {
  it('is registered with three levels', async () => {
    const g = (await loadGame('how-think'))!;
    expect(g).toBe(game);
    expect(g.levels).toHaveLength(3);
    expect(g.pickLevel!(() => 'unexplored')).toBe(0);
  });
});

describe('how-think flow', () => {
  it('shows each friend idea without stating the answer, then solves with that idea', () => {
    const { store, record } = mount(0);
    const p = problemAt(0, 0);
    const ans = answerOf(p);
    expect(phase()).toBe('look');
    const ideas = strategiesFor(p);
    expect(ideas.length).toBeGreaterThanOrEqual(2);

    const first = document.querySelector<HTMLButtonElement>(`[data-idea="${ideas[0]}"]`)!;
    fireEvent.click(first);
    expect(phase()).toBe('idea');
    const steps = ideaSteps(ideas[0], p);
    for (let k = 0; k < steps.length; k++) {
      // the friend's words show the way, never the result: no answer number in the bubble or the spoken step
      const bubble = (document.querySelector('.ht-say__bubble')?.getAttribute('data-speak') ?? '') + steps[k].text;
      expect(bubble).not.toMatch(new RegExp(`(^|[^0-9])${ans}([^0-9]|$)`));
      expect(document.querySelector('.ht-say__bubble')).not.toBeNull();
      if (k < steps.length - 1) fireEvent.click(button('下一步'));
    }
    fireEvent.click(button('用這個想法'));
    expect(phase()).toBe('answer');

    pick(ans);
    fireEvent.click(button('確定'));
    expect(phase()).toBe('solved');
    expect(record).toHaveBeenCalledWith(['C6'], 'independent');
    expect((store.state as { ways: string[] }).ways).toEqual([ideas[0]]);
  });

  it('a wrong pick shows the check picture, records once, and a later right pick is supported', () => {
    const { record } = mount(0);
    const p = problemAt(0, 0);
    const ans = answerOf(p);
    fireEvent.click(document.querySelector<HTMLButtonElement>('[data-idea="own"]')!);
    expect(phase()).toBe('answer');
    const radios = screen.getAllByRole('radio').map((r) => Number((r as HTMLInputElement).value));
    // options run small → large
    expect([...radios].sort((a, b) => a - b)).toEqual(radios);
    const wrong = radios.find((v) => v !== ans)!;
    pick(wrong);
    fireEvent.click(button('確定'));
    expect(record).toHaveBeenCalledWith(['C6'], 'incorrect');
    fireEvent.click(button('重新選'));
    pick(ans);
    fireEvent.click(button('確定'));
    expect(record).toHaveBeenCalledTimes(2);
    expect(record).toHaveBeenLastCalledWith(['C6'], 'supported');
  });

  it('resumes from saved state (same problem, same phase)', () => {
    const first = mount(1);
    fireEvent.click(document.querySelector<HTMLButtonElement>('[data-idea="own"]')!);
    const saved = first.store.state;
    first.unmount();
    mount(1, saved);
    expect(phase()).toBe('answer');
    expect(readState(saved, 1).chosen).toBe('own');
  });

  it('finishes a piece after three tasks', () => {
    const { finishPiece } = mount(0);
    for (let t = 0; t < TASKS_PER_PIECE; t++) {
      const p = problemAt(0, t);
      fireEvent.click(document.querySelector<HTMLButtonElement>('[data-idea="own"]')!);
      pick(answerOf(p));
      fireEvent.click(button('確定'));
      fireEvent.click(button('下一題'));
    }
    expect(finishPiece).toHaveBeenCalledTimes(1);
  });

  it('subtraction (level 2) records D6', () => {
    const { record } = mount(2);
    const p = problemAt(2, 0);
    expect(p.op).toBe('-');
    fireEvent.click(document.querySelector<HTMLButtonElement>('[data-idea="own"]')!);
    pick(answerOf(p));
    fireEvent.click(button('確定'));
    expect(record).toHaveBeenCalledWith(['D6'], 'independent');
  });
});
