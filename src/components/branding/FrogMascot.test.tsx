import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { FrogMascot, type FrogMood, type FrogPose } from './FrogMascot';

const MOODS: FrogMood[] = ['default', 'thinking', 'hint', 'happy', 'listening'];
const POSES: FrogPose[] = ['stand', 'wave', 'jump'];

describe('FrogMascot', () => {
  it('draws the head only by default', () => {
    const { container } = render(<FrogMascot size={124} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('0 0 124 92');
    expect(svg.getAttribute('data-pose')).toBeNull();
  });

  it('draws every pose with every mood, with a cream belly and no outline', () => {
    for (const pose of POSES)
      for (const mood of MOODS) {
        const { container, unmount } = render(<FrogMascot pose={pose} mood={mood} size={200} />);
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

  it('is decorative unless given a title', () => {
    const { container, rerender } = render(<FrogMascot pose="wave" />);
    expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    rerender(<FrogMascot pose="wave" title="小青蛙在揮手" />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('小青蛙在揮手');
  });
});
