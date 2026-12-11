// The host's one line, spoken once when the child arrives (BLUEPRINT §4.1:
// "用聲音打招呼"). Browsers only let a page speak after the person has
// touched it, and the speech preference may be "only when I press 聽": in
// both cases nothing is spoken and the page shows a big 聽 button instead.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSpeech } from '../../components/speech/SpeechProvider';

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

export function useArrivalSpeech(text: string, enabled = true): ArrivalSpeech {
  const { say, mode, snapshot } = useSpeech();
  const sayRef = useRef(say);
  useEffect(() => {
    sayRef.current = say;
  }, [say]);
  const [heardText, setHeardText] = useState<string | null>(null);

  // Once per arrival (or when the line itself changes) — never on re-render.
  useEffect(() => {
    if (!enabled || !text) return;
    if (pageWasTouched() && sayRef.current(text, 'content')) setHeardText(text);
  }, [text, enabled]);

  const listen = useCallback(
    (el?: Element | null) => {
      say(text, 'manual', el ?? null);
      setHeardText(text);
    },
    [say, text],
  );
  return { heard: heardText === text, canSpeak: mode !== 'off' && snapshot.support !== 'unsupported', listen };
}
