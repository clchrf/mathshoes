import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSettings } from '../../features/settings/SettingsContext';
import type { SpeechMode } from '../../features/settings/settingsModel';
import { getSpeechManager, type SpeechSnapshot } from './speechManager';
import { notYetText } from './notYet';

/** ui = button/nav labels; content = lesson text & math objects; manual = explicit 🔊 button */
export type SpeakKind = 'ui' | 'content' | 'manual';

export function shouldSpeak(mode: SpeechMode, kind: SpeakKind): boolean {
  if (mode === 'off') return false;
  if (kind === 'manual') return true;
  if (mode === 'all') return true;
  if (mode === 'content') return kind === 'content';
  return false; // manual mode: only explicit buttons
}

interface SpeechContextValue {
  /** Request speech; obeys the user's speech mode. Returns true if speaking. */
  say: (text: string, kind?: SpeakKind, el?: Element | null) => boolean;
  stop: () => void;
  pause: () => void;
  resume: () => void;
  replay: () => void;
  /** 試聽: speak a sample with one voice without choosing it */
  preview: (text: string, voiceId: string) => boolean;
  snapshot: SpeechSnapshot;
  mode: SpeechMode;
}

const SpeechContext = createContext<SpeechContextValue | null>(null);

export function SpeechProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const manager = getSpeechManager();
  const [snapshot, setSnapshot] = useState<SpeechSnapshot>(manager.getSnapshot());

  useEffect(() => manager.subscribe(setSnapshot), [manager]);
  useEffect(() => {
    manager.rate = settings.speechRate;
    manager.volume = settings.speechVolume;
    manager.setPreferredVoice(settings.speechVoice);
    if (settings.speechMode === 'off') manager.stop();
  }, [manager, settings.speechRate, settings.speechVolume, settings.speechVoice, settings.speechMode]);

  const say = useCallback(
    (text: string, kind: SpeakKind = 'content', el: Element | null = null) => {
      if (!shouldSpeak(settings.speechMode, kind)) return false;
      return manager.speak(text, el);
    },
    [manager, settings.speechMode],
  );

  // Delegated click-to-speak: any element with data-speak="…" speaks on click
  // (or Enter/Space on buttons, which fire click). Never on hover.
  // CAPTURE phase: the pressed thing's own words are spoken before the page
  // handles the press, so what the press makes the page say (a hint, the
  // host's next line, a friend's idea) comes second and replaces the label,
  // instead of being cut off by it. (TapGuard listens earlier still, on the
  // window, so a press it ignores says nothing either.)
  // Except a click ON an <input> (a radio or checkbox, by key or through its
  // label): the browser has already ticked it, and speaking updates React
  // state, which would re-render the controlled input back to unticked before
  // React sees the change. Those speak after the page has handled the click.
  useEffect(() => {
    // A click on a <label> also fires a click on its <input>: speak once.
    let last: { el: Element; at: number } | null = null;
    const once = (el: Element) => {
      const now = Date.now();
      if (last && last.el === el && now - last.at < 400) return false;
      last = { el, at: now };
      return true;
    };
    // A button that cannot be pressed yet says why, briefly (點什麼都念 only:
    // 'ui'), so a child who cannot read the grey button is not left with silence.
    const speakNotYet = (btn: Element) => {
      if (once(btn)) say(notYetText(btn), 'ui', btn);
    };
    const speakFor = (target: Element | null) => {
      const el = target?.closest?.('[data-speak]');
      if (!el) return;
      if ((el as HTMLButtonElement).disabled) return;
      if (el.getAttribute('aria-disabled') === 'true') return speakNotYet(el);
      if (!once(el)) return;
      const text = el.getAttribute('data-speak');
      const kind = (el.getAttribute('data-speak-kind') as SpeakKind) || 'content';
      if (text) say(text, kind, el);
    };
    // A disabled button gets no click, only the pointer's own events (a touch
    // or a mouse button lifted on it; a finger that scrolls away is cancelled
    // instead, so scrolling over one stays quiet).
    const onPointerUp = (e: PointerEvent) => {
      const btn = (e.target as Element | null)?.closest?.('button');
      if (btn && btn.matches(':disabled')) speakNotYet(btn);
    };
    const isInput = (t: EventTarget | null) => t instanceof HTMLInputElement;
    const early = (e: MouseEvent) => {
      if (!isInput(e.target)) speakFor(e.target as Element | null);
    };
    const late = (e: MouseEvent) => {
      if (isInput(e.target)) speakFor(e.target as Element | null);
    };
    document.addEventListener('click', early, true);
    document.addEventListener('click', late);
    document.addEventListener('pointerup', onPointerUp, true);
    return () => {
      document.removeEventListener('click', early, true);
      document.removeEventListener('click', late);
      document.removeEventListener('pointerup', onPointerUp, true);
    };
  }, [say]);

  // stable callbacks: components may list them as effect dependencies
  const controls = useMemo(
    () => ({
      stop: () => manager.stop(),
      pause: () => manager.pause(),
      resume: () => manager.resume(),
      replay: () => manager.replay(),
      preview: (text: string, voiceId: string) => manager.preview(text, voiceId),
    }),
    [manager],
  );
  const value = useMemo<SpeechContextValue>(
    () => ({ say, ...controls, snapshot, mode: settings.speechMode }),
    [say, controls, snapshot, settings.speechMode],
  );
  return <SpeechContext.Provider value={value}>{children}</SpeechContext.Provider>;
}

export function useSpeech(): SpeechContextValue {
  const ctx = useContext(SpeechContext);
  if (!ctx) throw new Error('useSpeech must be used inside SpeechProvider');
  return ctx;
}

/**
 * Speech scope: inside an exploration task ("assessment"), math objects must
 * not read totals aloud before the child answers. Widgets read this flag.
 */
const SpeechScopeContext = createContext<{ assessment: boolean }>({ assessment: false });
export function SpeechScope({ assessment, children }: { assessment: boolean; children: ReactNode }) {
  return <SpeechScopeContext.Provider value={{ assessment }}>{children}</SpeechScopeContext.Provider>;
}
export function useSpeechScope() {
  return useContext(SpeechScopeContext);
}
