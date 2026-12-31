import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { CLOCK_PIECE, CLOCK_SKILLS, answerValue, clockTask, hourOf, partWord, timeAt, timeWord, type ClockTask } from '../../../engine/math/gardenClock';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { rightAnswers } from '../levels';
import { game, newClockPiece, readClockState, type ClockState } from './GardenClock.game';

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
const st = (box: { state: State }) => box.state as ClockState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newClockPiece(level, seed) as unknown as State;
/** A state on `level` whose current task is `task` (or slot `slot` of a piece). */
function slotState(level: number, seed: number, slot: number, task?: ClockTask): State {
  return { ...newClockPiece(level, seed), done: slot, task: task ?? clockTask(level, seed, slot), fresh: false } as unknown as State;
}
const hourAngle = (c: HTMLElement) => Number(c.querySelector('svg.clock-face')!.getAttribute('data-hour-angle'));

/**
 * What a screen reader or 點擊朗讀 could give, outside the answer options and
 * the clock's own numerals: each text node, accessible name and speech text.
 * A row of day pictures shows its other cards' words; they are the question.
 */
function exposed(container: HTMLElement): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices, [data-numeral], .gc-card__word').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
const names = (text: string, k: number) => new RegExp(`(?<!\\d)${k}(?!\\d)`).test(text);
/** Some exposed text gives the answer away. */
function leaks(t: ClockTask, parts: string[]) {
  switch (t.kind) {
    case 'sky':
      return parts.some((p) => p.includes(partWord(t.part)));
    case 'strip': {
      // the strip's own name lists the cards on show (the question), with 問號 for the hidden one
      const word = partWord(t.parts[t.gap]);
      const shown = t.parts.some((p, i) => i !== t.gap && p === t.parts[t.gap]);
      return parts.some((p) => p.includes(word) && !(shown && p.startsWith(`${t.parts.length} 張圖`)));
    }
    case 'read':
      return parts.some((p) => names(p, hourOf(t.at)) || p.includes(timeWord(t.at)));
    case 'hours':
      return parts.some((p) => new RegExp(`(?<!\\d)${t.answer}\\s*(個小時|次)`).test(p)) || [...document.querySelectorAll('[data-part="jump-label"]')].some((e) => e.textContent === String(t.answer));
    case 'set':
      return false;
  }
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('花園時鐘 (garden-clock)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('garden-clock');
    expect(game.levels).toHaveLength(4);
    const pickLevel = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pickLevel({})).toBe(0);
    expect(pickLevel({ G6: 1 })).toBe(0);
    expect(pickLevel({ G6: 2 })).toBe(1);
    // two whole hours right do not skip the half hours
    expect(pickLevel({ G6: 2, G7: 2 })).toBe(2);
    expect(pickLevel({ G6: 2, G7: 2, G8: 2 })).toBe(3);
    expect(pickLevel({ G6: 2, G7: 2, G8: 2 }, (id) => (id === 'G8' ? 'practice' : 'emerging'))).toBe(2);
    expect(game.pickLevel?.(() => 'emerging', (id) => rightAnswers({ G6: { supported: 2, firstTry: 2 } }[id]))).toBe(1);
  });

  it('一天的時段: 上午｜中午｜下午｜晚上 in time order; a wrong part gets what the sky shows, recorded once', () => {
    const { box, container } = mount({ state: slotState(0, 3, 2, { kind: 'sky', part: 'afternoon' }), level: 0 });
    const order = [...container.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((r) => r.value);
    expect(order).toEqual(['morning', 'noon', 'afternoon', 'night']);
    expect(container.querySelector('.gc-board')!.getAttribute('aria-label')).toMatch(/右邊，已經走過最高的地方/);
    pick('morning');
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('你選了「上午」。太陽已經過了最高的地方，正在往右邊下去。', 'hint');
    fireEvent.click(btn('重新選'));
    pick('night');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledTimes(1);
    expect(box.record).toHaveBeenLastCalledWith(['G6'], 'incorrect');
    fireEvent.click(btn('重新選'));
    pick('afternoon');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['G6'], 'supported');
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('the day goes on: in a row of five the ? after 晚上… is found by the order (all four are on show)', () => {
    const task: ClockTask = { kind: 'strip', parts: ['noon', 'afternoon', 'night', 'morning', 'noon'], gap: 4 };
    const { box, container } = mount({ state: slotState(0, 5, 3, task), level: 0 });
    expect(container.querySelectorAll('.gc-card')).toHaveLength(5);
    expect(container.querySelector('[data-part="gap"]')?.textContent).toBe('?');
    fireEvent.click(btn('提示'));
    fireEvent.click(btn('提示'));
    fireEvent.click(btn('提示'));
    expect(container.querySelector('[data-mark="time-arrow"]')).not.toBeNull();
    pick('noon');
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(true);
    expect(container.querySelector('[data-part="gap"]')).toBeNull();
    expect(box.record).toHaveBeenLastCalledWith(['G6'], 'supported');
  });

  it('整點: times small → large; the long hand’s 12 gets its own observation', () => {
    const task: ClockTask = { kind: 'read', at: timeAt(4), options: [timeAt(4), timeAt(5), timeAt(12)] };
    const { box, container } = mount({ state: slotState(1, 3, 0, task), level: 1 });
    const labels = [...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'));
    expect(labels).toEqual(['4 點', '5 點', '12 點']);
    // the hour hand points at 4 (120°), the minute hand at 12
    expect(hourAngle(container)).toBe(120);
    expect(container.querySelector('svg.clock-face')!.getAttribute('data-minute-angle')).toBe('0');
    pick(timeAt(12));
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('長針指著 12。短針指著哪一個數字，才是幾點。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['G7'], 'incorrect');
    fireEvent.click(btn('重新選'));
    pick(timeAt(4));
    fireEvent.click(btn('確定'));
    expect(container.querySelector('.gc__found-line')?.textContent).toMatch(/是 4 點。/);
    expect(container.querySelector('.gc-board')!.getAttribute('aria-label')).toBe('時鐘：4 點。短針指著 4，長針指著 12。');
  });

  it('撥時鐘: 往回 on the left, 往前 on the right; one press = one hour; hint 4 leaves the last hour; 撥好了 checks it', () => {
    const task: ClockTask = { kind: 'set', from: 12, to: 3 };
    const { box, container } = mount({ state: slotState(1, 3, 3, task), level: 1 });
    const order = [...container.querySelectorAll('.gc__turns button')].map((b) => b.getAttribute('data-speak'));
    expect(order).toEqual(['往回一小時', '往前一小時']);
    expect(btn('撥好了').disabled).toBe(true);
    fireEvent.click(btn('往前一小時'));
    expect(st(box).turns).toBe(1);
    expect(hourAngle(container)).toBe(30);
    expect(container.querySelector('svg.clock-face')!.getAttribute('data-minute-angle')).toBe('0');
    fireEvent.click(btn('撥好了'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('短針指著 1，是 1 點。要撥到 3 點：按「往前一小時」。', 'hint');
    // the same clock cannot be handed over twice
    expect(btn('撥好了').disabled).toBe(true);
    fireEvent.click(btn('往回一小時'));
    fireEvent.click(btn('往回一小時'));
    expect(hourAngle(container)).toBe(330);
    for (let h = 1; h <= 4; h++) fireEvent.click(btn('提示'));
    expect(st(box).turns).toBe(2);
    expect(container.querySelector('[data-mark="ring"]')).not.toBeNull();
    fireEvent.click(btn('往前一小時'));
    fireEvent.click(btn('撥好了'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(['G7'], 'supported');
    expect(container.querySelector('.gc__found-line')?.textContent).toMatch(/是 3 點/);
  });

  it('半點: (H + 1) 點半 is an option, and choosing it gets “the short hand has not reached it”', () => {
    const { box, container } = mount({ state: slotState(2, 7, 0), level: 2 });
    const t = st(box).task;
    if (t.kind !== 'read') throw new Error('rung 2 reads');
    const h = hourOf(t.at);
    expect(t.options).toContain(timeAt(h + 1, true));
    // the short hand is half-way between h and h + 1
    expect(hourAngle(container)).toBe((h % 12) * 30 + 15);
    pick(timeAt(h + 1, true));
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith(expect.stringMatching(new RegExp(`還沒走到 ${h + 1}`)), 'hint');
    fireEvent.click(btn('提示'));
    fireEvent.click(btn('提示'));
    fireEvent.click(btn('提示'));
    expect(container.querySelector('[data-mark="sector"]')).not.toBeNull();
    fireEvent.click(btn('提示'));
    expect(container.querySelector('[data-mark="ghost"]')).not.toBeNull();
  });

  it('過了幾個小時: every 往前 leaves a jump; the status is words; hint 4 numbers only the first jump; the answer numbers them all', () => {
    const task: ClockTask = { kind: 'hours', from: 2, to: 5, answer: 3, options: [2, 3, 4] };
    const { box, container } = mount({ state: slotState(3, 3, 0, task), level: 3 });
    const status = () => container.querySelector('.gc__status')!;
    expect(status().getAttribute('data-at')).toBe('before');
    expect(btn('往回一小時').disabled).toBe(true);
    fireEvent.click(btn('往前一小時'));
    expect(container.querySelectorAll('[data-mark="jump"]')).toHaveLength(1);
    expect(status().textContent).toMatch(/還沒到 5 點/);
    fireEvent.click(btn('往前一小時'));
    fireEvent.click(btn('往前一小時'));
    expect(status().getAttribute('data-at')).toBe('at');
    fireEvent.click(btn('往前一小時'));
    expect(status().getAttribute('data-at')).toBe('past');
    expect(btn('往前一小時').disabled).toBe(true);
    fireEvent.click(btn('往回一小時'));
    expect(container.querySelectorAll('[data-part="jump-label"]')).toHaveLength(0);
    for (let h = 1; h <= 4; h++) fireEvent.click(btn('提示'));
    expect([...container.querySelectorAll('[data-part="jump-label"]')].map((e) => e.textContent)).toEqual(['1']);
    // four numbers (2, 3, 4, 5) are not four hours
    pick(4);
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith(expect.stringMatching(/^從 2 到 5，數字有 4 個/), 'hint');
    fireEvent.click(btn('重新選'));
    pick(3);
    fireEvent.click(btn('確定'));
    expect([...container.querySelectorAll('[data-part="jump-label"]')].map((e) => e.textContent)).toEqual(['1', '2', '3']);
    expect(container.querySelector('.gc__equation')?.textContent).toMatch(/5－2＝3/);
    expect(box.record).toHaveBeenLastCalledWith(['G9'], 'supported');
  });

  it('with motion off the hands jump straight to the new time; with it on they turn once', () => {
    const task: ClockTask = { kind: 'hours', from: 2, to: 5, answer: 3, options: [2, 3, 4] };
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const off = mount({ state: slotState(3, 3, 0, task), level: 3 });
    fireEvent.click(btn('往前一小時'));
    expect(off.container.querySelector<SVGGElement>('[data-hand="hour"]')!.style.transition).toBe('');
    off.unmount();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'on' }));
    const on = mount({ state: slotState(3, 3, 0, task), level: 3 });
    expect(on.container.querySelector<SVGGElement>('[data-hand="hour"]')!.style.transition).toMatch(/transform/);
  });

  it('does not expose the answer before it is found, even with hints 1–4 open', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          const where = `${level}/${slot}/${seed}`;
          expect(leaks(t, exposed(container)), `${where}: ${exposed(container).join(' | ')}`).toBe(false);
          if (t.kind === 'hours') {
            fireEvent.click(btn('往前一小時'));
            expect(leaks(t, exposed(container)), `${where} one jump`).toBe(false);
          }
          for (let h = 1; h <= 4; h++) {
            fireEvent.click(btn('提示'));
            expect(leaks(t, exposed(container)), `${where} hint ${h}: ${exposed(container).join(' | ')}`).toBe(false);
          }
          unmount();
        }
  });

  it('the picture is one image whose name never says the time before it is read', () => {
    for (const level of [1, 2]) {
      const { container, unmount, box } = mount({ state: at(level, 4), level });
      const board = container.querySelector('.gc-board')!;
      expect(board.getAttribute('role')).toBe('img');
      const label = board.getAttribute('aria-label')!;
      expect(board.getAttribute('data-speak')).toBe(label);
      if (st(box).task.kind === 'read') expect(label).not.toMatch(/\d/);
      unmount();
    }
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < CLOCK_PIECE; i++) {
        const t = st(box).task;
        if (t.kind === 'set') {
          const way = (((t.to - t.from) % 12) + 12) % 12 <= 6 ? '往前一小時' : '往回一小時';
          while (st(box).turns === 0 || (((t.from + st(box).turns - 1) % 12) + 12) % 12 + 1 !== t.to) fireEvent.click(btn(way));
          fireEvent.click(btn('撥好了'));
        } else {
          pick(answerValue(t));
          fireEvent.click(btn('確定'));
        }
        expect(box.record).toHaveBeenLastCalledWith(CLOCK_SKILLS[level], 'independent');
        fireEvent.click(btn(i === CLOCK_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readClockState(undefined)).toBeNull();
    expect(readClockState({ v: 1, task: { kind: 'sundial' } })).toBeNull();
    const ok = newClockPiece(3, 5) as unknown as Record<string, unknown>;
    expect(readClockState(ok)).not.toBeNull();
    expect(readClockState({ ...ok, turns: 9 })).toBeNull(); // past the one extra hour
    expect(readClockState({ ...ok, turns: -1 })).toBeNull();
    expect(readClockState({ ...ok, level: 0 })).toBeNull(); // counting hours is not rung 0
    mount({ state: { v: 1, task: { kind: 'read', at: 'x' } }, level: 2 });
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });
});
