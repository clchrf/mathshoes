import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { DEFAULT_SETTINGS, type Settings } from '../settings/settingsModel';
import { GrownupsRoutes } from '../grownups/GrownupsRoutes';
import { GROWNUPS_SECTIONS } from '../grownups/sections';
import { FEEDBACK_EMAIL } from '../../config/contact';
import { describeDevice } from './device';
import { cleanPath, forgetPageForFeedback, lastPageForFeedback, rememberPageForFeedback } from './lastPage';
import {
  AUTO_HEADER,
  CUT_NOTE,
  FEEDBACK_PROMPTS,
  FEEDBACK_SUBJECT,
  MAILTO_MAX,
  PROMPT_TEMPLATE,
  buildMailto,
  changedPreferences,
  describePage,
  describeReading,
  factLines,
  letterBody,
  tidyNote,
  wellFormed,
  type FeedbackFacts,
} from './feedbackMail';

/** visible text without the zhuyin beside each character */
const plain = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/[\u3100-\u312F˙ˊˇˋ]/g, '');

const bodyOf = (href: string) => decodeURIComponent(href.slice(href.indexOf('&body=') + 6));

function facts(over: Partial<FeedbackFacts> = {}): FeedbackFacts {
  return {
    page: '/go/number-match',
    date: '2026-12-29',
    version: '2026-12-29 abc1234',
    device: 'iPad，Safari 17',
    screen: { width: 1024, height: 1366, viewWidth: 1024, viewHeight: 1200 },
    settings: DEFAULT_SETTINGS,
    voice: 'Meijia',
    ...over,
  };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  forgetPageForFeedback();
  vi.restoreAllMocks();
});

describe('device description', () => {
  const cases: Array<[string, string, number, string]> = [
    ['iPhone, Safari', 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1', 5, 'iPhone，Safari 15'],
    ['iPhone, Chrome', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1', 5, 'iPhone，Chrome 120（iOS 17）'],
    ['iPhone, LINE', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/13.21.0', 5, 'iPhone，LINE 裡的瀏覽器（iOS 17）'],
    ['iPad, older iPadOS', 'Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1', 5, 'iPad，Safari 12'],
    ['iPad asking for desktop sites', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15', 5, 'iPad，Safari 17'],
    ['Mac, Safari', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15', 0, 'Mac 電腦，Safari 17'],
    ['Mac, Chrome', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 0, 'Mac 電腦，Chrome 120'],
    ['Android phone, Chrome', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.141 Mobile Safari/537.36', 5, 'Android 手機，Chrome 87'],
    ['Android tablet, Chrome', 'Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 5, 'Android 平板，Chrome 120'],
    ['Android phone, Samsung', 'Mozilla/5.0 (Linux; Android 13; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36', 5, 'Android 手機，Samsung Internet 23'],
    ['Android phone, Firefox', 'Mozilla/5.0 (Android 13; Mobile; rv:121.0) Gecko/121.0 Firefox/121.0', 5, 'Android 手機，Firefox 121'],
    ['Windows, Edge', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.2210.91', 0, 'Windows 電腦，Edge 120'],
    ['Windows, Chrome', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 10, 'Windows 電腦，Chrome 120'],
    ['ChromeOS', 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 0, 'Chromebook，Chrome 120'],
    ['Linux, Firefox', 'Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0', 0, 'Linux 電腦，Firefox 121'],
    ['unknown', 'SomethingElse/1.0', 0, '其他裝置，其他瀏覽器'],
    ['empty', '', 0, '其他裝置，其他瀏覽器'],
  ];
  for (const [name, ua, touch, want] of cases) {
    it(name, () => expect(describeDevice({ userAgent: ua, maxTouchPoints: touch })).toBe(want));
  }
});

describe('the page the grown-up came from', () => {
  it('keeps only the path: no query string, no fragment', () => {
    expect(cleanPath('/go/number-match?name=Amy&school=x#top')).toBe('/go/number-match');
    expect(cleanPath('/learn/make-ten#step-3')).toBe('/learn/make-ten');
    expect(cleanPath('/')).toBe('/');
  });

  it('refuses anything that does not look like one of the site’s own paths', () => {
    expect(cleanPath('/%E5%B0%8F%E6%98%8E')).toBeNull(); // a typed name in Chinese
    expect(cleanPath('/some.one+at+home')).toBeNull();
    expect(cleanPath('/a/b/c/d/e')).toBeNull();
    expect(cleanPath('go/x')).toBeNull();
  });

  it('remembers the last child page, skips grown-ups pages and 關於數鞋, and strips queries', () => {
    expect(lastPageForFeedback()).toBeNull();
    rememberPageForFeedback('/tools/hundredchart');
    rememberPageForFeedback('/grownups');
    rememberPageForFeedback('/grownups/feedback');
    rememberPageForFeedback('/about');
    expect(lastPageForFeedback()).toBe('/tools/hundredchart');
    rememberPageForFeedback('/go/measure?x=1');
    expect(lastPageForFeedback()).toBe('/go/measure');
    // kept for this tab only (a reload of the feedback page still knows it)
    expect(sessionStorage.getItem('mathshoes:v1:feedback-from')).toBe('/go/measure');
    expect(localStorage.length).toBe(0);
  });

  it('names the page in words when the site knows it', () => {
    expect(describePage('/go/number-match')).toBe('同一個數 /go/number-match');
    expect(describePage('/place/path')).toBe('數鞋步道 /place/path');
    expect(describePage('/tools/hundredchart')).toBe('數學工具箱 /tools/hundredchart');
    expect(describePage('/')).toBe('池塘冒險（首頁） /');
    expect(describePage('/no-such-page')).toBe('/no-such-page');
    expect(describePage(null)).toMatch(/沒有記到/);
  });
});

describe('preferences in the letter', () => {
  it('says the reading settings always, and only the preferences that were changed', () => {
    expect(describeReading(DEFAULT_SETTINGS)).toBe('全部都有注音，按喇叭才念');
    expect(changedPreferences(DEFAULT_SETTINGS)).toEqual([]);
    const s: Settings = { ...DEFAULT_SETTINGS, zhuyinMode: 'hard', largeButtons: true, motion: 'off', scanMode: 'keys', tapGuard: true, soundEffects: false, textScale: 1.25 };
    expect(describeReading(s)).toBe('只有難的字有注音，按喇叭才念');
    expect(changedPreferences(s)).toEqual(['文字大小 125%', '更大的按鈕', '不要動畫', '一個按鍵也能玩（用兩個按鍵）', '誤觸保護（0.6 秒）', '關掉音效']);
  });

  it('lists the page, date, version, device, screen and preferences', () => {
    const lines = factLines(facts({ settings: { ...DEFAULT_SETTINGS, largeButtons: true } }));
    expect(lines.map((l) => l.label)).toEqual(['頁面', '日期', '網站版本', '裝置', '螢幕', '注音和朗讀', '改過的設定', '朗讀聲音']);
    const text = lines.map((l) => `${l.label}：${l.value}`).join('\n');
    expect(text).toContain('頁面：同一個數 /go/number-match');
    expect(text).toContain('裝置：iPad，Safari 17');
    expect(text).toContain('螢幕：1024 × 1366，網頁可用 1024 × 1200');
    expect(text).toContain('改過的設定：更大的按鈕');
    expect(factLines(facts({ voice: null })).map((l) => l.label)).not.toContain('朗讀聲音');
    expect(factLines(facts({ voice: 'none' })).find((l) => l.label === '朗讀聲音')?.value).toBe('這台裝置不能朗讀');
  });
});

describe('the letter', () => {
  it('keeps the untouched prompts, so they can be filled in inside the mail app', () => {
    expect(tidyNote(PROMPT_TEMPLATE)).toBe(PROMPT_TEMPLATE.trimEnd());
    for (const p of FEEDBACK_PROMPTS) expect(tidyNote(PROMPT_TEMPLATE)).toContain(p);
  });

  it('leaves out prompts with nothing written under them once something is written', () => {
    const written = PROMPT_TEMPLATE.replace('注音或念法有錯的地方：\n', '注音或念法有錯的地方：\n「數一數」念錯了\n');
    expect(tidyNote(written)).toBe('注音或念法有錯的地方：\n「數一數」念錯了');
    expect(tidyNote('只有一句話\r\n\r\n\r\n\r\n第二句')).toBe('只有一句話\n\n第二句');
    expect(tidyNote('   ')).toBe('');
  });

  it('replaces broken characters so encoding never fails', () => {
    expect(wellFormed('a\uD83Db')).toBe('a\uFFFDb');
    expect(wellFormed('a\uDE00b')).toBe('a\uFFFDb');
    expect(wellFormed('🐸')).toBe('🐸');
    expect(() => buildMailto(FEEDBACK_EMAIL, tidyNote('x\uD83D'), factLines(facts()))).not.toThrow();
  });

  it('builds a mail link to the one address, with the subject and CRLF line breaks', () => {
    const { href, cut } = buildMailto(FEEDBACK_EMAIL, tidyNote(PROMPT_TEMPLATE), factLines(facts()));
    expect(cut).toBe(false);
    expect(href.startsWith(`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(FEEDBACK_SUBJECT)}&body=`)).toBe(true);
    expect(href).toContain('%0D%0A');
    expect(href).not.toMatch(/[\s\n]/);
    expect(href.length).toBeLessThanOrEqual(MAILTO_MAX);
    const body = bodyOf(href);
    expect(body).toContain(FEEDBACK_PROMPTS[0]);
    expect(body).toContain(AUTO_HEADER);
    expect(body).toContain('頁面：同一個數 /go/number-match');
  });

  it('stays under the length limit: a long note is cut, the automatic part stays', () => {
    const lines = factLines(facts({ settings: { ...DEFAULT_SETTINGS, largeButtons: true, motion: 'off', tapGuard: true } }));
    const long = `孩子在湊十的地方一直按錯🐸。${'按鈕太靠近了，'.repeat(80)}最後一句`;
    const { href, cut } = buildMailto(FEEDBACK_EMAIL, long, lines);
    expect(cut).toBe(true);
    expect(href.length).toBeLessThanOrEqual(MAILTO_MAX);
    const body = bodyOf(href); // decodes: no half characters
    expect(body.startsWith('孩子在湊十的地方一直按錯🐸。')).toBe(true);
    expect(body).toContain(CUT_NOTE);
    expect(body).not.toContain('最後一句');
    expect(body).toContain(AUTO_HEADER);
    expect(body).toContain('改過的設定：更大的按鈕、不要動畫、誤觸保護（0.6 秒）');
    // the copied letter keeps every word
    expect(letterBody(long, lines)).toContain('最後一句');
  });

  it('stays under the limit even with absurdly long automatic lines', () => {
    const silly = '很長的聲音名字'.repeat(60);
    const lines = factLines(facts({ voice: silly, device: silly, page: '/a/b/c/d' }));
    const { href } = buildMailto(FEEDBACK_EMAIL, PROMPT_TEMPLATE, lines);
    expect(href.length).toBeLessThanOrEqual(MAILTO_MAX);
    expect(() => bodyOf(href)).not.toThrow();
  });
});

// ------------------------------------------------------------------ the page

function renderFeedback(path = '/grownups/feedback') {
  return render(
    <SettingsProvider>
      <SpeechProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/grownups/*" element={<GrownupsRoutes />} />
          </Routes>
        </MemoryRouter>
      </SpeechProvider>
    </SettingsProvider>,
  );
}

const letterText = () => document.querySelector('[data-testid="feedback-letter"]')?.textContent ?? '';
const mailHref = () => (document.querySelector('[data-testid="feedback-mailto"]') as HTMLAnchorElement).getAttribute('href') ?? '';

describe('意見回饋 page', () => {
  beforeEach(() => {
    // learning records, a child's profile and other things that must never leave
    localStorage.setItem(
      'mathshoes:v1:progress',
      JSON.stringify({
        version: 1,
        skills: { B1: { independent: 7, supported: 0, incorrect: 2, skipped: 0, lastAt: 1 } },
        lessons: { 'make-ten': { done: true } },
        assessment: { start: 'B1' },
        recent: ['/go/secret-activity-xyz'],
        games: { 'lily-pad': { rounds: 9 } },
        activityLog: { 'lily-pad': [1, 2, 3] },
      }),
    );
    localStorage.setItem('mathshoes:v1:children', JSON.stringify([{ name: '小明同學', animal: '兔子小白' }]));
    localStorage.setItem('mathshoes:v1:settings', JSON.stringify({ ...DEFAULT_SETTINGS, largeButtons: true, tapGuard: true, motion: 'off' }));
  });

  it('opens without the adult check, which still guards the other pages', () => {
    renderFeedback();
    expect(screen.getByRole('heading', { level: 1, name: /意見回饋/ })).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1, name: /大人確認/ })).toBeNull();
    cleanup();
    renderFeedback('/grownups/learning');
    expect(screen.getByRole('heading', { level: 1, name: /大人確認/ })).toBeTruthy();
    cleanup();
    renderFeedback('/grownups');
    expect(screen.getByRole('heading', { level: 1, name: /大人確認/ })).toBeTruthy();
  });

  it('shows the page, device and preferences, and never learning records or a child', () => {
    rememberPageForFeedback('/go/number-match?child=小明');
    const read = vi.spyOn(Storage.prototype, 'getItem');
    renderFeedback();
    const shown = plain(screen.getByTestId('feedback-facts'));
    expect(shown).toContain('同一個數 /go/number-match');
    expect(shown).toContain('更大的按鈕');
    expect(shown).toContain('誤觸保護（0.6 秒）');
    expect(shown).toContain('不要動畫');
    expect(shown).toMatch(/裝置.+，/);
    for (const text of [letterText(), bodyOf(mailHref()), shown]) {
      expect(text).toContain('/go/number-match');
      expect(text).not.toContain('child=');
      for (const secret of ['小明', '兔子小白', 'B1', 'make-ten', 'secret-activity-xyz', 'lily-pad', 'independent', '湊十']) expect(text, secret).not.toContain(secret);
    }
    // only the settings, the remembered page and the adult check were read from storage
    const keys = new Set(read.mock.calls.map((c) => String(c[0])));
    for (const k of keys) expect(['mathshoes:v1:settings', 'mathshoes:v1:feedback-from', 'mathshoes:v1:grownups-ok'], k).toContain(k);
  });

  it('sends to the one address, and shows it as plain text too', () => {
    renderFeedback();
    expect(mailHref().startsWith(`mailto:${FEEDBACK_EMAIL}?subject=`)).toBe(true);
    expect(document.querySelector('.fb-address')?.textContent).toBe(FEEDBACK_EMAIL);
    expect(bodyOf(mailHref())).toContain(FEEDBACK_PROMPTS[1]);
  });

  it('copies the whole letter with the clipboard', async () => {
    const writeText = vi.fn((text: string) => Promise.resolve(void text));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    try {
      renderFeedback();
      const box = screen.getByRole('textbox', { name: /你想說的話/ });
      fireEvent.change(box, { target: { value: '大按鈕模式下，下一步被擋住了。' } });
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: '複製內容' }));
      });
      expect(writeText).toHaveBeenCalledTimes(1);
      const copied = writeText.mock.calls[0][0];
      expect(copied.startsWith('大按鈕模式下，下一步被擋住了。')).toBe(true);
      expect(copied).toContain(AUTO_HEADER);
      expect(plain(screen.getByRole('status'))).toMatch(/複製好了/);
      // editing again clears the note (the clipboard no longer matches)
      fireEvent.change(box, { target: { value: '再補一句' } });
      expect(plain(screen.getByRole('status'))).toBe('');
    } finally {
      Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('without a clipboard, opens the letter and selects it for the grown-up to copy', async () => {
    expect((navigator as { clipboard?: unknown }).clipboard).toBeFalsy();
    renderFeedback();
    const details = document.querySelector('details.fb-letter') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '複製內容' }));
    });
    expect(details.open).toBe(true);
    expect(String(window.getSelection())).toContain(AUTO_HEADER);
    expect(plain(screen.getByRole('status'))).toMatch(/選好了|複製好了/);
  });

  it('suggests copying when the note is too long for a mail link', () => {
    renderFeedback();
    expect(document.querySelector('.fb-long')).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: /你想說的話/ }), { target: { value: '很長的一段話。'.repeat(200) } });
    expect(plain(document.querySelector('.fb-long'))).toMatch(/複製內容/);
    expect(mailHref().length).toBeLessThanOrEqual(MAILTO_MAX);
    expect(letterText()).toContain('很長的一段話。'.repeat(200));
  });

  it('is listed in the grown-ups corner', () => {
    expect(GROWNUPS_SECTIONS.find((s) => s.path === 'feedback')?.label).toBe('意見回饋');
  });
});
