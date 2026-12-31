import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { FrogMascot } from './FrogMascot';
import { idleLead, MIN_SIZE } from './frogIdle';
import { SettingsProvider } from '../../features/settings/SettingsContext';

// jsdom has no IntersectionObserver or layout: fake both, so the test can say
// which frogs are on screen and how big they are.
type Entry = { target: Element; isIntersecting: boolean };
// frogIdle makes its observer once per page, so the list lives across tests
const observers: { cb: (e: Entry[]) => void; els: Set<Element> }[] = [];
class FakeIO {
  els = new Set<Element>();
  cb: (e: Entry[]) => void;
  constructor(cb: (e: Entry[]) => void) {
    this.cb = cb;
    observers.push(this);
  }
  observe(el: Element) {
    this.els.add(el);
  }
  unobserve(el: Element) {
    this.els.delete(el);
  }
  disconnect() {}
}
const show = (el: Element, on = true) => act(() => observers.forEach((o) => o.els.has(el) && o.cb([{ target: el, isIntersecting: on }])));
const sized = (el: Element, w: number) => {
  (el as SVGSVGElement).getBoundingClientRect = () => ({ width: w, height: w, top: 0, left: 0, right: w, bottom: w, x: 0, y: 0, toJSON() {} }) as DOMRect;
};

describe('frog idle rhythm', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', FakeIO);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('lets only the largest frog on screen idle, and small heads stay still', () => {
    const { container, unmount } = render(
      <>
        <FrogMascot size={30} />
        <FrogMascot pose="stand" size={160} />
        <FrogMascot size={96} />
      </>,
    );
    const [logo, body, head] = [...container.querySelectorAll('svg')];
    sized(logo, 30);
    sized(body, 160);
    sized(head, 96);
    expect(30).toBeLessThan(MIN_SIZE);
    show(logo);
    expect(idleLead()).toBeNull();
    show(head);
    expect(idleLead()).toBe(head);
    show(body);
    expect(idleLead()).toBe(body);
    expect(body.getAttribute('data-idle')).toBe('on');
    expect(head.getAttribute('data-idle')).toBeNull();
    // the body frog scrolls away: the head takes over, the body is still
    show(body, false);
    expect(idleLead()).toBe(head);
    expect(body.getAttribute('data-idle')).toBeNull();
    unmount();
    expect(idleLead()).toBeNull();
  });

  it('blinks, hops and waves once at a time, then rests', () => {
    const { container, unmount } = render(<FrogMascot pose="stand" size={160} />);
    const svg = container.querySelector('svg')!;
    sized(svg, 160);
    show(svg);
    act(() => void vi.advanceTimersByTime(1900));
    expect(svg.hasAttribute('data-frog-blink')).toBe(true);
    act(() => void vi.advanceTimersByTime(500));
    expect(svg.hasAttribute('data-frog-blink')).toBe(false);
    act(() => void vi.advanceTimersByTime(400)); // 2.8 s
    expect(svg.hasAttribute('data-frog-hop')).toBe(true);
    act(() => void vi.advanceTimersByTime(3000)); // 5.8 s
    expect(svg.hasAttribute('data-frog-hop')).toBe(false);
    expect(svg.hasAttribute('data-frog-wave')).toBe(false);
    act(() => void vi.advanceTimersByTime(6000)); // 11.8 s: the wave takes its turn, about 9 s after the hop
    expect(svg.hasAttribute('data-frog-wave')).toBe(true);
    expect(svg.hasAttribute('data-frog-hop')).toBe(false);
    unmount();
  });

  it('keeps a still frog (the header logo) out of the rhythm', () => {
    const { container, unmount } = render(<FrogMascot size={96} still />);
    const svg = container.querySelector('svg')!;
    expect(observers.some((o) => o.els.has(svg))).toBe(false);
    unmount();
  });

  it('does nothing when motion is off', () => {
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ motion: 'off' }));
    const { container, unmount } = render(
      <SettingsProvider>
        <FrogMascot pose="stand" size={160} />
      </SettingsProvider>,
    );
    expect(observers.every((o) => o.els.size === 0)).toBe(true);
    expect(container.querySelector('svg')!.getAttribute('data-idle')).toBeNull();
    unmount();
    localStorage.clear();
  });
});
