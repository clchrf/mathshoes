import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { THOU_PIECE, THOU_SKILLS, answerValue, digitsOf, namesNumber, numberName, thouTask, type ThouTask } from '../../../engine/math/thousands';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { rightAnswers } from '../levels';
import { game, newThouPiece, readThouState, type ThouState } from './Thousands.game';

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
const st = (box: { state: State }) => box.state as ThouState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newThouPiece(level, seed) as unknown as State;
/** A state on `level` whose current task is `task` (or slot `slot`'s task). */
function slotState(level: number, seed: number, slot: number, task?: ThouTask): State {
  const t = task ?? thouTask(level, seed, slot);
  const work = t.kind === 'unpack' ? { th: t.thousands, h: 0, t: 0, o: 0 } : t.kind === 'pack' && !t.bills ? { ...t.start } : t.kind === 'build' ? { th: 0, h: 0, t: 0, o: 0 } : null;
  return { ...newThouPiece(level, seed), done: slot, task: t, work, fresh: false } as unknown as State;
}
const count = (c: HTMLElement, place: string) => c.querySelectorAll(`.tw-body--${place} .tw-layer:not(.tw-layer--reserve) [data-piece="${place}"]`).length;
const digitRow = (c: HTMLElement) => ['th', 'h', 't', 'o'].map((k) => c.querySelector(`[data-digit="${k}"]`)?.textContent ?? '').join('|');
/** Build `n` with the steppers (放一個千 … 放一個一). */
function build(n: number) {
  const d = digitsOf(n);
  const name = { th: '千', h: '百', t: '十', o: '一' } as const;
  for (const k of ['th', 'h', 't', 'o'] as const) for (let i = 0; i < d[k]; i++) fireEvent.click(btn(`放一個${name[k]}`));
}

/**
 * What a screen reader or 點擊朗讀 could give, outside the answer options:
 * each text node, accessible name and speech text on its own. The number the
 * child hears (write, build) is the task itself and is taken out.
 */
function exposed(container: HTMLElement, t: ThouTask): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  // the options, and the table's headings (千位、十位 are places, not numbers)
  clone.querySelectorAll('.choices, .tw-head').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('p, h2, li, legend, label, button, [data-part], .tw-cell, .tw-side').forEach((e) => parts.push((e.textContent ?? '').replace(/[\u3105-\u3129ˊˇˋ˙]/g, '')));
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return t.kind === 'write' || t.kind === 'build' ? parts.map((p) => p.split(numberName(t.n)).join(' ')) : parts;
}
function leaks(t: ThouTask, parts: string[]) {
  if (t.kind === 'compare') return parts.some((p) => /(左邊|右邊)比較大|一樣大/.test(p));
  return namesNumber(
    parts.filter((p) => p.trim().length > 1 || /\d/.test(p)),
    Number(answerValue(t)),
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('千的倉庫 (thousands)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('thousands');
    expect(game.levels).toHaveLength(4);
    const pickLevel = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pickLevel({})).toBe(0);
    expect(pickLevel({ E7: 1 })).toBe(0);
    expect(pickLevel({ E7: 2 })).toBe(1);
    expect(pickLevel({ E7: 2, E8: 2 })).toBe(2);
    expect(pickLevel({ E7: 2, E8: 2, E9: 2 })).toBe(3);
    expect(pickLevel({ E7: 2, E8: 2 }, (id) => (id === 'E8' ? 'practice' : 'emerging'))).toBe(1);
    expect(game.pickLevel?.(() => 'emerging', (id) => rightAnswers({ E7: { supported: 2, firstTry: 2 } }[id]))).toBe(1);
  });

  it('拆開一個千: 拆開 on the left, 裝一箱 on the right; a cube becomes ten hundred-squares, and back; still independent', () => {
    const { box, container } = mount({ state: slotState(0, 3, 0), level: 0 });
    const t = st(box).task;
    if (t.kind !== 'unpack') throw new Error('slot 0 takes a thousand apart');
    const order = [...container.querySelectorAll('.tw__tool-buttons button')].map((b) => b.getAttribute('data-speak'));
    expect(order).toEqual(['拆開一個千', '裝一箱']);
    expect(count(container, 'th')).toBe(1);
    expect(btn('裝一箱').disabled).toBe(true);
    fireEvent.click(btn('拆開一個千'));
    expect(count(container, 'th')).toBe(0);
    expect(count(container, 'h')).toBe(10);
    expect(container.querySelector('.tw__note')?.textContent).toMatch(/一個千拆開，變成十個百/);
    fireEvent.click(btn('裝一箱'));
    expect(st(box).work).toEqual({ th: 1, h: 0, t: 0, o: 0 });
    const values = [...container.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((r) => Number(r.value));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    pick(10);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['E7'], 'independent');
    expect(container.querySelector('.tw__equation')?.textContent).toMatch(/100×10＝1000/);
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('三千零五 written 305: the stage shows 305 in the table (three hundreds, not thousands), recorded once, no 答錯', () => {
    const task: ThouTask = { kind: 'write', n: 3005, options: [305, 3005, 3050, 3500] };
    const { box, container } = mount({ state: slotState(1, 3, 2, task), level: 1 });
    expect(count(container, 'th') + count(container, 'h')).toBe(0);
    pick(305);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('你選的 305，是 3 個百、5 個一，念成三百零五。我說的是「三千零五」。', 'hint');
    expect(box.record).toHaveBeenCalledTimes(1);
    expect(box.record).toHaveBeenLastCalledWith(['E8'], 'incorrect');
    // the chosen number in the table: its digits under 百位、十位、個位, its pieces above them
    expect(digitRow(container)).toBe('|3|0|5');
    expect(container.querySelector('.tw-caption[data-row="chosen"]')?.textContent).toMatch(/你選的/);
    expect(count(container, 'h')).toBe(3);
    expect(count(container, 'th')).toBe(0);
    expect(container.querySelector('.choice.is-retry')).not.toBeNull();
    fireEvent.click(btn('重新選'));
    pick(3005);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['E8'], 'supported');
    expect(digitRow(container)).toBe('3|0|0|5');
    expect(count(container, 'th')).toBe(3);
  });

  it('裝數字: a stepper per column, 拿走 on the left, 放 on the right; a missing piece shows what was built', () => {
    const task: ThouTask = { kind: 'build', n: 4050 };
    const { box, container } = mount({ state: slotState(1, 3, 1, task), level: 1 });
    const labels = [...container.querySelectorAll('.tw__steppers button')].map((b) => b.getAttribute('data-speak'));
    expect(labels).toEqual(['拿走一個千', '放一個千', '拿走一個百', '放一個百', '拿走一個十', '放一個十', '拿走一個一', '放一個一']);
    expect(btn('確定').disabled).toBe(true);
    // 再想想 keeps its place in the row from the start, unseen
    expect(container.querySelector('.tw__mark')?.className).toMatch(/tw__mark--off/);
    build(450);
    expect(count(container, 'h')).toBe(4);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.record).toHaveBeenLastCalledWith(['E8'], 'incorrect');
    expect(digitRow(container)).toBe('|4|5|0');
    expect(container.querySelector('.tw__mark')?.textContent).toMatch(/再想想/);
    expect(container.querySelector('.tw__mark')?.className).not.toMatch(/tw__mark--off/);
    expect(btn('確定').disabled).toBe(true);
    fireEvent.click(btn('全部拿走'));
    build(4050);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(['E8'], 'supported');
  });

  it('read, hint 3 frames the empty columns; compare: 左邊｜一樣大｜右邊 in that order, the two tables only after a hint or an answer', () => {
    const read: ThouTask = { kind: 'read', n: 2010, options: [210, 2001, 2010, 2100] };
    const a = mount({ state: slotState(1, 3, 0, read), level: 1 });
    for (let h = 1; h <= 3; h++) fireEvent.click(btn('提示'));
    expect([...a.container.querySelectorAll('.tw-body--empty')].map((e) => e.getAttribute('data-place'))).toEqual(['h', 'o']);
    a.unmount();
    const cmp: ThouTask = { kind: 'compare', left: 999, right: 1000, words: false, answer: 'right' };
    const { box, container } = mount({ state: slotState(2, 3, 1, cmp), level: 2 });
    expect([...container.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((r) => r.value)).toEqual(['left', 'same', 'right']);
    expect(container.querySelector('.tw-table--waiting')).not.toBeNull();
    pick('left');
    fireEvent.click(btn('確定'));
    expect(container.querySelector('.tw-table--waiting')).toBeNull();
    expect(box.say.mock.lastCall?.[0]).toMatch(/你選了「左邊」/);
    fireEvent.click(btn('重新選'));
    pick('right');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['E9'], 'supported');
  });

  it('一萬: 9999 再多 1 ends with ten cubes in the thousands column; hint 4 shows ten ones framed', () => {
    const task: ThouTask = { kind: 'step', from: 9999, by: 1, dir: 1, answer: 10000, options: [1000, 9990, 10000] };
    const { box, container } = mount({ state: slotState(3, 3, 1, task), level: 3 });
    expect(container.querySelector('[data-part="sign"]')?.textContent).toMatch(/再多 1 個一/);
    for (let h = 1; h <= 4; h++) fireEvent.click(btn('提示'));
    expect(count(container, 'o')).toBe(10);
    expect(container.querySelector('.tw-body--o .tw-ten--full')).not.toBeNull();
    pick(10000);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['E10'], 'supported');
    expect(count(container, 'th')).toBe(10);
    expect(count(container, 'o')).toBe(0);
  });

  it('with motion off, pieces appear without coming in', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const { container } = mount({ state: slotState(0, 3, 0), level: 0 });
    fireEvent.click(btn('拆開一個千'));
    expect(count(container, 'h')).toBe(10);
    expect(container.querySelector('.m-arrive')).toBeNull();
  });

  it('does not expose the answer before it is found, even with hints 1–4 open', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21, 40]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          const where = `${level}/${slot}/${seed} ${JSON.stringify(t)}`;
          expect(leaks(t, exposed(container, t)), `${where}: ${exposed(container, t).join(' | ')}`).toBe(false);
          for (let h = 1; h <= 4; h++) {
            fireEvent.click(btn('提示'));
            expect(leaks(t, exposed(container, t)), `${where} hint ${h}: ${exposed(container, t).join(' | ')}`).toBe(false);
          }
          unmount();
        }
  });

  it('the picture is one image whose name lists the pieces by kind, without a total', () => {
    for (const level of [0, 1, 2, 3]) {
      const { container, unmount, box } = mount({ state: at(level, 4), level });
      const board = container.querySelector('.tw-board')!;
      expect(board.getAttribute('role')).toBe('img');
      const label = board.getAttribute('aria-label')!;
      expect(board.getAttribute('data-speak')).toBe(label);
      const t = st(box).task;
      if (t.kind === 'read' || t.kind === 'unpack' || (t.kind === 'pack' && !t.bills)) expect(label).toMatch(/^位值表裡有 (\d+ 個[千百十一]、?)+。$/);
      unmount();
    }
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < THOU_PIECE; i++) {
        const t = st(box).task;
        if (t.kind === 'build') {
          build(t.n);
          fireEvent.click(btn('確定'));
        } else {
          pick(answerValue(t));
          fireEvent.click(btn('確定'));
        }
        expect(box.record).toHaveBeenLastCalledWith(THOU_SKILLS[level], 'independent');
        fireEvent.click(btn(i === THOU_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readThouState(undefined)).toBeNull();
    expect(readThouState({ v: 1, task: { kind: 'rob' } })).toBeNull();
    const ok = slotState(0, 5, 1) as Record<string, unknown>;
    expect(readThouState(ok)).not.toBeNull();
    const t = (ok as unknown as ThouState).task;
    if (t.kind !== 'pack') throw new Error('slot 1 packs');
    expect(readThouState({ ...ok, work: { ...t.start, h: t.start.h + 1 } })).toBeNull(); // packing keeps the value
    expect(readThouState({ ...ok, work: { th: t.start.th + 1, h: t.start.h - 10, t: 0, o: 0 } })).not.toBeNull();
    expect(readThouState({ ...ok, level: 1 })).toBeNull(); // packing is not reading
    expect(readThouState({ ...ok, work: null })).toBeNull();
    mount({ state: { v: 1, task: { kind: 'read', n: 'x' } }, level: 1 });
    expect(screen.getAllByRole('radio').length).toBeGreaterThanOrEqual(3);
  });
});
