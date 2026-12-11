import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { numberToChinese } from '../../../engine/math/numbers';
import { fireflyAnswer } from '../../../engine/math/fireflyGlance';
import type { GameApi } from '../types';
import { game, type FireflyState } from './FireflyGlance.game';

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
      level: opts.level ?? 1,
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
const st = (box: { state: State }) => box.state as FireflyState;
const pick = (v: string) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);

/** Everything a child could see, hear or a screen reader could read, outside the number buttons. */
function exposed(container: HTMLElement): string {
  const parts: string[] = [];
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices').forEach((e) => e.remove());
  parts.push(clone.textContent ?? '');
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts.join(' | ');
}
// 一 also lives in words such as 關燈想一想, so for 1 only the digit counts
const names = (text: string, k: number) =>
  new RegExp(`(?<!\\d)${k}(?!\\d)`).test(text) || (k !== 1 && text.includes(numberToChinese(k))) || (k === 2 && text.includes('兩'));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('一眼看 (firefly-glance)', () => {
  it('registers as a game with three rungs and picks the rung from skill records', () => {
    expect(game.id).toBe('firefly-glance');
    expect(game.levels).toHaveLength(3);
    expect(game.pickLevel?.(() => 'unexplored')).toBe(0);
    expect(game.pickLevel?.((id) => (id === 'A1' ? 'independent' : 'emerging'))).toBe(1);
    expect(game.pickLevel?.(() => 'independent')).toBe(2);
  });

  it('starts dark: one big 亮起來 button, no fireflies, no question yet', () => {
    const { container, box } = mount();
    expect(btn('亮起來')).toBeTruthy();
    expect(container.querySelectorAll('[data-firefly]')).toHaveLength(0);
    expect(screen.queryByRole('radio')).toBeNull();
    // the first task is saved at once, so a reload shows the same fireflies
    expect(st(box).phase).toBe('dark');
  });

  it('lights up on press, can turn off and on again — the child decides, nothing is timed', () => {
    const { container, box } = mount();
    fireEvent.click(btn('亮起來'));
    expect(st(box).phase).toBe('lit');
    expect(container.querySelectorAll('[data-firefly]').length).toBeGreaterThan(0);
    fireEvent.click(btn('關燈想一想'));
    expect(st(box).phase).toBe('off');
    expect(container.querySelectorAll('[data-firefly]')).toHaveLength(0);
    fireEvent.click(btn('再亮一次'));
    expect(st(box).phase).toBe('lit');
  });

  it('never names the total before a confirm (text, aria, data-speak, host line)', () => {
    for (let level = 0; level <= 2; level++)
      for (let k = 0; k < 6; k++) {
        const { container, box, unmount } = mount({ level });
        fireEvent.click(btn('亮起來'));
        const s = st(box);
        const answer = fireflyAnswer(s.task);
        const wrong = s.task.options.find((o) => o !== answer)!;
        pick(String(wrong));
        fireEvent.click(btn('確定'));
        const said = box.say.mock.calls.map((c) => c[0]).join(' | ');
        expect(names(exposed(container), answer), exposed(container)).toBe(false);
        expect(names(said, answer), said).toBe(false);
        // after the right answer it is said and shown
        pick(String(answer));
        fireEvent.click(btn('確定'));
        expect(names(exposed(container), answer)).toBe(true);
        unmount();
        localStorage.clear();
      }
  });

  it('a non-matching answer lights them again and outlines the five; recorded once', () => {
    const { container, box } = mount({ level: 1 });
    fireEvent.click(btn('亮起來'));
    fireEvent.click(btn('關燈想一想'));
    const s = st(box);
    const wrong = s.task.options.find((o) => o !== s.task.n)!;
    pick(String(wrong));
    fireEvent.click(btn('確定'));
    expect(st(box).phase).toBe('lit');
    const groups = container.querySelectorAll('[data-group="lit"]');
    expect(groups).toHaveLength(1);
    expect(groups[0].getAttribute('data-size')).toBe('5');
    expect(box.record).toHaveBeenCalledWith(['C3'], 'incorrect');
    // a second miss is not recorded again
    const other = s.task.options.find((o) => o !== s.task.n && o !== wrong)!;
    pick(String(other));
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledTimes(1);
    pick(String(s.task.n));
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['C3'], 'supported');
    expect(box.say).toHaveBeenLastCalledWith(expect.stringMatching(/^5 和 \d+，是 \d+！$/), 'happy');
  });

  it('a clean answer is independent; four tasks make a piece with a finding', () => {
    const { box } = mount({ level: 1 });
    for (let i = 0; i < 4; i++) {
      fireEvent.click(btn('亮起來'));
      pick(String(st(box).task.n));
      fireEvent.click(btn('確定'));
      expect(box.record).toHaveBeenLastCalledWith(['C3'], 'independent');
      fireEvent.click(btn(i < 3 ? '再一群' : '完成這一小段'));
    }
    expect(box.finishPiece).toHaveBeenCalledTimes(1);
    expect(box.finishPiece.mock.calls[0][0]).toMatch(/^上面一排是 5/);
    // the next piece is ready in state, waiting to greet
    expect(st(box).done).toBe(0);
    expect(st(box).greet).toBe(true);
  });

  it('restores the same screen after a remount (pause / reload)', () => {
    const first = mount({ level: 1 });
    fireEvent.click(btn('亮起來'));
    const s = st(first.box);
    pick(String(s.task.options[0]));
    const saved = first.box.state;
    first.unmount();
    const { container, box } = mount({ level: 0, state: saved });
    // the saved rung wins over the shell's rung once the piece has started
    expect(st(box).task).toEqual(s.task);
    expect(container.querySelectorAll('[data-firefly][data-lit="on"]')).toHaveLength(s.task.n);
    expect(document.querySelector<HTMLInputElement>(`input[value="${s.task.options[0]}"]`)!.checked).toBe(true);
    expect(box.say).not.toHaveBeenCalled();
  });

  it('a piece that has not started follows the shell’s rung, and greets after 再一小段', () => {
    const saved = { ...mount({ level: 0 }).box.state, greet: true } as State;
    cleanup();
    const { box } = mount({ level: 2, state: saved });
    expect(st(box).level).toBe(2);
    expect(st(box).task.ask).toBe('toTen');
    expect(box.say).toHaveBeenCalledWith('準備好了，就按亮起來。');
    expect(st(box).greet).toBe(false);
  });

  it('every control is a native button or radio (keyboard reachable), none taken out of the tab order', () => {
    const { container } = mount();
    fireEvent.click(btn('亮起來'));
    const controls = container.querySelectorAll('button, input');
    expect(controls.length).toBeGreaterThan(5);
    controls.forEach((el) => expect(el.getAttribute('tabindex')).not.toBe('-1'));
    expect(container.querySelectorAll('[onclick], div[role="button"]')).toHaveLength(0);
  });
});
