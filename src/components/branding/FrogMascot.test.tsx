import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { FrogMascot, FROG_MOODS, type FrogMood, type FrogPose } from './FrogMascot';
import { CHARACTER_MOODS } from '../characters/types';

const MOODS: FrogMood[] = ['default', 'thinking', 'hint', 'happy', 'listening', 'stuck', 'breathe'];
const POSES: FrogPose[] = ['stand', 'wave', 'jump'];

describe('FrogMascot', () => {
  it('draws the head only by default', () => {
    const { container } = render(<FrogMascot size={124} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('0 0 124 92');
    expect(svg.getAttribute('data-pose')).toBeNull();
  });

  it('supports every shared character mood', () => {
    expect([...FROG_MOODS].sort()).toEqual([...CHARACTER_MOODS].sort());
    expect([...MOODS].sort()).toEqual([...FROG_MOODS].sort());
  });

  it('keeps the same head silhouette for every mood (including stuck and breathe)', () => {
    const heads = MOODS.map((mood) => {
      const { container, unmount } = render(<FrogMascot mood={mood} />);
      const d = container.querySelector('path[fill="#91D63B"]')!.getAttribute('d');
      expect(container.querySelector('svg')!.getAttribute('data-mood')).toBe(mood);
      unmount();
      return d;
    });
    expect(new Set(heads).size).toBe(1);
  });

  it('stuck is puzzled (eyes of different sizes, wavy mouth), not upset', () => {
    const { container } = render(<FrogMascot mood="stuck" />);
    const eyes = [...container.querySelectorAll('g[fill="#1D2522"] ellipse')];
    expect(eyes).toHaveLength(2);
    expect(eyes[0].getAttribute('rx')).not.toBe(eyes[1].getAttribute('rx'));
    // the mouth is an open wavy stroke (quadratic + smooth quadratic), never a frown arc only
    const mouth = [...container.querySelectorAll('path[stroke="#1D2522"]')].find((p) => /t/.test(p.getAttribute('d') ?? ''));
    expect(mouth).toBeTruthy();
  });

  it('breathe closes the eyes and shows flat round cheeks', () => {
    const { container } = render(<FrogMascot mood="breathe" />);
    // closed eyes are strokes, not filled ovals; the only ink oval is the small round mouth
    expect(container.querySelectorAll('g[fill="#1D2522"] ellipse')).toHaveLength(0);
    expect(container.querySelectorAll('ellipse[fill="#1D2522"]')).toHaveLength(1);
    expect(container.querySelectorAll('g[fill="#C3E78F"] ellipse')).toHaveLength(2);
  });

  it('draws every pose with every mood, with a cream belly and no outline', () => {
    for (const pose of POSES)
      for (const mood of MOODS)
        for (const shoes of [false, true]) {
          const { container, unmount } = render(<FrogMascot pose={pose} mood={mood} size={200} shoes={shoes} />);
          const svg = container.querySelector('svg')!;
          expect(svg.getAttribute('data-pose')).toBe(pose);
          expect(svg.getAttribute('data-mood')).toBe(mood);
          expect(svg.getAttribute('height')).toBe('168');
          expect(container.querySelector('ellipse[fill="#FFF1A8"]')).not.toBeNull();
          // flat brand style: the green shapes never get a black stroke
          container.querySelectorAll('path[fill="#91D63B"]').forEach((p) => expect(p.getAttribute('stroke')).toBeNull());
          unmount();
        }
  });

  it('wears a pair of sneakers only when asked, and only on the full body', () => {
    const { container, rerender } = render(<FrogMascot pose="stand" />);
    expect(container.querySelector('[data-part="frog-shoe"]')).toBeNull();
    expect(container.querySelector('svg')!.getAttribute('data-shoes')).toBeNull();

    rerender(<FrogMascot pose="stand" shoes />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('data-shoes')).toBe('true');
    const shoes = container.querySelectorAll('[data-part="frog-shoe"]');
    expect(shoes).toHaveLength(2);
    // toes point outward: one of the pair is mirrored
    expect([...shoes].filter((s) => /scale\(-1 1\)/.test(s.getAttribute('transform') ?? ''))).toHaveLength(1);
    // each shoe has one yellow unit dot: "one step at a time"
    shoes.forEach((s) => expect(s.querySelectorAll('circle[fill="#FFC23D"]')).toHaveLength(1));

    // the head alone ignores the prop
    rerender(<FrogMascot shoes />);
    expect(container.querySelector('[data-part="frog-shoe"]')).toBeNull();
  });

  it('shoes travel with the body when the frog jumps', () => {
    const { container } = render(<FrogMascot pose="jump" shoes />);
    const shoe = container.querySelector('[data-part="frog-shoe"]')!;
    expect(shoe.closest('g[transform="translate(0 -8)"]')).not.toBeNull();
  });

  it('carries the idle-motion hooks: blinking eyes, a hidden smile, a waving arm', () => {
    const { container, rerender } = render(<FrogMascot />);
    const head = container.querySelector('svg')!;
    expect(head.classList.contains('frog--alive')).toBe(true);
    expect(container.querySelector('.frog__eyes')).not.toBeNull();
    // the open smile waits hidden until the idle motion fades it in
    expect(container.querySelector('.frog__smile')!.getAttribute('opacity')).toBe('0');

    rerender(<FrogMascot pose="stand" />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('data-lively')).toBe('true');
    for (const part of ['.frog__hop', '.frog__shadow']) {
      // CSS animates these parts, so they must not carry a transform of their own
      expect(container.querySelector(part)!.getAttribute('transform')).toBeNull();
    }
    // breathing and the sway move the whole <svg> (composited), not inner groups
    expect(container.querySelector('.frog__breathe, .frog__tilt')).toBeNull();
    expect(container.querySelectorAll('.frog__wave')).toHaveLength(1);
  });

  it('does not wave or hop when lively is off or the frog is mid-jump', () => {
    const { container, rerender } = render(<FrogMascot pose="stand" lively={false} />);
    expect(container.querySelector('svg')!.getAttribute('data-lively')).toBeNull();
    rerender(<FrogMascot pose="jump" />);
    expect(container.querySelector('svg')!.getAttribute('data-lively')).toBeNull();
  });

  it('is decorative unless given a title', () => {
    const { container, rerender } = render(<FrogMascot pose="wave" />);
    expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    rerender(<FrogMascot pose="wave" title="小青蛙在揮手" />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('小青蛙在揮手');
  });
});
