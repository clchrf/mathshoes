export type ZhuyinMode = 'all' | 'hard' | 'off';
/**
 * all = every meaningful click; content = lessons, math and the hosts' lines;
 * manual = only 🔊 buttons; off = silent. New installs start on 'content' so
 * children who cannot read yet hear what the host says (BLUEPRINT §3.1).
 */
export type SpeechMode = 'all' | 'content' | 'manual' | 'off';
export type MotionMode = 'auto' | 'on' | 'off';
/** 一個按鍵也能玩: off / keys (Space = next, Enter = choose) / auto (lights move by themselves, any key chooses) */
export type ScanMode = 'off' | 'keys' | 'auto';

export interface Settings {
  zhuyinMode: ZhuyinMode;
  /** zhuyin size relative to hanzi (0.3–0.8; default 0.35) */
  zhuyinScale: number;
  /** extra stroke in em (0–0.08) */
  zhuyinStroke: number;
  /** text size multiplier (1–1.5) */
  textScale: number;
  speechMode: SpeechMode;
  speechRate: number;
  speechVolume: number;
  soundEffects: boolean;
  motion: MotionMode;
  focusMode: boolean;
  largeButtons: boolean;
  highContrast: boolean;
  /** show lessons one small step at a time (vs. showing more at once) */
  stepByStep: boolean;
  /** first hint level shown when pressing 提示 (1 = gentle reminder … 3 = picture help) */
  hintStart: 1 | 2 | 3;
  /**
   * suggested play per day in minutes (10–60, default 15): 今天的冒險 plans
   * around it, and the reminder says 「今天先到這裡，明天見」 when it is used up
   */
  dailyMinutes: number;
  /** say 「今天先到這裡，明天見」 after dailyMinutes of active play (reminds only; never locks) */
  breakReminder: boolean;
  /** step scanning (default off) */
  scanMode: ScanMode;
  /** seconds per item in automatic scanning (1.5–5) */
  scanSeconds: number;
  /** 誤觸保護: ignore a second press that comes too soon (default off) */
  tapGuard: boolean;
  /** how soon counts as "too soon", in ms (300–1500) */
  tapGuardMs: number;
  /** 一小段一小段學: lessons in pieces of 3 steps with a clear end and a choice (default on) */
  shortPieces: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  zhuyinMode: 'all',
  zhuyinScale: 0.35,
  zhuyinStroke: 0.03,
  textScale: 1,
  speechMode: 'content',
  speechRate: 0.9,
  speechVolume: 1,
  soundEffects: true,
  motion: 'auto',
  focusMode: false,
  largeButtons: false,
  highContrast: false,
  stepByStep: true,
  hintStart: 1,
  dailyMinutes: 15,
  breakReminder: true,
  scanMode: 'off',
  scanSeconds: 3,
  tapGuard: false,
  tapGuardMs: 600,
  shortPieces: true,
};

export const LIMITS = {
  zhuyinScale: { min: 0.3, max: 0.8, step: 0.05 },
  zhuyinStroke: { min: 0, max: 0.08, step: 0.015 },
  textScale: { min: 1, max: 1.5, step: 0.125 },
  speechRate: { min: 0.6, max: 1.3, step: 0.1 },
  speechVolume: { min: 0.2, max: 1, step: 0.2 },
  dailyMinutes: { min: 10, max: 60, step: 5 },
  scanSeconds: { min: 1.5, max: 5, step: 0.5 },
  tapGuardMs: { min: 300, max: 1500, step: 100 },
} as const;

/** Merge stored settings with defaults, dropping unknown/invalid values. */
export function sanitizeSettings(raw: unknown): Settings {
  const s = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object') return s;
  const r = raw as Record<string, unknown>;
  const pick = <K extends keyof Settings>(k: K, ok: (v: unknown) => boolean) => {
    if (ok(r[k])) (s as Record<string, unknown>)[k] = r[k];
  };
  const inRange = (k: keyof typeof LIMITS) => (v: unknown) => typeof v === 'number' && v >= LIMITS[k].min - 1e-9 && v <= LIMITS[k].max + 1e-9;
  pick('zhuyinMode', (v) => v === 'all' || v === 'hard' || v === 'off');
  pick('zhuyinScale', inRange('zhuyinScale'));
  pick('zhuyinStroke', inRange('zhuyinStroke'));
  pick('textScale', inRange('textScale'));
  pick('speechMode', (v) => v === 'all' || v === 'content' || v === 'manual' || v === 'off');
  pick('speechRate', inRange('speechRate'));
  pick('speechVolume', inRange('speechVolume'));
  pick('motion', (v) => v === 'auto' || v === 'on' || v === 'off');
  pick('hintStart', (v) => v === 1 || v === 2 || v === 3);
  pick('dailyMinutes', (v) => inRange('dailyMinutes')(v) && (v as number) % LIMITS.dailyMinutes.step === 0);
  pick('scanMode', (v) => v === 'off' || v === 'keys' || v === 'auto');
  pick('scanSeconds', inRange('scanSeconds'));
  pick('tapGuardMs', inRange('tapGuardMs'));
  for (const k of ['soundEffects', 'focusMode', 'largeButtons', 'highContrast', 'stepByStep', 'breakReminder', 'tapGuard', 'shortPieces'] as const) {
    pick(k, (v) => typeof v === 'boolean');
  }
  // Saved settings from before 一小段一小段學 existed have no shortPieces field:
  // keep those learners' continuous lessons (they can turn it on in 設定).
  // New installs (no saved settings) get the default; an explicit true/false is kept.
  if (!('shortPieces' in r)) s.shortPieces = false;
  // Same rule for the speech default: it used to be 'manual'. A save from before
  // that change always carries speechMode, so a save WITHOUT it is incomplete;
  // keep it quiet ('manual') rather than suddenly reading aloud. New installs
  // (nothing saved) get the new default, 'content'.
  if (!('speechMode' in r)) s.speechMode = 'manual';
  return s;
}
