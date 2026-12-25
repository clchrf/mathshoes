import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { CHANGE_OPTIONS, MEASURE_PIECE, MEASURE_SKILLS, answerLabel, compareOptions, measureTask, startsApart, type MeasureTask } from '../../../engine/math/measure';
import type { GameApi } from '../types';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import { game, maxPlaced, newMeasurePiece, readMeasureState, type MeasureState } from './Measure.game';
import { rightAnswers } from '../levels';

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
const st = (box: { state: State }) => box.state as MeasureState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newMeasurePiece(level, seed) as unknown as State;
/** A state on `level` whose current task is slot `slot` of a piece. */
function slotState(level: number, seed: number, slot: number): State {
  const task = measureTask(level, seed, slot);
  return { ...newMeasurePiece(level, seed), done: slot, task, aligned: !startsApart(task), fresh: false } as unknown as State;
}

/**
 * What a screen reader or 點擊朗讀 could give, outside the answer options and
 * the ruler's printed numbers (a real ruler shows every number): each text
 * node, accessible name and speech text on its own.
 */
function exposed(container: HTMLElement): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices, [data-part="ruler"]').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
const names = (text: string, k: number) => new RegExp(`(?<!\\d)${k}(?!\\d)`).test(text);
/** Some exposed text singles out the answer (a number, or one comparison word without the others). */
function leaks(t: MeasureTask, parts: string[]) {
  if (t.kind === 'compare' || t.kind === 'fewer') {
    const labels = (t.kind === 'compare' ? compareOptions(t.ask) : CHANGE_OPTIONS).map((o) => o.label);
    const a = answerLabel(t);
    return parts.some((p) => p.includes(a) && labels.some((l) => l !== a && !p.includes(l)));
  }
  return parts.some((p) => names(p, t.answer));
}
/** Press 放一隻鞋 until the shoes reach the end of the thing. */
function layShoes(box: { state: State }) {
  const t = st(box).task;
  const shoe = t.kind === 'shoes' ? t.shoe : t.kind === 'fewer' ? t.second : 1;
  const L = t.kind === 'shoes' || t.kind === 'fewer' ? t.bar.length : 0;
  while (st(box).placed * shoe < L) fireEvent.click(btn('放一隻鞋'));
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('量一量 (measure)', () => {
  it('registers with four rungs and picks the rung from skill records', () => {
    expect(game.id).toBe('measure');
    expect(game.levels).toHaveLength(4);
    const pick = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pick({})).toBe(0);
    // one right answer is not enough to move up; two are (owner decision);
    // rightOf counts right answers with or without a hint (owner decision 2026-12-23)
    expect(pick({ B7: 1 })).toBe(0);
    expect(pick({ B7: 2 })).toBe(1);
    expect(pick({ B7: 2, B8: 1 })).toBe(1);
    expect(pick({ B7: 2, B8: 2 })).toBe(2);
    expect(pick({ B7: 2, B8: 2, B9: 2 })).toBe(3);
    // back down when the record says it needs more practice
    expect(pick({ B7: 2, B8: 2 }, (id) => (id === 'B8' ? 'practice' : 'emerging'))).toBe(1);
  });

  it('a right answer on the first 確定 counts toward the next rung, after a hint too (owner decisions 2026-12-23, 2026-12-25)', () => {
    type Rec = { independent?: number; supported?: number; firstTry?: number };
    const pick = (recs: Record<string, Rec>) => game.pickLevel?.(() => 'emerging', (id) => rightAnswers(recs[id]));
    expect(pick({ B7: { supported: 1, firstTry: 1 } })).toBe(0);
    expect(pick({ B7: { independent: 1, supported: 1, firstTry: 2 } })).toBe(1);
    expect(pick({ B7: { supported: 2, firstTry: 2 } })).toBe(1);
    expect(pick({ B7: { supported: 2, firstTry: 2 }, B8: { independent: 1, supported: 1, firstTry: 2 } })).toBe(2);
    // right only after wrong tries: recorded, but not a step up
    expect(pick({ B7: { supported: 3, firstTry: 0 } })).toBe(0);
    expect(pick({ B7: { independent: 1, supported: 3, firstTry: 1 } })).toBe(0);
    // records from before the count keep their old count (no child loses a rung)
    expect(pick({ B7: { independent: 1, supported: 1 } })).toBe(1);
  });

  it('not lined up: no answers until 對齊左邊, then 上面｜一樣長｜下面 in that order', () => {
    const { box } = mount({ state: slotState(0, 11, 1) });
    expect(startsApart(st(box).task)).toBe(true);
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(btn('提示')).toBeNull();
    fireEvent.click(btn('對齊左邊'));
    expect(st(box).aligned).toBe(true);
    expect(btn('對齊左邊')).toBeNull();
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios.map((r) => r.value)).toEqual(['top', 'same', 'bottom']);
    expect(document.activeElement?.tagName).toBe('H2');
  });

  it('放一隻鞋 lays a shoe at the end of the last one, 拿走一隻 takes the last away', () => {
    const { box, container } = mount({ state: at(1, 5), level: 1 });
    const t = st(box).task;
    if (t.kind !== 'shoes') throw new Error('rung 1 starts with shoes');
    const shoes = () => container.querySelectorAll('[data-part="lane-shoe"]').length;
    expect(btn('拿走一隻').disabled).toBe(true);
    expect(container.querySelector('.msr__status')?.textContent).toContain('還沒有放鞋子');
    fireEvent.click(btn('放一隻鞋'));
    expect(shoes()).toBe(1);
    expect(container.querySelector('.msr__status')?.getAttribute('data-lane')).toBe('short');
    layShoes(box);
    expect(shoes()).toBe(t.answer);
    expect(container.querySelector('.msr__status')?.getAttribute('data-lane')).toBe('exact');
    expect(container.querySelector('[data-part="check-badge"]')).not.toBeNull();
    fireEvent.click(btn('放一隻鞋'));
    expect(container.querySelector('.msr__status')?.getAttribute('data-lane')).toBe('over');
    expect(btn('放一隻鞋').disabled).toBe(true); // one past the end, no more
    expect(st(box).placed).toBe(maxPlaced(t));
    fireEvent.click(btn('拿走一隻'));
    expect(shoes()).toBe(t.answer);
    // left: take away; right: add
    const [left, right] = Array.from(container.querySelectorAll('.msr__lane-buttons button')).map((b) => b.getAttribute('data-speak'));
    expect([left, right]).toEqual(['拿走一隻', '放一隻鞋']);
  });

  it('with motion off, shoes appear without sliding in', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const { container } = mount({ state: at(1, 5), level: 1 });
    fireEvent.click(btn('放一隻鞋'));
    expect(container.querySelector('[data-part="lane-shoe"]')).not.toBeNull();
    expect(container.querySelector('.msr-shoe-in')).toBeNull();
  });

  it('does not expose the answer before it is found, even with hints 1–4 open', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          if (btn('對齊左邊')) fireEvent.click(btn('對齊左邊'));
          expect(leaks(t, exposed(container)), `${level}/${slot}/${seed}`).toBe(false);
          for (let h = 1; h <= 4; h++) {
            fireEvent.click(btn('提示'));
            expect(leaks(t, exposed(container)), `${level}/${slot}/${seed} hint ${h}`).toBe(false);
          }
          unmount();
        }
  });

  it('the picture has a name and speech text, without counts or lengths', () => {
    for (const level of [0, 1, 2, 3]) {
      const { container, unmount } = mount({ state: at(level, 4), level });
      const svg = container.querySelector('svg.msr-board__svg')!;
      expect(svg.getAttribute('role')).toBe('img');
      const label = svg.getAttribute('aria-label')!;
      expect(label.length).toBeGreaterThan(4);
      expect(container.querySelector('.msr-board')?.getAttribute('data-speak')).toBe(label);
      // only where the strip or the ruler starts and ends (從 0, 到 10 公分)
      expect(label.replace(/從 0 /g, '').replace(/到 10 公分/g, '')).not.toMatch(/\d/);
      unmount();
    }
  });

  it('a wrong confirm records once and keeps the task; the right one is supported after that', () => {
    const { box } = mount({ state: at(3, 3), level: 3 });
    const t = st(box).task;
    if (t.kind !== 'ruler') throw new Error('rung 3 is the ruler');
    const wrong = t.options.find((k) => k !== t.answer)!;
    pick(wrong);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    fireEvent.click(btn('重新選'));
    pick(wrong);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledTimes(1);
    expect(box.record).toHaveBeenLastCalledWith(['B9'], 'incorrect');
    fireEvent.click(btn('重新選'));
    pick(t.answer);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(['B9'], 'supported');
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('a ruler not starting at 0 ends with the subtraction', () => {
    const { box, container } = mount({ state: slotState(3, 6, 2), level: 3 });
    const t = st(box).task;
    if (t.kind !== 'ruler') throw new Error('ruler');
    expect(t.bar.start).toBeGreaterThan(0);
    pick(t.answer);
    fireEvent.click(btn('確定'));
    expect(container.querySelector('.msr__equation')?.textContent).toBe(`${t.bar.start + t.answer}－${t.bar.start}＝${t.answer}`);
  });

  it('fewer or more: after the prediction, the child lays the other shoe to check', () => {
    const { box, container } = mount({ state: slotState(1, 9, 3), level: 1 });
    const t = st(box).task;
    if (t.kind !== 'fewer') throw new Error('slot 3 of rung 1 is fewer');
    pick(t.answer);
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['B8'], 'independent');
    expect(btn('下一個')).toBeNull();
    expect(document.activeElement?.getAttribute('data-speak')).toBe('放一隻鞋');
    layShoes(box);
    expect(container.querySelector('.msr__found-line')).not.toBeNull();
    expect(btn('完成這一小段')).not.toBeNull();
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < MEASURE_PIECE; i++) {
        const t = st(box).task;
        if (btn('對齊左邊')) fireEvent.click(btn('對齊左邊'));
        if (t.kind === 'shoes') layShoes(box);
        pick(String(t.answer));
        fireEvent.click(btn('確定'));
        expect(box.record).toHaveBeenLastCalledWith(MEASURE_SKILLS[level], 'independent');
        if (t.kind === 'fewer') layShoes(box);
        fireEvent.click(btn(i === MEASURE_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readMeasureState(undefined)).toBeNull();
    expect(readMeasureState({ v: 1, task: { kind: 'weigh' } })).toBeNull();
    const ok = newMeasurePiece(1, 5) as unknown as Record<string, unknown>;
    expect(readMeasureState(ok)).not.toBeNull();
    expect(readMeasureState({ ...ok, placed: 99 })).toBeNull();
    expect(readMeasureState({ ...ok, level: 3 })).toBeNull(); // shoes are not a ruler task
    expect(readMeasureState({ ...ok, aligned: false })).toBeNull(); // shoes have nothing to line up
    mount({ state: { v: 1, task: { kind: 'shoes', bar: 'x' } }, level: 2 });
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });
});
