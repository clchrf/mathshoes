// The core interaction layer: 不跳走 (TapGuard), focus that never falls to the
// page (Button), the answer marks that never move anything (ChoiceGroup), and
// click-to-speak that reads a button's label before what the button says.
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SettingsProvider } from '../../features/settings/SettingsContext';
import { SpeechProvider, useSpeech } from '../speech/SpeechProvider';
import { getSpeechManager } from '../speech/speechManager';
import { TapGuard } from './TapGuard';
import { Button } from './Button';
import { ChoiceGroup, ConfirmHint, Stepper } from './Controls';
import { HintHand, PickAndConfirm } from '../../features/games/kit';
import { settleAfterScreenChange } from '../../engine/input/settle';

/** The check mark's path (Icon 'check'). */
const CHECK = 'M4 12.5l5 5L20 6.5';
const wrapped = (ui: React.ReactNode) => <SettingsProvider>{ui}</SettingsProvider>;

function wrap(ui: React.ReactNode) {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <MemoryRouter>
          <TapGuard />
          {ui}
        </MemoryRouter>
      </SpeechProvider>
    </SettingsProvider>,
  );
}

/** A finger press: pointerdown (touch) then click, as a phone sends it. */
function tap(el: Element, detail = 1, pointerType = 'touch') {
  const down = new Event('pointerdown', { bubbles: true, cancelable: true });
  Object.defineProperty(down, 'pointerType', { value: pointerType });
  el.dispatchEvent(down);
  fireEvent.click(el, { detail, clientX: 100, clientY: 100 });
}
const byLabel = (label: string) => document.querySelector<HTMLButtonElement>(`button[data-speak="${label}"]`)!;

beforeEach(() => {
  // no page change has just happened
  settleAfterScreenChange(-10_000);
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('不跳走: a double tap never skips, leaves or ends', () => {
  it('a second tap on 下一個 at once counts once; a later one counts', () => {
    const next = vi.fn();
    wrap(<Button label="下一個" variant="primary" onClick={next} />);
    tap(byLabel('下一個'));
    tap(byLabel('下一個'));
    expect(next).toHaveBeenCalledTimes(1);
    // the button shows it is waiting (a calm dotted frame), not broken
    expect(byLabel('下一個').hasAttribute('data-tap-held')).toBe(true);
    vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 500);
    tap(byLabel('下一個'));
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('提示 pressed twice at once gives the next hint only (0 → 1, never 0 → 2)', () => {
    function Hints() {
      const [level, setLevel] = useState(0);
      return <HintHand hints={['一', '二', '三']} level={level} onLevel={setLevel} />;
    }
    wrap(<Hints />);
    tap(byLabel('提示'));
    tap(byLabel('提示'));
    expect(document.querySelector('.pond-hint__text')?.textContent).toContain('一');
  });

  it('a tap that lands on 我做完了 where 下一個 just was does nothing', () => {
    const leave = vi.fn();
    function Swap() {
      const [done, setDone] = useState(false);
      return done ? <Button label="我做完了" onClick={leave} /> : <Button label="下一個" variant="primary" onClick={() => setDone(true)} />;
    }
    wrap(<Swap />);
    tap(byLabel('下一個'));
    tap(byLabel('我做完了'));
    expect(leave).not.toHaveBeenCalled();
  });

  it('answers and counting buttons are never held back', () => {
    const count = vi.fn();
    wrap(<Button label="上車一位" onClick={count} />);
    for (let i = 0; i < 5; i++) tap(byLabel('上車一位'));
    expect(count).toHaveBeenCalledTimes(5);
  });

  it('the keyboard, switch scanning and a single mouse click are never held back; a double click is', () => {
    const next = vi.fn();
    wrap(<Button label="下一個" variant="primary" onClick={next} />);
    fireEvent.click(byLabel('下一個'), { detail: 0 });
    fireEvent.click(byLabel('下一個'), { detail: 0 });
    expect(next).toHaveBeenCalledTimes(2);
    tap(byLabel('下一個'), 1, 'mouse');
    tap(byLabel('下一個'), 1, 'mouse');
    expect(next).toHaveBeenCalledTimes(4);
    tap(byLabel('下一個'), 2, 'mouse');
    expect(next).toHaveBeenCalledTimes(4);
  });

  it('right after a new page appears, a stray tap on a way out is ignored', () => {
    const leave = vi.fn();
    wrap(<Button label="休息一下" onClick={leave} />);
    settleAfterScreenChange();
    tap(byLabel('休息一下'));
    expect(leave).not.toHaveBeenCalled();
  });

  it('a press it ignores is not read aloud either', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ speechMode: 'all' }));
    const speak = vi.spyOn(getSpeechManager(), 'speak').mockReturnValue(true);
    wrap(<Button label="下一個" variant="primary" onClick={() => {}} />);
    tap(byLabel('下一個'));
    tap(byLabel('下一個'));
    expect(speak).toHaveBeenCalledTimes(1);
  });
});

describe('focus never falls to the page when a focused button turns itself off', () => {
  function Task({ answer = 'b' }: { answer?: string }) {
    const [selected, setSelected] = useState<string | null>(null);
    const [confirmed, setConfirmed] = useState<string | null>(null);
    const right = confirmed !== null ? confirmed === answer : null;
    return (
      <main>
        <section>
          <h2>哪一個？</h2>
          <PickAndConfirm
            legend="哪一個？"
            options={['a', 'b', 'c'].map((v) => ({ value: v, label: v }))}
            selected={selected}
            confirmed={confirmed}
            correct={right}
            locked={right === true}
            onSelect={setSelected}
            onConfirm={() => setConfirmed(selected)}
            onReset={() => setSelected(null)}
          />
          {right && <Button label="下一個" variant="primary" onClick={() => {}} />}
        </section>
      </main>
    );
  }
  const radio = (v: string) => document.querySelector<HTMLInputElement>(`input[value="${v}"]`)!;

  it('確定 after a wrong answer → 重新選; 重新選 → the answers; 確定 after the right answer → 下一個', () => {
    wrap(<Task />);
    fireEvent.click(radio('a'));
    byLabel('確定').focus();
    fireEvent.click(byLabel('確定'), { detail: 0 });
    expect(document.activeElement).toBe(byLabel('重新選'));
    fireEvent.click(byLabel('重新選'), { detail: 0 });
    expect(document.activeElement).toBe(radio('a'));
    fireEvent.click(radio('b'));
    byLabel('確定').focus();
    fireEvent.click(byLabel('確定'), { detail: 0 });
    expect(document.activeElement).toBe(byLabel('下一個'));
  });

  it('the last 提示 hands focus to the hint itself', () => {
    function Hints() {
      const [level, setLevel] = useState(1);
      return <HintHand hints={['一', '二']} level={level} onLevel={setLevel} />;
    }
    wrap(<Hints />);
    byLabel('提示').focus();
    fireEvent.click(byLabel('提示'), { detail: 0 });
    expect(document.activeElement).toBe(document.querySelector('.pond-hint__text'));
  });

  it('− at the smallest value hands focus to +', () => {
    function S() {
      const [v, setV] = useState(1);
      return <Stepper label="數量" value={v} min={0} max={5} onChange={setV} />;
    }
    wrap(<S />);
    const minus = byLabel('減少數量');
    minus.focus();
    fireEvent.click(minus, { detail: 0 });
    expect(document.activeElement).toBe(byLabel('增加數量'));
  });
});

describe('answer marks: never colour alone, never a check on 再想想, never move anything', () => {
  const opts = ['1', '2', '3'].map((v) => ({ value: v, label: v, numeric: true }));
  it('再想想 has its own icon and dashed frame; 答對了 has the check', () => {
    const { rerender } = render(wrapped(<ChoiceGroup legend="q" options={opts} selected="1" onSelect={() => {}} feedbackFor={{ value: '1', correct: false }} />));
    const mark = document.querySelector('.choice__mark')!;
    expect(mark.textContent).toMatch(/再想想/);
    expect(mark.classList.contains('choice__mark--retry')).toBe(true);
    expect(document.querySelector('.choice.is-retry')).not.toBeNull();
    // the icon is not the check (the tag holds the words; the corner badge the icon)
    expect(document.querySelector('.choice.is-retry')!.innerHTML).not.toContain(CHECK);
    expect(document.querySelector('.choice.is-retry .choice__badge--retry')).not.toBeNull();
    rerender(wrapped(<ChoiceGroup legend="q" options={opts} selected="2" onSelect={() => {}} feedbackFor={{ value: '2', correct: true }} />));
    const right = document.querySelector('.choice__mark')!;
    expect(right.textContent).toMatch(/答對了/);
    expect(right.classList.contains('choice__mark--right')).toBe(true);
    expect(document.querySelector('.choice.is-right .choice__badge--right')!.innerHTML).toContain(CHECK);
  });

  it('「先選一個，再按確定。」 keeps its place when it is no longer needed', () => {
    const { rerender } = render(wrapped(<ConfirmHint show />));
    expect(document.querySelector('.confirm-hint')?.getAttribute('data-shown')).toBe('true');
    rerender(wrapped(<ConfirmHint show={false} />));
    const p = document.querySelector('.confirm-hint')!;
    expect(p).not.toBeNull();
    expect(p.getAttribute('aria-hidden')).toBe('true');
    expect(p.querySelector('[data-speak]')).toBeNull();
  });
});

describe('click-to-speak reads the label first, then what the press says', () => {
  it('in 點什麼都念, pressing 提示 ends on the hint, not on the word 提示', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ speechMode: 'all' }));
    const spoken: string[] = [];
    vi.spyOn(getSpeechManager(), 'speak').mockImplementation((t: string) => (spoken.push(t), true));
    function Hint() {
      const { say } = useSpeech();
      return <Button label="提示" onClick={() => say('先看上面那一排。', 'content')} />;
    }
    wrap(<Hint />);
    act(() => byLabel('提示').click());
    expect(spoken).toEqual(['提示', '先看上面那一排。']);
  });

  it('a stepper with its own words says them once (放一個十元, not 放一個十元十元)', () => {
    render(wrapped(<Stepper label="十元" value={1} min={0} max={5} onChange={() => {}} decreaseLabel="拿回一個十元" increaseLabel="放一個十元" />));
    expect(document.querySelector('button[data-speak="放一個十元"]')).not.toBeNull();
    expect(document.querySelector('button[data-speak="拿回一個十元"]')).not.toBeNull();
    cleanup();
    render(wrapped(<Stepper label="數量" value={1} min={0} max={5} onChange={() => {}} />));
    expect(document.querySelector('button[data-speak="增加數量"]')).not.toBeNull();
  });
});

describe('a grey button says why when tapped (點什麼都念)', () => {
  /** A finger lifted on an element: what a disabled button still gets (no click). */
  const lift = (el: Element) => {
    const up = new Event('pointerup', { bubbles: true, cancelable: true });
    Object.defineProperty(up, 'pointerType', { value: 'touch' });
    el.dispatchEvent(up);
  };
  function spy() {
    const spoken: string[] = [];
    vi.spyOn(getSpeechManager(), 'speak').mockImplementation((t: string) => (spoken.push(t), true));
    return spoken;
  }

  it('確定 and 重新選 before choosing: 「先選一個答案。」; other buttons: their name and 現在還不能按', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ speechMode: 'all' }));
    const spoken = spy();
    wrap(
      <>
        <Button label="重新選" disabled />
        <Button label="確定" variant="primary" disabled />
        <Button label="拿回來" disabled />
      </>,
    );
    expect(byLabel('確定').getAttribute('data-disabled-speak')).toBe('先選一個答案。');
    lift(byLabel('確定'));
    lift(byLabel('重新選'));
    lift(byLabel('拿回來'));
    expect(spoken).toEqual(['先選一個答案。', '先選一個答案。', '拿回來，現在還不能按。']);
  });

  it('stays quiet in the other speech modes, and once the button can be pressed it says its name again', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ speechMode: 'manual' }));
    const spoken = spy();
    wrap(<Button label="確定" disabled />);
    lift(byLabel('確定'));
    expect(spoken).toEqual([]);
    cleanup();
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ speechMode: 'all' }));
    wrap(<Button label="確定" />);
    expect(byLabel('確定').hasAttribute('data-disabled-speak')).toBe(false);
    act(() => byLabel('確定').click());
    expect(spoken).toEqual(['確定']);
  });

  it('an aria-disabled button (it keeps focus) says why on a click or a key', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ speechMode: 'all' }));
    const spoken = spy();
    wrap(<Button label="聽我敲的" aria-disabled />);
    fireEvent.click(byLabel('聽我敲的'), { detail: 0 });
    expect(spoken).toEqual(['聽我敲的，現在還不能按。']);
  });
});

describe('a tap between two answers chooses nothing', () => {
  it('the gaps are covered by a catcher under the options that does nothing', () => {
    const onSelect = vi.fn();
    render(wrapped(<ChoiceGroup legend="q" options={['1', '2'].map((v) => ({ value: v, label: v, numeric: true }))} selected={null} onSelect={onSelect} />));
    const gaps = document.querySelector('.choices__grid > .choices__gaps')!;
    expect(gaps).not.toBeNull();
    // it comes first, so the options are painted over it
    expect(gaps.parentElement!.firstElementChild).toBe(gaps);
    expect(gaps.getAttribute('aria-hidden')).toBe('true');
    fireEvent.click(gaps, { detail: 1 });
    expect(onSelect).not.toHaveBeenCalled();
    expect(document.querySelectorAll('input:checked')).toHaveLength(0);
  });
});

describe('不跳走 on a busy phone', () => {
  it('the wait starts when the press has drawn its new screen: a second tap made meanwhile is still the same double tap', () => {
    // 下一步 that takes longer to draw the next screen than the whole wait (a slow phone)
    const next = vi.fn(() => {
      const until = performance.now() + 450;
      while (performance.now() < until);
    });
    wrap(<Button label="下一步" variant="primary" onClick={next} />);
    tap(byLabel('下一步'));
    tap(byLabel('下一步'));
    expect(next).toHaveBeenCalledTimes(1);
    expect(byLabel('下一步').hasAttribute('data-tap-held')).toBe(true);
  });
});
