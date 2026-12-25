import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import {
  CALENDAR_PIECE,
  CALENDAR_SKILLS,
  answerValue,
  calendarTask,
  dateOptions,
  dateValue,
  dayOfValue,
  stripCards,
  weekdayOf,
  weekdayOptions,
  weekdayWord,
  type CalendarTask,
  type SampleMonth,
} from '../../../engine/math/calendar';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { game, newCalendarPiece, readCalendarState, type CalendarState } from './Calendar.game';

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

const MAY: SampleMonth = { month: 5, days: 31, first: 4 }; // 5 月 1 日 is a 星期四; 8 日 is a 星期四 in row 2
const btn = (speak: string) => document.querySelector<HTMLButtonElement>(`button[data-speak="${speak}"]`)!;
const st = (box: { state: State }) => box.state as CalendarState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newCalendarPiece(level, seed) as unknown as State;
function slotState(level: number, seed: number, slot: number, task?: CalendarTask): State {
  return { ...newCalendarPiece(level, seed), done: slot, task: task ?? calendarTask(level, seed, slot), fresh: false } as unknown as State;
}
const hint = (n: number) => {
  for (let k = 0; k < n; k++) fireEvent.click(btn('提示'));
};

/**
 * What a screen reader or 點擊朗讀 could give outside the material the child
 * reads (the answer options, the day cards, the month's title, header and
 * cells): each text node, accessible name and speech text.
 */
function exposed(container: HTMLElement): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices, .cal-strip, .cal-month th, .cal-month td, .cal-month__caption').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
const dayIn = (p: string, d: number) => new RegExp(`(?<!\\d)${d}\\s*日`).test(p);
/** Some exposed text gives the answer away. */
function leaks(t: CalendarTask, parts: string[]): boolean {
  const a = Number(answerValue(t));
  switch (t.kind) {
    case 'near': {
      const c = stripCards(t)[t.at + t.rel];
      return parts.some((p) => (t.ask === 'weekday' ? p.includes(weekdayWord(c.wd)) : dayIn(p, c.day)));
    }
    case 'date':
    case 'week':
      return parts.some((p) => dayIn(p, dayOfValue(a)));
    default:
      return parts.some((p) => p.includes(weekdayWord(a)) || p.includes(`「${weekdayWord(a).slice(2)}」`));
  }
}
/** The names the material itself has: a card, a header cell or a day cell says only what is printed on it. */
function materialNames(container: HTMLElement): string[] {
  const out: string[] = [];
  container.querySelectorAll('.cal-month td, .cal-month th, .cal-strip li, .choice').forEach((e) => out.push(e.textContent ?? '', e.getAttribute('aria-label') ?? '', e.getAttribute('data-speak') ?? ''));
  return out;
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('月曆 (calendar)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('calendar');
    expect(game.levels).toHaveLength(4);
    const pickLevel = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pickLevel({})).toBe(0);
    // the clock's skills are not a gate
    expect(pickLevel({ G6: 5, G7: 5, G11: 5 })).toBe(0);
    expect(pickLevel({ G14: 1 })).toBe(0);
    expect(pickLevel({ G14: 2 })).toBe(1);
    expect(pickLevel({ G14: 2, G15: 2 })).toBe(2);
    expect(pickLevel({ G14: 2, G15: 2, G16: 2 })).toBe(3);
    expect(pickLevel({ G14: 2, G15: 2, G16: 2 }, (id) => (id === 'G16' ? 'practice' : 'emerging'))).toBe(2);
  });

  it('明天是幾日？ the cards run earlier → later; 昨天 for 明天 gets its own observation; after 確定 the cards say 昨天 and 明天', () => {
    const task: CalendarTask = { kind: 'near', ask: 'day', rel: 1, day: 8, wd: 4, at: 1 };
    const { box, container } = mount({ state: slotState(0, 3, 0, task), level: 0 });
    expect([...container.querySelectorAll('.cal-strip li')].map((c) => c.getAttribute('data-speak'))).toEqual(['星期三，7 日', '星期四，8 日，今天', '星期五，9 日', '星期六，10 日']);
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['7 日', '8 日', '9 日', '10 日']);
    expect(container.querySelector('.cal-day--today .cal-sticker')).not.toBeNull();
    expect(materialNames(container).some((n) => /明天|昨天/.test(n))).toBe(false);
    pick(7);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('你選了 7 日。這是昨天：已經過去的那一天，在今天的左邊。明天還沒到，在今天的另一邊。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['G14'], 'incorrect');
    expect(container.querySelector('.choice__mark')?.textContent).toMatch(/再想想/);
    fireEvent.click(btn('重新選'));
    pick(9);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['G14'], 'supported');
    expect(container.querySelector('.cal__found-line')?.textContent).toMatch(/明天在今天的右邊：今天是 8 日，明天是 9 日/);
    expect([...container.querySelectorAll('[data-found]')].map((e) => e.getAttribute('data-found'))).toEqual(['昨天', '明天']);
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('哪一張是昨天？ the four cards are the options, left → right; hint 3 draws the arrow of time; no card says 昨天 before 確定', () => {
    const task: CalendarTask = { kind: 'near', ask: 'card', rel: -1, day: 15, wd: 2, at: 2 };
    const { box, container } = mount({ state: slotState(0, 3, 2, task), level: 0 });
    expect(container.querySelector('.cal-strip')).toBeNull();
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => (r as HTMLInputElement).value)).toEqual(['0', '1', '2', '3']);
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['星期日，13 日', '星期一，14 日', '星期二，15 日，今天', '星期三，16 日']);
    expect(materialNames(container).some((n) => /明天|昨天/.test(n))).toBe(false);
    hint(3);
    expect(container.querySelector('[data-mark="time-arrow"]')).not.toBeNull();
    expect(leaks(task, exposed(container))).toBe(false);
    pick(3);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 16 日那一張。這是明天：還沒到的那一天，在今天的右邊。昨天已經過去了，在今天的另一邊。', 'hint');
    fireEvent.click(btn('重新選'));
    pick(1);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['G14'], 'supported');
  });

  it('幾月幾日: a real table (日 → 六 headers, a cell per day); the circled cell says only its number; 8 月 5 日 gets the swap observation; hint 3 boxes the month', () => {
    const task: CalendarTask = { kind: 'date', cal: MAY, day: 8, options: dateOptions(MAY, 8) };
    const { box, container } = mount({ state: slotState(1, 3, 0, task), level: 1 });
    const table = container.querySelector('table.cal-month')!;
    expect(table.querySelector('caption')?.textContent).toMatch(/示範月曆/);
    expect([...table.querySelectorAll('thead th')].map((th) => th.getAttribute('abbr'))).toEqual(['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']);
    expect([...table.querySelectorAll('th')].every((th) => th.getAttribute('scope') === 'col')).toBe(true);
    expect(table.querySelectorAll('td[data-day]')).toHaveLength(31);
    const ring = table.querySelector('td[data-ring]')!;
    expect(ring.getAttribute('data-day')).toBe('8');
    expect(ring.textContent).toBe('8');
    expect(ring.getAttribute('aria-label')).toBeNull();
    expect(ring.getAttribute('data-speak')).toBe('8 日');
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['5 月 4 日', '5 月 8 日', '8 月 5 日']);
    pick(dateValue(8, 5));
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 8 月 5 日。8 月 5 日是 8 月裡的一天。這一頁月曆是幾月，要看最上面寫的字。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['G15'], 'incorrect');
    hint(2);
    expect(container.querySelector('[data-mark="title"]')).toBeNull();
    hint(1);
    expect(container.querySelector('[data-mark="title"]')).not.toBeNull();
    expect(container.querySelector('td[data-focus]')?.getAttribute('data-day')).toBe('8');
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(dateValue(5, 8));
    fireEvent.click(btn('確定'));
    expect(container.querySelector('.cal__found-line')?.textContent).toMatch(/是 5 月 8 日/);
  });

  it('星期幾: four weekdays 日 → 六; the row read as the weekday gets its observation; hint 3 lights the column up to its header', () => {
    const task: CalendarTask = { kind: 'weekday', cal: MAY, day: 8, options: weekdayOptions(MAY, 8) };
    const { box, container } = mount({ state: slotState(2, 3, 0, task), level: 2 });
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['星期二', '星期三', '星期四', '星期五']);
    expect(container.querySelector('td[data-ring], [data-col]')).toBeNull();
    pick(2);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了星期二。8 日在月曆的第 2 排，第幾排不是星期幾。從 8 日的格子往上看，最上面一排寫的字才是星期幾。', 'hint');
    hint(3);
    expect(container.querySelector('td[data-ring]')?.getAttribute('data-day')).toBe('8');
    expect(container.querySelector('th[data-col]')?.getAttribute('data-wd')).toBe('4');
    // from the day up to the header, not below it
    expect([...container.querySelectorAll('td[data-col][data-day]')].map((e) => e.getAttribute('data-day'))).toEqual(['1', '8']);
    hint(1);
    expect(leaks(task, exposed(container))).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(4);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['G16'], 'supported');
    expect(container.querySelector('.cal__found-line')?.textContent).toMatch(/5 月 8 日是星期四/);
  });

  it('再過一個星期: the frog marks the pretend today; hint 3 dots the next 7 days; 7 cells counted from today gets “the same weekday again?”', () => {
    const task: CalendarTask = { kind: 'week', cal: MAY, day: 8, options: [501, 514, 515] };
    const { box, container } = mount({ state: slotState(3, 3, 2, task), level: 3 });
    expect(container.querySelector('.cal__ask')?.textContent).toMatch(/如果今天是 5 月 8 日，再過一個星期是幾月幾日？/);
    expect(container.querySelector('td[data-today]')?.getAttribute('data-day')).toBe('8');
    expect(container.querySelector('td[data-today]')?.getAttribute('data-speak')).toBe('8 日，今天');
    hint(3);
    expect([...container.querySelectorAll('[data-dot]')].map((e) => e.closest('td')!.getAttribute('data-day'))).toEqual(['9', '10', '11', '12', '13', '14', '15']);
    expect(leaks(task, exposed(container))).toBe(false);
    pick(514);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 5 月 14 日。14 日是星期三，今天 8 日是星期四。過了一個星期，又會是星期幾呢？', 'hint');
    fireEvent.click(btn('重新選'));
    pick(515);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['G17'], 'supported');
    expect(container.querySelector('.cal__found-line')?.textContent).toMatch(/8＋7＝15/);
  });

  it('星期六的明天: the options are 日｜一｜五｜六; hint 3 boxes the first cell of the next row', () => {
    const task: CalendarTask = { kind: 'wrap', cal: MAY, day: 10, rel: 1, options: [0, 1, 5, 6] };
    expect(weekdayOf(MAY, 10)).toBe(6);
    const { box, container } = mount({ state: slotState(3, 3, 1, task), level: 3 });
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['星期日', '星期一', '星期五', '星期六']);
    pick(5);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了星期五。星期五在星期六的前面，是昨天，已經過去了。明天是還沒到的那一天。', 'hint');
    hint(3);
    expect(container.querySelector('td[data-focus]')?.getAttribute('data-day')).toBe('11');
    hint(1);
    expect(container.querySelector('th[data-col]')?.getAttribute('data-wd')).toBe('0');
    expect(leaks(task, exposed(container))).toBe(false);
  });

  it('does not expose the answer before it is found, even with hints 1–4 open; the table and cards never add a name', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21, 40, 77]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          const where = `${level}/${slot}/${seed}`;
          for (let h = 0; h <= 4; h++) {
            if (h > 0) fireEvent.click(btn('提示'));
            expect(leaks(t, exposed(container)), `${where} hint ${h}: ${exposed(container).join(' | ')}`).toBe(false);
            const names = materialNames(container);
            expect(names.some((n) => /明天|昨天|圈/.test(n)), `${where} hint ${h}`).toBe(false);
            // a day cell says its number (and 今天 on the frog's day), a header cell its weekday
            container.querySelectorAll('.cal-month td[data-day]').forEach((td) => expect(td.textContent).toMatch(/^\d+(今天)?$/));
          }
          unmount();
        }
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < CALENDAR_PIECE; i++) {
        const t = st(box).task;
        pick(answerValue(t));
        fireEvent.click(btn('確定'));
        expect(box.record).toHaveBeenLastCalledWith(CALENDAR_SKILLS[level], 'independent');
        fireEvent.click(btn(i === CALENDAR_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readCalendarState(undefined)).toBeNull();
    expect(readCalendarState({ v: 1, task: { kind: 'sundial' } })).toBeNull();
    const ok = newCalendarPiece(2, 5) as unknown as Record<string, unknown>;
    expect(readCalendarState(ok)).not.toBeNull();
    expect(readCalendarState({ ...ok, level: 1 })).toBeNull(); // 星期幾 is not rung 1
    expect(readCalendarState({ ...ok, hint: 6 })).toBeNull();
    mount({ state: { v: 1, task: { kind: 'date', cal: 'x' } }, level: 0 });
    expect(screen.getAllByRole('radio')).toHaveLength(4);
  });
});
