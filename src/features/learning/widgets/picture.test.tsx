import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import PictureWidget, { readingOrder } from './PictureWidget';
import { scatterPositions } from '../../../components/math/BallGroup';

describe('picture: mark as you count (no fingers needed)', () => {
  it('marks go in reading order: top row first, left to right', () => {
    const order = readingOrder(8, 'scatter', 6);
    expect([...order].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    const pos = scatterPositions(8, 6);
    for (let k = 1; k < order.length; k++) {
      const [a, b] = [pos[order[k - 1]], pos[order[k]]];
      const sameRow = Math.round(a.y / 10) === Math.round(b.y / 10);
      expect(sameRow ? a.x < b.x : a.y < b.y).toBe(true);
    }
    expect(readingOrder(4, 'line')).toEqual([0, 1, 2, 3]);
  });

  function Harness({ hintLevel, mode = 'lesson' as const }: { hintLevel: number; mode?: 'lesson' | 'assessment' }) {
    const [state, setState] = useState<Record<string, unknown> | undefined>(undefined);
    return <PictureWidget props={{ show: 'balls', kind: 'apple', count: 5, arrangement: 'scatter', seed: 4 }} state={state} setState={setState} hintLevel={hintLevel} mode={mode} />;
  }

  it('appears only from hint level 3, never in assessment, and never shows or says a number', () => {
    const { unmount } = render(<Harness hintLevel={2} />);
    expect(screen.queryByRole('button', { name: /幫我做記號/ })).toBeNull();
    unmount();
    const a = render(<Harness hintLevel={3} mode="assessment" />);
    expect(screen.queryByRole('button', { name: /幫我做記號/ })).toBeNull();
    a.unmount();
    const { container } = render(<Harness hintLevel={3} />);
    const mark = screen.getByRole('button', { name: /幫我做記號/ });
    const erase = screen.getByRole('button', { name: /擦掉一個記號/ });
    expect((erase as HTMLButtonElement).disabled).toBe(true);
    for (let i = 0; i < 5; i++) fireEvent.click(mark);
    expect((mark as HTMLButtonElement).disabled).toBe(true); // all five checked
    expect(container.querySelectorAll('.ball-group path[d^="M12 21"]').length).toBe(5);
    // no digits or totals anywhere in the widget's text, labels or speech
    const said = [...container.querySelectorAll('*')].map((el) => `${el.getAttribute('aria-label') ?? ''}${el.getAttribute('data-speak') ?? ''}`).join('') + container.textContent;
    expect(said).not.toMatch(/[0-9０-９五]/);
    fireEvent.click(erase);
    expect(container.querySelectorAll('.ball-group path[d^="M12 21"]').length).toBe(4);
  });
});
