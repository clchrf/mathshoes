// Old phones (vite-plugins/oldBrowsers.ts): browsers without container
// queries get the same phone layouts from a screen-width copy.
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { BROWSER_TARGET, SCREEN_PADDING, containerFallback, screenQuery } from '../../vite-plugins/oldBrowsers.ts';

const run = (css: string) => postcss([containerFallback()]).process(css, { from: undefined }).css;

describe('old phones', () => {
  it('builds for iOS 15 and older Chrome, not only the newest browsers', () => {
    expect(BROWSER_TARGET).toContain('safari15');
    expect(BROWSER_TARGET).toContain('chrome87');
  });

  it('turns a container width into a screen width', () => {
    expect(screenQuery('(max-width: 380px)')).toBe(`(max-width: ${380 + SCREEN_PADDING}px)`);
    expect(screenQuery('op-child (max-width: 440px)')).toBe(`(max-width: ${440 + SCREEN_PADDING}px)`);
    expect(screenQuery('(min-width: 600px)')).toBe(`(min-width: ${600 + SCREEN_PADDING}px)`);
    // anything else is left alone
    expect(screenQuery('(orientation: portrait)')).toBeNull();
    expect(screenQuery('(max-width: 30em)')).toBeNull();
  });

  it('adds a copy only for browsers without container queries, and keeps the original', () => {
    const out = run('@container theater (max-width: 440px) { .a { color: red } .b { gap: 2px } }');
    expect(out).toContain('@container theater (max-width: 440px)');
    expect(out).toMatch(/@supports not \(container-type: inline-size\)\s*\{\s*@media \(max-width: 488px\)/);
    // both rules are in the copy
    const copy = out.slice(out.indexOf('@supports'));
    expect(copy).toContain('.a');
    expect(copy).toContain('.b');
  });

  it('leaves CSS without container rules unchanged', () => {
    const css = '.a { color: red }\n@media (max-width: 560px) { .b { gap: 2px } }';
    expect(run(css)).toBe(css);
  });
});
