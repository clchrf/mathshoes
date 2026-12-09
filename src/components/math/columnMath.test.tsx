import { afterEach, describe, expect, it } from 'vitest';
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

afterEach(cleanup);
import {
  ColumnMath,
  borrowInto,
  checkBoard,
  clearSelected,
  createBoard,
  demonstrateOne,
  expectedCell,
  pressDigit,
  tapCell,
  undo,
  type ColumnBoardState,
  type ColumnMode,
} from './ColumnMath';
import ColumnWidget, { columnFlags } from '../../features/learning/widgets/ColumnWidget';

function Harness({ initial, mode = 'learn' }: { initial: ColumnBoardState; mode?: ColumnMode }) {
  const [s, setS] = useState(initial);
  return (
    <>
      <ColumnMath state={s} onChange={setS} mode={mode} allowBorrow />
      <output data-testid="json">{JSON.stringify({ cells: s.cells, borrows: s.borrows, selected: s.selected, pending: s.pending })}</output>
    </>
  );
}

const cell = (c: HTMLElement, id: string) => c.querySelector(`[data-cell="${id}"]`) as HTMLElement;
const value = (c: HTMLElement, id: string) => cell(c, id)?.querySelector('.cm-cell__value')?.textContent ?? null;
const padKey = (d: number) => screen.getAllByRole('button').find((b) => b.classList.contains('cm-pad__key') && b.textContent?.startsWith(String(d)))!;

describe('column board model', () => {
  it('tap a cell, then pick a digit', () => {
    let s = createBoard(28, 15, '+');
    s = tapCell(s, 'ans-ones');
    s = pressDigit(s, 3);
    expect(s.cells['ans-ones']).toBe('3');
    expect(s.selected).toBe('ans-ones');
  });

  it('pick a digit, then tap a cell (the cell is filled, the pick is used up)', () => {
    let s = createBoard(28, 15, '+');
    s = pressDigit(s, 1);
    expect(s.pending).toBe(1);
    s = tapCell(s, 'carry-tens');
    expect(s.cells['carry-tens']).toBe('1');
    expect(s.pending).toBeNull();
    expect(s.selected).toBeNull();
  });

  it('two-digit 退位格 accepts 12; a single-digit cell is replaced', () => {
    let s = borrowInto(createBoard(42, 17, '-'), 'ones');
    s = tapCell(s, 'work-ones');
    s = pressDigit(pressDigit(s, 1), 2);
    expect(s.cells['work-ones']).toBe('12');
    s = tapCell(s, 'ans-ones');
    s = pressDigit(pressDigit(s, 4), 5);
    expect(s.cells['ans-ones']).toBe('5');
  });

  it('undo walks back every change, clear empties the selected cell', () => {
    let s = createBoard(28, 15, '+');
    s = pressDigit(tapCell(s, 'ans-ones'), 3);
    s = pressDigit(tapCell(s, 'ans-tens'), 4);
    s = clearSelected(s);
    expect(s.cells['ans-tens']).toBeUndefined();
    s = undo(s);
    expect(s.cells['ans-tens']).toBe('4');
    s = undo(undo(s));
    expect(s.cells).toEqual({});
    expect(undo(s)).toBe(s);
  });

  it('expected cells: carry above the tens, borrow records, leading zeros', () => {
    const add = createBoard(28, 15, '+');
    expect(expectedCell(add, 'carry-tens')).toBe('1');
    expect(expectedCell(add, 'ans-ones')).toBe('3');
    const sub = borrowInto(createBoard(100, 1, '-'), 'ones');
    const chain = borrowInto(sub, 'tens');
    expect(expectedCell(chain, 'work-tens')).toBe('9');
    expect(expectedCell(chain, 'work-ones')).toBe('10');
    expect(expectedCell(chain, 'ans-hundreds')).toBe('');
  });

  it('check is per column and blank / 0 in an unused leading place is fine', () => {
    let s = createBoard(100, 1, '-');
    s = { ...s, cells: { 'ans-ones': '9', 'ans-tens': '9' } };
    expect(checkBoard(s)).toEqual({ ones: 'ok', tens: 'ok', hundreds: 'ok' });
    s = { ...s, cells: { 'ans-ones': '9', 'ans-tens': '8' } };
    expect(checkBoard(s)).toMatchObject({ ones: 'ok', tens: 'again' });
  });

  it('a demonstration fills ONE cell and never the last one', () => {
    const all = () => true;
    let s = createBoard(28, 15, '+');
    s = demonstrateOne(s, all)!;
    expect(Object.keys(s.cells)).toHaveLength(1);
    s = { ...s, cells: { 'ans-ones': '3', 'carry-tens': '1' } };
    expect(demonstrateOne(s, all)).toBeNull();
  });
});

describe('<ColumnMath> input methods', () => {
  it('auto-aligns digits: ones RIGHT, tens LEFT', () => {
    const { container } = render(<Harness initial={createBoard(28, 5, '+')} />);
    const cols = [...container.querySelectorAll('.cm-col[data-place]')].map((c) => c.getAttribute('data-place'));
    expect(cols).toEqual(['tens', 'ones']);
    const digits = (place: string) => [...container.querySelectorAll(`.cm-col[data-place="${place}"] .cm-digit`)].map((d) => d.textContent);
    expect(digits('ones')).toEqual(['8', '5']);
    expect(digits('tens')).toEqual(['2', '']);
  });

  it('on-screen pad: tap a cell, then a digit', () => {
    const { container } = render(<Harness initial={createBoard(28, 15, '+')} />);
    fireEvent.click(cell(container, 'ans-ones'));
    expect(cell(container, 'ans-ones').className).toContain('is-selected');
    fireEvent.click(padKey(3));
    expect(value(container, 'ans-ones')).toBe('3');
  });

  it('on-screen pad: pick a digit, then tap a cell', () => {
    const { container } = render(<Harness initial={createBoard(28, 15, '+')} />);
    fireEvent.click(padKey(1));
    expect(padKey(1).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(cell(container, 'carry-tens'));
    expect(value(container, 'carry-tens')).toBe('1');
    expect(padKey(1).getAttribute('aria-pressed')).toBe('false');
  });

  it('physical keyboard: digits, arrows, Backspace, Ctrl+Z', () => {
    const { container } = render(<Harness initial={createBoard(28, 15, '+')} />);
    const tens = cell(container, 'ans-tens');
    act(() => tens.focus());
    fireEvent.keyDown(tens, { key: '4' });
    expect(value(container, 'ans-tens')).toBe('4');
    fireEvent.keyDown(cell(container, 'ans-tens'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(cell(container, 'ans-ones'));
    fireEvent.keyDown(cell(container, 'ans-ones'), { key: '3' });
    expect(value(container, 'ans-ones')).toBe('3');
    fireEvent.keyDown(cell(container, 'ans-ones'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(cell(container, 'carry-tens'));
    fireEvent.keyDown(cell(container, 'carry-tens'), { key: '1' });
    expect(value(container, 'carry-tens')).toBe('1');
    fireEvent.keyDown(cell(container, 'carry-tens'), { key: 'Backspace' });
    expect(value(container, 'carry-tens')).toBe('');
    fireEvent.keyDown(cell(container, 'carry-tens'), { key: 'z', ctrlKey: true });
    expect(value(container, 'carry-tens')).toBe('1');
  });

  it('roving tab stop: only one board cell is in the Tab order', () => {
    const { container } = render(<Harness initial={createBoard(28, 15, '+')} />);
    const inTab = [...container.querySelectorAll('button.cm-cell')].filter((b) => b.getAttribute('tabindex') === '0');
    expect(inTab).toHaveLength(1);
    expect(inTab[0].getAttribute('data-cell')).toBe('ans-ones');
  });

  it('復原 button undoes, 清除 clears', () => {
    const { container } = render(<Harness initial={createBoard(28, 15, '+')} />);
    fireEvent.click(cell(container, 'ans-ones'));
    fireEvent.click(padKey(7));
    fireEvent.click(screen.getByRole('button', { name: '清除' }));
    expect(value(container, 'ans-ones')).toBe('');
    fireEvent.click(screen.getByRole('button', { name: '復原' }));
    expect(value(container, 'ans-ones')).toBe('7');
  });

  it('cells are speakable with place + role + digit', () => {
    const { container } = render(<Harness initial={{ ...createBoard(28, 15, '+'), cells: { 'carry-tens': '1' } }} />);
    expect(cell(container, 'carry-tens').getAttribute('data-speak')).toBe('十位進位格，一');
    const top = container.querySelector('.cm-col[data-place="tens"] .cm-digit')!;
    expect(top.getAttribute('data-speak')).toBe('十位，二');
  });
});

describe('carry and borrow rendering', () => {
  it('addition shows a carry cell above the tens only', () => {
    const { container } = render(<Harness initial={createBoard(28, 15, '+')} />);
    expect(cell(container, 'carry-tens')).not.toBeNull();
    expect(cell(container, 'carry-ones')).toBeNull();
  });

  it('退位 crosses out the tens digit and opens 退位格 with a 10＋ label', () => {
    const { container } = render(<Harness initial={createBoard(42, 17, '-')} />);
    expect(cell(container, 'work-tens')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '從十位拆一個十給個位' }));
    const tensTop = container.querySelector('.cm-col[data-place="tens"] .cm-digit')!;
    expect(tensTop.className).toContain('is-struck');
    expect(tensTop.textContent).toContain('4');
    expect(cell(container, 'work-tens')).not.toBeNull();
    expect(cell(container, 'work-ones').querySelector('.cm-cell__tag')?.textContent).toBe('10＋');
    // the new values are written by the child, never pre-filled
    expect(value(container, 'work-tens')).toBe('');
    expect(value(container, 'work-ones')).toBe('');
  });
});

describe('tool mode', () => {
  it('the child enters both numbers; the board aligns them', () => {
    const { container } = render(<Harness initial={createBoard(null, null, '+')} mode="tool" />);
    expect(container.querySelector('.cm-board')).toBeNull();
    fireEvent.click(cell(container, 'in-a'));
    fireEvent.click(padKey(2));
    fireEvent.click(padKey(8));
    fireEvent.click(cell(container, 'in-b'));
    fireEvent.click(padKey(1));
    fireEvent.click(padKey(5));
    expect(value(container, 'in-a')).toBe('28');
    const cols = [...container.querySelectorAll('.cm-col[data-place]')].map((c) => c.getAttribute('data-place'));
    expect(cols).toEqual(['tens', 'ones']);
  });

  it('檢查 names the column to look at again and NEVER fills in answers', () => {
    const { container } = render(<Harness initial={{ ...createBoard(28, 15, '+'), cells: { 'in-a': '28', 'in-b': '15' } }} mode="tool" />);
    fireEvent.click(cell(container, 'ans-ones'));
    fireEvent.click(padKey(2)); // wrong on purpose
    const before = screen.getByTestId('json').textContent;
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    const after = JSON.parse(screen.getByTestId('json').textContent!);
    expect(after.cells).toEqual(JSON.parse(before!).cells);
    expect(value(container, 'ans-tens')).toBe('');
    expect(value(container, 'carry-tens')).toBe('');
    const msg = container.querySelector('.cm-check-msg')!.textContent!;
    expect(msg).toContain('請再看一次個位');
    expect(msg).toContain('十位的答案格還空著');
    expect(msg).not.toContain('43');
    expect(msg).not.toMatch(/[0-9]/);
  });

  it('refuses negative results with a friendly note instead of a board', () => {
    const { container } = render(<Harness initial={{ ...createBoard(5, 7, '-'), cells: { 'in-a': '5', 'in-b': '7' } }} mode="tool" />);
    expect(container.querySelector('.cm-board')).toBeNull();
    expect(container.querySelector('.cm-note')?.textContent).toContain('第一個數要比第二個數大');
  });
});

describe('ColumnWidget (lesson)', () => {
  it('stages share state; flags drive the lesson goals', () => {
    let saved: Record<string, unknown> | undefined;
    const set = (n: Record<string, unknown>) => (saved = n);
    const props = { a: 28, b: 15, op: '+' as const, stage: 'exchange' as const, representation: 'blocks' as const };
    const { rerender } = render(<ColumnWidget props={props} state={saved} setState={set} hintLevel={0} mode="lesson" />);
    fireEvent.click(screen.getByRole('button', { name: '十個一換成一個十' }));
    expect(saved?.exchanged).toBe(true);
    expect(saved?.matOnes).toBe(3);
    expect(saved?.matTens).toBe(4);
    // next step (record) re-uses the same state
    rerender(<ColumnWidget props={{ ...props, stage: 'record' }} state={saved} setState={set} hintLevel={0} mode="lesson" />);
    expect(screen.getByText('現在：4個十和3個一', { selector: '.sr-only' })).toBeTruthy();
  });

  it('columnFlags: carryOk / answerOk / borrowOk', () => {
    const add = { board: { ...createBoard(28, 15, '+'), cells: { 'ans-ones': '3', 'carry-tens': '1' } }, matTens: 3, matOnes: 13 };
    expect(columnFlags(add, 28, 15, '+')).toMatchObject({ carryOk: true, answerOk: false, exchanged: false });
    const sub0 = borrowInto(createBoard(42, 17, '-'), 'ones');
    const sub = { board: { ...sub0, cells: { 'work-tens': '3', 'work-ones': '12', 'ans-ones': '5', 'ans-tens': '2' } }, matTens: 3, matOnes: 12 };
    expect(columnFlags(sub, 42, 17, '-')).toMatchObject({ borrowOk: true, onesOk: true, answerOk: true, exchanged: true });
  });
});
