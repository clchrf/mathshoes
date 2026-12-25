import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { NUMBER_MATCH_PIECE, matchTask } from '../../../engine/math/numberMatch';
import type { GameApi } from '../types';
import { game, newMatchPiece, readMatchState, type MatchState } from './NumberMatch.game';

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
const st = (box: { state: State }) => box.state as MatchState;
const pick = (v: string) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newMatchPiece(level, seed) as unknown as State;

/** What a screen reader or 點擊朗讀 could give, outside the option cards. */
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

describe('同一個數 (number-match)', () => {
  it('registers with three rungs and picks the rung from skill records', () => {
    expect(game.id).toBe('number-match');
    expect(game.levels).toHaveLength(3);
    expect(game.pickLevel?.(() => 'unexplored')).toBe(0);
    expect(game.pickLevel?.((id) => (id === 'A6' ? 'independent' : 'emerging'))).toBe(1);
    expect(game.pickLevel?.(() => 'independent')).toBe(2);
  });

  it('numeral → ten-frame: picture cards in small → large order, each named by how it looks, not by its total', () => {
    mount({ state: at(0, 11) });
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    const values = radios.map((r) => Number(r.value));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    for (const r of radios) {
      const name = r.closest('label')!.textContent ?? '';
      expect(name).toMatch(/^上面一排/);
    }
  });

  it('tapping a picture card before 確定 says only which card it is, never how many (no answer by ear)', () => {
    const { box } = mount({ state: at(0, 11) });
    const t = st(box).task;
    const spoken = [...document.querySelectorAll('label.choice')].map((l) => l.getAttribute('data-speak') ?? '');
    expect(spoken).toEqual(t.options.map((_, i) => `第 ${i + 1} 個十格板`));
    for (const k of t.options) for (const said of spoken) expect(names(said, k) && said.includes(`${k} 個`)).toBe(false);
    // once found, each card says how it looks
    pick(String(t.n));
    fireEvent.click(btn('確定'));
    const after = [...document.querySelectorAll('label.choice')].map((l) => l.getAttribute('data-speak') ?? '');
    expect(after.every((w) => w.startsWith('上面一排'))).toBe(true);
  });

  it('select → 確定: a match is recorded as independent and shows all three looks', () => {
    const { box, container } = mount({ state: at(0, 5) });
    const n = st(box).task.n;
    expect(btn('確定').disabled).toBe(true);
    pick(String(n));
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledWith(['A6'], 'independent');
    expect(st(box).correct).toBe(true);
    expect(container.querySelectorAll('.nm__three-item')).toHaveLength(3);
    expect(box.say.mock.calls.at(-1)?.[0]).toContain('都是同一個數');
  });

  it('a card that does not match is described, recorded once, and the child tries again', () => {
    const { box } = mount({ state: at(1, 8), level: 1 });
    const t = st(box).task;
    const wrong = t.options.find((k) => k !== t.n)!;
    pick(String(wrong));
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledWith(['A6', 'B5'], 'incorrect');
    pick(String(t.options.find((k) => k !== t.n && k !== wrong) ?? wrong));
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledTimes(1);
    pick(String(t.n));
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['A6', 'B5'], 'supported');
  });

  it('number line → numeral: nothing outside the number buttons names the number before 確定', () => {
    for (let seed = 1; seed < 40; seed++) {
      const t = matchTask(2, seed);
      if ([1, 2, 5, 10].includes(t.n)) continue; // on a mark or next to 0, the words are the picture
      const { container, box, unmount } = mount({ state: at(2, seed), level: 2 });
      const wrong = t.options.find((k) => k !== t.n)!;
      pick(String(wrong));
      fireEvent.click(btn('確定'));
      for (let i = 0; i < 4; i++) fireEvent.click(btn('提示'));
      const said = box.say.mock.calls.map((c) => c[0]).join(' | ');
      expect(names(exposed(container), t.n), exposed(container)).toBe(false);
      expect(names(said, t.n), said).toBe(false);
      unmount();
    }
  });

  it('a short piece ends after a few tasks with what the child found', () => {
    const { box } = mount({ state: at(0, 3) });
    for (let i = 0; i < NUMBER_MATCH_PIECE; i++) {
      pick(String(st(box).task.n));
      fireEvent.click(btn('確定'));
      fireEvent.click(screen.getByRole('button', { name: i === NUMBER_MATCH_PIECE - 1 ? '完成這一小段' : '下一個' }));
    }
    expect(box.finishPiece).toHaveBeenCalledTimes(1);
    expect(st(box).done).toBe(0);
  });

  it('only resumes a saved state it understands', () => {
    expect(readMatchState(undefined)).toBeNull();
    expect(readMatchState({ v: 1, task: { n: 99, from: 'frame', to: 'line', options: [] } })).toBeNull();
    expect(readMatchState({ v: 1, task: { n: 3, from: 'x', to: 'line', options: [2, 3, 4] } })).toBeNull();
    expect(readMatchState(at(1, 4))).not.toBeNull();
  });
});
