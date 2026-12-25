import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { arriveClass, useArrivalFrom } from './useArrivals';

function Row({ n }: { n: number }) {
  const from = useArrivalFrom(n);
  return (
    <ul>
      {Array.from({ length: n }, (_, i) => (
        <li key={i} className={arriveClass(i, from)} />
      ))}
    </ul>
  );
}
const arriving = (c: HTMLElement) => [...c.querySelectorAll('li')].map((li) => li.classList.contains('m-arrive'));

describe('useArrivalFrom', () => {
  it('what is there when the row first shows (a reload) does not arrive; what a press adds does', () => {
    const { container, rerender } = render(<Row n={2} />);
    expect(arriving(container)).toEqual([false, false]);
    rerender(<Row n={3} />);
    expect(arriving(container)).toEqual([false, false, true]);
    rerender(<Row n={4} />);
    expect(arriving(container)).toEqual([false, false, true, true]);
  });

  it('after taking things away, putting one back arrives again', () => {
    const { container, rerender } = render(<Row n={2} />);
    rerender(<Row n={0} />);
    rerender(<Row n={1} />);
    expect(arriving(container)).toEqual([true]);
  });
});
