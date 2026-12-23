import { describe, expect, it } from 'vitest';
import {
  FACT_FRIENDS_LEVELS,
  FACT_FRIENDS_SKILLS,
  allFriendTasks,
  askText,
  clampFriendLevel,
  findingLine,
  foundLine,
  friendHints,
  friendOptions,
  friendTask,
  knownText,
  lookLine,
  retryLine,
  solvedText,
  type FriendTask,
} from './factFriends';

const LEVELS = FACT_FRIENDS_LEVELS.map((_, i) => i);
const withOptions = (t: Omit<FriendTask, 'options'>): FriendTask => ({ ...t, options: friendOptions(t.answer, 1) });
/** the answer as a whole number in a line (not as part of a bigger number like 13 inside 130) */
const names = (line: string, n: number) => new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(line);

describe('算式好朋友 tasks', () => {
  it('has one skill list per level and clamps levels', () => {
    expect(FACT_FRIENDS_SKILLS).toHaveLength(FACT_FRIENDS_LEVELS.length);
    expect(clampFriendLevel(-3)).toBe(0);
    expect(clampFriendLevel(99)).toBe(FACT_FRIENDS_LEVELS.length - 1);
    expect(clampFriendLevel(Number.NaN)).toBe(0);
  });

  it('every task is correct arithmetic and its known fact really helps', () => {
    for (const level of LEVELS) {
      const all = allFriendTasks(level);
      expect(all.length).toBeGreaterThan(3);
      for (const t of all) {
        expect(t.known.a + t.known.b).toBe(t.known.sum);
        expect(t.op === '+' ? t.a + t.b : t.a - t.b).toBe(t.answer);
        if (t.kind === 'double-up') expect([t.known.a === t.known.b, t.b - t.known.b]).toEqual([true, 1]);
        if (t.kind === 'double-down') expect([t.known.a === t.known.b, t.b - t.known.b]).toEqual([true, -1]);
        if (t.kind === 'make-ten') {
          expect(t.known.sum).toBe(10);
          expect(t.answer).toBeGreaterThan(10);
          expect(t.b).toBeGreaterThan(t.known.b);
        }
        if (t.kind === 'undo') {
          expect([t.a, t.b, t.answer]).toEqual([t.known.sum, t.known.b, t.known.a]);
          expect(t.a).toBeGreaterThan(10);
        }
        // numbers stay within 0–20 and every addend is a single digit
        expect(Math.max(t.a, t.b, t.answer, t.known.sum)).toBeLessThanOrEqual(20);
        expect(Math.max(t.known.a, t.known.b)).toBeLessThanOrEqual(9);
      }
    }
  });

  it('options are three neighbours, ascending, holding the answer, never negative', () => {
    for (let ans = 0; ans <= 20; ans++) {
      for (const shift of [0, 1, 2, 2.9]) {
        const o = friendOptions(ans, shift);
        expect(o).toHaveLength(3);
        expect(o).toContain(ans);
        expect(o[1] - o[0]).toBe(1);
        expect(o[2] - o[1]).toBe(1);
        expect(o[0]).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('is the same for the same seed and never repeats the task just played', () => {
    for (const level of LEVELS) {
      for (let seed = 1; seed < 80; seed++) {
        const t = friendTask(level, seed);
        expect(friendTask(level, seed)).toEqual(t);
        const next = friendTask(level, seed + 1, t);
        expect(next.a === t.a && next.b === t.b && next.op === t.op).toBe(false);
        expect(next.options).toContain(next.answer);
      }
    }
  });

  it('writes the facts with full-width signs and hides the answer', () => {
    const t = friendTask(2, 5);
    expect(knownText(t)).toMatch(/^\d＋\d＝10$/);
    expect(askText(t)).toMatch(/^\d＋\d＝\?$/);
    expect(solvedText(t)).toBe(askText(t).replace('?', String(t.answer)));
    expect(askText(friendTask(3, 5))).toMatch(/^\d+－\d＝\?$/);
  });
});

describe('算式好朋友 words never give the answer away early', () => {
  it('the opening line, hints 1–4 and the retry lines do not name the answer', () => {
    for (const level of LEVELS) {
      for (const raw of allFriendTasks(level)) {
        const t = withOptions(raw);
        // an answer equal to a number already on screen (the known fact or the
        // new fact) cannot be hidden by the words, and is not a leak
        const onScreen = [t.known.a, t.known.b, t.known.sum, t.a, t.b];
        if (onScreen.includes(t.answer)) continue;
        expect(names(lookLine(t), t.answer)).toBe(false);
        const hints = friendHints(t);
        expect(hints).toHaveLength(5);
        hints.slice(0, 4).forEach((h) => expect(names(h, t.answer), `${level} ${askText(t)}: ${h}`).toBe(false));
        expect(names(hints[4], t.answer)).toBe(true);
        for (const wrong of t.options.filter((k) => k !== t.answer)) expect(names(retryLine(t, wrong), t.answer)).toBe(false);
      }
    }
  });

  it('after the answer, the lines say how the two facts are friends', () => {
    for (const level of LEVELS) {
      const t = friendTask(level, 3);
      expect(foundLine(t)).toContain(solvedText(t));
      expect(findingLine(t)).not.toMatch(/剛剛你發現了/);
    }
  });
});
