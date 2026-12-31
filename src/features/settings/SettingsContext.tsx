import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEVICE_KEYS, FIRST_CHILD_ID, currentScope, loadDeviceJSON, loadJSON, readChildJSON, saveDeviceJSON, saveJSON } from '../../engine/persistence/storage';
import { DEFAULT_SETTINGS, sanitizeSettings, type Settings } from './settingsModel';

interface SettingsContextValue {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  update: () => {},
  reset: () => {},
});

/** Apply settings to <html> so CSS reacts instantly. */
export function applySettingsToDocument(s: Settings, root: HTMLElement = document.documentElement) {
  root.style.setProperty('--text-scale', String(s.textScale));
  root.style.setProperty('--zy-scale', String(s.zhuyinScale));
  root.style.setProperty('--zy-stroke', `${s.zhuyinStroke}em`);
  root.dataset.largeButtons = String(s.largeButtons);
  root.dataset.buttonSpacing = String(s.buttonSpacing);
  root.dataset.contrast = s.highContrast ? 'high' : 'normal';
  root.dataset.motion = s.motion;
  root.dataset.focus = String(s.focusMode);
  root.dataset.zhuyin = s.zhuyinMode;
  root.lang = 'zh-Hant-TW';
}

/**
 * The reading voice belongs to the device, not the child (voices are the
 * device's own). Saved as a device key once a second child exists; before
 * that (and for anyone when that key is missing) it is the voice in the first
 * child's settings, where it always was.
 */
function deviceVoice(): string {
  const v = loadDeviceJSON<unknown>(DEVICE_KEYS.speechVoice, null);
  if (typeof v === 'string' && v.length <= 300) return v;
  return sanitizeSettings(readChildJSON<unknown>(FIRST_CHILD_ID, 'settings', null)).speechVoice;
}

/**
 * Whether the voice lives in the device key: not on a one-child device (its
 * one child keeps the voice in its settings, and nothing else is read).
 */
function voiceOnDevice(): boolean {
  const scope = currentScope();
  return scope.kind !== 'child' || scope.childId !== FIRST_CHILD_ID || scope.shared;
}

/** This child's settings (storage.ts decides whose), with the device's voice. */
function loadSettings(): Settings {
  const s = sanitizeSettings(loadJSON('settings', DEFAULT_SETTINGS));
  if (voiceOnDevice()) s.speechVoice = deviceVoice();
  return s;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const savedVoice = useRef(settings.speechVoice);

  useEffect(() => {
    applySettingsToDocument(settings);
    saveJSON('settings', settings);
    // a one-child device keeps the voice in its settings only (no new key)
    if (settings.speechVoice !== savedVoice.current) {
      savedVoice.current = settings.speechVoice;
      if (voiceOnDevice()) saveDeviceJSON(DEVICE_KEYS.speechVoice, settings.speechVoice);
    }
  }, [settings]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((prev) => sanitizeSettings({ ...prev, ...patch })), []);
  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), []);
  const value = useMemo(() => ({ settings, update, reset }), [settings, update, reset]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  return useContext(SettingsContext);
}

/** True when animations should run (user setting + OS preference). */
export function useMotionAllowed(): boolean {
  const { settings } = useSettings();
  const [osReduced, setOsReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setOsReduced(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  if (settings.motion === 'off' || settings.focusMode) return false;
  if (settings.motion === 'on') return true;
  return !osReduced;
}
