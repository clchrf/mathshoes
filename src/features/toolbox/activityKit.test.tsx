import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePersistentState } from './activityKit';

const KEY = 'mathshoes:v1:test:kit';
const INITIAL = { count: 0, picked: null as number | null, list: [] as number[] };

describe('usePersistentState', () => {
  beforeEach(() => localStorage.clear());

  it('keeps saved fields of the right type', () => {
    localStorage.setItem(KEY, JSON.stringify({ count: 3, picked: 2, list: [1] }));
    const { result } = renderHook(() => usePersistentState('test:kit', INITIAL));
    expect(result.current[0]).toEqual({ count: 3, picked: 2, list: [1] });
  });

  it('drops saved fields of another type and unknown fields', () => {
    localStorage.setItem(KEY, JSON.stringify({ count: 'x', list: {}, extra: 1, __proto__: { bad: 1 } }));
    const { result } = renderHook(() => usePersistentState('test:kit', INITIAL));
    expect(result.current[0]).toEqual(INITIAL);
  });

  it('ignores a saved value that is not an object', () => {
    localStorage.setItem(KEY, JSON.stringify([1, 2]));
    const { result } = renderHook(() => usePersistentState('test:kit', INITIAL));
    expect(result.current[0]).toEqual(INITIAL);
  });
});
