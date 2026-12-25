// 不跳走 (the settle guard): a finger that taps twice, or taps again just as
// the screen changes, must not leave the game, end it, start it over or skip
// what the child has not seen yet. Always on, for every child; it never makes
// anyone hurry and never blocks the keyboard or switch scanning (those send
// clicks with detail 0, which are never looked at).
//
// For a short moment (SETTLE_MS) after an accepted press, and only near where
// that press was (SETTLE_RADIUS), a touch or pen press — or the second click
// of a double click — is ignored when it lands on:
//   (a) the same control again, if that control moves the child along or away
//       (下一個, 提示, 我做完了…): one tap, one step;
//   (b) a different control that moves the child along or away, if the first
//       press changed the screen under the finger (its control is gone,
//       disabled or moved) or was itself such a control;
// and, for a moment after the page itself changes (a new route), any press on
// a control that moves the child along or away.
// Ordinary controls (counting buttons, answers, 咚) are never ignored.
// Tested with simulated presses only — not with real users.

/** How long after a press (or a new page) a stray tap is ignored. */
export const SETTLE_MS = 400;
/** How near (CSS px) the stray tap has to be to the press that started the wait. */
export const SETTLE_RADIUS = 64;

/** advance: moves along within the activity (下一個, 提示, 上一步…); leave: leaves, ends or restarts it. */
export type SettleRole = 'advance' | 'leave' | 'none';

/** What a button does, by its words, when the code does not say (data-settle). */
const ADVANCE_PREFIX = /^(下一|上一|完成)/;
const ADVANCE_LABELS = new Set(['提示']);
const LEAVE_LABELS = new Set([
  '我做完了',
  '休息一下',
  '再一小段',
  '換一個',
  '先跳過',
  '回到我的學習',
  '重新開始',
  '新的一局',
  '重看',
  '換一題',
  '換一批',
  '換一組題目',
  '換一個任務',
  '換一位客人',
  '換一個派對',
  '換一個挖掘場',
  '換一班公車',
]);

export function settleRoleForLabel(label: string): SettleRole {
  if (LEAVE_LABELS.has(label)) return 'leave';
  if (ADVANCE_LABELS.has(label) || ADVANCE_PREFIX.test(label)) return 'advance';
  return 'none';
}

/** The press that started the wait (el null: the page changed by itself). */
export interface SettleWindow {
  at: number;
  el: object | null;
  role: SettleRole;
  x: number | null;
  y: number | null;
}

export interface SettlePress {
  at: number;
  el: object;
  role: SettleRole;
  x: number;
  y: number;
  /** a touch or pen press, or the second click of a double click */
  guardable: boolean;
}

/**
 * Whether `press` is a stray tap to ignore. `screenMoved`: the control of the
 * press that started the wait is gone, disabled or moved since.
 */
export function settleIgnores(win: SettleWindow | null, press: SettlePress, screenMoved: boolean, ms = SETTLE_MS, radius = SETTLE_RADIUS): boolean {
  if (!win || !press.guardable || press.role === 'none') return false;
  const since = press.at - win.at;
  if (since < 0 || since >= ms) return false;
  if (win.el === null) return true;
  if (win.x !== null && win.y !== null && Math.hypot(press.x - win.x, press.y - win.y) > radius) return false;
  if (press.el === win.el) return true;
  return win.role !== 'none' || screenMoved;
}

/** When the page itself last changed (a new route, a page that finished loading). */
let changedAt: number | null = null;
export const screenChangedAt = () => changedAt;
/** Start the wait after the page changes by itself (with no press of its own). */
export function settleAfterScreenChange(now = typeof performance !== 'undefined' ? performance.now() : Date.now()) {
  changedAt = now;
}
