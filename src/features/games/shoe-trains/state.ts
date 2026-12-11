// Saved screen of 鞋子接龍 (GameApi.state). Everything that matters lives
// here so a pause or a reload shows exactly the same screen.
import { clampShoeLevel } from '../../../engine/math/shoeTrains';

export interface TrainsState {
  v: 1;
  /** ladder rung of this piece */
  level: number;
  /** GameApi.level when this piece was prepared (a fresh piece follows a new rung) */
  levelFrom: number;
  /** position in the rung's fixed task list */
  index: number;
  /** build: shoes placed, heel to toe */
  train: number[];
  /** build: the result of 比比看 is showing for this train */
  compared: boolean;
  /** missing part: selected / last confirmed shoe */
  pick: number | null;
  confirmed: number | null;
  /** build: trains found for the current target */
  found: number[][];
  /** keys (3+2) of finds that turned an earlier find around */
  turned: string[];
  /** build: a fresh find is showing (the shelf rests until the next step) */
  justFound: boolean;
  /** missing part: solved */
  solved: boolean;
  /** finds in this short piece (a missing part counts one) */
  units: number;
  /** HintHand level (0 = none) */
  hint: number;
  /** a math hint was used since the last record → 'supported' */
  hinted: boolean;
  /** 'incorrect' already recorded for this attempt (record it once) */
  missed: boolean;
  /** the last finding sentence, for the end of the piece */
  finding: string;
}

export function freshTrains(level: number, index = 0, levelFrom = level): TrainsState {
  return {
    v: 1,
    level: clampShoeLevel(level),
    levelFrom,
    index: Math.max(0, Math.floor(index)),
    train: [],
    compared: false,
    pick: null,
    confirmed: null,
    found: [],
    turned: [],
    justFound: false,
    solved: false,
    units: 0,
    hint: 0,
    hinted: false,
    missed: false,
    finding: '',
  };
}

/** Same piece, next task: the counters of the piece stay. */
export function nextTask(s: TrainsState): TrainsState {
  return { ...freshTrains(s.level, s.index + 1, s.levelFrom), units: s.units, finding: s.finding };
}

export function isPristine(s: TrainsState): boolean {
  return (
    s.units === 0 &&
    s.train.length === 0 &&
    s.found.length === 0 &&
    !s.compared &&
    s.pick === null &&
    s.confirmed === null &&
    s.hint === 0 &&
    !s.justFound &&
    !s.solved
  );
}

const isShoe = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 9;
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const shoeOrNull = (v: unknown) => (isShoe(v) ? v : null);

/**
 * Read a saved state defensively. With no state, start at the shell's rung.
 * A piece nobody has touched yet follows a new rung (再一小段 after progress).
 */
export function readTrains(raw: Record<string, unknown> | undefined, apiLevel: number): TrainsState {
  if (!raw || raw.v !== 1) return freshTrains(apiLevel, 0, apiLevel);
  const s: TrainsState = {
    v: 1,
    level: clampShoeLevel(num(raw.level, apiLevel)),
    levelFrom: num(raw.levelFrom, apiLevel),
    index: Math.max(0, Math.floor(num(raw.index, 0))),
    train: Array.isArray(raw.train) ? raw.train.filter(isShoe).slice(0, 3) : [],
    compared: raw.compared === true,
    pick: shoeOrNull(raw.pick),
    confirmed: shoeOrNull(raw.confirmed),
    found: Array.isArray(raw.found) ? raw.found.filter((f): f is number[] => Array.isArray(f) && f.length > 0 && f.every(isShoe)) : [],
    turned: Array.isArray(raw.turned) ? raw.turned.filter((t): t is string => typeof t === 'string') : [],
    justFound: raw.justFound === true,
    solved: raw.solved === true,
    units: Math.max(0, Math.floor(num(raw.units, 0))),
    hint: Math.max(0, Math.min(5, Math.floor(num(raw.hint, 0)))),
    hinted: raw.hinted === true,
    missed: raw.missed === true,
    finding: typeof raw.finding === 'string' ? raw.finding : '',
  };
  if (isPristine(s) && s.levelFrom !== apiLevel) return freshTrains(apiLevel, 0, apiLevel);
  return s;
}
