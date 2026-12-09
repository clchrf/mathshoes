import { describe, expect, it } from 'vitest';
import { shouldIgnorePress } from './tapGuard';

describe('tap guard', () => {
  it('ignores a press that comes too soon after the last one', () => {
    expect(shouldIgnorePress(null, 1000, 600)).toBe(false);
    expect(shouldIgnorePress(1000, 1200, 600)).toBe(true);
    expect(shouldIgnorePress(1000, 1599, 600)).toBe(true);
    expect(shouldIgnorePress(1000, 1600, 600)).toBe(false);
    expect(shouldIgnorePress(1000, 5000, 600)).toBe(false);
  });
  it('is off when the time is 0', () => {
    expect(shouldIgnorePress(1000, 1001, 0)).toBe(false);
  });
  it('a clock that went backwards never blocks', () => {
    expect(shouldIgnorePress(5000, 1000, 600)).toBe(false);
  });
});
