import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { toSpeechText } from '../../engine/math/speechText';
import { Fraction, FractionEquation, equationSpeech, equationTokens } from './Fraction';

afterEach(cleanup);

describe('Fraction', () => {
  it('stacks the numerator over a bar over the denominator, named the way it is read', () => {
    const { container } = render(<Fraction n={2} d={3} />);
    const f = container.querySelector('.frac')!;
    expect(f.getAttribute('role')).toBe('img');
    expect(f.getAttribute('aria-label')).toBe('三分之二');
    expect(f.getAttribute('data-speak')).toBe(toSpeechText('2/3'));
    expect(f.getAttribute('data-speak-kind')).toBe('content');
    // DOM order: numerator, bar, denominator (the layout puts them top to bottom)
    expect([...f.children].map((c) => c.className)).toEqual(['frac__n', 'frac__bar', 'frac__d']);
    expect(f.querySelector('.frac__n')!.textContent).toBe('2');
    expect(f.querySelector('.frac__d')!.textContent).toBe('3');
    expect(f.classList.contains('num')).toBe(true);
  });

  it('a whole number is just the number; decorative ones have no name of their own', () => {
    const { container } = render(
      <>
        <Fraction n={1} d={1} />
        <Fraction n={7} d={5} decorative />
      </>,
    );
    const [one, seven] = [...container.querySelectorAll('.frac')];
    expect(one.textContent).toBe('1');
    expect(one.getAttribute('aria-label')).toBe('一');
    expect(seven.getAttribute('aria-hidden')).toBe('true');
    expect(seven.hasAttribute('data-speak')).toBe(false);
    expect(seven.textContent).toBe('75');
  });
});

describe('FractionEquation', () => {
  it('reads fractions, whole numbers, signs and the blank', () => {
    expect(equationTokens('2/5 + 1/5 = ?')).toEqual([
      { kind: 'frac', n: 2, d: 5 },
      { kind: 'op', text: '+' },
      { kind: 'frac', n: 1, d: 5 },
      { kind: 'op', text: '=' },
      { kind: 'blank' },
    ]);
    expect(equationTokens('1 − 2/5 = 3/5')[0]).toEqual({ kind: 'whole', n: 1 });
  });

  it('is one image, said like toSpeechText, the blank as 多少', () => {
    expect(equationSpeech('2/5 + 1/5 = ?')).toBe('五分之二加五分之一等於多少');
    expect(equationSpeech('1 − 2/5 = 3/5')).toBe('一減五分之二等於五分之三');
    const { container } = render(<FractionEquation text="4/5 + 3/5 = 7/5" />);
    const eq = container.querySelector('.frac-eq')!;
    expect(eq.getAttribute('role')).toBe('img');
    expect(eq.getAttribute('aria-label')).toBe('五分之四加五分之三等於五分之七');
    // every fraction inside is decorative: the equation names them all once
    expect([...eq.querySelectorAll('.frac')].every((f) => f.getAttribute('aria-hidden') === 'true')).toBe(true);
    // it may wrap only before "=": two groups, the sign stays with its number
    const groups = [...eq.querySelectorAll('.frac-eq__group')];
    expect(groups).toHaveLength(2);
    expect(groups[1].querySelector('.frac-eq__op')!.textContent).toBe('=');
  });

  it('keeps a blank the size of a fraction until the answer fills it', () => {
    const { container } = render(<FractionEquation text="1 − 2/5 = ?" />);
    expect(container.querySelectorAll('[data-blank="true"]')).toHaveLength(1);
    expect(container.querySelector('.frac-eq')!.getAttribute('aria-label')).toBe('一減五分之二等於多少');
  });
});
