import { describe, expect, it } from 'vitest';
import { annotate } from '../../components/zhuyin/annotate';
import { ACTIVITIES } from '../../world/activities';
import { tileNameWords } from './tileNames';

const readings = (text: string) => annotate(text).flatMap((t) => (t.kind === 'han' ? [`${t.char}${t.reading}`] : []));

describe('activity card names', () => {
  it('break only into words of two or more characters, so no character sits alone on a line', () => {
    for (const a of ACTIVITIES) {
      const words = tileNameWords(a.name).split(' ');
      expect(words.join(''), a.name).toBe(a.name);
      if (words.length > 1) for (const w of words) expect([...w.replace(/[、，]/g, '')].length, `${a.name}: ${w}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('keep every zhuyin reading the whole name has (a break never splits a polyphone from its word)', () => {
    for (const a of ACTIVITIES) {
      const split = tileNameWords(a.name).split(' ').flatMap(readings);
      expect(split, a.name).toEqual(readings(a.name));
    }
  });
});
