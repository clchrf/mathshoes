import { describe, expect, it, vi } from 'vitest';
import { lazyRegistry } from './lazyRegistry';

const failure = () => new TypeError('Failed to fetch dynamically imported module: /assets/Game-abc12345.js');
const idOf = (p: string) => p.split('/')[1];

describe('lazyRegistry', () => {
  it('a file that failed to download is not fetched again: the same failed promise comes back (no loop of requests)', async () => {
    const loader = vi.fn(() => Promise.reject(failure()));
    const reg = lazyRegistry<{ name: string }, string>({ './one/One.game.tsx': loader }, idOf, (m) => m.name);
    const first = reg.load('one');
    await expect(first).rejects.toThrow('dynamically imported module');
    // React's use() calls load() again on every render: it must get the same, settled promise
    const again = reg.load('one');
    expect(again).toBe(first);
    expect((again as Promise<string> & { status?: string }).status).toBe('rejected');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('the same promise for the same id; a loaded file gives its item, marked as settled', async () => {
    const loader = vi.fn(() => Promise.resolve({ name: 'hello' }));
    const reg = lazyRegistry<{ name: string }, string>({ './one/One.game.tsx': loader }, idOf, (m) => m.name);
    expect(reg.load('one')).toBe(reg.load('one'));
    await expect(reg.load('one')).resolves.toBe('hello');
    expect((reg.load('one') as Promise<string> & { status?: string; value?: string }).value).toBe('hello');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('an unknown id gives undefined without loading anything', async () => {
    const loader = vi.fn(() => Promise.resolve({ name: 'hello' }));
    const reg = lazyRegistry<{ name: string }, string>({ './one/One.game.tsx': loader }, idOf, (m) => m.name);
    expect(reg.has('two')).toBe(false);
    await expect(reg.load('two')).resolves.toBeUndefined();
    expect(loader).not.toHaveBeenCalled();
  });
});
