import type { Page } from '@playwright/test';

/** Start each test with empty local storage (no progress, default settings). */
export async function fresh(page: Page, settings?: Record<string, unknown>) {
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    if (s) localStorage.setItem('mathshoes:v1:settings', JSON.stringify(s));
  }, settings ?? null);
}

/** Record what the site asks speechSynthesis to say, without real audio. */
export async function stubSpeech(page: Page) {
  await page.addInitScript(() => {
    const spoken: string[] = [];
    (window as unknown as { __spoken: string[] }).__spoken = spoken;
    const fakeVoice = { name: 'zh-TW test', lang: 'zh-TW', default: true, localService: true, voiceURI: 'zh-TW' };
    const synth = {
      speaking: false,
      paused: false,
      pending: false,
      getVoices: () => [fakeVoice],
      speak: (u: SpeechSynthesisUtterance) => {
        spoken.push(u.text);
        setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), 10);
      },
      cancel: () => {},
      pause: () => {},
      resume: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      onvoiceschanged: null,
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    // A plain utterance class, so the fake voice can be assigned to it.
    class FakeUtterance {
      text: string;
      lang = '';
      voice: unknown = null;
      rate = 1;
      volume = 1;
      onend: ((e: Event) => void) | null = null;
      onerror: ((e: Event) => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtterance, configurable: true });
  });
}

export const spoken = (page: Page) => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.slice());

/** A button by its exact speech text (button labels carry zhuyin in their visual text). */
export const btn = (page: Page, text: string) => page.locator(`main button[data-speak="${text}"]`);

/** Choose the n-th answer option the way a child would: by clicking its visible label. */
export const pick = (page: Page, n = 0) => page.getByRole('radio').nth(n).check({ force: true });

/**
 * Skip the 大人確認 check before /grownups/* (it is remembered per browser
 * session). Use in any test that opens a grown-ups page; e2e/grownups.spec.ts
 * tests the check itself.
 */
export async function passGrownupsGate(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem('mathshoes:v1:grownups-ok', '1'));
}
