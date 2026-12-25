import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { STORY_PIECE, equationText, inverseText, shownNumbers, solvedText, storyLines, storyQuestion, storySkills } from '../../../engine/math/storyProblems';
import type { GameApi } from '../types';
import { game, newStoryPiece, readStoryState, type StoryState } from './StoryProblems.game';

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
const st = (box: { state: State }) => box.state as StoryState;
const pick = (v: number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newStoryPiece(level, seed) as unknown as State;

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

describe('小鎮故事題 (story-problems)', () => {
  it('registers with four rungs and picks the rung from skill records', () => {
    expect(game.id).toBe('story-problems');
    expect(game.levels).toHaveLength(4);
    expect(game.pickLevel?.(() => 'unexplored')).toBe(0);
    expect(game.pickLevel?.((id) => (id === 'D1' || id === 'D3' ? 'independent' : 'emerging'))).toBe(1);
    expect(game.pickLevel?.((id) => (id === 'D4' || id === 'D5' ? 'independent' : 'emerging'))).toBe(2);
    expect(game.pickLevel?.(() => 'independent')).toBe(3);
  });

  it('shows the story and the question, three numbers small → large, and no equation yet', () => {
    const { container } = mount({ state: at(0, 7) });
    const t = st({ state: at(0, 7) }).task;
    for (const line of storyLines(t)) expect(container.textContent).toContain(line);
    expect(container.querySelector('.stp__ask')?.textContent).toContain(storyQuestion(t));
    const values = (screen.getAllByRole('radio') as HTMLInputElement[]).map((r) => Number(r.value));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(values).toContain(t.answer);
    expect(container.querySelector('.equation')).toBeNull();
    // every story sentence can be heard on its own
    expect(container.querySelectorAll('.stp__line [data-speak]')).toHaveLength(storyLines(t).length);
  });

  it('does not expose the answer before it is found, even with hints 1–4 open', () => {
    let checked = 0;
    for (const level of [0, 1, 2, 3]) {
      for (let seed = 1; seed <= 8; seed++) {
        const { container, unmount, box } = mount({ state: at(level, seed), level });
        const t = st(box).task;
        // an answer the story already tells (5 and 5 make 10, how many more than 5?) cannot be hidden
        if (!shownNumbers(t).includes(t.answer)) {
          checked++;
          expect(names(exposed(container), t.answer), `${level}/${seed}`).toBe(false);
          for (let h = 1; h <= 4; h++) {
            fireEvent.click(btn('提示'));
            expect(names(exposed(container), t.answer), `${level}/${seed} hint ${h}`).toBe(false);
          }
        }
        unmount();
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('hint 3 draws the structure as bars with a ?; hint 4 writes the equation with a ?', () => {
    const { container } = mount({ state: { ...at(1, 4), hint: 2 } as State, level: 1 });
    const t = st({ state: at(1, 4) }).task;
    expect(container.querySelector('.stp-picture')).toBeNull();
    fireEvent.click(btn('提示'));
    const pic = container.querySelector('.stp-picture')!;
    expect(pic).not.toBeNull();
    expect(pic.querySelectorAll('.stp-bar')).toHaveLength(2);
    expect(pic.querySelectorAll('.stp-seg.is-unknown')).toHaveLength(1);
    expect(pic.querySelector('.stp-seg.is-unknown .stp-seg__num')?.textContent).toBe('?');
    expect(container.querySelector('.stp__model')).toBeNull();
    fireEvent.click(btn('提示'));
    expect(container.querySelector('.stp__model .equation')?.textContent).toBe(equationText(t));
  });

  it('a wrong confirm records once and keeps the problem; the right one is supported after that, then the equation is written out', () => {
    const { box, container } = mount({ state: at(2, 3), level: 2 });
    const t = st(box).task;
    const skills = storySkills(t.kind);
    const wrong = t.options.find((k) => k !== t.answer)!;
    pick(wrong);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith(expect.stringMatching(new RegExp(`^你選了 ${wrong}。`)), 'hint');
    fireEvent.click(btn('重新選'));
    pick(wrong);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledTimes(1);
    expect(box.record).toHaveBeenLastCalledWith(skills, 'incorrect');
    fireEvent.click(btn('重新選'));
    pick(t.answer);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(skills, 'supported');
    expect(container.querySelector('.stp__solved .equation')?.textContent).toBe(solvedText(t));
    const inv = inverseText(t);
    if (inv) expect(container.querySelector('.stp__inverse .equation')?.textContent).toBe(inv);
    expect(container.querySelector('.stp__found-line')?.textContent).toContain(String(t.answer));
  });

  it('a short piece is four problems, then the shell gets the finding (without repeating 剛剛你發現了)', () => {
    const { box } = mount({ state: at(3, 9), level: 3 });
    const seen = new Set<string>();
    for (let i = 0; i < STORY_PIECE; i++) {
      const t = st(box).task;
      seen.add(t.context);
      pick(t.answer);
      fireEvent.click(btn('確定'));
      expect(box.record).toHaveBeenLastCalledWith(storySkills(t.kind), 'independent');
      fireEvent.click(btn(i === STORY_PIECE - 1 ? '完成這一小段' : '下一個'));
    }
    expect(seen.size).toBeGreaterThan(1);
    expect(box.finishPiece).toHaveBeenCalledTimes(1);
    expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
    expect(box.finishPiece.mock.calls[0][0]).toMatch(/。$/);
    // the next piece is ready, and greets on its next mount
    expect(st(box).done).toBe(0);
    expect(st(box).greet).toBe(true);
  });

  it('a saved state of another shape starts over', () => {
    const good = newStoryPiece(2, 5) as unknown as Record<string, unknown>;
    const task = (good.task as Record<string, unknown>);
    expect(readStoryState(undefined)).toBeNull();
    expect(readStoryState({ v: 1, task: { kind: 'boom' } })).toBeNull();
    expect(readStoryState({ ...good, task: { ...task, options: [1, 2] } })).toBeNull();
    expect(readStoryState({ ...good, task: { ...task, context: 'moon' } })).toBeNull();
    expect(readStoryState({ ...good, task: { ...task, answer: (task.answer as number) + 1 } })).toBeNull();
    expect(readStoryState({ ...good, task: { ...task, big: 999 } })).toBeNull();
    expect(readStoryState({ ...good, hint: 9 })).toBeNull();
    expect(readStoryState(good)).not.toBeNull();
    mount({ state: { v: 1, task: { kind: 'join-result', p: 'x' } } });
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });
});
