import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { BILL_PIECE, BILL_SKILLS, billTask, changeMoney, fewestMoney, namesNumber, type BillTask, type Money, type PursesTask } from '../../../engine/math/bigBills';
import { total } from '../../../engine/math/coinPurse';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { rightAnswers } from '../levels';
import { game, newBillPiece, readBillState, type BillState } from './BigBills.game';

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
const st = (box: { state: State }) => box.state as BillState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newBillPiece(level, seed) as unknown as State;
/** A state on `level` whose current task is slot `slot` of a piece. */
function slotState(level: number, seed: number, slot: number): State {
  return { ...newBillPiece(level, seed), done: slot, task: billTask(level, seed, slot), fresh: false } as unknown as State;
}
const NAME: Record<Money, string> = { 1: '放一個一元', 5: '放一個五元', 10: '放一個十元', 50: '放一個五十元', 100: '放一張一百元', 500: '放一張五百元', 1000: '放一張一千元' };
const put = (k: Money) => fireEvent.click(btn(NAME[k]));
const lay = (money: Money[]) => money.forEach(put);

/**
 * What a screen reader or 點擊朗讀 could give, outside the answer options and
 * the money's own numerals (a bill or coin shows its value): each text node,
 * accessible name and speech text on its own.
 */
function exposed(container: HTMLElement, t: BillTask): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices, [data-money-item] > svg, .bb__put-money, [data-bill]').forEach((e) => e.remove());
  // pay: the price is what is asked for; change: the price and what was paid are given
  if (t.kind === 'pay' || t.kind === 'change') clone.querySelectorAll('[data-part="tag"]').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  // words are split into one text node per character (with its zhuyin): also each block's text, without the zhuyin
  clone.querySelectorAll('p, h2, li, legend, label, button, [data-part]').forEach((e) => parts.push((e.textContent ?? '').replace(/[\u3105-\u3129ˊˇˋ˙]/g, '')));
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
/** Some exposed text gives the answer away (as digits, or as words: 兩百、五百; a single character 十 alone is a piece of a word). */
function leaks(t: BillTask, parts: string[]) {
  switch (t.kind) {
    case 'count':
    case 'trade':
    case 'change':
      return namesNumber(parts.filter((p) => p.trim().length > 1 || /\d/.test(p)), t.answer);
    case 'purses':
      // a side's total is a part (hint 4 counts the left wallet); naming which is more is the answer
      return parts.some((p) => /一樣多|比較多|比較少/.test(p.replace(/哪一邊的錢比較多|紙鈔比較多，錢不一定比較多/g, '')));
    case 'pay':
      // the price is what is asked for (see payQuiet for the tray's total)
      return false;
  }
}
/** Pay: the tray's total is never said, only whether it is enough (words). */
function payQuiet(container: HTMLElement, t: BillTask) {
  if (t.kind !== 'pay') return true;
  const label = container.querySelector('.bb-board')!.getAttribute('aria-label')!;
  const status = container.querySelector('.bb__status')?.textContent ?? '';
  return !/\d/.test(status) && (label.match(/\d+/g) ?? []).every((n) => Number(n) === t.price);
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('皮夾 (big-bills)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('big-bills');
    expect(game.levels).toHaveLength(4);
    const pick = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pick({})).toBe(0);
    expect(pick({ C10: 1 })).toBe(0);
    expect(pick({ C10: 2 })).toBe(1);
    expect(pick({ C10: 2, C11: 2 })).toBe(2);
    expect(pick({ C10: 2, C11: 2, C12: 2 })).toBe(3);
    expect(pick({ C10: 2, C11: 2 }, (id) => (id === 'C11' ? 'practice' : 'emerging'))).toBe(1);
    expect(game.pickLevel?.(() => 'emerging', (id) => rightAnswers({ C10: { supported: 2, firstTry: 2 } }[id]))).toBe(1);
  });

  it('數大錢: four numbers small → large; the number of bills gets its observation and is recorded once', () => {
    const { box, container } = mount({ state: at(0, 4), level: 0 });
    const t = st(box).task;
    if (t.kind !== 'count') throw new Error('rung 0 counts');
    const values = [...container.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((r) => Number(r.value));
    expect(values).toHaveLength(4);
    expect(values).toEqual([...values].sort((a, b) => a - b));
    pick(t.money.length);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith(expect.stringMatching(/皮夾裡有 \d+ 張紙鈔|一共有幾張、幾個/), 'hint');
    expect(box.say.mock.lastCall?.[0]).not.toMatch(/答錯/);
    fireEvent.click(btn('重新選'));
    pick(t.money.length);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledTimes(1);
    expect(box.record).toHaveBeenLastCalledWith(['C10'], 'incorrect');
    fireEvent.click(btn('重新選'));
    pick(t.answer);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['C10'], 'supported');
    expect(container.querySelector('.bb__equation')?.textContent).toMatch(new RegExp(`＝${t.answer}$`));
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('bills are told apart by numeral and length: a 1000 元 is longer than a 500 元, a 500 元 longer than a 100 元', () => {
    const task: BillTask = { kind: 'count', money: [500, 100, 10, 1], answer: 611, options: [4, 61, 602, 611] };
    const { container } = mount({ state: { ...(slotState(0, 3, 3) as object), task } as State, level: 0 });
    const width = (v: number) => Number(container.querySelector(`[data-money-item="${v}"] svg[data-bill="${v}"]`)!.getAttribute('width'));
    expect(width(500)).toBeGreaterThan(width(100));
    expect(container.querySelector(`[data-money-item="500"] text`)!.textContent).toBe('500');
  });

  it('換錢: 左邊｜一樣多｜右邊 in that order; 換一換 makes one exchange per press, the money stays', () => {
    const task: PursesTask = { kind: 'purses', left: [500, 100], right: [100, 100, 100, 100, 100, 100, 100], answer: 'right' };
    const { box, container } = mount({ state: { ...(slotState(1, 3, 3) as object), task } as State, level: 1 });
    const order = [...container.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((r) => r.value);
    expect(order).toEqual(['left', 'same', 'right']);
    const moneyOf = (side: string) => [...container.querySelectorAll(`[data-side="${side}"] [data-money-item]`)].map((e) => Number(e.getAttribute('data-money-item')));
    const before = [total(moneyOf('left')), total(moneyOf('right'))];
    fireEvent.click(btn('換一換'));
    expect(st(box).swaps).toBe(1);
    expect(moneyOf('right')).toEqual([500, 100, 100]);
    expect([total(moneyOf('left')), total(moneyOf('right'))]).toEqual(before);
    expect(container.querySelector('.bb__note')?.textContent).toMatch(/五張一百元換成一張五百元/);
    // nothing more to exchange: the button rests; focus goes back to the question
    expect(btn('換一換').disabled).toBe(true);
    expect(document.activeElement?.classList.contains('bb__ask')).toBe(true);
    pick('right');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['C11'], 'supported');
  });

  it('付錢: 拿回來 on the left, the money on the right (small → large); the status is words; any money with the right total is right', () => {
    const { box, container } = mount({ state: slotState(2, 5, 1), level: 2 });
    const t = st(box).task;
    if (t.kind !== 'pay') throw new Error('rung 2 pays');
    const order = [...container.querySelectorAll('.bb__tray-buttons button')].map((b) => b.getAttribute('data-speak'));
    expect(order).toEqual(['拿回來', '全部拿回來', '放一個十元', '放一個五十元', '放一張一百元', '放一張五百元', '放一張一千元']);
    expect(btn('付錢').disabled).toBe(true);
    const status = () => container.querySelector('.bb__status')!;
    expect(status().getAttribute('data-tray')).toBe('empty');
    put(100);
    expect(status().textContent).toMatch(/還不夠/);
    expect(status().textContent).not.toMatch(/\d/);
    fireEvent.click(btn('付錢'));
    expect(st(box).correct).toBe(false);
    expect(box.record).toHaveBeenLastCalledWith(['C12'], 'incorrect');
    // the same tray cannot be handed over twice
    expect(btn('付錢').disabled).toBe(true);
    fireEvent.click(btn('拿回來'));
    expect(st(box).tray).toEqual([]);
    // pay with hundreds and fifties (not the fewest pieces)
    lay(Array.from({ length: Math.floor(t.price / 100) }, () => 100 as Money));
    lay(Array.from({ length: Math.floor((t.price % 100) / 50) }, () => 50 as Money));
    lay(Array.from({ length: (t.price % 50) / 10 }, () => 10 as Money));
    expect(total(st(box).tray)).toBe(t.price);
    expect(status().getAttribute('data-tray')).toBe('exact');
    fireEvent.click(btn('付錢'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(['C12'], 'supported');
    expect(container.querySelector('.bb__found-line')?.textContent).toMatch(/也可以這樣付/);
  });

  it('找錢: hint 3 shows the steps up, hint 4 lays the first money; the child finishes the count up', () => {
    const { box, container } = mount({ state: slotState(3, 7, 2), level: 3 });
    const t = st(box).task;
    if (t.kind !== 'change') throw new Error('rung 3 gives change');
    expect(btn('放一張一千元')).toBeNull();
    for (let h = 1; h <= 3; h++) fireEvent.click(btn('提示'));
    const steps = [...container.querySelectorAll('[data-part="ladder"] .num')].map((e) => Number(e.textContent));
    expect(steps[0]).toBe(t.price);
    expect(steps[steps.length - 1]).toBe(t.paid);
    fireEvent.click(btn('提示'));
    const demo = st(box).tray;
    expect(total(demo)).toBeGreaterThan(0);
    expect(total(demo)).toBeLessThan(t.answer);
    lay(fewestMoney(t.answer - total(demo)));
    fireEvent.click(btn('找給客人'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(['C12'], 'supported');
  });

  it('with motion off, money appears without coming in', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const { container } = mount({ state: at(2, 5), level: 2 });
    put(100);
    expect(container.querySelector('[data-part="tray"] [data-money-item]')).not.toBeNull();
    expect(container.querySelector('.bb-in')).toBeNull();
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
            put(10);
            expect(leaks(t, exposed(container, t)), `${where} one coin`).toBe(false);
            expect(payQuiet(container, t), `${where} one coin`).toBe(true);
            fireEvent.click(btn('拿回來'));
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

  it('the picture is one image whose name lists the money by kind, without a total', () => {
    for (const level of [0, 1, 2, 3]) {
      const { container, unmount, box } = mount({ state: at(level, 4), level });
      const board = container.querySelector('.bb-board')!;
      expect(board.getAttribute('role')).toBe('img');
      const label = board.getAttribute('aria-label')!;
      expect(board.getAttribute('data-speak')).toBe(label);
      const t = st(box).task;
      if (t.kind === 'count') expect(label).toMatch(/^皮夾裡有.*元。$/);
      if (t.kind === 'count') expect(label).not.toMatch(/\d/);
      unmount();
    }
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < BILL_PIECE; i++) {
        const t = st(box).task;
        if (t.kind === 'pay') lay(fewestMoney(t.price));
        if (t.kind === 'change') lay(changeMoney(t));
        if (t.kind === 'pay' || t.kind === 'change') fireEvent.click(btn(t.kind === 'pay' ? '付錢' : '找給客人'));
        else {
          pick(String(t.answer));
          fireEvent.click(btn('確定'));
        }
        expect(box.record).toHaveBeenLastCalledWith(BILL_SKILLS[level], 'independent');
        fireEvent.click(btn(i === BILL_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readBillState(undefined)).toBeNull();
    expect(readBillState({ v: 1, task: { kind: 'rob' } })).toBeNull();
    const ok = newBillPiece(2, 5) as unknown as Record<string, unknown>;
    expect(readBillState(ok)).not.toBeNull();
    expect(readBillState({ ...ok, tray: [2] })).toBeNull();
    expect(readBillState({ ...ok, tray: [1] })).toBeNull(); // no 1 元 button when paying
    expect(readBillState({ ...ok, tray: Array.from({ length: 99 }, () => 10) })).toBeNull();
    expect(readBillState({ ...ok, level: 0 })).toBeNull(); // paying is not counting
    expect(readBillState({ ...ok, swaps: 1 })).toBeNull(); // nothing to exchange
    mount({ state: { v: 1, task: { kind: 'count', money: 'x' } }, level: 0 });
    expect(screen.getAllByRole('radio')).toHaveLength(4);
  });
});
