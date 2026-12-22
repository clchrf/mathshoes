import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { ProgressProvider } from '../progress/ProgressContext';
import { pieceKey, usePieces, type Pieces } from './usePieces';
import { PieceEnd } from './PieceEnd';
import * as FINDINGS from './pieceFindings';
import { annotate } from '../../components/zhuyin/annotate';

const KEY = `mathshoes:v1:${pieceKey('town', 'bus')}`;

function withSettings(settings: Record<string, unknown> | null) {
  if (settings) localStorage.setItem('mathshoes:v1:settings', JSON.stringify(settings));
  return ({ children }: { children: ReactNode }) => (
    <SettingsProvider>
      <ProgressProvider>
        <MemoryRouter>{children}</MemoryRouter>
      </ProgressProvider>
    </SettingsProvider>
  );
}

const mount = (settings: Record<string, unknown> | null = null, kind: 'town' | 'classic' = 'town', ref = 'bus', rounds?: number) =>
  renderHook(() => usePieces(kind, ref, rounds), { wrapper: withSettings(settings) });

/** Leave the round on screen: solved or not. */
function leave(r: { current: Pieces }, completed: boolean, start = vi.fn()) {
  act(() => r.current.next(completed, start));
  return start;
}
const saved = () => JSON.parse(localStorage.getItem(KEY) ?? 'null');
const loggedToday = () => Object.keys(JSON.parse(localStorage.getItem('mathshoes:v1:progress') ?? '{}').activityLog ?? {});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('usePieces (一小段 in the town and older playground games)', () => {
  it('counts finished rounds and ends the piece after the setting’s size (3 by default)', () => {
    const { result } = mount();
    expect(result.current.ended).toBe(false);
    expect(result.current.last).toBe(false);
    const start = vi.fn();
    leave(result, true, start);
    expect(result.current.last).toBe(false);
    leave(result, true, start);
    // the third round is the last: its button reads 完成這一小段
    expect(result.current.last).toBe(true);
    expect(result.current.ended).toBe(false);
    leave(result, true, start);
    expect(result.current.ended).toBe(true);
    // the next round is always set up, so it is ready behind the end
    expect(start).toHaveBeenCalledTimes(3);
    // like the end of a v2 game, today's route counts the activity as done
    expect(loggedToday()).toContain('town-bus');
  });

  it('does not count a round the child skipped (換一位客人, 新的一局 before solving)', () => {
    const { result } = mount();
    const start = vi.fn();
    for (let i = 0; i < 5; i++) leave(result, false, start);
    expect(start).toHaveBeenCalledTimes(5);
    expect(result.current.ended).toBe(false);
    expect(result.current.last).toBe(false);
    expect(loggedToday()).toEqual([]);
  });

  it('再一小段 goes back to the activity and counts from zero again', () => {
    const { result } = mount();
    for (let i = 0; i < 3; i++) leave(result, true);
    expect(result.current.ended).toBe(true);
    act(() => result.current.more());
    expect(result.current.ended).toBe(false);
    expect(result.current.last).toBe(false);
    expect(saved()).toEqual({ done: 0, ended: false });
    leave(result, true);
    leave(result, true);
    expect(result.current.ended).toBe(false);
    leave(result, true);
    expect(result.current.ended).toBe(true);
  });

  it('is saved next to the activity’s state: a reload keeps the count and the stop', () => {
    const first = mount();
    leave(first.result, true);
    leave(first.result, true);
    expect(saved()).toEqual({ done: 2, ended: false });
    first.unmount();

    const again = mount();
    expect(again.result.current.last).toBe(true);
    leave(again.result, true);
    expect(again.result.current.ended).toBe(true);
    again.unmount();

    const later = mount();
    expect(later.result.current.ended).toBe(true);
    // each activity has its own count
    expect(mount(null, 'town', 'lift').result.current.ended).toBe(false);
    expect(pieceKey('classic', 'applebox')).toBe('play:applebox:piece');
  });

  it('ignores a saved count of another shape', () => {
    localStorage.setItem(KEY, JSON.stringify({ done: 'two', ended: 'yes' }));
    expect(mount().result.current).toMatchObject({ ended: false, last: false });
    cleanup();
    localStorage.setItem(KEY, JSON.stringify([2, true]));
    expect(mount().result.current).toMatchObject({ ended: false, last: false });
    cleanup();
    localStorage.setItem(KEY, JSON.stringify({ done: -4, ended: false }));
    const { result } = mount();
    leave(result, true);
    expect(saved()).toEqual({ done: 1, ended: false });
  });

  it('follows the piece size in 設定 (2 or 5)', () => {
    const two = mount({ shortPieces: true, pieceSize: 2 });
    leave(two.result, true);
    expect(two.result.current.last).toBe(true);
    leave(two.result, true);
    expect(two.result.current.ended).toBe(true);
    cleanup();
    localStorage.clear();

    const five = mount({ shortPieces: true, pieceSize: 5 });
    for (let i = 0; i < 4; i++) leave(five.result, true);
    expect(five.result.current.ended).toBe(false);
    expect(five.result.current.last).toBe(true);
    leave(five.result, true);
    expect(five.result.current.ended).toBe(true);
  });

  it('a round that is a short piece of its own (數字拼圖: one board) ends after one', () => {
    const { result } = mount({ shortPieces: true, pieceSize: 5 }, 'classic', 'maketen', 1);
    expect(result.current.last).toBe(true);
    leave(result, true);
    expect(result.current.ended).toBe(true);
    expect(loggedToday()).toContain('make-ten-cards');
  });

  it('with 一小段一小段學 off nothing changes: no 完成這一小段, no end, no count', () => {
    localStorage.setItem(KEY, JSON.stringify({ done: 2, ended: true }));
    const { result } = mount({ shortPieces: false });
    // a stop saved while it was on is not shown
    expect(result.current.ended).toBe(false);
    expect(result.current.last).toBe(false);
    const start = vi.fn();
    for (let i = 0; i < 6; i++) leave(result, true, start);
    expect(start).toHaveBeenCalledTimes(6);
    expect(result.current.ended).toBe(false);
    expect(result.current.last).toBe(false);
    expect(saved()).toEqual({ done: 2, ended: true });
    expect(loggedToday()).toEqual([]);
  });

  it('an older save without the setting keeps going round after round (like lessons)', () => {
    const { result } = mount({ zhuyinMode: 'all' });
    for (let i = 0; i < 4; i++) leave(result, true);
    expect(result.current.ended).toBe(false);
  });
});

describe('PieceEnd', () => {
  function Show({ finding }: { finding: string }) {
    const piece = usePieces('town', 'bus');
    return piece.ended ? <PieceEnd piece={piece} finding={finding} /> : <p>{'公車站'}</p>;
  }
  const renderEnd = (path = '/town/bus') => {
    localStorage.setItem(KEY, JSON.stringify({ done: 0, ended: true }));
    return render(
      <SettingsProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={[path]}>
            <Show finding="有人上車是加。" />
          </MemoryRouter>
        </ProgressProvider>
      </SettingsProvider>,
    );
  };

  it('says what was found, offers 休息一下｜動一動｜換一個 and 再一小段; 換一個 goes to the place', () => {
    renderEnd();
    expect(screen.getByRole('heading', { name: '這一小段做完了' })).toBe(document.activeElement);
    expect(document.querySelector('.chunk-end__finding')?.textContent).toContain('剛剛你發現了');
    expect(screen.getByRole('link', { name: '換一個' }).getAttribute('href')).toBe('/place/town');
    expect(screen.getByRole('button', { name: '休息一下' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '動一動' })).toBeTruthy();
    // no 上一步 here: the bar holds only 再一小段, at the right
    expect(screen.queryByRole('button', { name: '上一步' })).toBeNull();
    const bar = document.querySelector('.lesson__nav')!;
    expect(bar.lastElementChild?.getAttribute('data-speak')).toBe('再一小段');
    fireEvent.click(screen.getByRole('button', { name: '再一小段' }));
    expect(screen.getByText('公車站')).toBeTruthy();
    expect(saved()).toEqual({ done: 0, ended: false });
  });

  it('from 今天的冒險, 換一個 goes back to the day’s route', () => {
    renderEnd('/town/bus?from=today');
    expect(screen.getByRole('link', { name: '換一個' }).getAttribute('href')).toBe('/today');
  });
});

describe('finding lines', () => {
  const lines = Object.values(FINDINGS).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v)));
  const shu = (text: string) => annotate(text).flatMap((t) => (t.kind === 'han' && t.char === '數' ? [t.reading] : []));

  it('are about the math, never a score or praise, and every character has zhuyin', () => {
    expect(lines).toHaveLength(19);
    for (const line of lines) {
      expect(line).not.toMatch(/分數|答對|好棒|厲害|很棒/);
      for (const t of annotate(line)) if (t.kind === 'han') expect(t.reading, `${t.char} in ${line}`).toBeTruthy();
    }
  });

  it('read 數 as counting (ㄕㄨˇ) or as a number (ㄕㄨˋ) by context', () => {
    expect(shu(FINDINGS.BREAKFAST_FINDING.change)).toEqual(['ㄕㄨˇ', 'ㄕㄨˇ']);
    expect(shu(FINDINGS.SHOES_FINDING)).toEqual(['ㄕㄨˇ', 'ㄕㄨˋ', 'ㄕㄨˋ']);
    expect(shu(FINDINGS.PARTY_FINDING.balloons)).toEqual(['ㄕㄨˇ', 'ㄕㄨˇ', 'ㄕㄨˇ']);
    expect(shu(FINDINGS.LIFT_FINDING)).toEqual(['ㄕㄨˋ']);
  });
});
