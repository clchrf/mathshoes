import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import type { GameApi } from '../types';
import { loadGame } from '../registry';
import { ShoeTrainsGame } from './ShoeTrainsGame';
import { readTrains } from './state';
import { annotate } from '../../../components/zhuyin/annotate';

type State = Record<string, unknown> | undefined;

/** Mounts the game the way GameShell does; the saved state lives outside, like localStorage. */
function mount(level = 0, initial: State = undefined) {
  const store: { state: State } = { state: initial };
  const record = vi.fn();
  const say = vi.fn();
  const finishPiece = vi.fn();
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
    return <ShoeTrainsGame {...api} />;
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

const press = (name: string) => fireEvent.click(screen.getAllByRole('button', { name })[0]);
const trainSpeech = () => document.querySelector('[data-part="train"]')?.getAttribute('data-speak') ?? null;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('registration', () => {
  it('is registered under its activity id with three rungs', async () => {
    const g = (await loadGame('shoe-trains'))!;
    expect(g.Component).toBe(ShoeTrainsGame);
    expect(g.levels).toHaveLength(3);
    const pick = g.pickLevel!;
    expect(pick(() => 'unexplored')).toBe(0);
    expect(pick((id) => (id === 'C1' ? 'independent' : 'emerging'))).toBe(1);
    expect(pick((id) => (id === 'C2' ? 'independent' : 'emerging'))).toBe(2);
  });
});

describe('build a train (L0, 五號鞋)', () => {
  it('a matching train is named, recorded and listed', () => {
    const { record, say, store } = mount();
    press('三號鞋');
    press('二號鞋');
    expect(trainSpeech()).toBe('三號鞋接二號鞋');
    press('比比看');
    expect(record).toHaveBeenCalledWith(['C1', 'D5'], 'independent');
    expect(say).toHaveBeenLastCalledWith('三號鞋接二號鞋，和五號鞋一樣長。', 'happy');
    expect(screen.getByText('3＋2＝5')).toBeTruthy();
    expect(readTrains(store.state, 0).found).toEqual([[3, 2]]);
  });

  it('too long shows what sticks out and records once; too short counts the gap', () => {
    const { record, say } = mount();
    press('三號鞋');
    press('四號鞋');
    press('比比看');
    expect(say).toHaveBeenLastCalledWith('多了兩步。', 'thinking');
    expect(document.querySelector('[data-part="difference"]')).toBeTruthy();
    press('比比看');
    expect(record.mock.calls.filter((c) => c[1] === 'incorrect')).toHaveLength(1);
    press('拿掉最後一雙');
    press('一號鞋');
    press('比比看');
    expect(say).toHaveBeenLastCalledWith('還差一步。', 'thinking');
  });

  it('one shoe as long as the target is kind, not a find and not recorded', () => {
    const { record, say } = mount();
    press('五號鞋');
    press('比比看');
    expect(record).not.toHaveBeenCalled();
    expect(say.mock.calls.at(-1)?.[0]).toContain('用兩雙鞋接接看');
  });

  it('the turned-around pair is pointed out', () => {
    const { say } = mount();
    press('三號鞋');
    press('二號鞋');
    press('比比看');
    press('再找一個');
    press('二號鞋');
    press('三號鞋');
    press('比比看');
    expect(say.mock.calls.at(-1)?.[0]).toContain('轉過來也一樣長');
    expect(screen.getByText('轉過來', { selector: '.st-found__turned *' })).toBeTruthy();
  });

  it('the shelf rests when the train has its two shoes', () => {
    mount();
    press('一號鞋');
    press('一號鞋');
    expect((screen.getByRole('button', { name: '九號鞋' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('four finds end the piece with the next target ready in state', () => {
    const { finishPiece, store } = mount();
    for (const [a, b] of [
      [1, 4],
      [2, 3],
      [3, 2],
    ]) {
      press(`${'一二三四'[a - 1]}號鞋`);
      press(`${'一二三四'[b - 1]}號鞋`);
      press('比比看');
      press('再找一個');
    }
    press('四號鞋');
    press('一號鞋');
    press('比比看');
    press('下一步');
    expect(finishPiece).toHaveBeenCalledWith('四號鞋接一號鞋，和五號鞋一樣長。');
    const next = readTrains(store.state, 0);
    expect(next.index).toBe(1);
    expect(next.units).toBe(0);
    expect(next.found).toEqual([]);
  });

  it('hint level 5 builds it together; the find counts as supported', () => {
    const { record } = mount(0, { v: 1, level: 0, levelFrom: 0, index: 0, hint: 4, hinted: true });
    press('提示');
    expect(trainSpeech()).toBe('一號鞋接四號鞋');
    press('比比看');
    expect(record).toHaveBeenCalledWith(['C1', 'D5'], 'supported');
  });
});

describe('saved state', () => {
  it('a remount shows the same train, found list and result', () => {
    const first = mount();
    press('二號鞋');
    press('三號鞋');
    press('比比看');
    press('再找一個');
    press('四號鞋');
    const saved = first.store.state;
    first.unmount();
    mount(0, saved);
    expect(trainSpeech()).toBe('四號鞋');
    expect(screen.getByText('2＋3＝5')).toBeTruthy();
  });

  it('an untouched piece follows a new rung; a started one keeps its own', () => {
    expect(readTrains({ v: 1, level: 0, levelFrom: 0, index: 3 }, 1).level).toBe(1);
    expect(readTrains({ v: 1, level: 0, levelFrom: 0, index: 3, train: [2] }, 1).level).toBe(0);
    expect(readTrains({ junk: true }, 2).level).toBe(2);
  });
});

describe('missing part (L2)', () => {
  it('the answer is not shown before 確定; a wrong shoe shows its gap', async () => {
    const { record, say } = mount(2);
    await act(async () => {});
    expect(say).toHaveBeenCalledWith('五號鞋接幾號鞋，和九號鞋一樣長？', 'default');
    expect(document.querySelector('[data-part="slot"]')).toBeTruthy();
    expect(document.querySelector('[data-part="count-on"]')).toBeNull();
    expect(trainSpeech()).toBe('五號鞋');
    fireEvent.click(screen.getByRole('radio', { name: /^3$/ }));
    expect(trainSpeech()).toBe('五號鞋'); // no preview before confirm
    press('確定');
    expect(record).toHaveBeenCalledWith(['C2', 'D5'], 'incorrect');
    expect(say).toHaveBeenLastCalledWith('還差一步。', 'thinking');
    fireEvent.click(screen.getByRole('radio', { name: /^4$/ }));
    press('確定');
    expect(record).toHaveBeenLastCalledWith(['C2', 'D5'], 'independent');
    expect(say).toHaveBeenLastCalledWith('五號鞋接四號鞋，和九號鞋一樣長。', 'happy');
  });
});

describe('keyboard and labels', () => {
  it('every control is a native button or radio (reachable with Tab, works with Enter/Space)', () => {
    mount();
    press('一號鞋');
    const stage = document.querySelector('.st')!;
    const clickable = stage.querySelectorAll('[onclick], [role="button"]:not(button)');
    expect(clickable).toHaveLength(0);
    for (const b of stage.querySelectorAll('button')) expect(b.getAttribute('tabindex')).not.toBe('-1');
    expect(stage.querySelectorAll('button').length).toBeGreaterThanOrEqual(12);
  });

  it('polyphones read by context', () => {
    const readings = (t: string) => annotate(t).flatMap((x) => (x.kind === 'han' ? [x.reading] : []));
    expect(readings('還差兩步')[1]).toBe('ㄔㄚ'); // 國語辭典簡編本: 差 (lacking) is ㄔㄚ
    expect(readings('鞋架')[1]).toBe('ㄐㄧㄚˋ');
    expect(readings('一樣長')[2]).toBe('ㄔㄤˊ');
  });
});
