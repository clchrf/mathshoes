// Which local days something was practised, kept on this device only: by
// activity id (a short piece finished) or by record context (lesson:<id>,
// game:<id>, theater:<id>, explore: an answer was recorded there). Read only
// by the grown-ups' one-page summary (家長角落 › 給老師的一頁) for "the period
// covered" and "how many days" — never shown to the child, never a streak,
// nothing is ever taken away for a day without play (CLAUDE.md §7.1).
import { dayKey } from '../../engine/assessment/skillStatus';

/** Days kept per key: a school term or two, small enough to stay light. */
export const PRACTICE_DAYS_KEPT = 120;

/** A local day key as dayKey() writes it. */
export const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** keys that must never become object properties */
const UNSAFE = new Set(['__proto__', 'constructor', 'prototype']);

export type PracticeDays = Record<string, string[]>;

/** Add the day of `at` under `key` (once per day; the oldest days fall off after PRACTICE_DAYS_KEPT). */
export function addPracticeDay(days: PracticeDays | undefined, key: string, at: number): PracticeDays {
  const all = days ?? {};
  if (!key || UNSAFE.has(key)) return all;
  const day = dayKey(at);
  const prev = Object.prototype.hasOwnProperty.call(all, key) ? all[key] : [];
  if (prev.includes(day)) return all;
  return { ...all, [key]: [...prev, day].slice(-PRACTICE_DAYS_KEPT) };
}
