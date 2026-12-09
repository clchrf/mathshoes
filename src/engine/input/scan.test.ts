import { describe, expect, it } from 'vitest';
import { isTypingTarget, scanAction, scanStep } from './scan';

describe('step scanning', () => {
  it('moves through the items and wraps around', () => {
    expect(scanStep(-1, 4)).toBe(0);
    expect(scanStep(0, 4)).toBe(1);
    expect(scanStep(3, 4)).toBe(0);
    expect(scanStep(0, 4, -1)).toBe(3);
    expect(scanStep(-1, 4, -1)).toBe(3);
    expect(scanStep(9, 4)).toBe(0);
    expect(scanStep(0, 0)).toBe(-1);
  });

  it('maps keys to actions per mode', () => {
    expect(scanAction('off', ' ', false, false)).toBeNull();
    expect(scanAction('keys', ' ', false, false)).toBe('next');
    expect(scanAction('keys', ' ', true, false)).toBe('previous');
    expect(scanAction('keys', 'Enter', false, false)).toBe('select');
    expect(scanAction('keys', 'a', false, false)).toBeNull();
    expect(scanAction('auto', ' ', false, false)).toBe('select');
    expect(scanAction('auto', 'Enter', false, false)).toBe('select');
    expect(scanAction('keys', ' ', false, true)).toBeNull();
  });

  it('knows text fields keep their keys', () => {
    expect(isTypingTarget('INPUT', 'text', false)).toBe(true);
    expect(isTypingTarget('INPUT', null, false)).toBe(true);
    expect(isTypingTarget('INPUT', 'radio', false)).toBe(false);
    expect(isTypingTarget('BUTTON', null, false)).toBe(false);
    expect(isTypingTarget('TEXTAREA', null, false)).toBe(true);
    expect(isTypingTarget('DIV', null, true)).toBe(true);
  });
});
