import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { PLANT_KINDS, PLANT_NAME, answerAt } from '../../../engine/math/gardenPatterns';
import type { GameApi } from '../types';
import { game, type GardenState } from './GardenPatterns.game';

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
const st = (box: { state: State }) => box.state as GardenState;
const pick = (v: string) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const plantAnswer = (s: GardenState) => (s.task.ask === 'unit' ? String(s.task.unit.length) : answerAt(s.task, s.step));
const wrongFor = (s: GardenState) =>
  s.task.ask === 'unit' ? String(s.task.unitOptions.find((o) => o !== s.task.unit.length)) : PLANT_KINDS.find((k) => k !== answerAt(s.task, s.step))!;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('接著種花 (garden-patterns)', () => {
  it('registers, with plant buttons in a fixed order (picture + spoken name)', () => {
    expect(game.id).toBe('garden-patterns');
    expect(game.pickLevel?.(() => 'unexplored')).toBe(0);
    expect(game.pickLevel?.(() => 'independent')).toBe(2);
    const { container } = mount();
    const choices = [...container.querySelectorAll('.choice')];
    expect(choices.map((c) => c.getAttribute('data-speak'))).toEqual(PLANT_KINDS.map((k) => PLANT_NAME[k]));
    choices.forEach((c) => expect(c.querySelector('svg')).toBeTruthy());
    expect(container.querySelector('[data-state="active"]')).toBeTruthy();
  });

  it('a plant that does not fit is planted, the row is read up to the break, 重新選 takes it out', () => {
    const { container, box } = mount();
    const s = st(box);
    const wrong = wrongFor(s);
    pick(wrong);
    // selecting alone does not plant
    expect(container.querySelector('[data-state="wrong"]')).toBeNull();
    fireEvent.click(btn('確定'));
    expect(container.querySelector('[data-state="wrong"] [data-plant]')!.getAttribute('data-plant')).toBe(wrong);
    expect(box.say).toHaveBeenLastCalledWith(expect.stringMatching(/？$/), 'thinking');
    expect(box.record).toHaveBeenCalledWith(['G2'], 'incorrect');
    fireEvent.click(btn('重新選'));
    expect(container.querySelector('[data-state="wrong"]')).toBeNull();
    expect(container.querySelector('[data-state="active"]')).toBeTruthy();
    pick(plantAnswer(st(box)));
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['G2'], 'supported');
    expect(container.querySelectorAll('[data-frame="solid"]').length).toBeGreaterThan(1);
    expect(box.say).toHaveBeenLastCalledWith(expect.stringMatching(/！$/), 'happy');
  });

  it('plays a whole piece: three "next" tasks and 再種三棵 one place at a time, then a body-move finding', () => {
    const { box } = mount();
    for (let i = 0; i < 4; i++) {
      const s = st(box);
      const places = s.task.ask === 'more3' ? 3 : 1;
      expect(s.task.ask).toBe(i < 3 ? 'next' : 'more3');
      for (let p = 0; p < places; p++) {
        pick(plantAnswer(st(box)));
        fireEvent.click(btn('確定'));
      }
      expect(box.record).toHaveBeenLastCalledWith(['G2'], 'independent');
      expect(box.record).toHaveBeenCalledTimes(i + 1);
      fireEvent.click(btn(i < 3 ? '下一排' : '完成這一小段'));
    }
    expect(box.finishPiece).toHaveBeenCalledWith(expect.stringContaining('拍手、跺腳'));
  });

  it('rung 2: the missing plant and 哪一段一直重複？ (a part that does not repeat is outlined dashed)', () => {
    const { container, box } = mount({ level: 2 });
    expect(st(box).task.ask).toBe('missing');
    pick(plantAnswer(st(box)));
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['G4'], 'independent');
    fireEvent.click(btn('下一排'));
    const s = st(box);
    expect(s.task.ask).toBe('unit');
    pick(wrongFor(s));
    fireEvent.click(btn('確定'));
    expect(container.querySelectorAll('[data-frame="dashed"]').length).toBeGreaterThan(0);
    pick(plantAnswer(st(box)));
    fireEvent.click(btn('確定'));
    expect(container.querySelectorAll('[data-frame="dashed"]')).toHaveLength(0);
    expect(box.record).toHaveBeenLastCalledWith(['G3'], 'supported');
  });

  it('hints 1–4 never name the plant for the empty place; level 3 outlines the repeating parts', () => {
    const { container, box } = mount({ level: 1 });
    const name = PLANT_NAME[answerAt(st(box).task, 0)];
    const hintText = () => container.querySelector('.pond-hint__text')?.textContent ?? '';
    for (let lv = 1; lv <= 4; lv++) {
      fireEvent.click(btn('提示'));
      expect(hintText()).not.toContain(name);
    }
    expect(st(box).hint).toBe(4);
    expect(container.querySelectorAll('[data-frame="solid"]').length).toBeGreaterThan(1);
    expect(container.querySelectorAll('[data-arrow]')).toHaveLength(2);
    // nothing on the bed, its label or what was said names the answer either
    expect(box.say.mock.calls.map((c) => c[0]).join()).not.toContain(name);
  });

  it('restores the same screen after a remount (pause / reload)', () => {
    const first = mount({ level: 1 });
    const s = st(first.box);
    pick(wrongFor(s));
    fireEvent.click(btn('確定'));
    const saved = first.box.state;
    first.unmount();
    const { container, box } = mount({ level: 0, state: saved });
    expect(st(box).task).toEqual(s.task);
    expect(container.querySelector('[data-state="wrong"]')).toBeTruthy();
    expect(document.querySelector<HTMLInputElement>(`input[value="${wrongFor(s)}"]`)!.checked).toBe(true);
  });

  it('every control is a native button or radio (keyboard reachable)', () => {
    const { container } = mount();
    const controls = container.querySelectorAll('button, input');
    expect(controls.length).toBeGreaterThanOrEqual(6);
    controls.forEach((el) => expect(el.getAttribute('tabindex')).not.toBe('-1'));
  });
});
