import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { GROUPS_PIECE, GROUPS_SKILLS, answerValue, askText, groupsTask, type GroupsTask } from '../../../engine/math/equalGroups';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { game, newGroupsPiece, readGroupsState, type GroupsState } from './EqualGroups.game';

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
const st = (box: { state: State }) => box.state as GroupsState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newGroupsPiece(level, seed) as unknown as State;
function slotState(level: number, seed: number, slot: number, task?: GroupsTask): State {
  return { ...newGroupsPiece(level, seed), done: slot, task: task ?? groupsTask(level, seed, slot), fresh: false } as unknown as State;
}
const hint = (n: number) => {
  for (let k = 0; k < n; k++) fireEvent.click(btn('提示'));
};

/**
 * What a screen reader or 點擊朗讀 could give outside the answer options and
 * the question (each text node, accessible name and speech text).
 */
function exposed(container: HTMLElement): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices, .eg__ask').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
const has = (text: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text);
/** Some text gives the answer away. */
function leaks(t: GroupsTask, parts: string[]): boolean {
  return parts.some((p) => {
    switch (t.kind) {
      case 'count':
      case 'product':
        return has(p, t.g.size * t.g.count);
      case 'write':
        return p.includes(`${t.g.size} × ${t.g.count}`) || has(p, t.g.size * t.g.count);
      case 'times':
        return has(p, t.small * t.times);
      case 'turn':
        return /一樣多|沒有變/.test(p.replace(askText(t), ''));
      case 'swap':
        return new RegExp(`${t.rows} × ${t.per}\\s*(=|是)\\s*${t.rows * t.per}`).test(p);
    }
  });
}
const tags = (container: HTMLElement) => [...container.querySelectorAll('[data-total], [data-tag]')].map((e) => e.textContent);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('一雙一雙 (equal-groups)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('equal-groups');
    expect(game.levels).toHaveLength(4);
    const pickLevel = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pickLevel({})).toBe(0);
    // adding is not a gate
    expect(pickLevel({ D1: 5, D2: 5 })).toBe(0);
    expect(pickLevel({ I1: 1 })).toBe(0);
    expect(pickLevel({ I1: 2 })).toBe(1);
    expect(pickLevel({ I1: 2, I2: 2 })).toBe(2);
    expect(pickLevel({ I1: 2, I2: 2, I3: 2 })).toBe(3);
    expect(pickLevel({ I1: 2, I2: 2, I3: 2 }, (id) => (id === 'I3' ? 'practice' : 'emerging'))).toBe(2);
  });

  it('幾個幾個數: three boxed pairs, the words say 3 雙鞋，每雙 2 隻; 3 (the groups) gets its observation; hint 3 writes 2、4、? under the pairs', () => {
    const task: GroupsTask = { kind: 'count', g: { thing: 'shoe', size: 2, count: 3 }, options: [3, 5, 6, 8] };
    const { box, container } = mount({ state: slotState(0, 3, 0, task), level: 0 });
    expect(container.querySelectorAll('.eg-group')).toHaveLength(3);
    expect(container.querySelectorAll('.eg-group .eg-thing--shoe')).toHaveLength(3);
    expect(container.querySelector('.eg-pic')?.getAttribute('data-speak')).toBe('3 雙鞋，每雙 2 隻。');
    expect(container.querySelector('.eg-pic__caption')?.textContent).toMatch(/3 雙鞋，每雙 2 隻/);
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['3 隻', '5 隻', '6 隻', '8 隻']);
    expect(tags(container).filter(Boolean)).toEqual([]);
    pick(3);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('你選了 3 隻。3 是有幾雙；每雙有 2 隻，要數的是一共有幾隻鞋。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['I1'], 'incorrect');
    expect(container.querySelector('.choice__mark')?.textContent).toMatch(/再想想/);
    hint(3);
    expect(tags(container).filter(Boolean)).toEqual(['2', '4', '?']);
    expect(container.querySelector('.eg-pic > p.sr-only')?.textContent).toBe('數到第 1 雙是 2 隻，數到第 2 雙是 4 隻。');
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(6);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['I1'], 'supported');
    expect(tags(container).filter(Boolean)).toEqual(['2', '4', '6']);
    expect(container.querySelector('.eg__found-line')?.textContent).toMatch(/兩個兩個數：2、4、6。3 雙鞋，一共 6 隻鞋。/);
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('寫成乘法: three equations by value, in the textbook order; 3 + 4 = 7 gets its observation; 4 × 3 is never offered', () => {
    const task: GroupsTask = { kind: 'write', g: { thing: 'egg', size: 3, count: 4 }, options: ['p:3:4', 'x:3:4', 'x:3:5'] };
    const { box, container } = mount({ state: slotState(1, 3, 0, task), level: 1 });
    expect(container.querySelectorAll('.eg-group--egg')).toHaveLength(4);
    expect(container.querySelectorAll('.eg-group--egg')[0].querySelectorAll('[data-egg]')).toHaveLength(3);
    const labels = [...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'));
    expect(labels).toEqual(['3 + 4 = 7', '3 × 4 = 12', '3 × 5 = 15']);
    expect(labels.some((l) => l?.startsWith('4 ×'))).toBe(false);
    pick('p:3:4');
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 3 + 4 = 7。3 + 4 是把 3 和 4 合起來；圖上有 4 盒，每盒都有 3 顆，是 4 個 3。', 'hint');
    hint(4);
    expect(container.querySelector('.pond-hint__text')?.textContent).toMatch(/乘號前面寫 3。乘號後面要寫幾呢？/);
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick('x:3:4');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['I2'], 'supported');
    expect(container.querySelector('.eg__found-line')?.textContent).toMatch(/4 盒、每盒 3 顆，是 4 個 3，寫成 3 × 4 = 12。/);
  });

  it('幾倍: the small frog jumped, the big frog waits at the start; 5 (2 + 3) gets its observation; hint 3 draws 3 dashed copies, 2、4、?', () => {
    const task: GroupsTask = { kind: 'times', small: 2, times: 3, options: [5, 6, 8] };
    const { box, container } = mount({ state: slotState(2, 3, 0, task), level: 2 });
    expect(container.querySelector('.eg-frogs')?.getAttribute('aria-label')).toBe('上面一排是小青蛙：從最左邊的格子跳了 2 格。下面一排是大青蛙：還在最左邊的格子。');
    expect(container.querySelectorAll('[data-frog="small"] [data-crossed]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-copy]')).toHaveLength(0);
    pick(5);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 5 格。比 2 格多 3 格是 5 格；3 倍是 3 個 2 格接起來。', 'hint');
    hint(3);
    expect(container.querySelectorAll('[data-copy]')).toHaveLength(3);
    expect(tags(container)).toEqual(['2', '4', '?']);
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(6);
    fireEvent.click(btn('確定'));
    expect(tags(container)).toEqual(['2', '4', '6']);
    expect(container.querySelectorAll('[data-frog="big"] [data-crossed]')).toHaveLength(6);
    expect(container.querySelector('.eg__found-line')?.textContent).toMatch(/2 的 3 倍是 3 個 2：2、4、6。大青蛙跳 6 格，寫成 2 × 3 = 6。/);
  });

  it('轉一轉: 3 排、每排 4 顆 turns into 4 排、每排 3 顆 (the turn plays once with motion); options 變少了｜一樣多｜變多了', () => {
    const task: GroupsTask = { kind: 'turn', rows: 3, per: 4 };
    const { box, container } = mount({ state: slotState(3, 3, 0, task), level: 3 });
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['變少了', '一樣多', '變多了']);
    const array = () => container.querySelector('.eg-array')!;
    expect(array().getAttribute('data-speak')).toBe('圓球排成 3 排，每排 4 顆。');
    expect(container.querySelectorAll('[data-ball]')).toHaveLength(12);
    expect(container.querySelectorAll('[data-row]')).toHaveLength(3);
    expect(container.querySelector('[data-spin]')).toBeNull();
    fireEvent.click(btn('轉一轉'));
    expect(st(box).turned).toBe(true);
    expect(array().getAttribute('data-speak')).toBe('圓球排成 4 排，每排 3 顆。');
    expect(container.querySelectorAll('[data-row]')).toHaveLength(4);
    expect(container.querySelectorAll('[data-ball]')).toHaveLength(12);
    expect(container.querySelector('[data-spin]')?.getAttribute('data-spin')).toBe('turn');
    expect(btn('轉回來')).not.toBeNull();
    pick('more');
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了變多了。轉一轉的時候，沒有放進新的圓球；轉一轉以後是 4 排，每排 3 顆。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['I4'], 'incorrect');
    hint(3);
    expect(tags(container)).toEqual(['3', '6', '9', '?']);
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick('same');
    fireEvent.click(btn('確定'));
    expect(container.querySelector('.eg__found-line')?.textContent).toMatch(/是 4 × 3 = 12；.*是 3 × 4 = 12。一樣多。/);
  });

  it('轉一轉 with motion off: the rows simply change, nothing spins', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const { container } = mount({ state: slotState(3, 3, 0, { kind: 'turn', rows: 2, per: 5 }), level: 3 });
    fireEvent.click(btn('轉一轉'));
    expect(container.querySelectorAll('[data-row]')).toHaveLength(5);
    expect(container.querySelector('[data-spin]')).toBeNull();
  });

  it('a swap: 4 × 3 = 12 is given, 3 × 4 is asked; 7 (3 + 4) gets its observation', () => {
    const task: GroupsTask = { kind: 'swap', rows: 3, per: 4, options: [7, 12, 15] };
    const { box, container } = mount({ state: slotState(3, 3, 1, task), level: 3 });
    expect(container.querySelector('.eg__ask')?.textContent).toMatch(/4 × 3 = 12。3 × 4 是多少？/);
    pick(7);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 7。3 + 4 = 7；3 × 4 是 4 個 3。', 'hint');
    fireEvent.click(btn('轉一轉'));
    hint(4);
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(12);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['I4'], 'supported');
  });

  it('does not expose the answer before it is found, even with hints 1–4 open and the array turned', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21, 40, 77]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          const where = `${level}/${slot}/${seed}`;
          for (let h = 0; h <= 4; h++) {
            if (h > 0) fireEvent.click(btn('提示'));
            if (h === 2 && (t.kind === 'turn' || t.kind === 'swap')) fireEvent.click(btn('轉一轉'));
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
      for (let i = 0; i < GROUPS_PIECE; i++) {
        const t = st(box).task;
        pick(answerValue(t));
        fireEvent.click(btn('確定'));
        expect(box.record).toHaveBeenLastCalledWith(GROUPS_SKILLS[level], 'independent');
        fireEvent.click(btn(i === GROUPS_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readGroupsState(undefined)).toBeNull();
    expect(readGroupsState({ v: 1, task: { kind: 'drill' } })).toBeNull();
    const ok = newGroupsPiece(2, 5) as unknown as Record<string, unknown>;
    expect(readGroupsState(ok)).not.toBeNull();
    expect(readGroupsState({ ...ok, level: 1 })).toBeNull(); // 倍 is not rung 1
    expect(readGroupsState({ ...ok, hint: 6 })).toBeNull();
    expect(readGroupsState({ ...ok, turned: 'yes' })).toBeNull();
    mount({ state: { v: 1, task: { kind: 'count', g: 'x' } }, level: 0 });
    expect(screen.getAllByRole('radio')).toHaveLength(4);
  });
});
