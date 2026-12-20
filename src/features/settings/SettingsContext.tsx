import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadJSON, saveJSON } from '../../engine/persistence/storage';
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

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => sanitizeSettings(loadJSON('settings', DEFAULT_SETTINGS)));

  useEffect(() => {
    applySettingsToDocument(settings);
    saveJSON('settings', settings);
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
