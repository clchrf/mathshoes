import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { columnAddition, columnSubtraction, type Place } from '../../engine/math/operations';
import { numberToChinese } from '../../engine/math/numbers';
import { Zh } from '../zhuyin/ZhuyinText';
import { Button } from '../accessibility/Button';
import { ChoiceGroup, Segmented, Switch } from '../accessibility/Controls';
import { Icon } from '../accessibility/Icon';
import { Equation } from './Equation';
import './columnMath.css';

/* ================================================================== */
/* Pure board model. Everything is serialisable so a lesson widget can  */
/* store it (pause / reload / resume) and several steps can share it.   */
/* The math truth comes from engine/math/operations.ts.                 */
/* ================================================================== */

export type ColumnOp = '+' | '-';
export type ColumnMode = 'learn' | 'tool';

/** right → left, index = power of ten */
export const PLACE_ORDER: Place[] = ['ones', 'tens', 'hundreds'];
export const PLACE_NAMES: Record<Place, string> = { hundreds: '百位', tens: '十位', ones: '個位' };
const UNIT_NAMES: Record<Place, string> = { hundreds: '百', tens: '十', ones: '一' };

export type CellKind = 'carry' | 'work' | 'ans' | 'in';
const KIND_NAMES: Record<CellKind, string> = { carry: '進位格', work: '退位格', ans: '答案格', in: '' };

export interface ColumnSnapshot {
  a: number | null;
  b: number | null;
  op: ColumnOp;
  /** cell id → digits typed ('' = empty). ids: carry-<place>, work-<place>, ans-<place>, in-a, in-b */
  cells: Record<string, string>;
  /** places that received a borrowed ten (the place on their left lent it) */
  borrows: Place[];
}

export type ColumnStatus = 'ok' | 'again' | 'empty';

export interface ColumnBoardState extends ColumnSnapshot {
  history: ColumnSnapshot[];
  selected: string | null;
  /** digit picked on the pad first, waiting for a cell to be tapped */
  pending: number | null;
  /** last cell written: the next digit appends (for two-digit cells such as 12) */
  lastWritten: string | null;
  showNames: boolean;
  /** result of the 檢查 button; cleared on every edit */
  check: Partial<Record<Place, ColumnStatus>> | null;
}

const MAX_HISTORY = 100;

export function createBoard(a: number | null, b: number | null, op: ColumnOp, showNames = true): ColumnBoardState {
  return { a, b, op, cells: {}, borrows: [], history: [], selected: null, pending: null, lastWritten: null, showNames, check: null };
}

/** Accept older / partial saved state safely. */
export function normalizeBoard(raw: unknown, fallback: ColumnBoardState): ColumnBoardState {
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as Partial<ColumnBoardState>;
  return {
    ...fallback,
    ...r,
    cells: { ...(r.cells ?? {}) },
    borrows: Array.isArray(r.borrows) ? r.borrows : [],
    history: Array.isArray(r.history) ? r.history : [],
  };
}

export function placeIndex(p: Place): number {
  return PLACE_ORDER.indexOf(p);
}
export function leftOf(p: Place): Place | null {
  return PLACE_ORDER[placeIndex(p) + 1] ?? null;
}
function digitAt(n: number, p: Place): number {
  return Math.floor(n / 10 ** placeIndex(p)) % 10;
}
function len(n: number): number {
  return String(n).length;
}

/** Can the board compute this problem? (0–999, no negative results, result ≤ 999) */
export function problemIssue(s: Pick<ColumnSnapshot, 'a' | 'b' | 'op'>): 'missing' | 'negative' | 'too-big' | null {
  if (s.a === null || s.b === null) return 'missing';
  if (s.a > 999 || s.b > 999) return 'too-big';
  if (s.op === '-' && s.b > s.a) return 'negative';
  if (s.op === '+' && s.a + s.b > 999) return 'too-big';
  return null;
}

export function resultOf(s: Pick<ColumnSnapshot, 'a' | 'b' | 'op'>): number | null {
  if (problemIssue(s)) return null;
  return s.op === '+' ? s.a! + s.b! : s.a! - s.b!;
}

/** Place columns, LEFT → RIGHT (ones always the rightmost). */
export function boardPlaces(s: Pick<ColumnSnapshot, 'a' | 'b' | 'op'>): Place[] {
  const r = resultOf(s);
  if (r === null) return [];
  const width = Math.max(len(s.a!), len(s.b!), len(r));
  return PLACE_ORDER.slice(0, width).reverse();
}

/** Columns whose top digit is crossed out because they lent a ten to the right. */
export function lenderPlaces(s: Pick<ColumnSnapshot, 'borrows'>): Place[] {
  return s.borrows.map(leftOf).filter((p): p is Place => p !== null);
}

/** Columns that have a 退位格 (new top value written above): receivers and lenders. */
export function workPlaces(s: Pick<ColumnSnapshot, 'borrows'>): Place[] {
  return [...new Set([...s.borrows, ...lenderPlaces(s)])];
}

export function cellKind(id: string): CellKind {
  return id.split('-')[0] as CellKind;
}
export function cellPlace(id: string): Place | null {
  const p = id.split('-')[1];
  return PLACE_ORDER.includes(p as Place) ? (p as Place) : null;
}
export function cellMaxLength(id: string): number {
  const k = cellKind(id);
  return k === 'in' ? 3 : k === 'work' ? 2 : 1;
}

/** Writable cells that exist on the board right now (inputs excluded). */
export function boardCellIds(s: ColumnSnapshot): string[] {
  const places = boardPlaces(s);
  const work = workPlaces(s);
  const out: string[] = [];
  for (const p of places) {
    if (s.op === '+' && p !== 'ones') out.push(`carry-${p}`);
    if (s.op === '-' && work.includes(p)) out.push(`work-${p}`);
    out.push(`ans-${p}`);
  }
  return out;
}

function snapshot(s: ColumnBoardState): ColumnSnapshot {
  return { a: s.a, b: s.b, op: s.op, cells: s.cells, borrows: s.borrows };
}
function withHistory(s: ColumnBoardState): ColumnBoardState {
  return { ...s, history: [...s.history, snapshot(s)].slice(-MAX_HISTORY), check: null };
}
function parseInput(v: string | undefined): number | null {
  return v ? Number(v) : null;
}
/** Only the operand inputs survive a change of the problem. */
function inputsOnly(cells: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  if (cells['in-a']) out['in-a'] = cells['in-a'];
  if (cells['in-b']) out['in-b'] = cells['in-b'];
  return out;
}

/**
 * Write one digit into a cell. A second digit appends when the same cell was
 * just written and still has room (so "1" then "2" gives 12 in a 退位格).
 * `keepSelection` = the pad was used in "tap a cell, then pick a digit" order.
 */
export function writeDigit(s: ColumnBoardState, id: string, digit: number, keepSelection = true): ColumnBoardState {
  const cur = s.cells[id] ?? '';
  const max = cellMaxLength(id);
  let next = s.lastWritten === id && cur.length < max ? cur + String(digit) : String(digit);
  if (cellKind(id) === 'in') next = String(Number(next)); // no leading zeros in operands
  const base = withHistory(s);
  let cells = { ...s.cells, [id]: next };
  let { a, b, borrows } = s;
  if (id === 'in-a' || id === 'in-b') {
    a = parseInput(cells['in-a']);
    b = parseInput(cells['in-b']);
    cells = inputsOnly(cells);
    borrows = [];
  }
  return { ...base, a, b, borrows, cells, pending: null, lastWritten: id, selected: keepSelection ? id : s.selected };
}

/** Tap / click a cell: places a picked digit, otherwise selects the cell. */
export function tapCell(s: ColumnBoardState, id: string): ColumnBoardState {
  if (s.pending !== null) return writeDigit(s, id, s.pending, false);
  return { ...s, selected: id, lastWritten: s.selected === id ? s.lastWritten : null };
}

/** Pad digit: writes into the selected cell, or is picked and waits for a cell. */
export function pressDigit(s: ColumnBoardState, digit: number): ColumnBoardState {
  if (s.selected) return writeDigit(s, s.selected, digit, true);
  return { ...s, pending: s.pending === digit ? null : digit };
}

export function clearSelected(s: ColumnBoardState): ColumnBoardState {
  if (s.pending !== null) return { ...s, pending: null };
  const id = s.selected;
  if (!id || !s.cells[id]) return s;
  const base = withHistory(s);
  const cells = { ...s.cells };
  delete cells[id];
  let { a, b, borrows } = s;
  if (id === 'in-a' || id === 'in-b') {
    a = parseInput(cells['in-a']);
    b = parseInput(cells['in-b']);
    borrows = [];
    return { ...base, a, b, borrows, cells: inputsOnly(cells), lastWritten: null };
  }
  return { ...base, cells, lastWritten: null };
}

export function undo(s: ColumnBoardState): ColumnBoardState {
  const prev = s.history[s.history.length - 1];
  if (!prev) return s;
  return { ...s, ...prev, history: s.history.slice(0, -1), lastWritten: null, pending: null, check: null };
}

/** Clear all work (carries, borrows, answers) but keep the problem. */
export function clearWork(s: ColumnBoardState): ColumnBoardState {
  const base = withHistory(s);
  return { ...base, cells: inputsOnly(s.cells), borrows: [], lastWritten: null, pending: null };
}

export function setOperation(s: ColumnBoardState, op: ColumnOp): ColumnBoardState {
  if (op === s.op) return s;
  const base = withHistory(s);
  return { ...base, op, cells: inputsOnly(s.cells), borrows: [], lastWritten: null };
}

/** The place a "拆一個十" action would give a ten to (selected column, default ones). */
export function borrowTarget(s: ColumnBoardState): Place {
  const places = boardPlaces(s);
  const canReceive = (p: Place) => {
    const l = leftOf(p);
    return !!l && places.includes(l) && !s.borrows.includes(p);
  };
  const p = s.selected ? cellPlace(s.selected) : null;
  if (p && canReceive(p)) return p;
  return PLACE_ORDER.find(canReceive) ?? 'ones';
}

/** 退位: the column on the LEFT of `receiver` gives one ten to `receiver`. */
export function borrowInto(s: ColumnBoardState, receiver: Place): ColumnBoardState {
  const places = boardPlaces(s);
  const lender = leftOf(receiver);
  if (s.op !== '-' || !lender || !places.includes(lender) || s.borrows.includes(receiver)) return s;
  const base = withHistory(s);
  return { ...base, borrows: [...s.borrows, receiver], selected: `work-${lender}`, lastWritten: null };
}

/** The value a cell should hold ('' = should stay empty or 0). Never shown to the child in tool mode. */
export function expectedCell(s: ColumnSnapshot, id: string): string {
  const p = cellPlace(id);
  const r = resultOf(s);
  if (!p || r === null) return '';
  const i = placeIndex(p);
  const kind = cellKind(id);
  if (kind === 'ans') {
    if (i >= len(r)) return ''; // leading position: blank (or 0) is fine
    return String(digitAt(r, p));
  }
  if (s.op === '+' && kind === 'carry') {
    const cols = columnAddition(s.a!, s.b!).columns;
    return cols[i - 1]?.carryOut ? String(cols[i - 1].carryOut) : '';
  }
  if (s.op === '-' && kind === 'work') {
    const col = columnSubtraction(s.a!, s.b!).columns[i];
    if (!col || (!col.borrowed && !col.lent)) return '';
    return String(col.workingTop);
  }
  return '';
}

/** Correct, treating "empty" and "0" the same where nothing needs to be written. */
export function isCellCorrect(s: ColumnSnapshot, id: string): boolean {
  const want = expectedCell(s, id);
  const got = s.cells[id] ?? '';
  if (want === '') return got === '' || Number(got) === 0;
  return got !== '' && Number(got) === Number(want);
}

/** Places that must receive a borrowed ten for this subtraction. */
export function requiredBorrows(s: ColumnSnapshot): Place[] {
  if (s.op !== '-' || resultOf(s) === null) return [];
  return columnSubtraction(s.a!, s.b!)
    .columns.filter((c) => c.borrowed)
    .map((c) => c.place);
}

/**
 * 檢查: one status per column. Only answers decide "empty"; a carry or borrow
 * record that was written but does not fit makes the column "again". Missing
 * records are fine (many children keep the carry in their head).
 */
export function checkBoard(s: ColumnSnapshot): Partial<Record<Place, ColumnStatus>> {
  const out: Partial<Record<Place, ColumnStatus>> = {};
  const r = resultOf(s);
  if (r === null) return out;
  const needed = requiredBorrows(s);
  for (const p of boardPlaces(s)) {
    const ans = `ans-${p}`;
    const records = s.op === '+' ? (p === 'ones' ? [] : [`carry-${p}`]) : workPlaces(s).includes(p) ? [`work-${p}`] : [];
    const badRecord = records.some((id) => (s.cells[id] ?? '') !== '' && !isCellCorrect(s, id));
    const wrongBorrow = s.op === '-' && s.borrows.includes(p) && !needed.includes(p);
    if ((s.cells[ans] ?? '') === '' && expectedCell(s, ans) !== '') out[p] = 'empty';
    else if (!isCellCorrect(s, ans) || badRecord || wrongBorrow) out[p] = 'again';
    else out[p] = 'ok';
  }
  return out;
}

export function runCheck(s: ColumnBoardState): ColumnBoardState {
  return { ...s, check: checkBoard(s) };
}

/** Plain-language result of a check — names the columns to look at again, never the answer. */
export function checkMessage(check: Partial<Record<Place, ColumnStatus>>): string {
  const rightToLeft = PLACE_ORDER.filter((p) => check[p]);
  const again = rightToLeft.filter((p) => check[p] === 'again').map((p) => PLACE_NAMES[p]);
  const empty = rightToLeft.filter((p) => check[p] === 'empty').map((p) => PLACE_NAMES[p]);
  if (!again.length && !empty.length) return '每一欄都檢查過了，都對了。';
  const parts: string[] = [];
  if (again.length) parts.push(`請再看一次${again.join('和')}。`);
  if (empty.length) parts.push(`${empty.join('和')}的答案格還空著。`);
  return parts.join('');
}

/**
 * Hint level 4: fill ONE cell the child still needs (right → left, records
 * before answers). Returns null when nothing (or only the last cell) is left,
 * so a demonstration never completes the whole task.
 */
export function demonstrateOne(s: ColumnBoardState, editable: (id: string) => boolean): ColumnBoardState | null {
  if (resultOf(s) === null) return null;
  if (s.op === '-') {
    const missing = requiredBorrows(s).find((p) => !s.borrows.includes(p));
    if (missing && editable(`work-${missing}`)) return borrowInto(s, missing);
  }
  const order: string[] = [];
  for (const p of [...boardPlaces(s)].reverse()) {
    if (s.op === '-' && workPlaces(s).includes(p)) order.push(`work-${p}`);
    if (s.op === '-') {
      const lender = leftOf(p);
      if (lender && s.borrows.includes(p)) order.push(`work-${lender}`);
    }
    order.push(`ans-${p}`);
    const next = leftOf(p);
    if (s.op === '+' && next && boardPlaces(s).includes(next)) order.push(`carry-${next}`);
  }
  const todo = [...new Set(order)].filter((id) => editable(id) && expectedCell(s, id) !== '' && !isCellCorrect(s, id));
  if (todo.length < 2) return null;
  const id = todo[0];
  const base = withHistory(s);
  return { ...base, cells: { ...s.cells, [id]: expectedCell(s, id) }, lastWritten: null };
}

/* ---------------------------- speech text ---------------------------- */

function valueSpeech(v: string): string {
  return v === '' ? '空白' : numberToChinese(Number(v));
}
export function cellSpeech(id: string, value: string): string {
  const k = cellKind(id);
  if (k === 'in') return `${id === 'in-a' ? '第一個數' : '第二個數'}，${valueSpeech(value)}`;
  const p = cellPlace(id)!;
  return `${PLACE_NAMES[p]}${KIND_NAMES[k]}，${valueSpeech(value)}`;
}

/* ================================================================== */
/* Place-value judgement (位值判斷任務): checked separately from the    */
/* automatic alignment. Options keep spatial order: higher place LEFT.  */
/* ================================================================== */

export function PlaceValueJudge({
  number,
  place,
  done,
  onDone,
  onWrong,
}: {
  number: number;
  /** which digit is asked about */
  place: Place;
  done: boolean;
  onDone: () => void;
  onWrong?: () => void;
}) {
  const [sel, setSel] = useState<string | null>(done ? place : null);
  const [confirmed, setConfirmed] = useState<string | null>(done ? place : null);
  const width = len(number);
  const options = PLACE_ORDER.slice(0, Math.max(2, width))
    .reverse()
    .map((p, i, arr) => ({
      value: p,
      label: `${PLACE_NAMES[p]}（${i === 0 ? '左邊' : i === arr.length - 1 ? '右邊' : '中間'}）`,
    }));
  const digit = digitAt(number, place);
  const question = `${number} 的 ${digit} 要放在哪一欄？`;
  const correct = confirmed === place;
  return (
    <div className="cm-judge panel panel--tight">
      <p className="cm-judge__q">
        <Zh speak={`${numberToChinese(number)}的${numberToChinese(digit)}，要放在哪一欄？`}>{question}</Zh>
      </p>
      <ChoiceGroup
        legend={question}
        options={options}
        selected={sel}
        onSelect={(v) => setSel(v)}
        disabled={correct || done}
        columns={options.length}
        feedbackFor={confirmed !== null && confirmed === sel ? { value: confirmed, correct } : null}
      />
      <div className="choice-task__actions">
        <Button
          label="重新選"
          icon="reselect"
          variant="ghost"
          disabled={correct || done || sel === null}
          onClick={() => {
            setSel(null);
            setConfirmed(null);
          }}
        />
        <Button
          label="確定"
          icon="check"
          variant="primary"
          size="lg"
          disabled={correct || done || sel === null || sel === confirmed}
          onClick={() => {
            setConfirmed(sel);
            if (sel === place) onDone();
            else onWrong?.();
          }}
        />
      </div>
      <p className="cm-judge__feedback" aria-live="polite">
        {(correct || done) && (
          <Zh speak>{`對了！${digit} 在${PLACE_NAMES[place]}，表示 ${digit} 個${UNIT_NAMES[place]}。`}</Zh>
        )}
        {confirmed !== null && !correct && !done && <Zh speak>{'再看一次：數字最右邊是個位，往左一格是十位。'}</Zh>}
      </p>
    </div>
  );
}

/* ================================================================== */
/* The board                                                           */
/* ================================================================== */

export interface ColumnMathProps {
  state: ColumnBoardState;
  onChange: (next: ColumnBoardState) => void;
  mode: ColumnMode;
  /** cells the child may write in (default: all existing cells) */
  editable?: (id: string) => boolean;
  /** emphasise one column (thick dashed frame + 看這一欄) */
  highlight?: Place | null;
  /** show the 退位 action (subtraction) */
  allowBorrow?: boolean;
  /** hide the second number (before the place-value judgement) */
  hideBottom?: boolean;
  /** visual aids (hint level ≥ 3): "10＋" labels, place names */
  aids?: boolean;
  /** show the 檢查 button (always on in tool mode) */
  allowCheck?: boolean;
  /** shown under the pad (e.g. the 示範一格 button) */
  extraActions?: ReactNode;
  /** accessible name of the board */
  label?: string;
}

type NavCell = { id: string; row: number; col: number };

export function ColumnMath({ state: s, onChange, mode, editable, highlight = null, allowBorrow, hideBottom, aids, allowCheck, extraActions, label = '直式運算板' }: ColumnMathProps) {
  const tool = mode === 'tool';
  const statusId = useId();
  const places = boardPlaces(s);
  const issue = problemIssue(s);
  const work = workPlaces(s);
  const lenders = lenderPlaces(s);
  const allCells = boardCellIds(s);
  const canEdit = (id: string) => (cellKind(id) === 'in' ? tool : allCells.includes(id) && (editable ? editable(id) : true));
  const editableCells = [...(tool ? ['in-a', 'in-b'] : []), ...allCells.filter(canEdit)];
  const anyEditable = editableCells.length > 0;
  const showNames = s.showNames || !!aids;
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const focusNext = useRef<string | null>(null);

  // Keyboard moves the selection; move DOM focus along with it.
  useEffect(() => {
    if (focusNext.current) {
      refs.current[focusNext.current]?.focus();
      focusNext.current = null;
    }
  });

  // Navigation grid: inputs row (tool), record row, answer row.
  const nav: NavCell[] = [];
  if (tool) {
    nav.push({ id: 'in-a', row: 0, col: 0 }, { id: 'in-b', row: 0, col: Math.max(1, places.length - 1) });
  }
  places.forEach((p, col) => {
    for (const id of [`carry-${p}`, `work-${p}`]) if (editableCells.includes(id)) nav.push({ id, row: 1, col });
    if (editableCells.includes(`ans-${p}`)) nav.push({ id: `ans-${p}`, row: 2, col });
  });
  const tabStop = s.selected && nav.some((n) => n.id === s.selected) ? s.selected : (nav.find((n) => n.id === `ans-ones`)?.id ?? nav[0]?.id);

  const move = (from: string, dir: 'left' | 'right' | 'up' | 'down') => {
    const cur = nav.find((n) => n.id === from);
    if (!cur) return;
    let target: NavCell | undefined;
    if (dir === 'left' || dir === 'right') {
      const sameRow = nav.filter((n) => n.row === cur.row && (dir === 'left' ? n.col < cur.col : n.col > cur.col));
      target = sameRow.sort((x, y) => Math.abs(x.col - cur.col) - Math.abs(y.col - cur.col))[0];
    } else {
      const rows = [...new Set(nav.map((n) => n.row))].sort((x, y) => x - y).filter((r) => (dir === 'up' ? r < cur.row : r > cur.row));
      const row = dir === 'up' ? rows[rows.length - 1] : rows[0];
      if (row !== undefined) target = nav.filter((n) => n.row === row).sort((x, y) => Math.abs(x.col - cur.col) - Math.abs(y.col - cur.col))[0];
    }
    if (target) {
      focusNext.current = target.id;
      onChange({ ...s, selected: target.id, lastWritten: null });
    }
  };

  const onCellKey = (id: string) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const k = e.key;
    if (/^[0-9]$/.test(k)) {
      e.preventDefault();
      onChange(writeDigit(s.selected === id ? s : { ...s, selected: id, lastWritten: null }, id, Number(k), true));
    } else if (k === 'Backspace' || k === 'Delete') {
      e.preventDefault();
      onChange(clearSelected({ ...s, selected: id, pending: null }));
    } else if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      e.preventDefault();
      move(id, k.slice(5).toLowerCase() as 'left' | 'right' | 'up' | 'down');
    } else if ((k === 'z' || k === 'Z') && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      onChange(undo(s));
    } else if (k === 'Escape') {
      onChange({ ...s, selected: null, pending: null, lastWritten: null });
    }
  };

  const cellButton = (id: string, opts: { small?: boolean; wide?: boolean; tag?: string; struckNote?: boolean } = {}) => {
    const value = s.cells[id] ?? '';
    const selected = s.selected === id;
    const can = canEdit(id);
    const speech = cellSpeech(id, value);
    const cls = ['cm-cell', `cm-cell--${cellKind(id)}`, opts.small ? 'cm-cell--small' : '', opts.wide ? 'cm-cell--wide' : '', selected ? 'is-selected' : '', can ? '' : 'is-locked']
      .filter(Boolean)
      .join(' ');
    if (!can) {
      return (
        <span className={cls} data-cell={id} data-speak={speech} data-speak-kind="content" role="img" aria-label={speech}>
          {opts.tag && <span className="cm-cell__tag num">{opts.tag}</span>}
          <span className="cm-cell__value num">{value}</span>
        </span>
      );
    }
    return (
      <button
        type="button"
        ref={(el) => {
          refs.current[id] = el;
        }}
        className={cls}
        data-cell={id}
        tabIndex={tabStop === id ? 0 : -1}
        aria-label={`${speech}${selected ? '，選取中' : ''}`}
        aria-describedby={statusId}
        data-speak={speech}
        data-speak-kind="content"
        onClick={() => onChange(tapCell(s, id))}
        onKeyDown={onCellKey(id)}
      >
        {opts.tag && <span className="cm-cell__tag num">{opts.tag}</span>}
        <span className="cm-cell__value num">{value}</span>
        {selected && (
          <span className="cm-cell__marker" aria-hidden="true">
            ▼
          </span>
        )}
      </button>
    );
  };

  const selectedName = (() => {
    if (!s.selected) return null;
    const k = cellKind(s.selected);
    if (k === 'in') return s.selected === 'in-a' ? '第一個數' : '第二個數';
    const p = cellPlace(s.selected);
    return p ? `${PLACE_NAMES[p]}的${KIND_NAMES[k]}` : null;
  })();
  const status =
    s.pending !== null
      ? `已經選了數字 ${s.pending}，請點一個格子放進去。`
      : selectedName
        ? `選取中：${selectedName}。按下面的數字寫進去。`
        : anyEditable
          ? '先點一個格子，再按數字；也可以先按數字，再點格子。'
          : '';

  const opSign = s.op === '+' ? '＋' : '－';
  const result = resultOf(s);
  const exprText = s.a !== null && s.b !== null ? `${s.a}${opSign}${s.b}＝?` : null;
  const target = borrowTarget(s);
  const targetLender = leftOf(target);
  const borrowEnabled = s.op === '-' && !!targetLender && places.includes(targetLender) && !s.borrows.includes(target);
  const borrowLabel = targetLender ? `從${PLACE_NAMES[targetLender]}拆一個${UNIT_NAMES[targetLender]}給${PLACE_NAMES[target]}` : '退位';

  return (
    <div className={`column-math column-math--${mode}`}>
      {tool && (
        <div className="cm-tool-inputs">
          <Segmented
            scanGroup="tools"
            legend="算法"
            options={[
              { value: '+', label: '加法' },
              { value: '-', label: '減法' },
            ]}
            value={s.op}
            onChange={(op) => onChange(setOperation(s, op as ColumnOp))}
          />
          <div className="cm-inputs" role="group" aria-label="輸入兩個數">
            <div className="cm-input">
              <span className="cm-input__label">
                <Zh>第一個數</Zh>
              </span>
              {cellButton('in-a', { wide: true })}
            </div>
            <span className="cm-input__op num" aria-hidden="true">
              {opSign}
            </span>
            <div className="cm-input">
              <span className="cm-input__label">
                <Zh>第二個數</Zh>
              </span>
              {cellButton('in-b', { wide: true })}
            </div>
          </div>
        </div>
      )}

      {exprText && !issue && (
        <p className="cm-expression">
          <Equation text={exprText} size="lg" />
        </p>
      )}

      {issue === 'negative' && (
        <p className="cm-note" role="status">
          <Zh speak>這個版本先算大的數減小的數：第一個數要比第二個數大，或一樣大。</Zh>
        </p>
      )}
      {issue === 'too-big' && (
        <p className="cm-note" role="status">
          <Zh speak>這個直式板可以算到 999。請換小一點的數。</Zh>
        </p>
      )}
      {issue === 'missing' && tool && (
        <p className="cm-note" role="status">
          <Zh speak>先輸入兩個數，直式板會自動幫你把個位對個位、十位對十位排好。</Zh>
        </p>
      )}

      {!issue && (
        <div className="cm-board-wrap">
          <div className="cm-board" role="group" aria-label={label} data-cols={places.length}>
            {/* sign column */}
            <div className="cm-col cm-col--sign" aria-hidden="true">
              {showNames && <span className="cm-row cm-row--head" />}
              <span className="cm-row cm-row--record" />
              <span className="cm-row cm-row--digit" />
              <span className="cm-row cm-row--digit cm-sign num">{opSign}</span>
              <span className="cm-row cm-row--rule" />
              <span className="cm-row cm-row--ans" />
              {s.check && <span className="cm-row cm-row--status" />}
            </div>
            {places.map((p) => {
              const i = placeIndex(p);
              const top = i < len(s.a!) ? String(digitAt(s.a!, p)) : '';
              const bottom = i < len(s.b!) ? String(digitAt(s.b!, p)) : '';
              const struck = lenders.includes(p);
              const receiver = s.borrows.includes(p);
              const isHi = highlight === p;
              const st = s.check?.[p];
              return (
                <div key={p} className={`cm-col ${isHi ? 'is-highlight' : ''}`} data-place={p}>
                  {showNames && (
                    <span className="cm-row cm-row--head">
                      <Zh speak>{PLACE_NAMES[p]}</Zh>
                    </span>
                  )}
                  <span className="cm-row cm-row--record">
                    {s.op === '+' && p !== 'ones' && cellButton(`carry-${p}`, { small: true })}
                    {s.op === '-' && work.includes(p) && cellButton(`work-${p}`, { small: true, tag: receiver && !struck ? '10＋' : undefined })}
                  </span>
                  <span
                    className={`cm-row cm-row--digit cm-digit num ${struck ? 'is-struck' : ''}`}
                    data-speak={top === '' ? undefined : `${PLACE_NAMES[p]}，${numberToChinese(Number(top))}${struck ? '，劃掉了' : ''}`}
                    data-speak-kind="content"
                  >
                    {top}
                    {struck && <span className="sr-only">（劃掉）</span>}
                  </span>
                  <span
                    className={`cm-row cm-row--digit cm-digit num ${hideBottom ? 'is-hidden-digit' : ''}`}
                    data-speak={hideBottom || bottom === '' ? undefined : `${PLACE_NAMES[p]}，${numberToChinese(Number(bottom))}`}
                    data-speak-kind="content"
                  >
                    {hideBottom ? (bottom === '' ? '' : '?') : bottom}
                  </span>
                  <span className="cm-row cm-row--rule" aria-hidden="true" />
                  <span className="cm-row cm-row--ans">{cellButton(`ans-${p}`)}</span>
                  {s.check && (
                    <span className={`cm-row cm-row--status cm-status cm-status--${st ?? 'none'}`}>
                      {st === 'ok' && <Icon name="check" size={18} />}
                      {st && <Zh noZhuyin>{st === 'ok' ? '對了' : st === 'again' ? '再看看' : '還沒寫'}</Zh>}
                    </span>
                  )}
                  {isHi && (
                    <span className="cm-col__look">
                      <Zh>看這一欄</Zh>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {aids && s.op === '+' && result !== null && (
            <p className="cm-aid muted">
              <Zh>{'小格子是進位格：個位滿十，就把一個十寫在十位上面。'}</Zh>
            </p>
          )}
          {aids && s.op === '-' && (
            <p className="cm-aid muted">
              <Zh>{'不夠減，就從左邊拆一個十：左邊少一，右邊多十。'}</Zh>
            </p>
          )}
        </div>
      )}

      <p id={statusId} className="cm-status-line" aria-live="polite">
        {status && <Zh>{status}</Zh>}
      </p>

      {s.check && (
        <div className="cm-check-msg feedback-box feedback-box--thinking" role="status">
          <Zh speak>{checkMessage(s.check)}</Zh>
        </div>
      )}

      {(tool || ((anyEditable || (allowBorrow && s.op === '-')) && !issue)) && (
        <div className="cm-controls">
          <div className="cm-pad" role="group" aria-label="數字鍵盤">
            {Array.from({ length: 10 }, (_, d) => (
              <button
                key={d}
                type="button"
                className={`cm-pad__key num ${s.pending === d ? 'is-picked' : ''}`}
                aria-pressed={s.pending === d}
                data-speak={numberToChinese(d)}
                data-speak-kind="ui"
                onClick={() => onChange(pressDigit(s, d))}
              >
                {d}
                {s.pending === d && (
                  <span className="cm-pad__picked" aria-hidden="true">
                    ✓
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="cm-actions">
            <Button label="清除" icon="close" onClick={() => onChange(clearSelected(s))} disabled={s.pending === null && !(s.selected && s.cells[s.selected])} />
            <Button label="復原" icon="undo" onClick={() => onChange(undo(s))} disabled={s.history.length === 0} />
            {(allowBorrow || tool) && s.op === '-' && !issue && (
              <Button label={borrowLabel} icon="unbox" onClick={() => onChange(borrowInto(s, target))} disabled={!borrowEnabled} />
            )}
            {(allowCheck || tool) && !issue && <Button label="檢查" icon="check" variant="primary" onClick={() => onChange(runCheck(s))} />}
            {tool && !issue && <Button label="擦掉計算" icon="replay" variant="ghost" onClick={() => onChange(clearWork(s))} />}
          </div>
          {extraActions}
        </div>
      )}

      <div className="cm-options">
        <Switch label="顯示位值名稱" checked={s.showNames} onChange={(v) => onChange({ ...s, showNames: v })} />
      </div>
    </div>
  );
}
