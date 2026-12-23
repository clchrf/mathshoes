import { describe, expect, it } from 'vitest';
import {
  MINUTES_LEVELS,
  MINUTES_PIECE,
  answerValue,
  bookWord,
  clockLabel,
  clockTime,
  faceOf,
  findingLine,
  fitsRung,
  foundLine,
  hourOf,
  isMinutesTask,
  longHandAt,
  minuteOf,
  minutesBetween,
  minutesHints,
  minutesOptions,
  minutesTask,
  pressCount,
  pressPlan,
  retryLine,
  setDemoTurns,
  shortHandAt,
  timeOfFace,
  timeWord,
  turnedTime,
  type MinutesTask,
} from './clockMinutes';
import { toSpeechText } from './speechText';

/** Every task of every slot of every rung, for many seeds. */
function all(seeds = 300): Array<{ level: number; slot: number; t: MinutesTask }> {
  const out: Array<{ level: number; slot: number; t: MinutesTask }> = [];
  for (let level = 0; level < MINUTES_LEVELS.length; level++)
    for (let slot = 0; slot < MINUTES_PIECE; slot++) for (let seed = 1; seed <= seeds; seed++) out.push({ level, slot, t: minutesTask(level, seed, slot) });
  return out;
}

/** A number on its own (not part of a longer number). */
const has = (text: string, n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text);
/**
 * Text that names the answer: the minutes anywhere; for a time to read also
 * its hour as 幾點 or where the short hand is. (5 分, 1 分 and 12 in a hint are
 * the steps and the top of the face, never an hour or a minute that is asked.)
 */
function names(t: MinutesTask, text: string): boolean {
  if (t.kind === 'set') return false;
  const m = minuteOf(t.at);
  if (has(text, m)) return true;
  if (t.kind === 'five') return false;
  const h = hourOf(t.at);
  return new RegExp(`(?<!\\d)${h}\\s*點`).test(text) || new RegExp(`短針[^。；]*(?<!\\d)${h}(?!\\d)`).test(text) || text.includes(timeWord(t.at));
}

describe('幾點幾分 (clock-minutes) engine', () => {
  it('clock times: hour 1–12, the face wraps 12 → 1, and the shorter way round', () => {
    expect(clockTime(13, 5)).toBe(clockTime(1, 5));
    expect(faceOf(clockTime(12, 15))).toBe(15);
    expect(timeOfFace(-15)).toBe(clockTime(11, 45));
    expect(timeOfFace(720 + 75)).toBe(clockTime(1, 15));
    expect(minutesBetween(clockTime(12, 0), clockTime(11, 45))).toBe(-15);
    expect(minutesBetween(clockTime(3, 30), clockTime(3, 21))).toBe(-9);
    expect(timeWord(clockTime(2, 50))).toBe('2 點 50 分');
    expect(timeWord(clockTime(3, 0))).toBe('3 點');
    expect(bookWord(clockTime(2, 15))).toBe('2 時 15 分');
  });

  it('says where the hands are in words', () => {
    expect(longHandAt(15)).toBe('長針指著 3');
    expect(longHandAt(0)).toBe('長針指著 12');
    expect(longHandAt(17)).toBe('長針過了 3，又走了 2 小格');
    expect(longHandAt(3)).toBe('長針過了 12，又走了 3 小格');
    expect(shortHandAt(clockTime(2, 0))).toBe('短針指著 2');
    expect(shortHandAt(clockTime(2, 10))).toBe('短針剛走過 2');
    expect(shortHandAt(clockTime(2, 30))).toBe('短針在 2 和 3 中間');
    expect(shortHandAt(clockTime(2, 50))).toBe('短針快到 3 了，還沒到');
    expect(shortHandAt(clockTime(12, 45))).toBe('短針快到 1 了，還沒到');
  });

  it('every task is valid, belongs on its rung, and its options are distinct, ascending and hold the answer', () => {
    for (const { level, slot, t } of all()) {
      const where = `${level}/${slot} ${JSON.stringify(t)}`;
      expect(isMinutesTask(t), where).toBe(true);
      expect(fitsRung(t, level), where).toBe(true);
      const values = minutesOptions(t).map((o) => Number(o.value));
      if (t.kind === 'set') expect(values).toEqual([]);
      else {
        expect(values, where).toEqual([...new Set(values)].sort((a, b) => a - b));
        expect(values.map(String), where).toContain(answerValue(t));
      }
    }
  });

  it('長針和幾分: the numeral read as the minutes (3 → 3 分) is always an option; never 5 分 or 0 分 to find', () => {
    for (const { t } of all().filter((x) => x.level === 0)) {
      if (t.kind !== 'five') throw new Error('rung 0 is five');
      const m = minuteOf(t.at);
      expect(m % 5).toBe(0);
      expect(m).toBeGreaterThanOrEqual(10);
      expect(t.options).toContain(m / 5);
      expect(minutesOptions(t).map((o) => o.label)).toContain(`${m / 5} 分`);
    }
  });

  it('幾點幾分: H 點 n 分 is always an option, and with 40 minutes or more the next hour is (2:50 → 3 點 50 分)', () => {
    let late = 0;
    for (const { t } of all().filter((x) => x.level === 1)) {
      if (t.kind !== 'read') throw new Error('rung 1 reads');
      const h = hourOf(t.at);
      const m = minuteOf(t.at);
      expect(m % 5).toBe(0);
      expect(t.options).toContain(clockTime(h, m / 5));
      if (m >= 40) {
        late++;
        expect(t.options).toContain(clockTime(h + 1, m));
      }
    }
    expect(late).toBeGreaterThan(100);
  });

  it('數到 1 分: minutes are never a multiple of 5 (nor 12), and one small tick off is an option', () => {
    for (const { t } of all().filter((x) => x.level === 2)) {
      if (t.kind !== 'read') throw new Error('rung 2 reads');
      const m = minuteOf(t.at);
      expect(m % 5).not.toBe(0);
      expect(m).not.toBe(12);
      expect(t.options.some((o) => Math.abs(o - t.at) === 1)).toBe(true);
    }
  });

  it('撥時鐘: six presses at most; slot 2 goes back from the next whole hour; the plan reaches the target', () => {
    for (const { slot, t } of all().filter((x) => x.level === 3)) {
      if (t.kind !== 'set') throw new Error('rung 3 sets');
      expect(pressCount(t.from, t.to)).toBeLessThanOrEqual(6);
      expect(pressCount(t.from, t.to)).toBeGreaterThanOrEqual(1);
      if (slot === 2) expect(minutesBetween(t.from, t.to)).toBeLessThan(0);
      const moved = pressPlan(t.from, t.to).reduce((d, s) => d + s.press * s.times, 0);
      expect(turnedTime(t, moved)).toBe(t.to);
      // hint 4 leaves exactly one press for the child
      const left = minutesBetween(turnedTime(t, setDemoTurns(t)), t.to);
      expect([5, -5, 1, -1]).toContain(left);
    }
    // one big step past and a small step back when that is fewer
    expect(pressPlan(clockTime(3, 0), clockTime(3, 19))).toEqual([
      { press: 5, times: 4 },
      { press: -1, times: 1 },
    ]);
    expect(pressPlan(clockTime(3, 0), clockTime(3, 12))).toEqual([
      { press: 5, times: 2 },
      { press: 1, times: 2 },
    ]);
    expect(pressPlan(clockTime(5, 0), clockTime(4, 50))).toEqual([{ press: -5, times: 2 }]);
  });

  it('hints 1–4 and the clock’s name never name the answer; hint 5 does', () => {
    for (const { level, slot, t } of all(120)) {
      const hints = minutesHints(t);
      expect(hints).toHaveLength(5);
      for (let k = 0; k < 4; k++) expect(names(t, hints[k]), `${level}/${slot} hint ${k + 1}: ${hints[k]}`).toBe(false);
      expect(names(t, clockLabel(t)), clockLabel(t)).toBe(false);
      if (t.kind !== 'set') {
        expect(clockLabel(t)).not.toMatch(/\d/);
        expect(hints[4]).toContain(timeWord(t.at));
      }
    }
  });

  it('a wrong answer gets what that answer would look like, never the answer', () => {
    for (const { t } of all(120)) {
      if (t.kind === 'set') continue;
      for (const o of minutesOptions(t)) {
        if (o.value === answerValue(t)) continue;
        const line = retryLine(t, o.value);
        expect(line).toMatch(/^你選了/);
        expect(line).not.toMatch(/答錯/);
        expect(names(t, line.replace(o.label, '')), line).toBe(false);
      }
    }
    // the two misconceptions get their own observation
    const five: MinutesTask = { kind: 'five', at: clockTime(2, 15), options: [3, 15, 20] };
    expect(retryLine(five, '3')).toBe('你選了 3 分。3 分的時候，長針過了 12，又走了 3 小格。長針走一大格是 5 分，不是 1 分。');
    const late: MinutesTask = { kind: 'read', at: clockTime(2, 50), options: [clockTime(2, 10), clockTime(2, 50), clockTime(3, 50)] };
    expect(retryLine(late, String(clockTime(3, 50)))).toBe('你選了 3 點 50 分。看短針：它快到 3 了，可是還沒到。短針走到 3，才是 3 點。');
    const set: MinutesTask = { kind: 'set', from: clockTime(3, 0), to: clockTime(3, 12) };
    expect(retryLine(set, '', 10)).toBe('時鐘現在是 3 點 10 分。要撥到 3 點 12 分：按「往前 1 分」。');
  });

  it('the found line shows the textbook form once, and 2 時 is read 兩時 (owner decision 2026-12-23)', () => {
    const t: MinutesTask = { kind: 'read', at: clockTime(2, 50), options: [clockTime(2, 10), clockTime(2, 50), clockTime(3, 50)] };
    expect(foundLine(t)).toBe('短針快到 3 了，還沒到，是 2 點；長針指著 10，五個五個數，數了 10 次，是 50 分。是 2 點 50 分，課本上寫成 2 時 50 分。');
    expect(toSpeechText(foundLine(t))).toContain('兩點 五十 分，課本上寫成 兩時 五十 分');
    for (const { t: x } of all(40)) expect(foundLine(x).match(/課本上寫成/g)).toHaveLength(1);
    const one: MinutesTask = { kind: 'read', at: clockTime(4, 17), options: [clockTime(4, 16), clockTime(4, 17), clockTime(4, 22)] };
    expect(foundLine(one)).toBe('短針剛走過 4，是 4 點；長針過了 3，是 15 分；再一格一格數：16、17，是 17 分。是 4 點 17 分，課本上寫成 4 時 17 分。');
  });

  it('the findings are math sentences, without the shell’s 剛剛你發現了', () => {
    for (let level = 0; level < 4; level++) {
      expect(findingLine(level)).not.toMatch(/^剛剛你發現了/);
      expect(findingLine(level)).toMatch(/。$/);
    }
  });

  it('a saved task of another shape is refused', () => {
    expect(isMinutesTask(undefined)).toBe(false);
    expect(isMinutesTask({ kind: 'sundial' })).toBe(false);
    expect(isMinutesTask({ kind: 'five', at: clockTime(2, 15), options: [15, 3, 20] })).toBe(false);
    expect(isMinutesTask({ kind: 'read', at: clockTime(12, 15), options: [1, 2, 3] })).toBe(false);
    expect(isMinutesTask({ kind: 'set', from: clockTime(3, 0), to: clockTime(5, 0) })).toBe(false); // past SET_RANGE
    expect(fitsRung({ kind: 'read', at: clockTime(2, 17), options: [] }, 1)).toBe(false);
  });
});
