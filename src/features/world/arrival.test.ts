import { afterEach, describe, expect, it } from 'vitest';
import { alreadyHeard, rememberHeard } from './arrival';

afterEach(() => localStorage.clear());

describe('lines spoken only the first time (arrive="once")', () => {
  it('remembers a line once it has been heard', () => {
    expect(alreadyHeard('嗨！')).toBe(false);
    rememberHeard('嗨！');
    expect(alreadyHeard('嗨！')).toBe(true);
    expect(alreadyHeard('別的話')).toBe(false);
  });

  it('keeps the list short: the oldest lines are forgotten first', () => {
    for (let i = 0; i < 205; i++) rememberHeard(`line ${i}`);
    expect(alreadyHeard('line 0')).toBe(false);
    expect(alreadyHeard('line 204')).toBe(true);
  });
});
