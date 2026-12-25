import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { DIV_PIECE, DIV_SKILLS, acts, answerValue, divTask, quotientOf, remPairs, revealsAnswer, storyTexts, type DivTask } from '../../../engine/math/writeDivision';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { game, newDivPiece, readDivState, type DivState } from './WriteDivision.game';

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
const st = (box: { state: State }) => box.state as DivState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newDivPiece(level, seed) as unknown as State;
function slotState(level: number, seed: number, slot: number, task?: DivTask): State {
  return { ...newDivPiece(level, seed), done: slot, task: task ?? divTask(level, seed, slot), fresh: false } as unknown as State;
}
const hint = (n: number) => {
  for (let k = 0; k < n; k++) fireEvent.click(btn('提示'));
};
const press = (label: string, n: number) => {
  for (let k = 0; k < n; k++) fireEvent.click(btn(label));
};
const confirm = (v: string | number) => {
  if (document.querySelector('.choice.is-selected')) fireEvent.click(btn('重新選'));
  pick(v);
  fireEvent.click(btn('確定'));
};

/**
 * What a screen reader or 點擊朗讀 could give outside the answer options and
 * the question (each text node, accessible name and speech text).
 */
function exposed(container: HTMLElement): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices, .wd__ask').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
const leaks = (t: DivTask, parts: string[]) => parts.some((p) => revealsAnswer(t, p));
const inBasket = (c: HTMLElement) => c.querySelectorAll('.pk-basket .pk-item').length;
const onPlates = (c: HTMLElement) => [...c.querySelectorAll('.pk-plate')].map((p) => p.querySelectorAll('.pk-item').length);
const status = (c: HTMLElement) => c.querySelector('.wd__status')?.textContent ?? '';
const eqSpeak = (c: HTMLElement) => [...c.querySelectorAll('.wd-eq')].map((e) => e.getAttribute('data-speak'));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('寫成除法 (write-division)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('write-division');
    expect(game.levels).toHaveLength(4);
    const pickLevel = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pickLevel({})).toBe(0);
    // 裝一裝、分一分 is not a gate
    expect(pickLevel({ I5: 5, I6: 5, I7: 5, I8: 5 })).toBe(0);
    expect(pickLevel({ I13: 1 })).toBe(0);
    expect(pickLevel({ I13: 2 })).toBe(1);
    expect(pickLevel({ I13: 2, I14: 2 })).toBe(2);
    expect(pickLevel({ I13: 2, I14: 2, I15: 2 })).toBe(3);
    expect(pickLevel({ I13: 2, I14: 2, I15: 2 }, (id) => (id === 'I15' ? 'practice' : 'emerging'))).toBe(2);
  });

  it('平分寫成除法: 18 strawberries, 3 frogs; 18 ÷ 3 = ?; 3 (the frogs) gets its observation; 5 shows five rounds; 6 fills in the blank', () => {
    const task: DivTask = { kind: 'share', thing: 'strawberry', d: 3, total: 18, options: ['3', '5', '6', '7'] };
    const { box, container } = mount({ state: slotState(0, 3, 0, task), level: 0 });
    expect(container.querySelectorAll('.pk-frog')).toHaveLength(3);
    expect(inBasket(container)).toBe(18);
    expect(container.querySelector('.wd-pic')?.getAttribute('data-speak')).toBe('18 顆草莓，平分給 3 隻青蛙。');
    expect(eqSpeak(container)).toEqual(['18 ÷ 3 = 幾？']);
    expect(container.querySelector('.wd-eqs__lead')?.textContent).toMatch(/寫成除法/);
    // back on the left, forward on the right
    const ops = [...container.querySelectorAll('.wd__ops button')].map((b) => b.getAttribute('data-speak'));
    expect(ops).toEqual(['拿回來', '發一圈']);
    press('發一圈', 2);
    expect(onPlates(container)).toEqual([2, 2, 2]);
    expect(status(container)).toMatch(/每隻青蛙都多了一顆。還可以再發一圈。/);
    expect(leaks(task, exposed(container))).toBe(false);
    confirm(3);
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('你選了 3 顆。3 是有幾隻青蛙；18 ÷ 3 要找的是每一隻青蛙分到幾顆。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['I13'], 'incorrect');
    expect(onPlates(container)).toEqual([2, 2, 2]);
    // 5 each: the board deals five rounds and says the basket still has some
    confirm(5);
    expect(onPlates(container)).toEqual([5, 5, 5]);
    expect(inBasket(container)).toBe(3);
    expect(status(container)).toMatch(/籃子裡還有，還可以再發一圈。/);
    expect(box.record).toHaveBeenCalledTimes(1);
    expect(leaks(task, exposed(container))).toBe(false);
    confirm(6);
    expect(box.record).toHaveBeenLastCalledWith(['I13'], 'supported');
    expect(onPlates(container)).toEqual([6, 6, 6]);
    expect(eqSpeak(container)).toEqual(['18 ÷ 3 = 6']);
    expect(container.querySelector('.wd__found-line')?.getAttribute('data-speak')).toBe('18 ÷ 3 = 6：18 顆平分給 3 隻青蛙，每隻 6 顆。6 × 3 = 18。');
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('分裝寫成除法: 裝一裝; 7 bags shows the seventh bag empty; hint 3 rings the basket; a right answer packs the rest', () => {
    const task: DivTask = { kind: 'pack', thing: 'cookie', d: 3, total: 18, options: ['3', '5', '6', '7'] };
    const { box, container } = mount({ state: slotState(1, 3, 0, task), level: 1 });
    press('裝一袋', 1);
    expect(container.querySelectorAll('.wd-bag')).toHaveLength(1);
    expect(container.querySelectorAll('.wd-bag .pk-item')).toHaveLength(3);
    confirm(7);
    expect(container.querySelectorAll('.wd-bag')).toHaveLength(7);
    expect(container.querySelectorAll('.wd-bag--short')).toHaveLength(1);
    expect(container.querySelectorAll('.wd-bag--short [data-empty]')).toHaveLength(3);
    expect(status(container)).toMatch(/最後一袋是空的。/);
    expect(box.say).toHaveBeenLastCalledWith('你選了 7 袋。7 袋、每袋 3 片要 21 片，可是只有 18 片：第 7 袋裝不滿。', 'hint');
    // 拿回來 takes the short bag back first
    press('拿回來', 1);
    expect(container.querySelectorAll('.wd-bag--short')).toHaveLength(0);
    expect(container.querySelectorAll('.wd-bag')).toHaveLength(6);
    press('拿回來', 3);
    hint(3);
    expect(container.querySelectorAll('.pk-group--ring')).toHaveLength(3);
    hint(1);
    expect(leaks(task, exposed(container))).toBe(false);
    confirm(6);
    expect(container.querySelectorAll('.wd-bag')).toHaveLength(6);
    expect(inBasket(container)).toBe(0);
    expect(btn('裝一袋').disabled).toBe(true);
    expect(container.querySelector('.wd__found-line')?.getAttribute('data-speak')).toMatch(/18 ÷ 3 = 6：每袋裝 3 片，可以裝 6 袋。3 × 6 = 18。/);
  });

  it('這個算式說的是哪一個故事？: two stories, one above the other; the other one gets its equation', () => {
    const task: DivTask = { kind: 'story', thing: 'strawberry', d: 4, total: 12, options: ['12÷3', '12÷4'], wrong: 'swap' };
    const { box, container } = mount({ state: slotState(1, 3, 2, task), level: 1 });
    expect(container.querySelector('.wd__ask')?.textContent).toMatch(/這個算式說的是哪一個故事？/);
    expect(eqSpeak(container)).toEqual(['12 ÷ 4 = 3']);
    expect(container.querySelector('.wd__ops')).toBeNull();
    expect(inBasket(container)).toBe(12);
    const labels = [...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'));
    expect(labels).toEqual([storyTexts(task).wrong, storyTexts(task).right]);
    hint(3);
    expect(container.querySelectorAll('.pk-group--ring')).toHaveLength(3);
    confirm('12÷3');
    expect(box.say).toHaveBeenLastCalledWith('你選的故事，寫成算式是 12 ÷ 3 = 4，不是 12 ÷ 4 = 3。', 'hint');
    confirm('12÷4');
    expect(box.record).toHaveBeenLastCalledWith(['I14'], 'supported');
    expect(container.querySelector('.wd__found-line')?.textContent).toBeTruthy();
  });

  it('用乘法算除法: 24 ÷ 6 beside 6 × ? = 24; hint 3 grows the flower bed; a multiplication story shows its equation only once found', () => {
    const task: DivTask = { kind: 'think', thing: 'strawberry', d: 6, total: 24, options: ['3', '4', '5', '6'] };
    const { box, container } = mount({ state: slotState(2, 3, 0, task), level: 2 });
    expect(eqSpeak(container)).toEqual(['24 ÷ 6 = 幾？', '6 × 幾 = 24？']);
    expect(container.querySelector('.wd-eqs--pair')).toBeTruthy();
    expect(container.querySelector('.pk-basket')).toBeNull();
    expect(container.querySelector('.tt-bed')).toBeNull();
    hint(3);
    expect(container.querySelectorAll('.tt-bed [data-row]')).toHaveLength(4);
    expect([...container.querySelectorAll('.tt-bed [data-tag]')].map((e) => e.textContent)).toEqual(['6', '12', '18', '24']);
    hint(1);
    expect(leaks(task, exposed(container))).toBe(false);
    confirm(5);
    expect(box.say).toHaveBeenLastCalledWith('你選了 5。6 × 5 = 30，不是 24。', 'hint');
    confirm(4);
    expect(eqSpeak(container)).toEqual(['24 ÷ 6 = 4', '6 × 4 = 24']);
    cleanup();

    const mul: DivTask = { kind: 'mul', thing: 'strawberry', d: 6, total: 24, options: ['10', '18', '24', '30'] };
    const m = mount({ state: slotState(2, 3, 2, mul), level: 2 });
    expect(eqSpeak(m.container)).toEqual([]);
    expect(m.container.querySelector('.wd-eqs__lead')?.textContent).toMatch(/要用乘法，還是除法/);
    confirm(10);
    expect(m.box.say).toHaveBeenLastCalledWith('你選了 10 顆。6 + 4 = 10；可是有 4 袋，每袋都是 6 顆。', 'hint');
    confirm(24);
    expect(eqSpeak(m.container)).toEqual(['6 × 4 = 24']);
  });

  it('餘數: 17 ÷ 5; 2 … 7 shows 7 left (還能再裝一袋嗎？); 4 … 3 shows the fourth bag short; 3 … 2 is found', () => {
    const task: DivTask = { kind: 'rem', thing: 'strawberry', d: 5, total: 17, options: remPairs(5, 3, 2).map(([a, b]) => `${a}…${b}`) };
    const { box, container } = mount({ state: slotState(3, 3, 0, task), level: 3 });
    expect(eqSpeak(container)).toEqual(['17 ÷ 5 = 幾 … 幾？'.replace('幾 … 幾', '幾 餘 幾')]);
    expect(container.querySelector('.wd-eqs__note')?.textContent).toMatch(/叫做餘數/);
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['2 餘 7', '3 餘 2', '3 餘 3', '4 餘 3']);
    confirm('2…7');
    expect(container.querySelectorAll('.wd-bag')).toHaveLength(2);
    expect(inBasket(container)).toBe(7);
    expect(status(container)).toMatch(/還能再裝一袋嗎？/);
    expect(box.say).toHaveBeenLastCalledWith('你選了 2 … 7。裝 2 袋，籃子裡還有 7 顆。7 顆比 5 顆多，還能再裝一袋嗎？', 'hint');
    // 裝一袋 still works from there
    press('裝一袋', 1);
    expect(inBasket(container)).toBe(2);
    confirm('4…3');
    expect(container.querySelectorAll('.wd-bag')).toHaveLength(4);
    expect(container.querySelectorAll('.wd-bag--short .pk-item')).toHaveLength(2);
    expect(container.querySelectorAll('.wd-bag--short [data-empty]')).toHaveLength(3);
    // the 2 left went into that bag: nothing is counted twice
    expect(inBasket(container)).toBe(0);
    expect(status(container)).toMatch(/最後一袋裝不滿。/);
    expect(leaks(task, exposed(container))).toBe(false);
    confirm('3…2');
    expect(box.record.mock.calls.map((c) => c[1])).toEqual(['incorrect', 'supported']);
    expect(container.querySelectorAll('.wd-bag--short')).toHaveLength(0);
    expect(eqSpeak(container)).toEqual(['17 ÷ 5 = 3 … 2']);
    expect(container.querySelector('.wd__found-line')?.getAttribute('data-speak')).toBe('17 ÷ 5 = 3 … 2：裝滿 3 袋，剩下 2 顆。2 是餘數，比 5 小。');
    // the equation with its remainder stays on one line
    expect([...container.querySelectorAll('.wd__found-line .pk-eq .sr-only')].map((e) => e.textContent)[0]).toBe('17 ÷ 5 = 3 … 2：');
  });

  it('motion: new bags drop in once with motion on; with motion off they simply appear', () => {
    const task: DivTask = { kind: 'pack', thing: 'cookie', d: 2, total: 10, options: ['2', '4', '5', '6'] };
    const on = mount({ state: slotState(1, 3, 0, task), level: 1 });
    press('裝一袋', 1);
    expect(on.container.querySelectorAll('.wd-bag[data-new]')).toHaveLength(1);
    on.unmount();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const off = mount({ state: slotState(1, 3, 0, task), level: 1 });
    press('裝一袋', 1);
    expect(off.container.querySelectorAll('.wd-bag')).toHaveLength(1);
    expect(off.container.querySelectorAll('[data-new]')).toHaveLength(0);
  });

  it('does not expose the answer before it is found: every rung, hints 1–4, before, while and after acting, and after a wrong answer', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21, 40, 77]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          const where = `${level}/${slot}/${seed}`;
          for (let h = 0; h <= 4; h++) {
            if (h > 0) fireEvent.click(btn('提示'));
            if (acts(t) && h === 2) press(t.kind === 'share' ? '發一圈' : '裝一袋', 1);
            if (acts(t) && h === 4) press(t.kind === 'share' ? '發一圈' : '裝一袋', quotientOf(t));
            expect(leaks(t, exposed(container)), `${where} hint ${h}: ${exposed(container).join(' | ')}`).toBe(false);
          }
          for (const v of t.options.filter((o) => o !== answerValue(t))) {
            confirm(v);
            expect(leaks(t, exposed(container)), `${where} wrong ${v}: ${exposed(container).join(' | ')}`).toBe(false);
          }
          // nothing the host said gives it away either
          expect(leaks(t, box.say.mock.calls.map((c) => String(c[0]))), where).toBe(false);
          unmount();
        }
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < DIV_PIECE; i++) {
        const t = st(box).task;
        confirm(answerValue(t));
        expect(box.record).toHaveBeenLastCalledWith(DIV_SKILLS[level], 'independent');
        fireEvent.click(btn(i === DIV_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(box.finishPiece.mock.calls[0][0]).toMatch(/÷/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readDivState(undefined)).toBeNull();
    expect(readDivState({ v: 1, task: { kind: 'divide' } })).toBeNull();
    const ok = newDivPiece(3, 5) as unknown as Record<string, unknown>;
    expect(readDivState(ok)).not.toBeNull();
    expect(readDivState({ ...ok, level: 1 })).toBeNull(); // a remainder task is not rung 1
    expect(readDivState({ ...ok, hint: 6 })).toBeNull();
    expect(readDivState({ ...ok, steps: 12 })).toBeNull();
    expect(readDivState({ ...ok, over: 'yes' })).toBeNull();
    expect(readDivState({ ...ok, last: 'jump' })).toBeNull();
    mount({ state: { v: 1, task: { kind: 'share', d: 'x' } }, level: 0 });
    expect(screen.getAllByRole('radio')).toHaveLength(4);
  });
});
