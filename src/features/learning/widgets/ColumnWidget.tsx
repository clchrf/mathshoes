import { TenRod, UnitCube } from '../../../components/math/BaseTen';
import {
  ColumnMath,
  PlaceValueJudge,
  boardCellIds,
  boardPlaces,
  cellKind,
  checkBoard,
  createBoard,
  demonstrateOne,
  expectedCell,
  isCellCorrect,
  normalizeBoard,
  requiredBorrows,
  resultOf,
  workPlaces,
  PLACE_ORDER,
  type ColumnBoardState,
  type ColumnOp,
} from '../../../components/math/ColumnMath';
import type { Place } from '../../../engine/math/operations';
import { Segmented } from '../../../components/accessibility/Controls';
import { Button } from '../../../components/accessibility/Button';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { placeValue } from '../../../engine/math/numbers';
import { useSettings } from '../../settings/SettingsContext';
import type { WidgetProps } from './types';

export const widgetType = 'column';

/**
 * Stages of one column problem. Lesson steps that share a `stateKey` pass a
 * different `stage` so the SAME work stays on the board across steps.
 *   place     理解兩個數的位值          (read-only)
 *   align     排列十位與個位 + 位值判斷   → flag placeJudged
 *   ones      觀察個位                  (read-only; lesson asks a choice)
 *   exchange  十個一換一個十 / 一個十拆成十個一 → flag exchanged
 *   record    記下進位（加）/ 記下退位（減） → flag carryOk / borrowOk
 *   calc-ones 算個位（減法）             → flag onesOk
 *   tens      完成十位                  → flag answerOk
 *   result    理解答案                  (everything visible)
 *   practice  獨立練習（全部可寫）        → flag answerOk
 */
export type ColumnStage = 'place' | 'align' | 'ones' | 'exchange' | 'record' | 'calc-ones' | 'tens' | 'result' | 'practice';
export type ColumnRep = 'blocks' | 'pictures' | 'table' | 'column';

export interface ColumnWidgetProps {
  a: number;
  b: number;
  op: ColumnOp;
  stage?: ColumnStage;
  /** representation shown first (the child can switch) */
  representation?: ColumnRep;
}

export interface ColumnWidgetState {
  board: ColumnBoardState;
  /** chosen representation per stage */
  reps: Partial<Record<ColumnStage, ColumnRep>>;
  matTens: number;
  matOnes: number;
  /** tens made by exchanging ten ones (marked 換來的十) */
  newTens: number;
  /** ones made by breaking a ten (marked 拆開的十個一) */
  newOnes: number;
  placeJudged: boolean;
  exchanged: boolean;
  carryOk: boolean;
  borrowOk: boolean;
  onesOk: boolean;
  answerOk: boolean;
  repSwitched: boolean;
  [k: string]: unknown;
}

const REP_LABELS: Record<ColumnRep, string> = {
  blocks: '完整數學積木',
  pictures: '簡化圖像',
  table: '位值表',
  column: '純直式',
};
const REPS: ColumnRep[] = ['blocks', 'pictures', 'table', 'column'];
const STAGE_ORDER: ColumnStage[] = ['place', 'align', 'ones', 'exchange', 'record', 'calc-ones', 'tens', 'result', 'practice'];
const at = (stage: ColumnStage, from: ColumnStage) => STAGE_ORDER.indexOf(stage) >= STAGE_ORDER.indexOf(from);

function initialMat(a: number, b: number, op: ColumnOp) {
  const pa = placeValue(a);
  const pb = placeValue(b);
  return op === '+' ? { matTens: pa.tens + pb.tens, matOnes: pa.ones + pb.ones } : { matTens: pa.tens, matOnes: pa.ones };
}

/** Flags the lesson goals read. Pure, so they always match the board. */
export function columnFlags(st: Pick<ColumnWidgetState, 'board' | 'matTens' | 'matOnes'>, a: number, b: number, op: ColumnOp) {
  const bd = st.board;
  const filled = (id: string) => (bd.cells[id] ?? '') !== '';
  const ok = resultOf(bd) !== null;
  const places = ok ? boardPlaces(bd) : [];
  const onesOk = ok && filled('ans-ones') && isCellCorrect(bd, 'ans-ones');
  const answerOk = ok && onesOk && places.every((p) => isCellCorrect(bd, `ans-${p}`));
  const carryOk =
    op === '+' && ok && onesOk && places.filter((p) => p !== 'ones').every((p) => expectedCell(bd, `carry-${p}`) === '' || (filled(`carry-${p}`) && isCellCorrect(bd, `carry-${p}`)));
  const need = requiredBorrows(bd);
  const borrowOk =
    op === '-' &&
    ok &&
    need.every((p) => bd.borrows.includes(p)) &&
    bd.borrows.every((p) => need.includes(p)) &&
    workPlaces(bd).every((p) => filled(`work-${p}`) && isCellCorrect(bd, `work-${p}`));
  const pa = placeValue(a);
  const pb = placeValue(b);
  let exchanged: boolean;
  if (op === '+') {
    const ones = pa.ones + pb.ones;
    exchanged = st.matOnes === ones % 10 && st.matTens === pa.tens + pb.tens + Math.floor(ones / 10);
  } else {
    exchanged = pa.ones >= pb.ones ? true : st.matTens === pa.tens - 1 && st.matOnes === pa.ones + 10;
  }
  return { onesOk, answerOk, carryOk, borrowOk, exchanged };
}

function editableFor(op: ColumnOp, stage: ColumnStage) {
  return (id: string): boolean => {
    const k = cellKind(id);
    if (stage === 'tens' || stage === 'result' || stage === 'practice') return true;
    if (op === '+' && stage === 'record') return k === 'carry' || id === 'ans-ones';
    if (op === '-' && stage === 'record') return k === 'work';
    if (op === '-' && stage === 'calc-ones') return k === 'work' || id === 'ans-ones';
    return false;
  };
}

function stageHighlight(op: ColumnOp, stage: ColumnStage): Place | null {
  switch (stage) {
    case 'ones':
    case 'calc-ones':
      return 'ones';
    case 'exchange':
      return op === '+' ? 'ones' : 'tens';
    case 'record':
      return op === '+' ? 'ones' : 'tens';
    case 'tens':
      return 'tens';
    default:
      return null;
  }
}

function defaultRep(stage: ColumnStage, focus: boolean): ColumnRep {
  if (stage === 'place' || stage === 'ones' || stage === 'exchange') return 'blocks';
  if (stage === 'practice') return 'column';
  return focus ? 'column' : 'blocks';
}

type PieceKind = 'a' | 'b' | 'new' | 'taken';
interface MatPieces {
  tens: PieceKind[];
  ones: PieceKind[];
}

function fill(n: number, k: PieceKind): PieceKind[] {
  return Array.from({ length: Math.max(0, n) }, () => k);
}

/** The current pile as pieces, so every representation shows the SAME state. */
function matPieces(st: ColumnWidgetState, a: number, b: number, op: ColumnOp, showTaken: boolean): MatPieces {
  const pa = placeValue(a);
  const pb = placeValue(b);
  const newTens = Math.min(st.newTens, st.matTens);
  const newOnes = Math.min(st.newOnes, st.matOnes);
  const origTens = st.matTens - newTens;
  const origOnes = st.matOnes - newOnes;
  const tens = op === '+' ? [...fill(Math.min(pa.tens, origTens), 'a'), ...fill(origTens - pa.tens, 'b')] : fill(origTens, 'a');
  const ones = op === '+' ? [...fill(Math.min(pa.ones, origOnes), 'a'), ...fill(origOnes - pa.ones, 'b')] : fill(origOnes, 'a');
  const out: MatPieces = { tens: [...tens, ...fill(newTens, 'new')], ones: [...ones, ...fill(newOnes, 'new')] };
  if (op === '-' && showTaken) {
    // take away from the end (the broken-up ten first, as in the textbook)
    for (let i = 0; i < pb.tens && i < out.tens.length; i++) out.tens[out.tens.length - 1 - i] = 'taken';
    for (let i = 0; i < pb.ones && i < out.ones.length; i++) out.ones[out.ones.length - 1 - i] = 'taken';
  }
  return out;
}


function PiecesBlocks({ pieces, label }: { pieces: MatPieces; label: string }) {
  return (
    <div className="cw-mat cw-mat--blocks" role="img" aria-label={label} data-speak={label} data-speak-kind="content">
      <div className="cw-mat__place">
        <span className="cw-mat__head">
          <Zh>十位</Zh>
        </span>
        <div className="cw-mat__tens">
          {pieces.tens.map((k, i) => (
            <span key={i} className={`cw-piece cw-piece--${k}`}>
              <TenRod size={11} />
            </span>
          ))}
        </div>
      </div>
      <div className="cw-mat__place">
        <span className="cw-mat__head">
          <Zh>個位</Zh>
        </span>
        <div className="cw-mat__ones">
          {pieces.ones.map((k, i) => (
            <span key={i} className={`cw-piece cw-piece--${k}`}>
              <UnitCube size={16} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function PiecesPictures({ pieces, label }: { pieces: MatPieces; label: string }) {
  return (
    <div className="cw-mat cw-mat--pictures" role="img" aria-label={label} data-speak={label} data-speak-kind="content">
      <div className="cw-mat__place">
        <span className="cw-mat__head">
          <Zh>十位</Zh>
        </span>
        <div className="cw-mat__tens">
          {pieces.tens.map((k, i) => (
            <span key={i} className={`cw-bar cw-shape--${k}`} />
          ))}
        </div>
      </div>
      <div className="cw-mat__place">
        <span className="cw-mat__head">
          <Zh>個位</Zh>
        </span>
        <div className="cw-mat__ones cw-mat__ones--dots">
          {pieces.ones.map((k, i) => (
            <span key={i} className={`cw-dot cw-shape--${k}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Legend({ op, pieces }: { op: ColumnOp; pieces: MatPieces }) {
  const has = (k: PieceKind) => pieces.tens.includes(k) || pieces.ones.includes(k);
  return (
    <ul className="cw-legend">
      {op === '+' && (
        <>
          <li>
            <span className="cw-legend__sample cw-shape--a" aria-hidden="true" />
            <Zh>第一個數</Zh>
          </li>
          <li>
            <span className="cw-legend__sample cw-shape--b" aria-hidden="true" />
            <Zh>第二個數（有斜線）</Zh>
          </li>
        </>
      )}
      {has('new') && (
        <li>
          <span className="cw-legend__sample cw-shape--new" aria-hidden="true" />
          <Zh>{op === '+' ? '虛線框：換來的' : '虛線框：拆開來的'}</Zh>
        </li>
      )}
      {has('taken') && (
        <li>
          <span className="cw-legend__sample cw-shape--taken" aria-hidden="true" />
          <Zh>打叉：拿走的</Zh>
        </li>
      )}
    </ul>
  );
}

function PlaceTable({ rows }: { rows: Array<{ label: string; tens: number | string; ones: number | string }> }) {
  return (
    <table className="cw-table">
      <caption className="sr-only">位值表</caption>
      <thead>
        <tr>
          <th scope="col">
            <span className="sr-only">項目</span>
          </th>
          <th scope="col">
            <Zh>十位</Zh>
          </th>
          <th scope="col">
            <Zh>個位</Zh>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row">
              <Zh>{r.label}</Zh>
            </th>
            <td className="num" data-speak={`${r.label}，十位，${r.tens}`} data-speak-kind="content">
              {r.tens}
            </td>
            <td className="num" data-speak={`${r.label}，個位，${r.ones}`} data-speak-kind="content">
              {r.ones}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ColumnWidget({ props, state, setState, hintLevel }: WidgetProps<ColumnWidgetProps>) {
  const { settings } = useSettings();
  const { a, b, op } = props;
  const stage: ColumnStage = props.stage ?? 'practice';
  const raw = (state ?? {}) as Partial<ColumnWidgetState>;
  const st: ColumnWidgetState = {
    reps: {},
    newTens: 0,
    newOnes: 0,
    placeJudged: false,
    exchanged: false,
    carryOk: false,
    borrowOk: false,
    onesOk: false,
    answerOk: false,
    repSwitched: false,
    ...initialMat(a, b, op),
    ...raw,
    board: normalizeBoard(raw.board, createBoard(a, b, op, true)),
  };
  const twoDigit = a < 100 && b < 100 && (resultOf(st.board) ?? 0) < 100;

  const commit = (patch: Partial<ColumnWidgetState>) => {
    const next = { ...st, ...patch };
    setState({ ...next, ...columnFlags(next, a, b, op) });
  };

  const focus = settings.focusMode;
  const rep: ColumnRep = twoDigit ? (st.reps[stage] ?? props.representation ?? defaultRep(stage, focus)) : 'column';
  const editable = editableFor(op, stage);
  const aids = hintLevel >= 3 || stage === 'align';
  const practiceLike = stage === 'practice' || stage === 'result';
  let highlight = stageHighlight(op, stage);
  if (!highlight && hintLevel >= 3 && practiceLike) {
    const check = checkBoard(st.board);
    highlight = PLACE_ORDER.find((p) => check[p] && check[p] !== 'ok') ?? null;
  }
  const canExchange = twoDigit && at(stage, 'exchange');
  const separate = op === '+' && !at(stage, 'ones');
  const showTaken = op === '-' && (stage === 'result' || (stage === 'practice' && st.answerOk));
  const showCombinedRow = op === '+' ? at(stage, 'exchange') : true;

  const pa = placeValue(a);
  const pb = placeValue(b);
  const opWord = op === '+' ? '加' : '減';

  // Hint level 4: demonstrate ONE cell (never the whole problem).
  const demo = hintLevel >= 4 && stage !== 'result' ? demonstrateOne(st.board, editable) : null;
  const hasEditable = boardCellIds(st.board).some(editable);

  const board = (
    <ColumnMath
      state={st.board}
      onChange={(nb) => commit({ board: nb })}
      mode="learn"
      editable={editable}
      highlight={highlight}
      allowBorrow={op === '-' && (stage === 'record' || stage === 'calc-ones' || at(stage, 'tens'))}
      allowCheck={practiceLike || stage === 'tens'}
      hideBottom={stage === 'align' && !st.placeJudged}
      aids={aids}
      label={`直式：${a}${opWord}${b}`}
      extraActions={
        demo && hasEditable ? <Button label="示範一格" icon="eye" variant="ghost" onClick={() => commit({ board: demo })} /> : undefined
      }
    />
  );

  const pieces = matPieces(st, a, b, op, showTaken);
  const matLabel =
    // digits, so speech says 兩個一 / 兩個十 (toSpeechText), not 二個一
    stage === 'ones' ? '十進位積木' : `十進位積木：十位有 ${st.matTens} 個十，個位有 ${st.matOnes} 個一`;

  const matView = (() => {
    if (rep === 'table') {
      const rows =
        op === '+'
          ? [
              { label: `${a}`, tens: pa.tens, ones: pa.ones },
              { label: `${b}`, tens: pb.tens, ones: pb.ones },
              ...(showCombinedRow ? [{ label: '合起來現在有', tens: st.matTens, ones: st.matOnes }] : []),
            ]
          : [
              { label: `${a}`, tens: pa.tens, ones: pa.ones },
              ...(at(stage, 'exchange') ? [{ label: '拆開以後', tens: st.matTens, ones: st.matOnes }] : []),
              { label: `要拿走 ${b}`, tens: pb.tens, ones: pb.ones },
            ];
      return <PlaceTable rows={rows} />;
    }
    if (separate) {
      const one = (n: number, k: PieceKind): MatPieces => ({ tens: fill(placeValue(n).tens, k), ones: fill(placeValue(n).ones, k) });
      const View = rep === 'pictures' ? PiecesPictures : PiecesBlocks;
      return (
        <div className="cw-separate">
          <div>
            <p className="cw-caption num">{a}</p>
            <View pieces={one(a, 'a')} label={`${a} 的積木`} />
          </div>
          <div>
            <p className="cw-caption num">{b}</p>
            <View pieces={one(b, 'b')} label={`${b} 的積木`} />
          </div>
        </div>
      );
    }
    const View = rep === 'pictures' ? PiecesPictures : PiecesBlocks;
    return (
      <>
        <View pieces={pieces} label={matLabel} />
        <Legend op={op} pieces={pieces} />
      </>
    );
  })();

  const pack = () => {
    if (st.matOnes < 10) return;
    if (st.newOnes >= 10) commit({ matOnes: st.matOnes - 10, matTens: st.matTens + 1, newOnes: st.newOnes - 10 });
    else commit({ matOnes: st.matOnes - 10, matTens: st.matTens + 1, newTens: st.newTens + 1 });
  };
  const unpack = () => {
    if (st.matTens < 1) return;
    if (st.newTens > 0) commit({ matTens: st.matTens - 1, matOnes: st.matOnes + 10, newTens: st.newTens - 1 });
    else commit({ matTens: st.matTens - 1, matOnes: st.matOnes + 10, newOnes: st.newOnes + 10 });
  };

  const repPanel =
    rep === 'column' ? null : (
      <div className="cw-rep panel panel--tight">
        {matView}
        {canExchange && (
          <div className="cw-exchange row">
            <Button label="一個十拆成十個一" icon="unbox" onClick={unpack} disabled={st.matTens < 1} />
            <Button label="十個一換成一個十" icon="box" onClick={pack} disabled={st.matOnes < 10} />
          </div>
        )}
        {canExchange && (
          <p className="cw-count" aria-live="polite">
            <Zh>{`現在：${st.matTens}個十和${st.matOnes}個一`}</Zh>
          </p>
        )}
      </div>
    );

  return (
    <div className={`widget widget-column ${focus ? 'is-focus' : ''}`}>
      {twoDigit && (
        <Segmented
          legend="換一種看法"
          options={REPS.map((r) => ({ value: r, label: REP_LABELS[r] }))}
          value={rep}
          onChange={(r) => commit({ reps: { ...st.reps, [stage]: r }, repSwitched: true })}
        />
      )}

      {stage === 'align' && b >= 10 && (
        <PlaceValueJudge
          number={b}
          place="tens"
          done={st.placeJudged}
          onDone={() => commit({ placeJudged: true, board: { ...st.board, showNames: true } })}
        />
      )}

      {focus ? (
        <div className="cw-single">{rep === 'column' ? board : repPanel}</div>
      ) : (
        <div className={`cw-layout ${repPanel ? 'cw-layout--two' : ''}`}>
          <div className="cw-layout__board">{board}</div>
          {repPanel && <div className="cw-layout__rep">{repPanel}</div>}
        </div>
      )}
    </div>
  );
}
