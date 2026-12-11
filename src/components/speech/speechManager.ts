import { toSpeechText } from '../../engine/math/speechText';
import { isAutomated } from './automation';

export type SpeechStatus = 'idle' | 'speaking' | 'paused';
/** Honest report of what this device can do. */
export type VoiceSupport = 'zh-TW' | 'zh-other' | 'default' | 'unsupported' | 'loading';

export interface SpeechSnapshot {
  status: SpeechStatus;
  support: VoiceSupport;
  voiceName: string | null;
  lastText: string | null;
}

type Listener = (s: SpeechSnapshot) => void;

function isTaiwanVoice(v: SpeechSynthesisVoice) {
  const lang = v.lang.replace('_', '-').toLowerCase();
  return lang === 'zh-tw' || lang === 'cmn-hant-tw' || /taiwan|臺灣|台灣/i.test(v.name);
}

/**
 * Single speech manager for the whole site.
 * - Only one utterance at a time; a new request interrupts the old one.
 * - No queue builds up (we cancel before speaking).
 * - Must be called synchronously inside a user gesture (mobile autoplay rules).
 */
export class SpeechManager {
  private synth: SpeechSynthesis | null;
  private voice: SpeechSynthesisVoice | null = null;
  private listeners = new Set<Listener>();
  private highlighted: Element | null = null;
  private snapshot: SpeechSnapshot;
  rate = 0.9;
  volume = 1;

  constructor(synth: SpeechSynthesis | null = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null) {
    this.synth = synth;
    this.snapshot = { status: 'idle', support: synth ? 'loading' : 'unsupported', voiceName: null, lastText: null };
    if (synth) {
      this.pickVoice();
      synth.addEventListener?.('voiceschanged', () => this.pickVoice());
      // Some browsers never fire voiceschanged; settle after a short wait.
      setTimeout(() => {
        if (this.snapshot.support === 'loading') this.pickVoice(true);
      }, 1500);
    }
  }

  private pickVoice(final = false) {
    if (!this.synth) return;
    const voices = this.synth.getVoices();
    if (!voices.length && !final) return;
    const tw = voices.find(isTaiwanVoice);
    const zh = voices.find((v) => v.lang.toLowerCase().startsWith('zh') || v.lang.toLowerCase().startsWith('cmn'));
    this.voice = tw ?? zh ?? null;
    const support: VoiceSupport = tw ? 'zh-TW' : zh ? 'zh-other' : 'default';
    this.set({ support, voiceName: this.voice?.name ?? null });
  }

  private set(patch: Partial<SpeechSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((l) => l(this.snapshot));
  }

  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    l(this.snapshot);
    return () => this.listeners.delete(l);
  }

  getSnapshot() {
    return this.snapshot;
  }

  get supported() {
    return this.synth !== null;
  }

  private mark(el: Element | null) {
    if (this.highlighted && this.highlighted !== el) this.highlighted.removeAttribute('data-speaking');
    this.highlighted = el;
    el?.setAttribute('data-speaking', 'true');
  }

  speak(text: string, el: Element | null = null): boolean {
    if (!this.synth || !text.trim()) return false;
    this.synth.cancel();
    const u = new SpeechSynthesisUtterance(toSpeechText(text));
    u.lang = 'zh-TW';
    if (this.voice) u.voice = this.voice;
    u.rate = this.rate;
    // silent (volume 0) under automation; see automation.ts
    u.volume = isAutomated() ? 0 : this.volume;
    const done = () => {
      if (this.current === u) {
        this.mark(null);
        this.set({ status: 'idle' });
      }
    };
    u.onend = done;
    u.onerror = done;
    this.current = u;
    this.mark(el);
    this.set({ status: 'speaking', lastText: text });
    this.synth.speak(u);
    return true;
  }

  private current: SpeechSynthesisUtterance | null = null;

  stop() {
    this.current = null;
    this.synth?.cancel();
    this.mark(null);
    if (this.snapshot.status !== 'idle') this.set({ status: 'idle' });
  }

  pause() {
    if (!this.synth || this.snapshot.status !== 'speaking') return;
    this.synth.pause();
    this.set({ status: 'paused' });
  }

  resume() {
    if (!this.synth || this.snapshot.status !== 'paused') return;
    this.synth.resume();
    this.set({ status: 'speaking' });
  }

  replay() {
    if (this.snapshot.lastText) this.speak(this.snapshot.lastText, null);
  }
}

let shared: SpeechManager | null = null;
export function getSpeechManager(): SpeechManager {
  if (!shared) shared = new SpeechManager();
  return shared;
}
