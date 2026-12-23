import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import type { GameApi } from '../types';
import { loadGame } from '../registry';
import { PackTensGame } from './PackTensGame';
import { readPack } from './state';
import { annotate } from '../../../components/zhuyin/annotate';

type State = Record<string, unknown> | undefined;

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
    return <PackTensGame {...api} />;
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

const press = (name: string, times = 1) => {
  for (let i = 0; i < times; i++) fireEvent.click(screen.getAllByRole('button', { name })[0]);
};
const digit = (place: 'tens' | 'ones') => document.querySelector(`.pt-mat [data-digit="${place}"]`)?.textContent ?? '';
const mat = () => document.querySelector('.pt-mat')!;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('registration', () => {
  it('is registered with three rungs and climbs on E3, then E4', async () => {
    const g = (await loadGame('pack-tens'))!;
    expect(g.Component).toBe(PackTensGame);
    expect(g.levels).toHaveLength(3);
    expect(g.pickLevel!(() => 'unexplored')).toBe(0);
    expect(g.pickLevel!((id) => (id === 'E3' ? 'independent' : 'emerging'))).toBe(1);
    expect(g.pickLevel!((id) => (id === 'E4' ? 'independent' : 'emerging'))).toBe(2);
  });
});

describe('hear and build (L0, 十三)', () => {
  it('the bear says the name; no digits are shown or spoken before 確定', async () => {
    const { say } = mount();
    await act(async () => {});
    expect(say).toHaveBeenCalledWith('幫我裝「十三」！', 'default');
    const stage = document.querySelector('.pt')!;
    expect(stage.textContent).not.toMatch(/\d/);
    for (const el of stage.querySelectorAll('[data-speak]')) expect(el.getAttribute('data-speak')).not.toMatch(/十三|13/);
    press('加一包十');
    press('加一個一', 3);
    expect(digit('tens')).toBe('');
    expect(digit('ones')).toBe('');
    // the mat describes its pieces, never the total
    expect(mat().getAttribute('aria-label')).toBe('一包十和三個一');
  });

  it('確定 shows the digits and names the parts', () => {
    const { record, say } = mount();
    press('加一包十');
    press('加一個一', 3);
    press('確定');
    expect(digit('tens')).toBe('1');
    expect(digit('ones')).toBe('3');
    expect(record).toHaveBeenCalledWith(['E3'], 'independent');
    expect(say).toHaveBeenLastCalledWith('十三是一包十和三個一。', 'happy');
  });

  it('a mismatch shows and says what was built; adjusting hides the digits again', () => {
    const { record, say } = mount();
    press('加一包十');
    press('加一個一', 2);
    press('確定');
    expect(say).toHaveBeenLastCalledWith('這樣是十二。我們要裝十三。', 'thinking');
    expect(record).toHaveBeenCalledWith(['E3'], 'incorrect');
    expect(digit('ones')).toBe('2');
    press('加一個一');
    expect(digit('ones')).toBe('');
    press('確定');
    expect(record).toHaveBeenLastCalledWith(['E3'], 'independent');
    expect(record.mock.calls.filter((c) => c[1] === 'incorrect')).toHaveLength(1);
  });

  it('ten ones pack into a ten only when the child presses it (E1)', () => {
    const { record, say } = mount();
    press('加一個一', 13);
    expect(document.querySelector('.pt-ten-of-ones--full')).toBeTruthy();
    expect(mat().getAttribute('data-tens')).toBe('0');
    press('確定');
    expect(say).toHaveBeenLastCalledWith('數量對了！十個一包起來吧。', 'thinking');
    expect(record).not.toHaveBeenCalledWith(['E3'], 'incorrect');
    press('十個一包起來');
    expect(record).toHaveBeenCalledWith(['E1'], 'independent');
    expect(mat().getAttribute('data-tens')).toBe('1');
    expect(mat().getAttribute('data-ones')).toBe('3');
    expect(screen.queryByRole('button', { name: '十個一包起來' })).toBeNull();
  });

  it('decrease is left of increase in each column', () => {
    mount();
    const ones = [...document.querySelectorAll('.pt-ctrl')[1].querySelectorAll('button')].map((b) => b.getAttribute('data-speak'));
    expect(ones).toEqual(['拿走一個一', '加一個一']);
  });

  it('four numbers end the piece with the next number ready', () => {
    const { finishPiece, store } = mount(0, { v: 1, level: 0, levelFrom: 0, index: 3, units: 3 });
    // index 3 → 十五
    press('加一包十');
    press('加一個一', 5);
    press('確定');
    press('下一個數');
    expect(finishPiece).toHaveBeenCalledWith('十五是一包十和五個一。');
    expect(readPack(store.state, 0)).toMatchObject({ index: 4, units: 0, tens: 0, ones: 0 });
  });
});

describe('L1: unpack', () => {
  it('拆開一包 turns a ten into ten ones', () => {
    mount(1, { v: 1, level: 1, levelFrom: 1, index: 0, tens: 4, ones: 2 });
    press('拆開一包');
    expect(mat().getAttribute('data-tens')).toBe('3');
    expect(mat().getAttribute('data-ones')).toBe('12');
  });
});

describe('saved state', () => {
  it('a remount shows the same mat and the same digits', () => {
    const first = mount();
    press('加一包十');
    press('加一個一', 2);
    press('確定');
    const saved = first.store.state;
    first.unmount();
    mount(0, saved);
    expect(mat().getAttribute('data-tens')).toBe('1');
    expect(mat().getAttribute('data-ones')).toBe('2');
    expect(digit('ones')).toBe('2');
  });
});

describe('L2: names and traps', () => {
  it('mat → name: three options small → large; a wrong pick shows what it looks like', () => {
    const { record } = mount(2);
    const labels = screen.getAllByRole('radio').map((r) => r.closest('label')!.getAttribute('data-speak'));
    expect(labels).toEqual(['四', '十三', '三十一']);
    expect(mat().getAttribute('data-speak')).toBeNull(); // no read-aloud of the mat before answering
    expect(digit('tens')).toBe('');
    fireEvent.click(screen.getAllByRole('radio')[1]);
    press('確定');
    expect(record).toHaveBeenCalledWith(['E4', 'E5'], 'incorrect');
    expect(screen.getByText('十三長這樣')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('radio')[2]);
    press('確定');
    expect(record).toHaveBeenLastCalledWith(['E4', 'E5'], 'independent');
    expect(digit('tens')).toBe('3');
  });

  it('name → mat: 十三 left, 三十 right', async () => {
    const { record, say } = mount(2, { v: 1, level: 2, levelFrom: 2, index: 1 });
    await act(async () => {});
    expect(say).toHaveBeenCalledWith('哪一邊是「三十」？', 'default');
    const mats = [...document.querySelectorAll('.pt-mat')].map((m) => m.getAttribute('aria-label'));
    expect(mats).toEqual(['一包十和三個一', '三包十']);
    fireEvent.click(screen.getAllByRole('radio')[1]);
    press('確定');
    expect(record).toHaveBeenCalledWith(['E5'], 'independent');
    expect(say).toHaveBeenLastCalledWith('三十是三包十。十三是一包十和三個一。', 'happy');
  });
});

describe('keyboard and labels', () => {
  it('every control is a native button or radio', () => {
    mount();
    const stage = document.querySelector('.pt')!;
    expect(stage.querySelectorAll('[role="button"]:not(button)')).toHaveLength(0);
    for (const b of stage.querySelectorAll('button')) expect(b.getAttribute('tabindex')).not.toBe('-1');
    expect(stage.querySelectorAll('button').length).toBeGreaterThanOrEqual(5);
  });

  it('polyphones read by context', () => {
    const readings = (t: string) => annotate(t).flatMap((x) => (x.kind === 'han' ? [x.reading] : []));
    expect(readings('十三長這樣')[2]).toBe('ㄓㄤˇ');
    expect(readings('再數數看這裡')).toEqual(['ㄗㄞˋ', 'ㄕㄨˇ', 'ㄕㄨˇ', 'ㄎㄢˋ', 'ㄓㄜˋ', 'ㄌㄧˇ']);
    expect(readings('聽數字')[1]).toBe('ㄕㄨˋ');
    expect(readings('數一數')[0]).toBe('ㄕㄨˇ');
  });
});
