export type ZhuyinMode = 'all' | 'hard' | 'off';
/** all = every meaningful click; content = lesson/math only; manual = only 🔊 buttons; off = silent */
export type SpeechMode = 'all' | 'content' | 'manual' | 'off';
export type MotionMode = 'auto' | 'on' | 'off';
/** 一個按鍵也能玩: off / keys (Space = next, Enter = choose) / auto (lights move by themselves, any key chooses) */
export type ScanMode = 'off' | 'keys' | 'auto';
/** which keys a switch interface sends: see SCAN_KEY_SETS in engine/input/scan.ts */
export type ScanKeys = 'space-enter' | 'digits' | 'arrows';
/** how many steps in one 一小段 (lessons with authored pieces keep theirs) */
export type PieceSize = 2 | 3 | 5;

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
  /** the reading voice chosen in 設定 (a voice id on this device; '' = choose automatically) */
  speechVoice: string;
  soundEffects: boolean;
  motion: MotionMode;
  focusMode: boolean;
  largeButtons: boolean;
  highContrast: boolean;
  /** show lessons one small step at a time (vs. showing more at once) */
  stepByStep: boolean;
  /** first hint level shown when pressing 提示 (1 = gentle reminder … 3 = picture help) */
  hintStart: 1 | 2 | 3;
  /** remind to rest after a stretch of play (reminds only; never locks) */
  breakReminder: boolean;
  /** minutes of active play before the reminder (10–60) */
  playMinutes: number;
  /** suggested rest in minutes (5–20) */
  restMinutes: number;
  /** suggested play per day in minutes (10–60): 今天的冒險 plans around it (reminds only; never locks) */
  dailyMinutes: number;
  /** step scanning (default off) */
  scanMode: ScanMode;
  /** seconds per item in automatic scanning (1.5–5) */
  scanSeconds: number;
  /** which keys move and choose while scanning (default Space / Enter) */
  scanKeys: ScanKeys;
  /** 按鈕之間空大一點: more room between buttons, so a slip lands on nothing (default off) */
  buttonSpacing: boolean;
  /** steps per 一小段 (2, 3 or 5; default 3) */
  pieceSize: PieceSize;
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
  speechMode: 'manual',
  speechRate: 0.9,
  speechVolume: 1,
  speechVoice: '',
  soundEffects: true,
  motion: 'auto',
  focusMode: false,
  largeButtons: false,
  highContrast: false,
  stepByStep: true,
  hintStart: 1,
  breakReminder: true,
  playMinutes: 30,
  restMinutes: 10,
  dailyMinutes: 15,
  scanMode: 'off',
  scanSeconds: 3,
  scanKeys: 'space-enter',
  buttonSpacing: false,
  pieceSize: 3,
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
  playMinutes: { min: 10, max: 60, step: 5 },
  restMinutes: { min: 5, max: 20, step: 5 },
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
  pick('speechVoice', (v) => typeof v === 'string' && v.length <= 300);
  pick('motion', (v) => v === 'auto' || v === 'on' || v === 'off');
  pick('hintStart', (v) => v === 1 || v === 2 || v === 3);
  pick('playMinutes', inRange('playMinutes'));
  pick('restMinutes', inRange('restMinutes'));
  pick('dailyMinutes', (v) => inRange('dailyMinutes')(v) && (v as number) % LIMITS.dailyMinutes.step === 0);
  pick('scanMode', (v) => v === 'off' || v === 'keys' || v === 'auto');
  pick('scanSeconds', inRange('scanSeconds'));
  pick('scanKeys', (v) => v === 'space-enter' || v === 'digits' || v === 'arrows');
  pick('pieceSize', (v) => v === 2 || v === 3 || v === 5);
  pick('tapGuardMs', inRange('tapGuardMs'));
  for (const k of ['soundEffects', 'focusMode', 'largeButtons', 'highContrast', 'stepByStep', 'breakReminder', 'tapGuard', 'shortPieces', 'buttonSpacing'] as const) {
    pick(k, (v) => typeof v === 'boolean');
  }
  // Saved settings from before 一小段一小段學 existed have no shortPieces field:
  // keep those learners' continuous lessons (they can turn it on in 設定).
  // New installs (no saved settings) get the default; an explicit true/false is kept.
  if (!('shortPieces' in r)) s.shortPieces = false;
  return s;
}
