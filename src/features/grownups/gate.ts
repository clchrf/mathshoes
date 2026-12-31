// 大人確認: a calm check before the grown-ups corner (BLUEPRINT §4.2). Three
// digits are written as Chinese number WORDS (七、二、五); the keypad shows
// numerals. Reading the words is easy for an adult and hard for a young
// child; there is no timer and no long-press. It is a speed bump, not a lock
// or a security feature. Passing is remembered for this browser session
// (a tab-level key: the same for every child, see storage.ts).
import { PREFIX, TAB_KEYS, readTab, writeTab } from '../../engine/persistence/storage';

export const DIGIT_WORDS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'] as const;

/** sessionStorage key (same prefix as the local records) */
export const GATE_KEY = PREFIX + TAB_KEYS.gate;
export const GATE_LENGTH = 3;

/** Three different digits 0–9, never the same as the previous challenge. */
export function makeChallenge(random: () => number = Math.random, previous?: readonly number[]): number[] {
  for (;;) {
    const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const out: number[] = [];
    while (out.length < GATE_LENGTH) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
    if (!previous || out.join() !== previous.join()) return out;
  }
}

/** 七、二、五 */
export function challengeWords(digits: readonly number[]): string {
  return digits.map((d) => DIGIT_WORDS[d]).join('、');
}

export type GateStep = { kind: 'more'; entered: number[] } | { kind: 'pass' } | { kind: 'wrong' };

/** Add one pressed digit. After the last digit: pass, or wrong (start over). */
export function pressDigit(challenge: readonly number[], entered: readonly number[], digit: number): GateStep {
  const next = [...entered, digit];
  if (next.length < challenge.length) return { kind: 'more', entered: next };
  return next.every((d, i) => d === challenge[i]) ? { kind: 'pass' } : { kind: 'wrong' };
}

export function isGatePassed(): boolean {
  return readTab(TAB_KEYS.gate) === '1';
}

/** Storage blocked: the check simply appears again next time. */
export function rememberGate(): void {
  writeTab(TAB_KEYS.gate, '1');
}
