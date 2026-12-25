import { describe, expect, it } from 'vitest';
import { SETTLE_MS, SETTLE_RADIUS, settleIgnores, settleRoleForLabel, type SettlePress, type SettleWindow } from './settle';

const NEXT = { id: '下一個' };
const DONE = { id: '我做完了' };
const COUNT = { id: '上車一位' };

const win = (over: Partial<SettleWindow> = {}): SettleWindow => ({ at: 1000, el: NEXT, role: 'advance', x: 100, y: 100, ...over });
const press = (over: Partial<SettlePress> = {}): SettlePress => ({ at: 1100, el: NEXT, role: 'advance', x: 102, y: 101, guardable: true, ...over });

describe('不跳走 (settle guard)', () => {
  it('reads what a button does from its words', () => {
    for (const l of ['下一個', '下一題', '下一步', '下一格', '上一格', '上一步', '提示', '完成', '完成這一小段', '下一個任務']) expect(settleRoleForLabel(l)).toBe('advance');
    for (const l of ['我做完了', '休息一下', '再一小段', '換一個', '先跳過', '回到我的學習', '新的一局', '重看', '換一位客人', '換一班公車']) expect(settleRoleForLabel(l)).toBe('leave');
    // counting and answering buttons are never held back
    for (const l of ['確定', '重新選', '上車一位', '發一圈', '咚', '往前跳一格', '跳 1', '換錢', '回到起點']) expect(settleRoleForLabel(l)).toBe('none');
  });

  it('a second tap on the same 下一個 or 提示, at once, is ignored: one tap, one step', () => {
    expect(settleIgnores(win(), press(), false)).toBe(true);
    const hint = { id: '提示' };
    expect(settleIgnores(win({ el: hint }), press({ el: hint }), false)).toBe(true);
  });

  it('a tap that lands on 我做完了 where 下一個 just was is ignored', () => {
    expect(settleIgnores(win(), press({ el: DONE, role: 'leave' }), true)).toBe(true);
    // also when the first press was itself one that moves on (the screen is about to change)
    expect(settleIgnores(win(), press({ el: DONE, role: 'leave' }), false)).toBe(true);
  });

  it('after an ordinary press, a different leave/skip control counts unless the screen changed under the finger', () => {
    const after = win({ el: COUNT, role: 'none' });
    expect(settleIgnores(after, press({ el: DONE, role: 'leave' }), false)).toBe(false);
    expect(settleIgnores(after, press({ el: DONE, role: 'leave' }), true)).toBe(true);
  });

  it('ordinary controls are never ignored (answers, counting, 咚)', () => {
    expect(settleIgnores(win(), press({ el: COUNT, role: 'none' }), true)).toBe(false);
    expect(settleIgnores(win({ el: COUNT, role: 'none' }), press({ el: COUNT, role: 'none' }), true)).toBe(false);
  });

  it('never makes anyone hurry or wait long: only for a moment, only near the last press', () => {
    expect(settleIgnores(win(), press({ at: 1000 + SETTLE_MS }), false)).toBe(false);
    expect(settleIgnores(win(), press({ at: 1000 + SETTLE_MS - 1 }), false)).toBe(true);
    expect(settleIgnores(win(), press({ x: 100 + SETTLE_RADIUS + 1 }), false)).toBe(false);
    expect(settleIgnores(win(), press({ at: 900 }), false)).toBe(false); // clock went back
  });

  it('a mouse click, the keyboard and switch scanning are never ignored', () => {
    expect(settleIgnores(win(), press({ guardable: false }), true)).toBe(false);
  });

  it('for a moment after a new page appears, a tap on a leave/skip control anywhere is ignored', () => {
    const page = win({ el: null, role: 'none', x: null, y: null });
    expect(settleIgnores(page, press({ el: DONE, role: 'leave', x: 900, y: 900 }), false)).toBe(true);
    expect(settleIgnores(page, press({ el: COUNT, role: 'none' }), false)).toBe(false);
    expect(settleIgnores(null, press(), true)).toBe(false);
  });
});
