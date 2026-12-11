// Saved screen of 聽數字裝箱 (GameApi.state): a pause or reload shows the same screen.
import { MAX_ONES, MAX_TENS, clampPackLevel } from '../../../engine/math/packTens';

export interface PackState {
  v: 1;
  level: number;
  /** GameApi.level when this piece was prepared */
  levelFrom: number;
  index: number;
  /** build: what is on the mat */
  tens: number;
  ones: number;
  /** build: the mat as it was at the last 確定 (digits show while it is unchanged) */
  checkedTens: number | null;
  checkedOnes: number | null;
  /** name / contrast: selected and last confirmed value */
  pick: number | null;
  confirmed: number | null;
  /** the current task is done (correct) */
  solved: boolean;
  /** E1 recorded for this task */
  packed: boolean;
  /** numbers done in this piece */
  units: number;
  hint: number;
  hinted: boolean;
  missed: boolean;
  finding: string;
}

export function freshPack(level: number, index = 0, levelFrom = level): PackState {
  return {
    v: 1,
    level: clampPackLevel(level),
    levelFrom,
    index: Math.max(0, Math.floor(index)),
    tens: 0,
    ones: 0,
    checkedTens: null,
    checkedOnes: null,
    pick: null,
    confirmed: null,
    solved: false,
    packed: false,
    units: 0,
    hint: 0,
    hinted: false,
    missed: false,
    finding: '',
  };
}

export const nextPackTask = (s: PackState): PackState => ({ ...freshPack(s.level, s.index + 1, s.levelFrom), units: s.units, finding: s.finding });

export const isPristinePack = (s: PackState): boolean =>
  s.units === 0 && s.tens === 0 && s.ones === 0 && s.checkedTens === null && s.pick === null && s.confirmed === null && s.hint === 0 && !s.solved;

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const int = (v: unknown, lo: number, hi: number, d: number) => Math.max(lo, Math.min(hi, Math.floor(num(v, d))));
const intOrNull = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : null);

export function readPack(raw: Record<string, unknown> | undefined, apiLevel: number): PackState {
  if (!raw || raw.v !== 1) return freshPack(apiLevel, 0, apiLevel);
  const s: PackState = {
    v: 1,
    level: clampPackLevel(num(raw.level, apiLevel)),
    levelFrom: num(raw.levelFrom, apiLevel),
    index: int(raw.index, 0, 1e6, 0),
    tens: int(raw.tens, 0, MAX_TENS, 0),
    ones: int(raw.ones, 0, MAX_ONES, 0),
    checkedTens: intOrNull(raw.checkedTens, 0, MAX_TENS),
    checkedOnes: intOrNull(raw.checkedOnes, 0, MAX_ONES),
    pick: intOrNull(raw.pick, 1, 99),
    confirmed: intOrNull(raw.confirmed, 1, 99),
    solved: raw.solved === true,
    packed: raw.packed === true,
    units: int(raw.units, 0, 1e6, 0),
    hint: int(raw.hint, 0, 5, 0),
    hinted: raw.hinted === true,
    missed: raw.missed === true,
    finding: typeof raw.finding === 'string' ? raw.finding : '',
  };
  if (isPristinePack(s) && s.levelFrom !== apiLevel) return freshPack(apiLevel, 0, apiLevel);
  return s;
}
