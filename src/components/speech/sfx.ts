// Gentle sound effects (WebAudio, no files). Only a soft "done" chime —
// there is deliberately NO error sound. Silent while speech is playing.
import { getSpeechManager } from './speechManager';
import { isAutomated } from './automation';

let ctx: AudioContext | null = null;

export function playChime(enabled: boolean) {
  if (!enabled || isAutomated()) return;
  if (getSpeechManager().getSnapshot().status === 'speaking') return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = ctx ?? new AC();
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, now + i * 0.12);
      gain.gain.linearRampToValueAtTime(0.06, now + i * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.35);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.4);
    });
  } catch {
    /* audio not available */
  }
}

/**
 * One soft, low "咚" for counting by listening (聽得到的數感). Quiet and short,
 * no echo; obeys the sound-effects setting. Speech is stopped first so the
 * beats are never mixed with words. Returns false when nothing could play.
 */
/**
 * Create / resume the audio context inside a click, so browsers that only
 * allow sound after a user gesture (e.g. iOS Safari) let the later beats play.
 */
export function unlockAudio(): boolean {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return false;
    ctx = ctx ?? new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return true;
  } catch {
    return false;
  }
}

export function playBeat(enabled: boolean): boolean {
  if (!enabled) return false;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return false;
    getSpeechManager().stop();
    ctx = ctx ?? new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    // high enough for small phone/tablet speakers, still a soft low knock
    osc.frequency.setValueAtTime(392, now);
    osc.frequency.exponentialRampToValueAtTime(262, now + 0.18);
    gain.gain.setValueAtTime(0, now);
    // silent (gain 0) under automation; the oscillator still runs so tests can count beats
    gain.gain.linearRampToValueAtTime(isAutomated() ? 0 : 0.09, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
    return true;
  } catch {
    return false;
  }
}
