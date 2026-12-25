import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { annotate, parseZhuyin, HAN } from './annotate';
import { CHAR_READINGS, PHRASE_READINGS, CHAR_TABLES } from './data';
import { Zh } from './ZhuyinText';
import { SettingsProvider } from '../../features/settings/SettingsContext';
import { LESSONS } from '../../curriculum/lessons';

describe('parseZhuyin', () => {
  it('one, two and three symbols with tones', () => {
    expect(parseZhuyin('ㄨˇ')).toEqual({ light: false, symbols: ['ㄨ'], tone: 'ˇ' });
    expect(parseZhuyin('ㄕㄨˋ')).toEqual({ light: false, symbols: ['ㄕ', 'ㄨ'], tone: 'ˋ' });
    expect(parseZhuyin('ㄓㄨㄤ')).toEqual({ light: false, symbols: ['ㄓ', 'ㄨ', 'ㄤ'], tone: '' });
    expect(parseZhuyin('ㄒㄩㄝˊ')).toEqual({ light: false, symbols: ['ㄒ', 'ㄩ', 'ㄝ'], tone: 'ˊ' });
  });
  it('neutral tone dot', () => expect(parseZhuyin('˙ㄉㄜ')).toEqual({ light: true, symbols: ['ㄉ', 'ㄜ'], tone: '' }));
  it('rejects bad readings', () => {
    expect(() => parseZhuyin('shu')).toThrow();
    expect(() => parseZhuyin('ㄕㄨㄤㄥ')).toThrow();
    expect(() => parseZhuyin('˙ㄉㄜˋ')).toThrow();
  });
});

describe('dictionary data', () => {
  it('every character reading is valid zhuyin', () => {
    for (const [ch, r] of Object.entries(CHAR_READINGS)) {
      expect(HAN.test(ch), ch).toBe(true);
      expect(() => parseZhuyin(r), `${ch} ${r}`).not.toThrow();
    }
  });
  it('every phrase has one valid reading per hanzi', () => {
    for (const [phrase, r] of Object.entries(PHRASE_READINGS)) {
      const parts = r.split(/\s+/);
      expect(parts.length, phrase).toBe(Array.from(phrase).length);
      parts.forEach((p) => expect(() => parseZhuyin(p), `${phrase} ${p}`).not.toThrow());
    }
  });
  it('per-area files do not contradict each other', () => {
    const seen: Record<string, { reading: string; file: string }> = {};
    const conflicts: string[] = [];
    for (const [file, table] of Object.entries(CHAR_TABLES)) {
      for (const [ch, r] of Object.entries(table)) {
        if (seen[ch] && seen[ch].reading !== r) conflicts.push(`${ch}: ${seen[ch].file}=${seen[ch].reading} vs ${file}=${r}`);
        seen[ch] = { reading: r, file };
      }
    }
    expect(conflicts).toEqual([]);
  });
});

describe('polyphones by context (破音字)', () => {
  const readingsOf = (text: string) => annotate(text).flatMap((t) => (t.kind === 'han' ? [t.reading] : []));
  it('數學 vs 數一數', () => {
    expect(readingsOf('數學')[0]).toBe('ㄕㄨˋ');
    expect(readingsOf('數一數')).toEqual(['ㄕㄨˇ', 'ㄧ', 'ㄕㄨˇ']);
  });
  it('重複 vs 重要', () => {
    expect(readingsOf('重複')[0]).toBe('ㄔㄨㄥˊ');
    expect(readingsOf('重要')[0]).toBe('ㄓㄨㄥˋ');
  });
  it('neutral tones', () => {
    expect(readingsOf('我們的')).toEqual(['ㄨㄛˇ', '˙ㄇㄣ', '˙ㄉㄜ']);
    expect(readingsOf('骰子')[1]).toBe('˙ㄗ');
  });
  it('lesson-declared readings agree with the dictionary', () => {
    for (const lesson of LESSONS) {
      for (const [phrase, expected] of Object.entries(lesson.zhuyin)) {
        expect(readingsOf(phrase).join(' '), `${lesson.id}: ${phrase}`).toBe(expected);
      }
    }
  });
});

describe('annotate', () => {
  it('does not give zhuyin to Latin letters, digits or math symbols', () => {
    const tokens = annotate('8＋5＝13 mathshoes 數學');
    const text = tokens.filter((t) => t.kind === 'text').map((t) => (t.kind === 'text' ? t.text : '')).join('');
    expect(text).toContain('8＋5＝13 mathshoes ');
    expect(tokens.filter((t) => t.kind === 'han')).toHaveLength(2);
  });
  it('keeps closing punctuation attached to the previous character', () => {
    const tokens = annotate('好，對。');
    expect(tokens).toHaveLength(2);
    expect(tokens[0]).toMatchObject({ char: '好', trailing: '，' });
    expect(tokens[1]).toMatchObject({ char: '對', trailing: '。' });
  });
});

/** Every hanzi in visible strings across src/ must have a reading. */
describe('site-wide zhuyin coverage', () => {
  it('no hanzi without a reading', () => {
    const files = import.meta.glob('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const missing = new Map<string, string>();
    for (const [path, raw] of Object.entries(files)) {
      if (/zhuyin\/data\/|references\/references\.ts|\.test\.tsx?$/.test(path)) continue;
      const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
      for (const ch of code.match(/\p{Script=Han}/gu) ?? []) if (!CHAR_READINGS[ch] && !missing.has(ch)) missing.set(ch, path);
    }
    expect([...missing.entries()].map(([c, p]) => `${c} (${p})`)).toEqual([]);
  });
});

describe('<Zh> accessibility', () => {
  const renderZh = (text: string) =>
    render(
      <SettingsProvider>
        <Zh>{text}</Zh>
      </SettingsProvider>,
    );
  it('screen readers get the original text once; zhuyin is aria-hidden', () => {
    const { container } = renderZh('數學');
    const sr = container.querySelector('.sr-only');
    expect(sr?.textContent).toBe('數學');
    const visual = container.querySelector('.zy-run');
    expect(visual?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('.zy-unit')).toHaveLength(2);
    expect(container.querySelector('.zy-col')?.getAttribute('data-n')).toBe('2');
  });
  it('tone mark and neutral dot are separate elements', () => {
    const { container } = renderZh('的數');
    const cols = container.querySelectorAll('.zy-col');
    expect(cols[0].querySelector('.zy-light')?.textContent).toBe('˙');
    expect(cols[1].querySelector('.zy-tone')?.textContent).toBe('ˋ');
  });
});

describe('mathChunks: an equation stays on one line', () => {
  it('keeps each equation together and lets a line break after a comma', async () => {
    const { mathChunks } = await import('./words');
    expect(mathChunks(' 2 × 5 = 10，10 + 1 = 11。')).toEqual([
      ['2', '×', '5', '=', '10，'],
      ['10', '+', '1', '=', '11。'],
    ]);
    expect(mathChunks(' 12 ')).toEqual([['12']]);
    expect(mathChunks(' 4 × 幾 = 20？')).toEqual([['4', '×'], ['幾'], ['=', '20？']]);
  });
  it('renders an equation inside one unbreakable word', () => {
    const { container } = render(<Zh>{'所以 2 × 5 = 10，10 + 1 = 11。'}</Zh>);
    const words = [...container.querySelectorAll('.zy-math')].map((w) => w.textContent?.replace(/\s+/g, ' ').trim());
    expect(words).toEqual(['2×5=10，', '10+1=11。']);
  });
});
