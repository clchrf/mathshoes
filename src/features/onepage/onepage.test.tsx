import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { clearAll } from '../../engine/persistence/storage';
import { toSpeechText } from '../../engine/math/speechText';
import { rememberGate } from '../grownups/gate';
import { GrownupsRoutes } from '../grownups/GrownupsRoutes';
import { OnePageChild } from './OnePageChild';
import { EMPTY_SET, PLACE_KEY, SET_KEY, loadPlace, loadSet, problemLines, problemSpeech, sanitizePlace, sanitizeSet, saveSet } from './store';

const LS = (k: string) => `mathshoes:v1:${k}`;

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

/** The text of each line of the problem card, as written (the zhuyin layout is aria-hidden). */
const cardLines = () => [...document.querySelectorAll('.op-card__line')].map((p) => p.querySelector('.sr-only')?.textContent ?? p.textContent);
const heading = () => document.querySelector('h1 .sr-only')?.textContent ?? document.querySelector('h1')?.textContent;

function renderAt(path: string) {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <ProgressProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="/one-page" element={<OnePageChild />} />
              <Route path="/grownups/*" element={<GrownupsRoutes />} />
            </Routes>
          </MemoryRouter>
        </ProgressProvider>
      </SpeechProvider>
    </SettingsProvider>,
  );
}

const SAMPLE = ['小明有 35 張貼紙，送給弟弟 12 張，還剩下幾張？', '計算題：\n23 + 45 =', '一盒有 12 枝鉛筆，3 盒一共有幾枝？'];

describe('store', () => {
  it('uses a saved set only if it has the right shape', () => {
    for (const bad of [null, 'x', 3, [], {}, { v: 2, problems: [] }, { v: 1, problems: 'a' }, { problems: ['a'] }]) {
      expect(sanitizeSet(bad)).toEqual(EMPTY_SET);
    }
    expect(sanitizeSet({ v: 1, source: 'abc', problems: ['a', 2, null, 'b'] })).toEqual({ source: 'abc', problems: ['a', 'b'] });
    expect(sanitizeSet({ v: 1, source: 7, problems: ['a'] })).toEqual({ source: '', problems: ['a'] });
    localStorage.setItem(LS(SET_KEY), '{not json');
    expect(loadSet()).toEqual(EMPTY_SET);
  });

  it('keeps the place only if it makes sense', () => {
    expect(sanitizePlace({ index: 2, circle: true })).toEqual({ index: 2, circle: true });
    expect(sanitizePlace({ index: -1, circle: 'yes' })).toEqual({ index: 0, circle: false });
    expect(sanitizePlace({ index: 1.5 })).toEqual({ index: 0, circle: false });
    expect(sanitizePlace('3')).toEqual({ index: 0, circle: false });
  });

  it('is cleared with the learning records (清除學習紀錄)', () => {
    saveSet({ source: 'x', problems: ['1 + 1 ='] });
    localStorage.setItem(LS(PLACE_KEY), JSON.stringify({ index: 0, circle: true }));
    clearAll(false);
    expect(loadSet()).toEqual(EMPTY_SET);
    expect(localStorage.getItem(LS(PLACE_KEY))).toBeNull();
  });

  it('shows lines as written and reads them without changing the words', () => {
    expect(problemLines('計算題：\n\n\n23 + 45 =\n')).toEqual(['計算題：', '', '23 + 45 =']);
    expect(problemSpeech('計算題\n23 + 45 =（ ）')).toBe('計算題。23 + 45 =（ ）。');
    expect(problemSpeech('還剩幾張？')).toBe('還剩幾張？');
    expect(problemSpeech('３＋□＝８\n答：＿＿＿張')).toBe('3＋框框＝8。答：，張。');
    expect(toSpeechText(problemSpeech('小明有 35 張貼紙'))).toBe('小明有 三十五 張貼紙。');
  });
});

describe('the child screen (/one-page)', () => {
  it('without a set: a friendly note and a way for grown-ups', () => {
    renderAt('/one-page');
    expect(heading()).toBe('一題一頁');
    expect(screen.getByRole('link', { name: '給大人：放進題目' }).getAttribute('href')).toBe('/grownups/one-page');
  });

  it('one problem per screen, the exact text; 上一題 left, 下一題 right; never how many are left', () => {
    saveSet({ source: '', problems: [...SAMPLE, '   '] });
    renderAt('/one-page');
    expect(heading()).toBe('第 1 題');
    expect(cardLines()).toEqual([SAMPLE[0]]);
    expect(document.body.textContent).not.toMatch(/共\s*\d+\s*題|還有\s*\d+|剩下\s*\d+\s*題/);
    const nav = screen.getByRole('navigation', { name: '換一題' });
    const [prev, next] = within(nav).getAllByRole('button');
    expect(prev.getAttribute('data-speak')).toBe('上一題');
    expect((prev as HTMLButtonElement).disabled).toBe(true);
    expect(next.getAttribute('data-speak')).toBe('下一題');
    fireEvent.click(next);
    expect(heading()).toBe('第 2 題');
    expect(cardLines()).toEqual(['計算題：', '23 + 45 =']);
    expect(loadPlace().index).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: '下一題' }));
    // the last problem: 看完了 instead of 下一題 (the empty problem is skipped)
    expect(heading()).toBe('第 3 題');
    fireEvent.click(screen.getByRole('button', { name: '看完了' }));
    expect(heading()).toBe('這份題目看完了');
    fireEvent.click(screen.getByRole('button', { name: '從第 1 題開始' }));
    expect(heading()).toBe('第 1 題');
  });

  it('a refresh stays on the same problem', () => {
    saveSet({ source: '', problems: SAMPLE });
    localStorage.setItem(LS(PLACE_KEY), JSON.stringify({ index: 2, circle: false }));
    renderAt('/one-page');
    expect(heading()).toBe('第 3 題');
    cleanup();
    // a place past the end (the grown-up deleted problems) is kept inside the set
    localStorage.setItem(LS(PLACE_KEY), JSON.stringify({ index: 40, circle: false }));
    renderAt('/one-page');
    expect(heading()).toBe('這份題目看完了');
  });

  it('幫我把數字圈起來 rings the numbers without changing the text', () => {
    saveSet({ source: '', problems: SAMPLE });
    renderAt('/one-page');
    const card = document.querySelector('.op-card')!;
    const before = card.textContent;
    expect(card.querySelectorAll('.zy-ring')).toHaveLength(0);
    const toggle = screen.getByRole('button', { name: '幫我把數字圈起來' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect([...card.querySelectorAll('.zy-ring')].map((r) => r.textContent)).toEqual(['35', '12']);
    expect(card.textContent).toBe(before);
    expect(loadPlace().circle).toBe(true);
  });

  it('the four steps are the child’s own: ticking them is never saved', () => {
    saveSet({ source: '', problems: SAMPLE });
    renderAt('/one-page');
    const steps = screen.getByRole('group', { name: '一步一步來' });
    expect(steps.hasAttribute('data-scan-block')).toBe(true);
    const boxes = within(steps).getAllByRole('checkbox') as HTMLInputElement[];
    expect(boxes.map((b) => b.closest('label')?.getAttribute('data-speak'))).toEqual(['讀題', '圈數字', '算', '檢查']);
    const savedBefore = JSON.stringify({ ...localStorage });
    fireEvent.click(boxes[0]);
    fireEvent.click(boxes[2]);
    expect(boxes.map((b) => b.checked)).toEqual([true, false, true, false]);
    expect(JSON.stringify({ ...localStorage })).toBe(savedBefore);
    // other problems start with empty boxes; coming back shows the ticks again
    fireEvent.click(screen.getByRole('button', { name: '下一題' }));
    expect((within(screen.getByRole('group', { name: '一步一步來' })).getAllByRole('checkbox') as HTMLInputElement[]).map((b) => b.checked)).toEqual([false, false, false, false]);
    fireEvent.click(screen.getByRole('button', { name: '上一題' }));
    expect((within(screen.getByRole('group', { name: '一步一步來' })).getAllByRole('checkbox') as HTMLInputElement[]).map((b) => b.checked)).toEqual([true, false, true, false]);
  });

  it('a tap on the card reads the problem (click-to-speak)', () => {
    saveSet({ source: '', problems: SAMPLE });
    renderAt('/one-page');
    const card = document.querySelector('.op-card')!;
    expect(card.getAttribute('data-speak')).toBe(problemSpeech(SAMPLE[0]));
    expect(card.getAttribute('data-speak-kind')).toBe('content');
  });
});

describe('the grown-up page (/grownups/one-page)', () => {
  const RAW = '一、計算題\n1. 23 + 45 =\n2. 81 - 45 =\n二、應用題\n1. 小明有 35 張貼紙，送給弟弟 12 張，還剩下幾張？';

  function pasteAndSplit(text = RAW) {
    rememberGate();
    renderAt('/grownups/one-page');
    fireEvent.change(screen.getByRole('textbox', { name: '把題目貼在這裡' }), { target: { value: text } });
    fireEvent.click(screen.getByRole('button', { name: '分成一題一題' }));
  }
  const boxes = () => (screen.getAllByRole('textbox') as HTMLTextAreaElement[]).slice(1);

  it('splits a pasted worksheet into editable problems and saves them in this browser', () => {
    pasteAndSplit();
    expect(boxes().map((b) => b.value)).toEqual(['計算題\n23 + 45 =', '計算題\n81 - 45 =', '應用題\n小明有 35 張貼紙，送給弟弟 12 張，還剩下幾張？']);
    expect(loadSet().problems).toHaveLength(3);
    expect(loadSet().source).toBe(RAW);
    expect(screen.getByRole('status').textContent).toMatch(/分成 3 題/);
    expect(screen.getByRole('link', { name: '給孩子用' }).getAttribute('href')).toBe('/one-page');
    expect(screen.getByRole('link', { name: '印出來' }).getAttribute('href')).toBe('/grownups/one-page/print');
  });

  it('merge, delete, add and edit are the grown-up’s choice', () => {
    pasteAndSplit();
    const mergeButtons = screen.getAllByRole('button', { name: '和上一題合併' }) as HTMLButtonElement[];
    expect(mergeButtons[0].disabled).toBe(true);
    fireEvent.click(mergeButtons[1]);
    expect(boxes().map((b) => b.value)).toEqual(['計算題\n23 + 45 =\n計算題\n81 - 45 =', '應用題\n小明有 35 張貼紙，送給弟弟 12 張，還剩下幾張？']);
    fireEvent.click(screen.getAllByRole('button', { name: '刪掉這一題' })[0]);
    expect(boxes()).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '加一題' }));
    expect(boxes()).toHaveLength(2);
    fireEvent.change(boxes()[1], { target: { value: '9 + 9 =' } });
    expect(loadSet().problems).toEqual(['應用題\n小明有 35 張貼紙，送給弟弟 12 張，還剩下幾張？', '9 + 9 =']);
  });

  it('splitting again asks first, so edits are not lost by accident', () => {
    pasteAndSplit();
    fireEvent.change(boxes()[0], { target: { value: '改過了' } });
    fireEvent.click(screen.getByRole('button', { name: '分成一題一題' }));
    expect(boxes()[0].value).toBe('改過了');
    fireEvent.click(screen.getByRole('button', { name: '不要換' }));
    expect(boxes()[0].value).toBe('改過了');
    fireEvent.click(screen.getByRole('button', { name: '分成一題一題' }));
    fireEvent.click(screen.getByRole('button', { name: '換成新的' }));
    expect(boxes()[0].value).toBe('計算題\n23 + 45 =');
  });

  it('lists the characters that will show without zhuyin', () => {
    pasteAndSplit('1. 小明有 35 張貼紙\n2. 鸚鵡有 2 隻');
    const missing = document.querySelector('[data-missing]')?.textContent ?? '';
    expect(missing).toContain('鸚');
    expect(missing).toContain('鵡');
    expect(missing).not.toContain('明');
  });

  it('刪除這份題目 removes the set and the place from this browser', () => {
    pasteAndSplit();
    localStorage.setItem(LS(PLACE_KEY), JSON.stringify({ index: 1, circle: true }));
    fireEvent.click(screen.getByRole('button', { name: '刪除這份題目' }));
    fireEvent.click(screen.getByRole('button', { name: '刪除' }));
    expect(localStorage.getItem(LS(SET_KEY))).toBeNull();
    expect(localStorage.getItem(LS(PLACE_KEY))).toBeNull();
    expect(screen.queryAllByRole('textbox')).toHaveLength(1);
  });

  it('the print view: one problem per page, or two', () => {
    rememberGate();
    saveSet({ source: '', problems: SAMPLE });
    renderAt('/grownups/one-page/print');
    expect(document.querySelectorAll('.op-paper')).toHaveLength(3);
    expect(document.querySelectorAll('.op-sheet')).toHaveLength(3);
    expect(document.querySelectorAll('.op-sheet__box')).toHaveLength(12);
    fireEvent.click(screen.getByRole('radio', { name: '一頁兩題' }));
    expect(document.querySelectorAll('.op-paper')).toHaveLength(2);
    expect(document.querySelectorAll('.op-sheet')).toHaveLength(3);
  });
});
