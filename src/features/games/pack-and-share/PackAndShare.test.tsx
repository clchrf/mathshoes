import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { PACK_PIECE, PACK_SKILLS, answerValue, askText, fullSteps, leftOver, packTask, type PackTask } from '../../../engine/math/packShare';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { game, newPackPiece, readPackState, type PackState } from './PackAndShare.game';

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
const st = (box: { state: State }) => box.state as PackState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newPackPiece(level, seed) as unknown as State;
function slotState(level: number, seed: number, slot: number, task?: PackTask): State {
  return { ...newPackPiece(level, seed), done: slot, task: task ?? packTask(level, seed, slot), fresh: false } as unknown as State;
}
const hint = (n: number) => {
  for (let k = 0; k < n; k++) fireEvent.click(btn('提示'));
};
const press = (label: string, n: number) => {
  for (let k = 0; k < n; k++) fireEvent.click(btn(label));
};

/**
 * What a screen reader or 點擊朗讀 could give outside the answer options and
 * the question (each text node, accessible name and speech text).
 */
function exposed(container: HTMLElement): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices, .pk__ask').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
const has = (text: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text);
/** Some text gives the answer away (the rounds or bags as a number; what is left said as left). */
function leaks(t: PackTask, parts: string[]): boolean {
  return parts.some((p) => {
    if (t.ask !== 'left') return has(p, fullSteps(t));
    const r = leftOver(t);
    if (r === 0) return /沒有剩|剛好(裝|發|分)完|(發|裝|分)完了|籃子裡沒有了/.test(p);
    return new RegExp(`(剩下|還剩|剩|還有)\\s*${r}\\s*(顆|片)|${r}\\s*(顆|片)(不夠|剩)`).test(p);
  });
}
const onPlates = (c: HTMLElement) => [...c.querySelectorAll('.pk-plate')].map((p) => p.querySelectorAll('.pk-item').length);
const inBasket = (c: HTMLElement) => c.querySelectorAll('.pk-basket .pk-item').length;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('裝一裝、分一分 (pack-and-share)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('pack-and-share');
    expect(game.levels).toHaveLength(4);
    const pickLevel = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pickLevel({})).toBe(0);
    // the multiplication of 一雙一雙 is not a gate
    expect(pickLevel({ I1: 5, I2: 5 })).toBe(0);
    expect(pickLevel({ I5: 1 })).toBe(0);
    expect(pickLevel({ I5: 2 })).toBe(1);
    expect(pickLevel({ I5: 2, I6: 2 })).toBe(2);
    expect(pickLevel({ I5: 2, I6: 2, I7: 2 })).toBe(3);
    expect(pickLevel({ I5: 2, I6: 2, I7: 2 }, (id) => (id === 'I7' ? 'practice' : 'emerging'))).toBe(2);
  });

  it('平分: 12 strawberries, 3 frogs; 發一圈 deals one to each, 拿回來 takes a round back; 3 (the frogs) gets its observation', () => {
    const task: PackTask = { kind: 'deal', mode: 'share', ask: 'each', thing: 'strawberry', unit: 3, total: 12, options: [3, 4, 5] };
    const { box, container } = mount({ state: slotState(0, 3, 0, task), level: 0 });
    expect(container.querySelectorAll('.pk-frog')).toHaveLength(3);
    expect(inBasket(container)).toBe(12);
    expect(container.querySelector('.pk-pic')?.getAttribute('data-speak')).toBe('12 顆草莓，平分給 3 隻青蛙。');
    expect(container.querySelector('.pk__status')?.textContent).toMatch(/按「發一圈」，每隻青蛙各拿一顆。/);
    // back on the left, forward on the right
    const ops = [...container.querySelectorAll('.pk__ops button')].map((b) => b.getAttribute('data-speak'));
    expect(ops).toEqual(['拿回來', '發一圈']);
    expect(btn('拿回來').disabled).toBe(true);
    press('發一圈', 1);
    expect(onPlates(container)).toEqual([1, 1, 1]);
    expect(inBasket(container)).toBe(9);
    expect(container.querySelector('.pk__status')?.textContent).toMatch(/每隻青蛙都多了一顆。還可以再發一圈。/);
    press('發一圈', 2);
    press('拿回來', 1);
    expect(onPlates(container)).toEqual([2, 2, 2]);
    expect(container.querySelector('.pk__status')?.textContent).toMatch(/拿回來一圈。/);
    press('發一圈', 2);
    expect(onPlates(container)).toEqual([4, 4, 4]);
    expect(inBasket(container)).toBe(0);
    expect(btn('發一圈').disabled).toBe(true);
    expect(container.querySelector('.pk__status')?.textContent).toMatch(/發完了，籃子裡沒有了。/);
    // the forward button turned off: the keyboard goes on to the question
    expect(document.activeElement?.classList.contains('pk__ask')).toBe(true);
    expect(leaks(task, exposed(container))).toBe(false);
    pick(3);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('你選了 3 顆。3 是有幾隻青蛙；要找的是每一隻青蛙分到幾顆。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['I5'], 'incorrect');
    expect(container.querySelector('.choice__mark')?.textContent).toMatch(/再想想/);
    fireEvent.click(btn('重新選'));
    pick(4);
    fireEvent.click(btn('確定'));
    // right after a wrong one counts as done with support
    expect(box.record).toHaveBeenLastCalledWith(['I5'], 'supported');
    expect(container.querySelector('.pk__found-line')?.getAttribute('data-speak')).toMatch(/每隻青蛙分到 4 顆，沒有剩下。4 × 3 = 12。/);
    expect(container.querySelector('.pk-pic')?.getAttribute('data-speak')).toBe('12 顆草莓，平分給 3 隻青蛙。每隻青蛙分到 4 顆，沒有剩下。');
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('分裝: 裝一袋 packs one bag; the size (3) gets its observation; hint 3 rings the basket three by three; a right answer packs the rest', () => {
    const task: PackTask = { kind: 'pack', mode: 'pack', ask: 'bags', thing: 'cookie', unit: 3, total: 12, options: [3, 4, 5] };
    const { box, container } = mount({ state: slotState(1, 3, 0, task), level: 1 });
    expect(container.querySelectorAll('.pk-bag')).toHaveLength(0);
    press('裝一袋', 1);
    expect(container.querySelectorAll('.pk-bag')).toHaveLength(1);
    expect(container.querySelectorAll('.pk-bag .pk-item')).toHaveLength(3);
    expect(inBasket(container)).toBe(9);
    pick(3);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 3 袋。3 是每袋裝幾片；要找的是可以裝幾袋。', 'hint');
    expect(container.querySelectorAll('.pk-group--ring')).toHaveLength(0);
    hint(3);
    expect(container.querySelectorAll('.pk-group--ring')).toHaveLength(3);
    expect([...container.querySelectorAll('.pk-group--ring')].every((g) => g.querySelectorAll('.pk-item').length === 3)).toBe(true);
    // rungs 0–2 never write running totals under the bags
    expect(container.querySelectorAll('[data-tag]')).toHaveLength(0);
    hint(1);
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(4);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['I6'], 'supported');
    expect(container.querySelectorAll('.pk-bag')).toHaveLength(4);
    expect(inBasket(container)).toBe(0);
    expect(btn('裝一袋').disabled).toBe(true);
    expect(btn('拿回來').disabled).toBe(true);
    expect(container.querySelector('.pk__found-line')?.getAttribute('data-speak')).toMatch(/裝了 4 袋，沒有剩下。3 × 4 = 12。/);
  });

  it('剩下幾顆: 14, 每袋 3; the end of packing says 不能再裝一袋了 (never 剩下 2 顆); 4 (the bags) gets its observation', () => {
    const task: PackTask = { kind: 'mixed', mode: 'pack', ask: 'left', thing: 'strawberry', unit: 3, total: 14, options: [2, 3, 4] };
    const { box, container } = mount({ state: slotState(2, 3, 1, task), level: 2 });
    press('裝一袋', 4);
    expect(inBasket(container)).toBe(2);
    expect(container.querySelector('.pk__status')?.textContent).toMatch(/不能再裝一袋了。/);
    hint(4);
    // ringed: four rings are gone into the bags, the two left are outside every ring
    expect(container.querySelectorAll('.pk-group--ring')).toHaveLength(0);
    expect(container.querySelectorAll('.pk-group--rest .pk-item')).toHaveLength(2);
    expect(leaks(task, exposed(container))).toBe(false);
    pick(4);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 4 顆。4 是裝了幾袋；要找的是沒有裝進袋子、還在籃子裡的有幾顆。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['I7'], 'incorrect');
    fireEvent.click(btn('重新選'));
    pick(2);
    fireEvent.click(btn('確定'));
    expect(container.querySelector('.pk__found-line')?.getAttribute('data-speak')).toMatch(/裝了 4 袋，剩下 2 顆。3 × 4 = 12，12 \+ 2 = 14。/);
    // each equation stays on one line
    expect([...container.querySelectorAll('.pk__found-line .pk-eq .sr-only')].map((e) => e.textContent)).toEqual(['3 × 4 = 12，', '12 + 2 = 14。']);
  });

  it('用乘法想: 每袋 4 顆，20 顆; the thought 4 × 幾 = 20？; hint 3 writes 4、8 under the packed bags; answering without packing is fine', () => {
    const task: PackTask = { kind: 'think', mode: 'pack', ask: 'bags', thing: 'strawberry', unit: 4, total: 20, options: [4, 5, 6] };
    const { box, container } = mount({ state: slotState(3, 3, 0, task), level: 3 });
    expect(container.querySelector('.pk__ask')?.textContent).toMatch(/每袋 4 顆，20 顆可以裝幾袋？/);
    expect(container.querySelector('.pk__think [data-speak]')?.getAttribute('data-speak')).toBe('想一想：4 × 幾 = 20？');
    press('裝一袋', 2);
    hint(3);
    expect([...container.querySelectorAll('[data-tag]')].map((e) => e.textContent)).toEqual(['4', '8']);
    expect(container.querySelector('.pk-pic > p.sr-only')?.textContent).toBe('裝好的袋子下面寫著：4、8。');
    hint(1);
    expect(leaks(task, exposed(container))).toBe(false);
    pick(5);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['I8'], 'supported');
    expect([...container.querySelectorAll('[data-tag]')].map((e) => e.textContent)).toEqual(['4', '8', '12', '16', '20']);
    expect(container.querySelector('.pk__found-line')?.getAttribute('data-speak')).toMatch(/4 × 5 = 20。每袋 4 顆，20 顆可以裝 5 袋。/);
  });

  it('motion: new things drop in once with motion on; with motion off they simply appear', () => {
    const task: PackTask = { kind: 'deal', mode: 'share', ask: 'each', thing: 'cookie', unit: 2, total: 10, options: [2, 5, 6] };
    const on = mount({ state: slotState(0, 3, 0, task), level: 0 });
    press('發一圈', 1);
    expect(on.container.querySelectorAll('.pk-plate [data-new]')).toHaveLength(2);
    on.unmount();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const off = mount({ state: slotState(0, 3, 0, task), level: 0 });
    press('發一圈', 1);
    expect(onPlates(off.container)).toEqual([1, 1]);
    expect(off.container.querySelectorAll('[data-new]')).toHaveLength(0);
  });

  it('does not expose the answer before it is found: every rung, hints 1–4, before, while and after acting', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21, 40, 77]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          const label = t.mode === 'share' ? '發一圈' : '裝一袋';
          const where = `${level}/${slot}/${seed}`;
          for (let h = 0; h <= 4; h++) {
            if (h > 0) fireEvent.click(btn('提示'));
            if (h === 2) press(label, 1);
            if (h === 4) press(label, fullSteps(t));
            expect(leaks(t, exposed(container)), `${where} hint ${h}: ${exposed(container).join(' | ')}`).toBe(false);
          }
          // nothing the host said gives it away either
          expect(leaks(t, box.say.mock.calls.map((c) => String(c[0]))), where).toBe(false);
          unmount();
        }
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < PACK_PIECE; i++) {
        const t = st(box).task;
        expect(askText(t)).not.toMatch(/÷|除/);
        pick(answerValue(t));
        fireEvent.click(btn('確定'));
        expect(box.record).toHaveBeenLastCalledWith(PACK_SKILLS[level], 'independent');
        fireEvent.click(btn(i === PACK_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readPackState(undefined)).toBeNull();
    expect(readPackState({ v: 1, task: { kind: 'divide' } })).toBeNull();
    const ok = newPackPiece(2, 5) as unknown as Record<string, unknown>;
    expect(readPackState(ok)).not.toBeNull();
    expect(readPackState({ ...ok, level: 1 })).toBeNull(); // a mixed task is not rung 1
    expect(readPackState({ ...ok, hint: 6 })).toBeNull();
    expect(readPackState({ ...ok, steps: 9 })).toBeNull();
    expect(readPackState({ ...ok, last: 'jump' })).toBeNull();
    mount({ state: { v: 1, task: { kind: 'deal', unit: 'x' } }, level: 0 });
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });
});
