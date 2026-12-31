// The host's one line, spoken once when the child arrives (BLUEPRINT §4.1:
// "用聲音打招呼"). Browsers only let a page speak after the person has
// touched it, and the speech preference may be "only when I press 聽": in
// both cases nothing is spoken and the page shows a big 聽 button instead.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSpeech } from '../../components/speech/SpeechProvider';
import { loadJSON, saveJSON } from '../../engine/persistence/storage';

/** 'once': speak this line by itself only the first time it is ever shown
 *  (owner decision 2026-12-20: the pond home, 今天的冒險 and a new friend's
 *  hello talk once; after that the child presses 聽 when they want it). */
export type ArriveMode = boolean | 'once';

const HEARD_KEY = 'heard-lines';
const HEARD_MAX = 200;

function heardList(): string[] {
  const list = loadJSON<unknown>(HEARD_KEY, []);
  return Array.isArray(list) ? list.filter((t): t is string => typeof t === 'string') : [];
}

export function alreadyHeard(text: string): boolean {
  return heardList().includes(text);
}

export function rememberHeard(text: string): void {
  const list = heardList().filter((t) => t !== text);
  list.push(text);
  saveJSON(HEARD_KEY, list.slice(-HEARD_MAX));
}

type ActivationNavigator = Navigator & { userActivation?: { hasBeenActive: boolean } };

/** Has the person interacted with the page yet? (Speech before that is blocked.) */
export function pageWasTouched(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = (navigator as ActivationNavigator).userActivation;
  // browsers without the API (older Safari) allow speech after any earlier tap; try
  return ua ? ua.hasBeenActive : true;
}

export interface ArrivalSpeech {
  /** the line was spoken (automatically or with 聽) */
  heard: boolean;
  /** speech exists on this device and is not turned off */
  canSpeak: boolean;
  /** speak it now (from a button press) */
  listen: (el?: Element | null) => void;
}

/** `nonce`: change it to speak the same text again (a host saying the same sentence twice). */
export function useArrivalSpeech(text: string, enabled: ArriveMode = true, nonce?: number): ArrivalSpeech {
  const { say, mode, snapshot } = useSpeech();
  const sayRef = useRef(say);
  useEffect(() => {
    sayRef.current = say;
  }, [say]);
  const [heardText, setHeardText] = useState<string | null>(null);

  // Once per arrival (or when the line itself changes, or is said again) — never on re-render.
  useEffect(() => {
    if (!enabled || !text) return;
    if (enabled === 'once' && alreadyHeard(text)) return;
    if (pageWasTouched() && sayRef.current(text, 'content')) {
      setHeardText(text);
      if (enabled === 'once') rememberHeard(text);
    }
  }, [text, enabled, nonce]);

  const listen = useCallback(
    (el?: Element | null) => {
      say(text, 'manual', el ?? null);
      setHeardText(text);
    },
    [say, text],
  );
  return { heard: heardText === text, canSpeak: mode !== 'off' && snapshot.support !== 'unsupported', listen };
}
