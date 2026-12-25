import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { PURSE_PIECE, PURSE_SKILLS, changeCoins, fewestCoins, purseTask, total, type CoinKind, type PurseTask } from '../../../engine/math/coinPurse';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { rightAnswers } from '../levels';
import { game, newPursePiece, readPurseState, type PurseState } from './CoinPurse.game';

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
const st = (box: { state: State }) => box.state as PurseState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newPursePiece(level, seed) as unknown as State;
/** A state on `level` whose current task is slot `slot` of a piece. */
function slotState(level: number, seed: number, slot: number): State {
  return { ...newPursePiece(level, seed), done: slot, task: purseTask(level, seed, slot), fresh: false } as unknown as State;
}
const put = (k: CoinKind) => fireEvent.click(btn(`放一個${{ 1: '一元', 5: '五元', 10: '十元', 50: '五十元' }[k]}`));
const lay = (coins: CoinKind[]) => coins.forEach(put);

/**
 * What a screen reader or 點擊朗讀 could give, outside the answer options and
 * the coins' own numerals (a real coin shows its value): each text node,
 * accessible name and speech text on its own.
 */
function exposed(container: HTMLElement, t: PurseTask): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices, [data-coin-item] > svg, .cp__put-coin, [data-bill]').forEach((e) => e.remove());
  // pay: the price is what is asked for; change: the price and what was paid are given
  if (t.kind === 'pay' || t.kind === 'change') clone.querySelectorAll('[data-part="tag"]').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
const names = (text: string, k: number) => new RegExp(`(?<!\\d)${k}(?!\\d)`).test(text);
/** Some exposed text gives the answer away. */
function leaks(t: PurseTask, parts: string[]) {
  switch (t.kind) {
    case 'count':
    case 'trade':
    case 'change':
      return parts.some((p) => names(p, t.answer));
    case 'purses':
      // a side's total is a part (hint 4 counts the left purse); naming which is more is the answer
      return parts.some((p) => /一樣多|比較多|比較少/.test(p.replace('哪一邊的錢比較多', '')));
    case 'pay':
      // the price is what is asked for (see payQuiet for the tray's total)
      return false;
  }
}
/** Pay: the tray's total is never said, only whether it is enough (words). */
function payQuiet(container: HTMLElement, t: PurseTask) {
  if (t.kind !== 'pay') return true;
  const label = container.querySelector('.cp-board')!.getAttribute('aria-label')!;
  const status = container.querySelector('.cp__status')?.textContent ?? '';
  return !/\d/.test(status) && (label.match(/\d+/g) ?? []).every((n) => Number(n) === t.price);
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('零錢包 (coin-purse)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('coin-purse');
    expect(game.levels).toHaveLength(4);
    const pick = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pick({})).toBe(0);
    expect(pick({ C7: 1 })).toBe(0);
    expect(pick({ C7: 2 })).toBe(1);
    expect(pick({ C7: 2, C8: 2 })).toBe(2);
    expect(pick({ C7: 2, C8: 2, C9: 2 })).toBe(3);
    expect(pick({ C7: 2, C8: 2 }, (id) => (id === 'C8' ? 'practice' : 'emerging'))).toBe(1);
    expect(game.pickLevel?.(() => 'emerging', (id) => rightAnswers({ C7: { supported: 2, firstTry: 2 } }[id]))).toBe(1);
  });

  it('數錢: numbers small → large; a confirmed number of coins gets the observation and is recorded once', () => {
    const { box, container } = mount({ state: at(0, 4), level: 0 });
    const t = st(box).task;
    if (t.kind !== 'count') throw new Error('rung 0 counts');
    const values = [...container.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((r) => Number(r.value));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    pick(t.coins.length);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith(expect.stringMatching(/^錢包裡有 \d+ 個錢幣。/), 'hint');
    fireEvent.click(btn('重新選'));
    pick(t.coins.length);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledTimes(1);
    expect(box.record).toHaveBeenLastCalledWith(['C7'], 'incorrect');
    fireEvent.click(btn('重新選'));
    pick(t.answer);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['C7'], 'supported');
    expect(container.querySelector('.cp__equation')?.textContent).toMatch(new RegExp(`＝${t.answer}$`));
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('two purses: 左邊｜一樣多｜右邊 in that order; 換一換 makes one exchange per press, the money stays', () => {
    const task: PurseTask = { kind: 'purses', left: [5, 1, 1], right: [1, 1, 1, 1, 1, 1], answer: 'left' };
    const { box, container } = mount({ state: { ...(slotState(1, 3, 2) as object), task } as State, level: 1 });
    const t = st(box).task;
    if (t.kind !== 'purses') throw new Error('two purses');
    const order = [...container.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((r) => [r.value, r.closest('label')?.getAttribute('data-speak') ?? r.getAttribute('aria-label') ?? r.closest('.choice')?.querySelector('[data-speak]')?.getAttribute('data-speak')]);
    expect(order.map(([v]) => v)).toEqual(['left', 'same', 'right']);
    expect(order.map(([, l]) => l)).toEqual(['左邊', '一樣多', '右邊']);
    const coinsOf = (side: string) => [...container.querySelectorAll(`[data-side="${side}"] [data-coin-item]`)].map((e) => Number(e.getAttribute('data-coin-item')));
    const before = [total(coinsOf('left')), total(coinsOf('right'))];
    const n = coinsOf('left').length + coinsOf('right').length;
    fireEvent.click(btn('換一換'));
    expect(st(box).swaps).toBe(1);
    expect(coinsOf('right')).toEqual([5, 1]);
    expect(coinsOf('left').length + coinsOf('right').length).toBe(n - 4);
    expect([total(coinsOf('left')), total(coinsOf('right'))]).toEqual(before);
    expect(container.querySelector('.cp__note')?.textContent).toMatch(/換成一個/);
    // nothing more to exchange: the button stays (with the note) but rests; focus goes back to the question
    expect(btn('換一換').disabled).toBe(true);
    expect(document.activeElement?.classList.contains('cp__ask')).toBe(true);
    // 換一換 did the exchange for the child: right, with help (like a hint)
    pick(t.answer);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['C8'], 'supported');
  });

  it('付錢: 拿走 on the left, the coins on the right (small → large); the status is words; any coins with the right total are right', () => {
    const { box, container } = mount({ state: slotState(2, 5, 1), level: 2 });
    const t = st(box).task;
    if (t.kind !== 'pay') throw new Error('rung 2 pays');
    const order = [...container.querySelectorAll('.cp__tray-buttons button')].map((b) => b.getAttribute('data-speak'));
    expect(order).toEqual(['拿走一個', '全部拿走', '放一個一元', '放一個五元', '放一個十元', '放一個五十元']);
    expect(btn('付錢').disabled).toBe(true);
    const status = () => container.querySelector('.cp__status')!;
    expect(status().getAttribute('data-tray')).toBe('empty');
    put(10);
    expect(status().textContent).toMatch(/還不夠/);
    expect(status().textContent).not.toMatch(/\d/);
    fireEvent.click(btn('付錢'));
    expect(st(box).correct).toBe(false);
    expect(box.record).toHaveBeenLastCalledWith(['C9'], 'incorrect');
    // the same tray cannot be handed over twice
    expect(btn('付錢').disabled).toBe(true);
    fireEvent.click(btn('拿走一個'));
    expect(st(box).tray).toEqual([]);
    // pay with fives and ones only (not the fewest coins)
    const fives = Math.floor(t.price / 5);
    lay([...Array.from({ length: Math.min(fives, 12) }, () => 5 as CoinKind)]);
    const rest = t.price - total(st(box).tray);
    lay(fewestCoins(rest));
    expect(total(st(box).tray)).toBe(t.price);
    expect(status().getAttribute('data-tray')).toBe('exact');
    fireEvent.click(btn('付錢'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(['C9'], 'supported');
    expect(container.querySelector('.cp__found-line')?.textContent).toMatch(/也可以這樣付/);
  });

  it('找錢: hint 4 lays the first coins; the child finishes the count up', () => {
    const { box } = mount({ state: slotState(3, 7, 0), level: 3 });
    const t = st(box).task;
    if (t.kind !== 'change') throw new Error('rung 3 gives change');
    for (let h = 1; h <= 4; h++) fireEvent.click(btn('提示'));
    const demo = st(box).tray;
    expect(total(demo)).toBeGreaterThan(0);
    expect(total(demo)).toBeLessThan(t.answer);
    lay(fewestCoins(t.answer - total(demo)));
    fireEvent.click(btn('找給客人'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(['C9'], 'supported');
  });

  it('with motion off, coins appear without coming in', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const { container } = mount({ state: at(2, 5), level: 2 });
    put(5);
    expect(container.querySelector('[data-part="tray"] [data-coin-item]')).not.toBeNull();
    expect(container.querySelector('.cp-in')).toBeNull();
  });

  it('does not expose the answer before it is found, even with hints 1–4 open', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          const where = `${level}/${slot}/${seed}`;
          expect(leaks(t, exposed(container, t)), where).toBe(false);
          if (t.kind === 'pay' || t.kind === 'change') {
            put(1);
            expect(leaks(t, exposed(container, t)), `${where} one coin`).toBe(false);
            fireEvent.click(btn('拿走一個'));
          }
          if (t.kind === 'purses') while (btn('換一換') && !btn('換一換').disabled) fireEvent.click(btn('換一換'));
          for (let h = 1; h <= 4; h++) {
            fireEvent.click(btn('提示'));
            expect(leaks(t, exposed(container, t)), `${where} hint ${h}: ${exposed(container, t).join(' | ')}`).toBe(false);
            expect(payQuiet(container, t), `${where} hint ${h}`).toBe(true);
          }
          unmount();
        }
  });

  it('the picture is one image whose name lists the coins by kind, without a total', () => {
    for (const level of [0, 1, 2, 3]) {
      const { container, unmount, box } = mount({ state: at(level, 4), level });
      const board = container.querySelector('.cp-board')!;
      expect(board.getAttribute('role')).toBe('img');
      const label = board.getAttribute('aria-label')!;
      expect(board.getAttribute('data-speak')).toBe(label);
      const t = st(box).task;
      if (t.kind === 'count') expect(label).toMatch(/^錢包裡有.*元。$/);
      if (t.kind === 'count') expect(label).not.toMatch(/\d/);
      unmount();
    }
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < PURSE_PIECE; i++) {
        const t = st(box).task;
        if (t.kind === 'pay') lay(fewestCoins(t.price));
        if (t.kind === 'change') lay(changeCoins(t));
        if (t.kind === 'pay' || t.kind === 'change') fireEvent.click(btn(t.kind === 'pay' ? '付錢' : '找給客人'));
        else {
          pick(String(t.answer));
          fireEvent.click(btn('確定'));
        }
        expect(box.record).toHaveBeenLastCalledWith(PURSE_SKILLS[level], 'independent');
        fireEvent.click(btn(i === PURSE_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readPurseState(undefined)).toBeNull();
    expect(readPurseState({ v: 1, task: { kind: 'rob' } })).toBeNull();
    const ok = newPursePiece(2, 5) as unknown as Record<string, unknown>;
    expect(readPurseState(ok)).not.toBeNull();
    expect(readPurseState({ ...ok, tray: [2] })).toBeNull();
    expect(readPurseState({ ...ok, tray: Array.from({ length: 99 }, () => 1) })).toBeNull();
    expect(readPurseState({ ...ok, level: 0 })).toBeNull(); // paying is not counting
    expect(readPurseState({ ...ok, swaps: 1 })).toBeNull(); // nothing to exchange
    mount({ state: { v: 1, task: { kind: 'count', coins: 'x' } }, level: 0 });
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });
});
