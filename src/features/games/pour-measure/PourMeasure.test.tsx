import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { SettingsProvider } from '../../settings/SettingsContext';
import { SpeechProvider } from '../../../components/speech/SpeechProvider';
import { POUR_PIECE, POUR_SKILLS, answerValue, findingLine, namesAnswer, pieceSlots, pourSlotTask, pourTaskFor, retryLine, type PourTaskAny } from '../../../engine/math/pourMeasure';
import type { SkillStatus } from '../../../engine/assessment/skillStatus';
import type { GameApi } from '../types';
import { game, maxWork, newPourPiece, readPourState, type PourState } from './PourMeasure.game';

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
const st = (box: { state: State }) => box.state as PourState;
const pick = (v: string) => fireEvent.click(document.querySelector<HTMLInputElement>(`input[type=radio][value="${v}"]`)!);
const at = (level: number, seed: number) => newPourPiece(level, seed) as unknown as State;
/** A state on `level` whose current task is `task` (or slot `slot`'s task). */
function slotState(level: number, seed: number, slot: number, task?: PourTaskAny): State {
  return { ...newPourPiece(level, seed), done: slot, task: task ?? pourSlotTask(level, seed, slot), fresh: false } as unknown as State;
}
const values = (t: PourTaskAny) => ('options' in t ? t.options.map(String) : t.kind === 'big-cup' ? ['fewer', 'same', 'more'] : ['left', 'same', 'right']);
const radios = (c: HTMLElement) => [...c.querySelectorAll<HTMLInputElement>('input[type=radio]')].map((r) => r.value);
const tools = (c: HTMLElement) => [...c.querySelectorAll('.pm__tool-buttons button')].map((b) => b.getAttribute('data-speak'));

/**
 * What a screen reader or 點擊朗讀 could give, outside the answer options and
 * the drawings: each text node, accessible name and speech text on its own.
 * The numbers on a measuring cup's scale are the thing read, so the drawings
 * (aria-hidden SVG) are left out.
 */
function exposed(container: HTMLElement): string[] {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.choices, svg').forEach((e) => e.remove());
  const parts: string[] = [];
  const walk = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) parts.push(n.textContent);
  clone.querySelectorAll('p, h2, li, legend, label, button, td, tr').forEach((e) => parts.push((e.textContent ?? '').replace(/[\u3105-\u3129ˊˇˋ˙]/g, '')));
  clone.querySelectorAll('[aria-label]').forEach((e) => parts.push(e.getAttribute('aria-label')!));
  clone.querySelectorAll('[data-speak]').forEach((e) => parts.push(e.getAttribute('data-speak')!));
  return parts;
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('倒一倒 (pour-measure)', () => {
  it('registers with four rungs and moves up after two right answers (a hint is fine), not while practising', () => {
    expect(game.id).toBe('pour-measure');
    expect(game.levels).toHaveLength(4);
    const pickLevel = (counts: Record<string, number>, status: (id: string) => SkillStatus = () => 'emerging') => game.pickLevel?.(status, (id) => counts[id] ?? 0);
    expect(pickLevel({})).toBe(0);
    expect(pickLevel({ K1: 1 })).toBe(0);
    expect(pickLevel({ K1: 2 })).toBe(1);
    expect(pickLevel({ K1: 2, K2: 2 })).toBe(2);
    expect(pickLevel({ K1: 2, K2: 2, K3: 2 })).toBe(3);
    // a child who already shows a later skill starts there (stepUpLevel: the highest ready gate)
    expect(pickLevel({ K3: 2 })).toBe(3);
    expect(pickLevel({ K1: 2, K2: 2 }, (id) => (id === 'K2' ? 'practice' : 'emerging'))).toBe(1);
  });

  it('比容量: 重新裝滿 on the left, 把左邊倒進右邊 on the right; pouring shows what happens; still independent', () => {
    const task: PourTaskAny = { kind: 'pour', left: { shape: 'thermos', cap: 4, h: 150 }, right: { shape: 'jar', cap: 6, h: 70 }, ask: 'more', answer: 'right' };
    const { box, container } = mount({ state: slotState(0, 3, 0, task), level: 0 });
    expect(tools(container)).toEqual(['重新裝滿', '把左邊倒進右邊']);
    expect(radios(container)).toEqual(['left', 'same', 'right']);
    expect(btn('重新裝滿').disabled).toBe(true);
    const [left, right] = [...container.querySelectorAll('.pm-vessel')];
    expect(left.getAttribute('data-fill')).toBe('1');
    expect(right.getAttribute('data-fill')).toBe('0');
    // the tall thermos is drawn narrower than the jar
    expect(Number(left.getAttribute('width'))).toBeLessThan(Number(right.getAttribute('width')));
    fireEvent.click(btn('把左邊倒進右邊'));
    expect(st(box).work).toBe(1);
    expect(container.querySelector('.pm__note')?.textContent).toMatch(/保溫瓶的水倒進罐子了：罐子沒有裝滿。/);
    expect(container.querySelector('.pm-board')!.getAttribute('aria-label')).toBe('保溫瓶的水倒進罐子了：罐子沒有裝滿。');
    expect(document.activeElement?.getAttribute('data-speak')).toBe('重新裝滿');
    fireEvent.click(btn('重新裝滿'));
    expect(st(box).work).toBe(0);
    fireEvent.click(btn('把左邊倒進右邊'));
    pick('right');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['K1'], 'independent');
    expect(container.querySelector('.pm__found-line')?.textContent).toMatch(/右邊的罐子裝得比較多/);
    expect(document.activeElement?.getAttribute('data-speak')).toBe('下一個');
  });

  it('比容量, a wrong answer: the stage pours, the host says what happened, recorded once, never 錯', () => {
    const task: PourTaskAny = { kind: 'pour', left: { shape: 'vase', cap: 5, h: 140 }, right: { shape: 'pot', cap: 5, h: 58 }, ask: 'more', answer: 'same' };
    const { box, container } = mount({ state: slotState(0, 3, 1, task), level: 0 });
    pick('left');
    fireEvent.click(btn('確定'));
    expect(st(box).work).toBe(1);
    expect(box.say).toHaveBeenLastCalledWith(retryLine(task, 'left'), 'hint');
    expect(box.say.mock.lastCall![0]).toBe('你選了「左邊」。花瓶的水倒進鍋子，鍋子剛好裝滿。');
    expect(box.record).toHaveBeenCalledTimes(1);
    expect(box.record).toHaveBeenLastCalledWith(['K1'], 'incorrect');
    expect(container.querySelector('.choice.is-retry')).not.toBeNull();
    expect(container.textContent).not.toMatch(/錯/);
    pick('right');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenCalledTimes(1);
    pick('same');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['K1'], 'supported');
  });

  it('倒一杯: a cup at a time until it is full, the cups in a row; a wrong count pours that many', () => {
    const task: PourTaskAny = { kind: 'count', vessel: { shape: 'kettle', cap: 6, h: 110 }, answer: 6, options: [5, 6, 7] };
    const { box, container } = mount({ state: slotState(1, 3, 0, task), level: 1 });
    expect(tools(container)).toEqual(['倒掉', '倒一杯']);
    const cups = () => container.querySelector('.pm-row')!.getAttribute('data-count');
    pick('5');
    fireEvent.click(btn('確定'));
    expect(st(box).work).toBe(5);
    expect(cups()).toBe('5');
    expect(box.say.mock.lastCall![0]).toBe('你選了 5 杯。倒了 5 杯，水壺還沒有滿。');
    fireEvent.click(btn('倒掉'));
    expect(cups()).toBe('0');
    for (let i = 0; i < 6; i++) fireEvent.click(btn('倒一杯'));
    expect(btn('倒一杯').disabled).toBe(true);
    expect(container.querySelector('.pm__note')?.textContent).toMatch(/滿了/);
    expect(container.querySelector('.pm-vessel')!.getAttribute('data-fill')).toBe('1');
    pick('6');
    fireEvent.click(btn('確定'));
    expect(box.record).toHaveBeenLastCalledWith(['K2'], 'supported');
  });

  it('杯子大，杯數就少: hint 4 pours one cup; a wrong answer pours until it is full', () => {
    const task: PourTaskAny = { kind: 'big-cup', vessel: { shape: 'carton', cap: 6, h: 112 }, first: 'small', answer: 'fewer' };
    const { box, container } = mount({ state: slotState(1, 3, 2, task), level: 1 });
    expect(tools(container)).toEqual(['倒掉', '用大杯子倒一杯']);
    expect(radios(container)).toEqual(['fewer', 'same', 'more']);
    for (let h = 1; h <= 4; h++) fireEvent.click(btn('提示'));
    expect(st(box).work).toBe(1);
    expect(container.querySelector('.pm-key')!.classList.contains('pm-hidden')).toBe(false);
    pick('more');
    fireEvent.click(btn('確定'));
    expect(st(box).work).toBe(maxWork(task));
    expect(maxWork(task)).toBe(3);
  });

  it('read a measuring cup: 放大看｜縮小看 is one button that keeps its place; a wrong reading fills 「你選的」 to it', () => {
    const task: PourTaskAny = { kind: 'read', cup: 1000, ml: 400, options: ['0:300', '0:350', '0:400', '0:500'] };
    const { box, container } = mount({ state: slotState(2, 3, 0, task), level: 2 });
    const cup = () => container.querySelector('.mcup')!;
    expect(cup().getAttribute('data-zoom')).toBe('false');
    const label = container.querySelector('.pm-board')!.getAttribute('aria-label')!;
    expect(label).toBe('1 公升的量杯，水面在 300 那條線再往上 2 小格。');
    fireEvent.click(btn('放大看'));
    expect(st(box).zoom).toBe(true);
    expect(cup().getAttribute('data-zoom')).toBe('true');
    expect(btn('縮小看')).not.toBeNull();
    fireEvent.click(btn('縮小看'));
    expect(st(box).zoom).toBe(false);
    const chosen = () => container.querySelectorAll('.pm-cupspot')[1];
    expect(chosen().classList.contains('pm-hidden')).toBe(true);
    pick('0:300');
    fireEvent.click(btn('確定'));
    expect(chosen().classList.contains('pm-hidden')).toBe(false);
    expect(chosen().querySelector('.mcup')!.getAttribute('data-amount')).toBe('300');
    expect(box.say.mock.lastCall![0]).toBe('你選了 300 毫升。「你選的」量杯裡就是 300 毫升，和題目的水比一比。');
    // hint 3: a dashed line on the numbered line under the water
    for (let h = 1; h <= 3; h++) fireEvent.click(btn('提示'));
    expect(container.querySelector('.mcup__mark')?.getAttribute('data-mark')).toBe('300');
  });

  it('倒在一起: the cups fill to 1000 毫升 and the rest stays; the 直式 keeps a blank row; a wrong sum shows in it and in cups', () => {
    const task: PourTaskAny = { kind: 'add', a: { big: 1, small: 700 }, b: { big: 0, small: 500 }, options: ['1:200', '2:200', '2:1200'] };
    const { box, container } = mount({ state: slotState(3, 3, 2, task), level: 3 });
    expect(tools(container)).toEqual(['倒回去', '倒在一起']);
    const text = (c: Element) => (c.querySelector('.sr-only') ?? c).textContent?.trim();
    const cells = () => [...container.querySelectorAll('.pm-column tbody tr')].map((r) => [...r.querySelectorAll('td')].map(text).join('|'));
    expect(cells()).toEqual(['|1|700', '＋||500', '你選的||']);
    const groups = () => [...container.querySelectorAll('.pm-groups .pm-cups')].map((g) => g.getAttribute('data-cups'));
    expect(groups()).toEqual(['1000,700', '500']);
    fireEvent.click(btn('倒在一起'));
    expect(groups()).toEqual(['1000,1000', '200']);
    expect(container.querySelector('.pm-board')!.getAttribute('aria-label')).toBe('倒在一起了。量杯裡：1000 毫升、1000 毫升、200 毫升。');
    const chosenTag = () => container.querySelector('.pm-column__result .pm-column__op span')!.classList.contains('pm-hidden');
    pick('2:1200');
    fireEvent.click(btn('確定'));
    expect(cells()[2]).toBe('你選的|2|1200');
    expect(chosenTag()).toBe(false);
    expect(container.querySelector('.pm-chosen')!.getAttribute('data-chosen')).toBe('3200');
    expect(box.say.mock.lastCall![0]).toBe('你選了 2 公升 1200 毫升。1200 毫升比 1 公升多。「你選的」量杯裡就是 2 公升 1200 毫升，和題目的水比一比。');
    pick('2:200');
    fireEvent.click(btn('確定'));
    expect(cells()[2]).toBe('你選的|2|200');
    expect(chosenTag()).toBe(true); // the answer, not 「你選的」
    expect(container.querySelector('.pm__equation')?.textContent).toMatch(/1 公升 700 毫升 ＋ 500 毫升 ＝ 2 公升 200 毫升/);
  });

  it('does not expose the answer before it is found, even with hints 1–4 open', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3])
        for (const seed of [3, 8, 21, 40]) {
          const { container, unmount, box } = mount({ state: slotState(level, seed, slot), level });
          const t = st(box).task;
          const where = `${level}/${slot}/${seed} ${JSON.stringify(t)}`;
          expect(namesAnswer(exposed(container), t), `${where}: ${exposed(container).join(' | ')}`).toBe(false);
          for (let h = 1; h <= 4; h++) {
            fireEvent.click(btn('提示'));
            expect(namesAnswer(exposed(container), t), `${where} hint ${h}: ${exposed(container).join(' | ')}`).toBe(false);
          }
          unmount();
        }
  });

  it('the picture is one image whose name is what it reads aloud; rungs 0–1 never say 公升 or 毫升', () => {
    for (const level of [0, 1, 2, 3])
      for (const slot of [0, 1, 2, 3]) {
        const { container, unmount } = mount({ state: slotState(level, 5, slot), level });
        const board = container.querySelector('.pm-board')!;
        expect(board.getAttribute('role')).toBe('img');
        expect(board.getAttribute('data-speak')).toBe(board.getAttribute('aria-label'));
        if (level < 2) expect(container.textContent).not.toMatch(/公升|毫升/);
        unmount();
      }
  });

  it('a short piece is four tasks on every rung, then the shell gets the finding', () => {
    for (const level of [0, 1, 2, 3]) {
      const { box, unmount } = mount({ state: at(level, 30 + level), level });
      for (let i = 0; i < POUR_PIECE; i++) {
        pick(answerValue(st(box).task));
        fireEvent.click(btn('確定'));
        expect(box.record).toHaveBeenLastCalledWith(POUR_SKILLS[level], 'independent');
        fireEvent.click(btn(i === POUR_PIECE - 1 ? '完成這一小段' : '下一個'));
      }
      expect(box.finishPiece).toHaveBeenCalledTimes(1);
      expect(box.finishPiece.mock.calls[0][0]).toBe(findingLine(level));
      expect(st(box).greet).toBe(true);
      unmount();
    }
  });

  it('a piece goes slot 0 first, then slots 1–3 in the piece\'s own order, the same after a reload', () => {
    // rung 1 has one kind per slot, so the kinds show the order
    const KIND = ['count', 'cups', 'big-cup', 'mixed'];
    const orders = new Set<string>();
    for (const seed of [11, 12, 13, 14, 15, 16, 17, 18]) {
      const expected = pieceSlots(1, seed).map((slot) => KIND[slot]);
      orders.add(expected.join());
      let saved: State = at(1, seed);
      const seen: string[] = [];
      let prev: PourTaskAny | undefined;
      for (let i = 0; i < POUR_PIECE; i++) {
        // a new visit for every task: the saved piece goes on where it was
        const { box, unmount } = mount({ state: saved, level: 1 });
        const t = st(box).task;
        seen.push(t.kind);
        expect(t).toEqual(pourTaskFor(1, seed + i, i, prev));
        prev = t;
        pick(answerValue(t));
        fireEvent.click(btn('確定'));
        fireEvent.click(btn(i === POUR_PIECE - 1 ? '完成這一小段' : '下一個'));
        saved = box.state;
        unmount();
      }
      expect(seen).toEqual(expected);
    }
    expect(orders.size).toBeGreaterThan(2);
  });

  it('with motion off, the water is just there (no move)', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const { container } = mount({ state: slotState(0, 3, 0), level: 0 });
    fireEvent.click(btn('把左邊倒進右邊'));
    expect(container.querySelector('.pm-animate, .mcup--animate')).toBeNull();
  });

  it('a saved state of another shape starts over', () => {
    expect(readPourState(undefined)).toBeNull();
    expect(readPourState({ v: 1, task: { kind: 'rob' } })).toBeNull();
    const ok = slotState(1, 3, 0) as Record<string, unknown>;
    expect(readPourState(ok)).not.toBeNull();
    const t = ok.task as Extract<PourTaskAny, { kind: 'count' }>;
    expect(readPourState({ ...ok, work: t.vessel.cap })).not.toBeNull();
    expect(readPourState({ ...ok, work: t.vessel.cap + 1 })).toBeNull(); // more cups than it holds
    expect(readPourState({ ...ok, zoom: 'yes' })).toBeNull();
    expect(readPourState({ ...ok, level: 2 })).toBeNull(); // counting cups is not reading a cup
    expect(values(t)).toEqual(t.options.map(String));
  });
});
