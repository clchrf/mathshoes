import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { MINUTES_PIECE, MINUTES_SKILLS, answerValue, clockTime, hourOf, minuteOf, minutesBetween, minutesTask, pressPlan, pressWord, timeWord, type MinutesTask } from '../../../engine/math/clockMinutes';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { game, newMinutesPiece, readMinutesState, type MinutesState } from './ClockMinutes.game';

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
const st = (box: { state: State }) => box.state as MinutesState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newMinutesPiece(level, seed) as unknown as State;
/** A state on `level` whose current task is `task` (or slot `slot` of a piece). */
function slotState(level: number, seed: number, slot: number, task?: MinutesTask): State {
  return { ...newMinutesPiece(level, seed), done: slot, task: task ?? minutesTask(level, seed, slot), fresh: false } as unknown as State;
}
const angle = (c: HTMLElement, hand: 'hour' | 'minute') => Number(c.querySelector('svg.clock-face')!.getAttribute(`data-${hand}-angle`));
const labels = (c: HTMLElement) => [...c.querySelectorAll('[data-minute-label]')].map((e) => e.textContent);

/**
 * What a screen reader or 點擊朗讀 could give, outside the answer options and
 * the clock's own numerals: each text node (the hint marks' minutes too),
 * accessible name and speech text.
 */
function exposed(container: HTMLElement): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices, [data-numeral]').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
const has = (text: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text);
/** Some exposed text gives the answer away: the minutes anywhere; the hour (of a time to read) as 幾點 or where the short hand is. */
function leaks(t: MinutesTask, parts: string[]) {
  if (t.kind === 'set') return false;
  const m = minuteOf(t.at);
  const h = hourOf(t.at);
  return parts.some((p) => has(p, m) || (t.kind === 'read' && (new RegExp(`(?<!\\d)${h}\\s*點`).test(p) || new RegExp(`短針[^。；]*(?<!\\d)${h}(?!\\d)`).test(p))));
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('幾點幾分 (clock-minutes)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('clock-minutes');
    expect(game.levels).toHaveLength(4);
    const pickLevel = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pickLevel({})).toBe(0);
    // 花園時鐘's whole and half hours are not a gate: a second-grader starts here at once
    expect(pickLevel({ G7: 5, G8: 5 })).toBe(0);
    expect(pickLevel({ G10: 1 })).toBe(0);
    expect(pickLevel({ G10: 2 })).toBe(1);
    // five-minute times right twice do not skip the one-minute times
    expect(pickLevel({ G10: 2, G11: 2 })).toBe(2);
    expect(pickLevel({ G10: 2, G11: 2, G12: 2 })).toBe(3);
    expect(pickLevel({ G10: 2, G11: 2, G12: 2 }, (id) => (id === 'G12' ? 'practice' : 'emerging'))).toBe(2);
  });

  it('長針和幾分: minutes small → large; 3 分 for the long hand on 3 gets its own observation; the clock’s hands are where they belong', () => {
    const task: MinutesTask = { kind: 'five', at: clockTime(2, 15), options: [3, 15, 20] };
    const { box, container } = mount({ state: slotState(0, 3, 0, task), level: 0 });
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['3 分', '15 分', '20 分']);
    expect(container.querySelector('.cmin__ask')?.textContent).toMatch(/2 點幾分/);
    // the minute hand on 3 (90°); the hour hand a quarter of the way from 2 to 3 (67.5°)
    expect(angle(container, 'minute')).toBe(90);
    expect(angle(container, 'hour')).toBe(67.5);
    pick(3);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('你選了 3 分。3 分的時候，長針過了 12，又走了 3 小格。長針走一大格是 5 分，不是 1 分。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['G10'], 'incorrect');
    fireEvent.click(btn('重新選'));
    pick(20);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledTimes(1);
    fireEvent.click(btn('重新選'));
    pick(15);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['G10'], 'supported');
    expect(container.querySelector('.cmin__found-line')?.textContent).toMatch(/課本上寫成 2 時 15 分/);
    // once found, the counting stays on the clock: 5, 10, 15
    expect(labels(container)).toEqual(['5', '10', '15']);
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('hint 3 writes the minutes outside the numerals the long hand passed, with ? where it points; hint 4 rings the last; never the answer', () => {
    const task: MinutesTask = { kind: 'five', at: clockTime(7, 20), options: [4, 20, 25] };
    const { container } = mount({ state: slotState(0, 3, 1, task), level: 0 });
    fireEvent.click(btn('提示'));
    fireEvent.click(btn('提示'));
    expect(container.querySelectorAll('[data-minute-label]')).toHaveLength(0);
    fireEvent.click(btn('提示'));
    expect(labels(container)).toEqual(['5', '10', '15', '?']);
    fireEvent.click(btn('提示'));
    expect(container.querySelectorAll('[data-mark="minute-label"] circle')).toHaveLength(2); // the ring on 15, the dashed ?
    expect(labels(container)).not.toContain('20');
  });

  it('幾點幾分: times small → large; 3 點 50 分 at 2:50 gets “the short hand has not reached 3”; hint 3 shades the short hand’s room', () => {
    const task: MinutesTask = { kind: 'read', at: clockTime(2, 50), options: [clockTime(2, 10), clockTime(2, 50), clockTime(3, 50)] };
    const { box, container } = mount({ state: slotState(1, 3, 1, task), level: 1 });
    expect([...container.querySelectorAll('.choice')].map((c) => c.getAttribute('data-speak'))).toEqual(['2 點 10 分', '2 點 50 分', '3 點 50 分']);
    // the short hand is close to 3: 2 × 30 + 25 = 85°
    expect(angle(container, 'hour')).toBe(85);
    pick(clockTime(3, 50));
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 3 點 50 分。看短針：它快到 3 了，可是還沒到。短針走到 3，才是 3 點。', 'hint');
    expect(box.record).toHaveBeenLastCalledWith(['G11'], 'incorrect');
    for (let h = 1; h <= 3; h++) fireEvent.click(btn('提示'));
    expect(container.querySelector('[data-mark="sector"]')).not.toBeNull();
    fireEvent.click(btn('提示'));
    expect(container.querySelector('[data-mark="ghost"]')).not.toBeNull();
    fireEvent.click(btn('重新選'));
    pick(clockTime(2, 50));
    fireEvent.click(btn('確定'));
    expect(container.querySelector('.cmin-board')!.getAttribute('aria-label')).toBe('時鐘：2 點 50 分。短針快到 3 了，還沒到，長針指著 10。');
  });

  it('數到 1 分: hint 4 dots the small ticks after the numeral passed', () => {
    const task: MinutesTask = { kind: 'read', at: clockTime(4, 17), options: [clockTime(4, 16), clockTime(4, 17), clockTime(4, 22)] };
    const { box, container } = mount({ state: slotState(2, 3, 0, task), level: 2 });
    for (let h = 1; h <= 3; h++) fireEvent.click(btn('提示'));
    expect(labels(container)).toEqual(['5', '10', '15']);
    expect(container.querySelectorAll('[data-mark="tick-dot"]')).toHaveLength(0);
    fireEvent.click(btn('提示'));
    expect(container.querySelectorAll('[data-mark="tick-dot"]')).toHaveLength(2);
    pick(clockTime(4, 16));
    fireEvent.click(btn('確定'));
    expect(box.say).toHaveBeenLastCalledWith('你選了 4 點 16 分。16 分的時候，長針過了 3，又走了 1 小格。看看長針現在在哪裡？', 'hint');
    fireEvent.click(btn('重新選'));
    pick(clockTime(4, 17));
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['G12'], 'supported');
  });

  it('撥時鐘: back on the left, forward on the right, big steps above small; the short hand moves with the minutes; hint 4 leaves one press', () => {
    const task: MinutesTask = { kind: 'set', from: clockTime(3, 0), to: clockTime(3, 12) };
    const { box, container } = mount({ state: slotState(3, 3, 1, task), level: 3 });
    const order = [...container.querySelectorAll('.cmin__turns button')].map((b) => b.getAttribute('data-speak'));
    expect(order).toEqual(['往回 5 分', '往前 5 分', '往回 1 分', '往前 1 分']);
    expect(btn('撥好了').disabled).toBe(true);
    fireEvent.click(btn('往前 5 分'));
    fireEvent.click(btn('往前 5 分'));
    expect(st(box).turns).toBe(10);
    expect(angle(container, 'minute')).toBe(60);
    expect(angle(container, 'hour')).toBe(95); // 3 點 10 分: the short hand has moved 5° past 3
    expect(container.querySelector('.cmin-board')!.getAttribute('aria-label')).toBe('時鐘：短針剛走過 3，長針指著 2。');
    fireEvent.click(btn('撥好了'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('時鐘現在是 3 點 10 分。要撥到 3 點 12 分：按「往前 1 分」。', 'hint');
    expect(btn('撥好了').disabled).toBe(true);
    fireEvent.click(btn('往回 5 分'));
    fireEvent.click(btn('往回 5 分'));
    for (let h = 1; h <= 3; h++) fireEvent.click(btn('提示'));
    expect(container.querySelector('[data-mark="ghost-minute"]')?.getAttribute('transform')).toBe('rotate(72)');
    fireEvent.click(btn('提示'));
    expect(st(box).turns).toBe(11);
    fireEvent.click(btn('往前 1 分'));
    fireEvent.click(btn('撥好了'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(['G13'], 'supported');
    expect(container.querySelector('.cmin__found-line')?.textContent).toMatch(/是 3 點 12 分，課本上寫成 3 時 12 分/);
  });

  it('with motion off the hands jump straight to the new time; with it on they turn once', () => {
    const task: MinutesTask = { kind: 'set', from: clockTime(3, 0), to: clockTime(3, 12) };
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const off = mount({ state: slotState(3, 3, 1, task), level: 3 });
    fireEvent.click(btn('往前 5 分'));
    expect(off.container.querySelector<SVGGElement>('[data-hand="minute"]')!.style.transition).toBe('');
    off.unmount();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'on' }));
    const on = mount({ state: slotState(3, 3, 1, task), level: 3 });
    expect(on.container.querySelector<SVGGElement>('[data-hand="minute"]')!.style.transition).toMatch(/transform/);
  });

  it('does not expose the answer before it is found, even with hints 1–4 open', () => {
    for (const level of [0, 1, 2])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21, 40]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          const where = `${level}/${slot}/${seed}`;
          expect(leaks(t, exposed(container)), `${where}: ${exposed(container).join(' | ')}`).toBe(false);
          for (let h = 1; h <= 4; h++) {
            fireEvent.click(btn('提示'));
            expect(leaks(t, exposed(container)), `${where} hint ${h}: ${exposed(container).join(' | ')}`).toBe(false);
            if (h < 3) expect(container.querySelectorAll('[data-minute-label]'), `${where} hint ${h}`).toHaveLength(0);
          }
          unmount();
        }
  });

  it('the clock is one image whose name never says the time before it is read', () => {
    for (const level of [0, 1, 2]) {
      const { container, unmount } = mount({ state: at(level, 4), level });
      const board = container.querySelector('.cmin-board')!;
      expect(board.getAttribute('role')).toBe('img');
      const label = board.getAttribute('aria-label')!;
      expect(board.getAttribute('data-speak')).toBe(label);
      expect(label).not.toMatch(/\d/);
      unmount();
    }
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < MINUTES_PIECE; i++) {
        const t = st(box).task;
        if (t.kind === 'set') {
          for (const step of pressPlan(t.from, t.to)) for (let k = 0; k < step.times; k++) fireEvent.click(btn(pressWord(step.press)));
          expect(minutesBetween(t.from, t.to)).toBe(st(box).turns);
          fireEvent.click(btn('撥好了'));
        } else {
          pick(answerValue(t));
          fireEvent.click(btn('確定'));
        }
        expect(box.record).toHaveBeenLastCalledWith(MINUTES_SKILLS[level], 'independent');
        expect(document.querySelector('.cmin__found-line')?.textContent).toContain(timeWord(t.kind === 'set' ? t.to : t.at));
        fireEvent.click(btn(i === MINUTES_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readMinutesState(undefined)).toBeNull();
    expect(readMinutesState({ v: 1, task: { kind: 'sundial' } })).toBeNull();
    const ok = newMinutesPiece(3, 5) as unknown as Record<string, unknown>;
    expect(readMinutesState(ok)).not.toBeNull();
    expect(readMinutesState({ ...ok, turns: 65 })).toBeNull(); // past the range
    expect(readMinutesState({ ...ok, level: 1 })).toBeNull(); // setting is not rung 1
    const five = newMinutesPiece(0, 5) as unknown as Record<string, unknown>;
    expect(readMinutesState({ ...five, turns: 5 })).toBeNull(); // nothing turns when reading
    mount({ state: { v: 1, task: { kind: 'read', at: 'x' } }, level: 2 });
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });
});
