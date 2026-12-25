import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { PRACTICE_ROWS, TIMES_PIECE, TIMES_SKILLS, answerValue, practiceTask, timesTask, type TimesTask } from '../../../engine/math/timesTables';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { game, newTimesPiece, readTimesState, type TimesState } from './TimesTables.game';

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
const st = (box: { state: State }) => box.state as TimesState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
function slotState(level: number, seed: number, slot: number, task: TimesTask, row: number | 'mix' | null = null): State {
  return { ...newTimesPiece(level, seed), done: slot, task, row, fresh: false } as unknown as State;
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
  clone.querySelectorAll('.choices, .tt__ask').forEach((e) => e.remove());
  const parts: string[] = [];
  // the table as a screen reader reads it: cell by cell, each cell's spans joined (3×9=27)
  clone.querySelectorAll('td, th, caption').forEach((e) => parts.push(e.textContent ?? ''));
  clone.querySelectorAll('td[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  clone.querySelectorAll('table').forEach((e) => e.remove());
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
/**
 * Some text gives the answer away. Other facts (a table cell 3 × 9 = 27, a
 * question 6 × 4 是多少) are not the answer, even when one of their numbers is
 * the product; an equation whose result is the product is, except the mirror
 * task's clue b × a = p (shown on purpose; a × b = p must not show).
 */
function leaks(t: TimesTask, parts: string[]): boolean {
  const p = t.a * t.b;
  const eq = /(\d+)\s*×\s*(\d+)\s*(?:=|是)\s*(\d+)/g;
  return parts.some((x) => {
    for (const [, f, k, v] of x.matchAll(eq)) if (Number(v) === p && !(t.kind === 'mirror' && Number(f) === t.b && Number(k) === t.a)) return true;
    const rest = x.replace(eq, ' ').replace(/\d+\s*×\s*\d+/g, ' ');
    return new RegExp(`(?<!\\d)${p}(?!\\d)`).test(rest);
  });
}
const tags = (container: HTMLElement) => [...container.querySelectorAll('[data-tag]')].map((e) => e.textContent);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('乘法花圃 (times-tables)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('times-tables');
    expect(game.levels).toHaveLength(4);
    const pickLevel = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pickLevel({})).toBe(0);
    expect(pickLevel({ I1: 5, I2: 5, I4: 5 })).toBe(0);
    expect(pickLevel({ I9: 1 })).toBe(0);
    expect(pickLevel({ I9: 2 })).toBe(1);
    expect(pickLevel({ I9: 2, I10: 2 })).toBe(2);
    expect(pickLevel({ I9: 2, I10: 2, I11: 2 })).toBe(3);
    expect(pickLevel({ I9: 2, I10: 2, I11: 2 }, (id) => (id === 'I11' ? 'practice' : 'emerging'))).toBe(2);
  });

  it('2、5、10: 3 rows of 5 flowers, 5 × 3 asked; 8 (5 + 3) gets its observation; hint 3 writes 5、10、? at the row ends', () => {
    const task: TimesTask = { kind: 'skip', a: 5, b: 3, options: [8, 10, 15, 20] };
    const { box, container } = mount({ state: slotState(0, 3, 0, task), level: 0 });
    expect(container.querySelectorAll('[data-row]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-flower]')).toHaveLength(15);
    expect(container.querySelector('.tt-bed')?.getAttribute('data-speak')).toBe('3 排花，每排 5 朵。');
    expect(container.querySelector('.tt__ask')?.textContent).toMatch(/5 × 3 是多少？/);
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['8', '10', '15', '20']);
    expect(tags(container)).toEqual([]);
    pick(8);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('你選了 8。5 + 3 = 8；這裡有 3 排，每排都有 5 朵，是 3 個 5。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['I9'], 'incorrect');
    expect(container.querySelector('.choice__mark')?.textContent).toMatch(/再想想/);
    hint(3);
    expect(tags(container)).toEqual(['5', '10', '?']);
    expect(container.querySelector('.tt-bed > p.sr-only')?.textContent).toBe('數到第 1 排是 5 朵，數到第 2 排是 10 朵，最後一排是問號。');
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(15);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['I9'], 'supported');
    expect(tags(container)).toEqual(['5', '10', '15']);
    expect(container.querySelector('.tt__found-line')?.textContent).toMatch(/五個五個數：5、10、15。5 × 3 = 15，3 排花一共 15 朵。/);
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('用會的算不會的: 5 × 4 = 20 is given, 6 × 4 asked; 21 gets its observation; hint 3 boxes the first 5 of every row', () => {
    const task: TimesTask = { kind: 'derive', a: 6, b: 4, options: [21, 24, 28] };
    const { box, container } = mount({ state: slotState(1, 3, 0, task), level: 1 });
    expect(container.querySelector('.tt__ask')?.textContent).toMatch(/5 × 4 = 20。6 × 4 是多少？/);
    expect(container.querySelectorAll('[data-flower]')).toHaveLength(24);
    expect(container.querySelector('[data-box]')).toBeNull();
    pick(21);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 21。21 是 20 再多 1 朵；這裡每一排都多 1 朵，有 4 排。', 'hint');
    hint(3);
    expect([...container.querySelectorAll('[data-box]')].map((e) => e.getAttribute('data-box'))).toEqual(['0-5']);
    hint(1);
    expect(container.querySelector('.pond-hint__text')?.textContent).toMatch(/20 \+ 4 是多少？/);
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(24);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['I10'], 'supported');
  });

  it('9 = 10 − 1: hint 3 adds a dashed flower to every row and boxes ten', () => {
    const task: TimesTask = { kind: 'derive', a: 9, b: 3, options: [24, 27, 29] };
    const { container } = mount({ state: slotState(1, 3, 1, task), level: 1 });
    expect(container.querySelectorAll('[data-flower]')).toHaveLength(27);
    expect(container.querySelectorAll('[data-ghost]')).toHaveLength(0);
    hint(3);
    expect(container.querySelectorAll('[data-ghost]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-flower]')).toHaveLength(27);
    expect([...container.querySelectorAll('[data-box]')].map((e) => e.getAttribute('data-box'))).toEqual(['0-10']);
    expect(leaks(task, exposed(container))).toBe(false);
  });

  it('乘法表的規律: the 6 column is a real table, 6 × 7 is 「?」 (its speech is the question); hint 3 writes + 6 between the cells', () => {
    const task: TimesTask = { kind: 'step', a: 6, b: 7, options: [41, 42, 43] };
    const { box, container } = mount({ state: slotState(2, 3, 0, task), level: 2 });
    const table = container.querySelector('table')!;
    expect(table.querySelectorAll('th')).toHaveLength(1);
    expect(table.querySelector('th')?.textContent).toMatch(/6 的乘法/);
    expect(table.querySelectorAll('td')).toHaveLength(10);
    const asked = table.querySelector('td.is-asked')!;
    expect(asked.getAttribute('data-cell')).toBe('6x7');
    expect(asked.getAttribute('data-speak')).toBe('6 × 7 是多少？');
    expect(asked.textContent).toBe('6×7=?');
    expect(table.querySelector('td[data-cell="6x6"]')?.getAttribute('data-speak')).toBe('6 × 6 = 36');
    expect(container.querySelectorAll('[data-step]')).toHaveLength(0);
    pick(43);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 43。從 36 到 43，多了 7；6 的乘法，每往下一格都多 6。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['I11'], 'incorrect');
    hint(3);
    expect(container.querySelectorAll('[data-step]')).toHaveLength(9);
    hint(1);
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(42);
    fireEvent.click(btn('確定'));
    expect(table.querySelector('td.is-found')?.textContent).toBe('6×7=42');
    expect(container.querySelectorAll('[data-step]')).toHaveLength(0);
  });

  it('the mirror: two columns small → large, 3 × 4 = 12 shown, 4 × 3 asked; hint 3 frames the two cells', () => {
    const task: TimesTask = { kind: 'mirror', a: 4, b: 3, options: [7, 12, 16] };
    const { container } = mount({ state: slotState(2, 3, 3, task), level: 2 });
    expect([...container.querySelectorAll('th')].map((e) => e.textContent)).toEqual([expect.stringMatching(/3 的乘法/), expect.stringMatching(/4 的乘法/)]);
    expect(container.querySelector('td[data-cell="3x4"]')?.textContent).toBe('3×4=12');
    expect(container.querySelector('td.is-asked')?.getAttribute('data-cell')).toBe('4x3');
    hint(3);
    expect([...container.querySelectorAll('td.is-pair')].map((e) => e.getAttribute('data-cell')).sort()).toEqual(['3x4', '4x3']);
    hint(1);
    expect(leaks(task, exposed(container))).toBe(false);
  });

  it('自己選一排: a piece starts with 2 … 10 (small → large) and 混在一起; then four facts of that row; 換一排 goes back', () => {
    const { box, container } = mount({ state: newTimesPiece(3, 7) as unknown as State, level: 3 });
    const rows = [...container.querySelectorAll('.tt-rows button')].map((b) => b.getAttribute('data-speak'));
    expect(rows).toEqual(PRACTICE_ROWS.map(String));
    expect(btn('混在一起')).not.toBeNull();
    expect(container.querySelectorAll('input[type=radio]')).toHaveLength(0);
    fireEvent.click(btn('7'));
    expect(st(box).row).toBe(7);
    expect(st(box).task?.a).toBe(7);
    expect(container.querySelector('.tt-practice__row')?.textContent).toMatch(/7 的乘法/);
    // no picture until hint 3
    expect(container.querySelector('.tt-bed')).toBeNull();
    fireEvent.click(btn('換一排'));
    expect(st(box).row).toBeNull();
    expect(box.record).not.toHaveBeenCalled();
    fireEvent.click(btn('6'));
    const seen: number[] = [];
    for (let i = 0; i < TIMES_PIECE; i++) {
      const t = st(box).task!;
      expect(t.a).toBe(6);
      seen.push(t.b);
      if (i === 0) {
        hint(3);
        expect(container.querySelector('.tt-bed')).not.toBeNull();
        expect([...container.querySelectorAll('[data-box]')].map((e) => e.getAttribute('data-box'))).toEqual(['0-5']);
        hint(1);
        expect(leaks(t, exposed(container))).toBe(false);
      }
      pick(answerValue(t));
      fireEvent.click(btn('確定'));
      expect(box.record).toHaveBeenLastCalledWith(['I12'], i === 0 ? 'supported' : 'independent');
      fireEvent.click(btn(i === TIMES_PIECE - 1 ? '完成這一小段' : '下一個'));
    }
    expect(new Set(seen).size).toBe(4);
    expect(box.finishPiece).toHaveBeenCalledWith('6 的乘法，6 × 1 到 6 × 10 是 6、12、18、24、30、36、42、48、54、60。');
    // the next piece asks again
    expect(st(box).row).toBeNull();
    expect(st(box).task).toBeNull();
    expect(st(box).greet).toBe(true);
  });

  it('the leak check itself: another fact is not a leak, the product is', () => {
    const t: TimesTask = { kind: 'step', a: 3, b: 3, options: [8, 9, 10] };
    expect(leaks(t, ['3×9=27', '3 × 10 = 30', '3 × 3 是多少？', '每兩格中間寫著 + 3。'])).toBe(false);
    expect(leaks(t, ['3×3=9'])).toBe(true);
    expect(leaks(t, ['一共 9 朵'])).toBe(true);
    const m: TimesTask = { kind: 'mirror', a: 4, b: 3, options: [7, 12, 16] };
    expect(leaks(m, ['3×4=12', '3 × 4 = 12'])).toBe(false);
    expect(leaks(m, ['4×3=12'])).toBe(true);
    expect(leaks(m, ['是 12 朵'])).toBe(true);
  });

  it('does not expose the answer before it is found, with hints 1–4 open, on every rung', () => {
    const cases: Array<{ level: number; slot: number; task: TimesTask; row: number | 'mix' | null }> = [];
    for (const level of [0, 1, 2]) for (const slot of [0, 1, 2, 3]) for (const seed of [3, 8, 21, 40]) cases.push({ level, slot, task: timesTask(level, seed, slot), row: null });
    // 3 × 3 = 9: the cell 3 × 9 = 27 has a 9 in it, but it is another fact
    cases.push({ level: 2, slot: 0, task: { kind: 'step', a: 3, b: 3, options: [8, 9, 10] }, row: null });
    for (const row of [2, 3, 4, 5, 7, 8, 9, 10, 'mix' as const]) for (const slot of [0, 2]) cases.push({ level: 3, slot, task: practiceTask(row, 11, slot), row });
    for (const c of cases) {
      const { container, unmount, box } = mount({ state: slotState(c.level, 5, c.slot, c.task, c.row), level: c.level });
      const where = JSON.stringify(c.task);
      for (let h = 0; h <= 4; h++) {
        if (h > 0) fireEvent.click(btn('提示'));
        expect(leaks(c.task, exposed(container)), `${where} hint ${h}: ${exposed(container).join(' | ')}`).toBe(false);
      }
      expect(leaks(c.task, box.say.mock.calls.map((x) => String(x[0]))), where).toBe(false);
      unmount();
    }
  });

  it('a short piece is four tasks on rungs 0–2, then the shell gets the finding', () => {
    for (const level of [0, 1, 2]) {
      const { box, unmount } = mount({ state: newTimesPiece(level, 30 + level) as unknown as State, level });
      for (let i = 0; i < TIMES_PIECE; i++) {
        const t = st(box).task!;
        pick(answerValue(t));
        fireEvent.click(btn('確定'));
        expect(box.record).toHaveBeenLastCalledWith(TIMES_SKILLS[level], 'independent');
        fireEvent.click(btn(i === TIMES_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readTimesState(undefined)).toBeNull();
    expect(readTimesState({ v: 1, level: 0, task: { kind: 'drill' } })).toBeNull();
    const ok = newTimesPiece(2, 5) as unknown as Record<string, unknown>;
    expect(readTimesState(ok)).not.toBeNull();
    expect(readTimesState({ ...ok, level: 1 })).toBeNull(); // a pattern task is not rung 1
    expect(readTimesState({ ...ok, hint: 6 })).toBeNull();
    const r3 = newTimesPiece(3, 5) as unknown as Record<string, unknown>;
    expect(readTimesState(r3)).not.toBeNull();
    expect(readTimesState({ ...r3, row: 6 })).toBeNull(); // a row needs its task
    expect(readTimesState({ ...r3, row: 6, task: practiceTask(7, 5, 0) })).toBeNull(); // a 7 fact is not in the 6 row
    expect(readTimesState({ ...r3, row: 6, task: practiceTask(6, 5, 0) })).not.toBeNull();
    mount({ state: { v: 1, level: 0, task: { kind: 'skip', a: 'x' } }, level: 0 });
    expect(screen.getAllByRole('radio')).toHaveLength(4);
  });
});
