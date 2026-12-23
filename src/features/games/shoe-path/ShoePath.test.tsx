import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import type { GameApi } from '../types';
import { loadGame } from '../registry';
import { game } from './ShoePath.game';
import { boardGeometry } from './boardGeometry';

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
  return { store, record, say, finishPiece, unmount: r.unmount, remount: () => (r.unmount(), render(tree())) };
}

const root = () => document.querySelector<HTMLElement>('.sp')!;
const phase = () => root().dataset.phase;
const pos = () => Number(root().dataset.pos);
const press = (name: string) => fireEvent.click(screen.getAllByRole('button', { name })[0]);

/** L0, frog on 4, die shows 3, asked 「會走到幾？」 with 6 / 7 / 8 */
const PREDICT = {
  v: 1,
  level: 0,
  pos: 4,
  pieceStart: 0,
  turns: 1,
  played: 1,
  phase: 'predict',
  roll: 3,
  rolls: 2,
  from: 4,
  options: [6, 7, 8],
  selected: null,
  guess: null,
  hint: 0,
};

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

describe('registration', () => {
  it('is registered with three rungs and climbs with B4 / B5', async () => {
    const g = (await loadGame('shoe-path'))!;
    expect(g).toBe(game);
    expect(g.levels).toHaveLength(3);
    const pick = g.pickLevel!;
    expect(pick(() => 'unexplored')).toBe(0);
    expect(pick((id) => (id === 'B5' ? 'independent' : 'emerging'))).toBe(1);
    expect(pick(() => 'independent')).toBe(2);
  });
});

describe('first turn (L0)', () => {
  it('rolls and walks one stone per press, with no question on the first turn', () => {
    const { record } = mount();
    expect(phase()).toBe('roll');
    expect(pos()).toBe(0);
    press('擲骰子');
    expect(phase()).toBe('walk');
    const roll = Number(root().dataset.roll);
    expect(roll).toBeGreaterThanOrEqual(1);
    press('走一步');
    expect(pos()).toBe(1);
    for (let i = 1; i < roll; i++) press('走一步');
    expect(pos()).toBe(roll);
    expect(phase()).toBe('roll');
    // 走一步 is never recorded
    expect(record).not.toHaveBeenCalled();
  });
});

describe('prediction', () => {
  it('does not show or say where the frog lands before 確定', () => {
    const { say } = mount(0, PREDICT);
    expect(phase()).toBe('predict');
    // the track names the start and the number of steps, never the landing
    expect(document.querySelector('.sp-track')?.getAttribute('data-speak')).toBe('從 4 開始，走 3 步');
    expect(document.querySelectorAll('.sp-track__dot[data-done]')).toHaveLength(0);
    expect(document.body.textContent).not.toMatch(/走到 7/);
    expect(say).not.toHaveBeenCalledWith(expect.stringContaining('7'), expect.anything());
  });

  it('records B5 + B4 once on 確定, then the walk is the feedback', () => {
    vi.useFakeTimers();
    const { record, say } = mount(0, PREDICT);
    fireEvent.click(screen.getByRole('radio', { name: '7' }));
    press('確定');
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith(['B5', 'B4'], 'independent');
    act(() => void vi.runAllTimers());
    expect(say).toHaveBeenLastCalledWith('從 4 開始，往上數！');
    expect(phase()).toBe('walk');
    // focus moves to the one next button, so the keyboard can keep going
    expect(document.activeElement?.textContent).toMatch(/走/);
    press('走一步');
    press('走一步');
    press('走一步');
    expect(pos()).toBe(7);
    expect(say).toHaveBeenLastCalledWith('7！你從 4 往上數，剛剛好！', 'happy');
    expect(record).toHaveBeenCalledTimes(1);
  });

  it('a different guess is recorded as incorrect, without a buzzer line', () => {
    const { record, say } = mount(0, PREDICT);
    fireEvent.click(screen.getByRole('radio', { name: '8' }));
    press('確定');
    expect(record).toHaveBeenCalledWith(['B5', 'B4'], 'incorrect');
    press('走一步');
    press('走一步');
    press('走一步');
    expect(say).toHaveBeenLastCalledWith('7！從 4 走 3 步，走到 7。', 'default');
  });

  it('after a hint the same answer is supported', () => {
    const { record } = mount(0, PREDICT);
    press('提示');
    fireEvent.click(screen.getByRole('radio', { name: '7' }));
    press('確定');
    expect(record).toHaveBeenCalledWith(['B5', 'B4'], 'supported');
  });
});

describe('saved state', () => {
  it('resumes mid-walk after a remount (pause / reload)', () => {
    const m = mount(0, PREDICT);
    fireEvent.click(screen.getByRole('radio', { name: '7' }));
    press('確定');
    press('走一步');
    expect(pos()).toBe(5);
    m.remount();
    expect(phase()).toBe('walk');
    expect(pos()).toBe(5);
    expect(document.querySelectorAll('.sp-track__dot[data-done]')).toHaveLength(1);
    press('走一步');
    expect(pos()).toBe(6);
  });

  it('every control is a real button or radio (keyboard reachable)', () => {
    mount(0, PREDICT);
    const controls = [...document.querySelectorAll<HTMLElement>('.sp button, .sp input')];
    expect(controls.length).toBeGreaterThan(3);
    for (const c of controls) expect(c.tabIndex).toBeGreaterThanOrEqual(c.matches('input[type=radio]') ? -1 : 0);
  });
});

describe('end of a piece', () => {
  it('arriving at the end stone ends the piece with a finding', () => {
    const { finishPiece } = mount(0, { ...PREDICT, pos: 9, from: 9, roll: 4, options: null, phase: 'walk', guess: null });
    press('走一步');
    expect(pos()).toBe(10);
    expect(phase()).toBe('arrived');
    press('下一步');
    expect(finishPiece).toHaveBeenCalledWith('從 1 走到 10，每走一步就多 1。');
  });
});

describe('board geometry', () => {
  it('the overlay uses the same box as NumberPath (row and hundred layouts)', () => {
    for (const [level, from, to, layout] of [
      [0, 0, 10, 'row'],
      [2, 0, 100, 'hundred'],
    ] as const) {
      const g = boardGeometry(from, to, layout);
      const m = mount(level, { ...PREDICT, level, phase: 'roll', roll: null, options: null });
      const boxes = [...document.querySelectorAll('.sp__board svg[viewBox]')].map((el) => el.getAttribute('viewBox')!.split(/\s+/).map(Number));
      expect(boxes.some((b) => Math.abs(b[2] - g.W) < 0.01 && Math.abs(b[3] - g.H) < 0.01)).toBe(true);
      // stones of the hundred layout: 11 sits right under 1
      if (layout === 'hundred') {
        expect(g.stone(11).x).toBe(g.stone(1).x);
        expect(g.stone(11).y).toBeGreaterThan(g.stone(1).y);
      }
      m.unmount();
    }
  });
});
