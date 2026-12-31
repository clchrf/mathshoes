import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { CUT_PIECE, CUT_SKILLS, addOptions, answerFrac, answerValue, cutTask, namesFraction, readOptions, subOptions, unitOptions, type FracTask } from '../../../engine/math/cutFractions';
import { rational, toWords, unit } from '../../../engine/math/rational';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { rightAnswers } from '../levels';
import { game, newCutPiece, readCutState, type CutState } from './CutFractions.game';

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

const r = (n: number, d: number) => rational(n, d);
const btn = (speak: string) => document.querySelector<HTMLButtonElement>(`button[data-speak="${speak}"]`)!;
const st = (box: { state: State }) => box.state as CutState;
const pick = (v: string | number) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newCutPiece(level, seed) as unknown as State;
/** A state on `level` whose current task is `task` (or slot `slot`'s task). */
function slotState(level: number, seed: number, slot: number, task?: FracTask): State {
  const t = task ?? cutTask(level, seed, slot);
  return { ...newCutPiece(level, seed), done: slot, task: t, fresh: false } as unknown as State;
}
const lane = (c: HTMLElement, id: string) => c.querySelector<HTMLElement>(`.cf-lane[data-lane="${id}"]`)!;
const shaded = (el: Element) => el.querySelectorAll('[data-fill="stripes"]').length;
/** Answer the task right with the controls (shade, or pick). */
function answer(t: FracTask) {
  if (t.kind === 'shade') for (let i = 0; i < t.k; i++) fireEvent.click(btn('塗一份'));
  else pick(answerValue(t));
  fireEvent.click(btn('確定'));
}

/**
 * What a screen reader or 點擊朗讀 could give, outside the answer options:
 * each text node, accessible name and speech text on its own.
 */
function exposed(container: HTMLElement): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('p, h2, li, legend, label, button, [data-part]').forEach((e) => parts.push((e.textContent ?? '').replace(/[\u3105-\u3129ˊˇˋ˙]/g, '')));
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}
function leaks(t: FracTask, parts: string[]) {
  if (t.kind === 'even') return parts.some((p) => /(?:一樣大|格)，是平分|不是平分。|沒有平分，所以/.test(p));
  if (t.kind === 'compare') return parts.some((p) => /(?:上面|下面)比較大|一樣大。/.test(p));
  if (t.kind === 'units') return parts.some((p) => new RegExp(`(?<![\\d/])${t.k} 個`).test(p));
  if (t.kind === 'shade') return parts.some((p) => new RegExp(`塗 ${t.k} 份`).test(p));
  const a = answerFrac(t)!;
  // counting in units (3 個五分之一) names the unit, not the answer; rung 0 asks for the unit itself
  const ps = t.kind === 'name' || t.kind === 'cut' ? parts : parts.map((p) => p.replaceAll(`個${toWords(unit(a.d))}`, '個…'));
  return namesFraction(ps, a);
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('切一切 (cut-fractions)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('cut-fractions');
    expect(game.levels).toHaveLength(4);
    const pickLevel = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pickLevel({})).toBe(0);
    expect(pickLevel({ J1: 1 })).toBe(0);
    expect(pickLevel({ J1: 2 })).toBe(1);
    expect(pickLevel({ J1: 2, J2: 2 })).toBe(2);
    expect(pickLevel({ J1: 2, J2: 2, J3: 2 })).toBe(3);
    expect(pickLevel({ J1: 2, J2: 2 }, (id) => (id === 'J2' ? 'practice' : 'emerging'))).toBe(1);
    expect(game.pickLevel?.(() => 'emerging', (id) => rightAnswers({ J1: { supported: 2, firstTry: 2 } }[id]))).toBe(1);
  });

  it('切成幾份: 減少 on the left, 增加 on the right; the food is cut as the child asks, the first part shaded', () => {
    const task: FracTask = { kind: 'cut', food: 'cake', d: 5, options: unitOptions(5) };
    const { box, container } = mount({ state: slotState(0, 3, 2, task), level: 0 });
    const order = [...container.querySelectorAll('.stepper button')].map((b) => b.getAttribute('data-speak'));
    expect(order).toEqual(['減少切成幾份', '增加切成幾份']);
    expect(container.querySelectorAll('.cf-lane--main line[stroke-linecap="round"]')).toHaveLength(0);
    for (let i = 0; i < 4; i++) fireEvent.click(btn('增加切成幾份'));
    expect(st(box).cuts).toBe(5);
    // four cuts, one part shaded
    expect(container.querySelectorAll('.cf-lane--main line[stroke-linecap="round"]')).toHaveLength(4);
    expect(shaded(lane(container, 'main'))).toBe(1);
    expect(container.querySelector('.cf__picture')!.getAttribute('aria-label')).toMatch(/切成 5 份，塗了 1 份/);
    // fractions small → large, written as fractions
    const values = [...container.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((x) => x.value);
    expect(values).toEqual(['1/5', '1/4', '4/5', '5/5']);
    expect(container.querySelectorAll('.choices .frac')).toHaveLength(4);
    pick('1/5');
    fireEvent.click(btn('確定'));
    // cutting is the activity: still independent
    expect(box.record).toHaveBeenLastCalledWith(['J1'], 'independent');
    expect(container.querySelector('.cf__found-line')?.textContent).toMatch(/五分之一/);
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('a part-to-part answer: the stage shows the chosen fraction on a second bar, the host says what it is; recorded once', () => {
    const task: FracTask = { kind: 'read', food: 'toast', d: 5, k: 3, options: readOptions(3, 5) };
    const { box, container } = mount({ state: slotState(1, 3, 0, task), level: 1 });
    const second = lane(container, 'second');
    expect(second.getAttribute('data-shown')).toBe('false');
    pick('3/2');
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('你選的是二分之三，就是平分成 2 份的 3 份，比一整條還多，畫在下面了。和塗色的部分比一比。', 'hint');
    expect(box.record).toHaveBeenCalledTimes(1);
    expect(box.record).toHaveBeenLastCalledWith(['J2'], 'incorrect');
    // two bars (more than one whole), cut into 2, three parts shaded
    expect(lane(container, 'second').getAttribute('data-shown')).toBe('true');
    expect(lane(container, 'second').querySelectorAll('svg')).toHaveLength(2);
    expect(shaded(lane(container, 'second'))).toBe(3);
    expect(lane(container, 'second').textContent).toMatch(/你選的/);
    expect(container.querySelector('.choice.is-retry .choice__mark')?.textContent).toMatch(/再想想/);
    expect(container.textContent).not.toMatch(/錯/);
    fireEvent.click(btn('重新選'));
    pick('3/5');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['J2'], 'supported');
    expect(lane(container, 'second').getAttribute('data-shown')).toBe('false');
  });

  it('擦一份｜塗一份: 擦 on the left; a wrong count shows 你塗的 and its fraction; 五分之五 is the whole', () => {
    const task: FracTask = { kind: 'shade', food: 'pancake', d: 5, k: 5 };
    const { box, container } = mount({ state: slotState(1, 3, 3, task), level: 1 });
    expect([...container.querySelectorAll('.cf__tool-buttons button')].map((b) => b.getAttribute('data-speak'))).toEqual(['擦一份', '塗一份']);
    expect(btn('確定').disabled).toBe(true);
    expect(btn('擦一份').disabled).toBe(true);
    for (let i = 0; i < 4; i++) fireEvent.click(btn('塗一份'));
    expect(shaded(lane(container, 'main'))).toBe(4);
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(false);
    expect(box.say).toHaveBeenLastCalledWith('你塗了 4 份，是五分之四。要塗的是五分之五。', 'hint');
    expect(lane(container, 'main').textContent).toMatch(/你塗的/);
    expect(container.querySelector('.cf__mark')?.textContent).toMatch(/再想想/);
    expect(btn('確定').disabled).toBe(true);
    fireEvent.click(btn('塗一份'));
    // all of it: 塗一份 turns off and focus moves to 擦一份
    expect(btn('塗一份').disabled).toBe(true);
    expect(document.activeElement?.getAttribute('data-speak')).toBe('擦一份');
    fireEvent.click(btn('確定'));
    expect(st(box).correct).toBe(true);
    expect(box.record).toHaveBeenLastCalledWith(['J2'], 'supported');
    expect(container.querySelector('.cf__found-line')?.textContent).toMatch(/五分之五是 5 個五分之一/);
  });

  it('這樣是平分嗎？: 是｜不是; after a confirm the fair cut is shown next to it; hint 3 puts marks to measure with', () => {
    const task: FracTask = { kind: 'even', food: 'toast', parts: [4, 2, 3, 3], ask: 'even', answer: 'no' };
    const { box, container } = mount({ state: slotState(0, 3, 0, task), level: 0 });
    expect([...container.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((x) => x.value)).toEqual(['yes', 'no']);
    expect(container.querySelectorAll('[data-tick]')).toHaveLength(0);
    for (let h = 1; h <= 3; h++) fireEvent.click(btn('提示'));
    expect(container.querySelectorAll('.cf-lane--main [data-tick]')).toHaveLength(13);
    pick('yes');
    fireEvent.click(btn('確定'));
    expect(box.say.mock.lastCall?.[0]).toBe('你選了「是」。下面是平分成 4 份的樣子，和它比一比。');
    expect(lane(container, 'second').getAttribute('data-shown')).toBe('true');
    expect(lane(container, 'second').textContent).toMatch(/平分成 4 份/);
    fireEvent.click(btn('重新選'));
    pick('no');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['J1'], 'supported');
  });

  it('比大小: two bars left-aligned, 上面｜一樣大｜下面 in one row; a wrong side gets a dashed line where it ends', () => {
    const task: FracTask = { kind: 'compare', food: 'cake', pair: 'unit', top: unit(5), bottom: unit(3), answer: 'bottom' };
    const { box, container } = mount({ state: slotState(2, 3, 2, task), level: 2 });
    expect([...container.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((x) => x.value)).toEqual(['top', 'same', 'bottom']);
    expect(container.querySelectorAll('[data-mark]')).toHaveLength(0);
    // the same scale in both lanes: same viewBox
    const boxes = [...container.querySelectorAll('.cf-lane--top svg, .cf-lane--bottom svg')].map((s) => s.getAttribute('viewBox'));
    expect(new Set(boxes).size).toBe(1);
    expect(lane(container, 'top').querySelector('.frac')?.textContent).toBe('15');
    pick('top');
    fireEvent.click(btn('確定'));
    expect(box.say.mock.lastCall?.[0]).toBe('你選了「上面」。虛線畫在上面塗色部分的最右邊，下面的塗色到哪裡呢？');
    expect(container.querySelectorAll('[data-mark]')).toHaveLength(2);
    fireEvent.click(btn('重新選'));
    pick('bottom');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['J3'], 'supported');
    expect(container.querySelector('.cf__found-line')?.textContent).toMatch(/切成越多份，一份就越小/);
  });

  it('同分母加減: the equation over the bars with a blank; stripes and dots; 7/5 is two bars and stays 五分之七', () => {
    const task: FracTask = { kind: 'add', food: 'toast', a: r(4, 5), b: r(3, 5), options: addOptions(r(4, 5), r(3, 5)) };
    const { box, container } = mount({ state: slotState(3, 3, 2, task), level: 3 });
    const eq = container.querySelector('[data-part="equation"] .frac-eq')!;
    expect(eq.getAttribute('aria-label')).toBe('五分之四加五分之三等於多少');
    expect(eq.querySelectorAll('[data-blank]')).toHaveLength(1);
    const main = lane(container, 'main');
    expect(main.querySelectorAll('svg')).toHaveLength(1);
    expect(main.querySelector('svg')!.getAttribute('data-span')).toBe('2');
    expect(main.querySelectorAll('[data-fill="stripes"]')).toHaveLength(4);
    expect(main.querySelectorAll('[data-fill="dots"]')).toHaveLength(3);
    pick('7/10');
    fireEvent.click(btn('確定'));
    expect(box.say.mock.lastCall?.[0]).toMatch(/^你選的是十分之七/);
    fireEvent.click(btn('重新選'));
    pick('7/5');
    fireEvent.click(btn('確定'));
    expect(container.querySelector('[data-part="equation"] .frac-eq')!.getAttribute('aria-label')).toBe('五分之四加五分之三等於五分之七');
    expect(container.querySelector('.cf__found-line')?.textContent).toMatch(/五分之七，比一整條還多/);
    expect(container.textContent).not.toMatch(/又|帶分數|假分數/);
  });

  it('1 − 2/5: 1 is shown as 五分之五, the parts taken away dashed; the found equations say 1 = 5/5', () => {
    const task: FracTask = { kind: 'sub', food: 'cake', a: r(5, 5), b: r(2, 5), fromOne: true, options: subOptions(r(5, 5), r(2, 5)) };
    const { container } = mount({ state: slotState(3, 3, 1, task), level: 3 });
    expect(container.querySelector('[data-part="equation"] .frac-eq')!.getAttribute('aria-label')).toBe('一減五分之二等於多少');
    expect(container.querySelector('.cf__picture')!.getAttribute('aria-label')).toMatch(/是五分之五，虛線的 2 份拿走了/);
    pick('3/5');
    fireEvent.click(btn('確定'));
    // the equation over the picture is filled in; under it only what it adds: 1 = 5/5
    expect(container.querySelector('[data-part="equation"] .frac-eq')!.getAttribute('aria-label')).toBe('一減五分之二等於五分之三');
    const found = [...container.querySelectorAll('.cf__found-equation .frac-eq')].map((e) => e.getAttribute('aria-label'));
    expect(found).toEqual(['一等於五分之五']);
  });

  it('the second picture’s caption has its room from the start (unseen, not read), so a wrong 確定 moves nothing', () => {
    const room = (c: HTMLElement) => [...lane(c, 'second').querySelectorAll('.cf-lane__caption--room')];
    // 蔥油餅 cut into 4: 平分成 4 份 ¼ waits beside it, hidden
    const even: FracTask = { kind: 'even', food: 'pancake', parts: [4, 2, 3, 3], ask: 'unit', answer: 'no' };
    let m = mount({ state: slotState(0, 3, 0, even), level: 0 });
    expect(room(m.container).map((p) => [p.querySelector('.sr-only')?.textContent, p.querySelector('.frac')?.textContent])).toEqual([['平分成 4 份', '14']]);
    expect(room(m.container).every((p) => p.getAttribute('aria-hidden') === 'true')).toBe(true);
    m.unmount();
    // 五分之三是幾個五分之一？ room for 你選的 2 個… and 你選的 5 個…, never for the answer (3 個)
    const units: FracTask = { kind: 'units', food: 'pancake', d: 5, k: 3, options: [2, 3, 5] };
    m = mount({ state: slotState(1, 3, 2, units), level: 1 });
    const words = room(m.container).map((p) => p.querySelector('.sr-only')?.textContent);
    expect(words).toEqual(['你選的 2 個五分之一', '你選的 5 個五分之一']);
    pick('5');
    fireEvent.click(btn('確定'));
    expect(lane(m.container, 'second').getAttribute('data-shown')).toBe('true');
    expect(room(m.container)).toHaveLength(2);
    m.unmount();
    // shading: 再想想 by 確定 is there from the start, unseen
    const shade: FracTask = { kind: 'shade', food: 'cake', d: 5, k: 3 };
    m = mount({ state: slotState(1, 3, 1, shade), level: 1 });
    expect(m.container.querySelector('.cf__mark')?.getAttribute('data-shown')).toBe('false');
    fireEvent.click(btn('塗一份'));
    fireEvent.click(btn('確定'));
    expect(m.container.querySelector('.cf__mark')?.getAttribute('data-shown')).toBe('true');
  });

  it('with motion off, the chosen picture appears without coming in', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const task: FracTask = { kind: 'name', food: 'cake', d: 4, options: unitOptions(4) };
    const { container } = mount({ state: slotState(0, 3, 1, task), level: 0 });
    pick('3/4');
    fireEvent.click(btn('確定'));
    expect(lane(container, 'second').getAttribute('data-shown')).toBe('true');
    expect(container.querySelector('.m-arrive')).toBeNull();
  });

  it('does not expose the answer before it is found, even with hints 1–4 open (every rung)', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21, 40, 77]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          const where = `${level}/${slot}/${seed} ${JSON.stringify(t)}`;
          expect(leaks(t, exposed(container)), `${where}: ${exposed(container).join(' | ')}`).toBe(false);
          for (let h = 1; h <= 4; h++) {
            fireEvent.click(btn('提示'));
            expect(leaks(t, exposed(container)), `${where} hint ${h}: ${exposed(container).join(' | ')}`).toBe(false);
          }
          unmount();
        }
  });

  it('the picture is one image with a name; nothing inside it is read on its own', () => {
    for (const level of [0, 1, 2, 3]) {
      const { container, unmount } = mount({ state: at(level, 4), level });
      const pic = container.querySelector('.cf__picture')!;
      expect(pic.getAttribute('role')).toBe('img');
      expect(pic.getAttribute('data-speak')).toBe(pic.getAttribute('aria-label'));
      expect(pic.querySelectorAll('[data-speak], [role="img"]')).toHaveLength(0);
      expect([...pic.querySelectorAll('svg')].every((s) => s.getAttribute('aria-hidden') === 'true')).toBe(true);
      unmount();
    }
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < CUT_PIECE; i++) {
        answer(st(box).task);
        expect(box.record).toHaveBeenLastCalledWith(CUT_SKILLS[level], 'independent');
        fireEvent.click(btn(i === CUT_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).not.toMatch(/^剛剛你發現了/);
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a saved state of another shape starts over', () => {
    expect(readCutState(undefined)).toBeNull();
    expect(readCutState({ v: 1, task: { kind: 'rob' } })).toBeNull();
    const ok = slotState(1, 5, 1) as Record<string, unknown>;
    expect(readCutState(ok)).not.toBeNull();
    const t = (ok as unknown as CutState).task;
    if (t.kind !== 'shade') throw new Error('slot 1 shades');
    expect(readCutState({ ...ok, shaded: t.d + 1 })).toBeNull();
    expect(readCutState({ ...ok, level: 0 })).toBeNull(); // shading is not on rung 0
    expect(readCutState({ ...ok, cuts: 0 })).toBeNull();
    expect(readCutState({ ...ok, cuts: 1.5 })).toBeNull();
    mount({ state: { v: 1, task: { kind: 'read', d: 'x' } }, level: 2 });
    expect(screen.getAllByRole('radio').length).toBeGreaterThanOrEqual(3);
  });
});
