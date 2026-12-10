import { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components/accessibility/Button';
import { Switch } from '../../../components/accessibility/Controls';
import { TenFrame } from '../../../components/math/TenFrame';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { useSpeechScope } from '../../../components/speech/SpeechProvider';
import { playBeat, unlockAudio } from '../../../components/speech/sfx';
import { useSettings } from '../../settings/SettingsContext';
import { MAX_BEATS, beatGroups, beatTimes, stepBeats } from '../../../engine/math/beats';
import { clamp } from '../../../engine/math/numbers';
import type { WidgetProps } from './types';
import './beats.css';

export const widgetType = 'beats';

export interface BeatsWidgetProps {
  /**
   * listen: press 聽一聽 to hear `count` soft beats (and see a dot appear for
   * each), then answer. tap: press 咚 to make beats yourself.
   */
  mode?: 'listen' | 'tap';
  /** beats to play in listen mode */
  count?: number;
  /** most beats in tap mode (default 10) */
  max?: number;
  /** tap mode: ask for 我敲好了 (select, then confirm) instead of finishing at a count */
  confirm?: boolean;
}

export interface BeatsState {
  /** listen mode: how many times the beats were played */
  plays: number;
  /** tap mode: beats made so far */
  taps: number;
  /** "只用聽的": hide the dots (listen mode) */
  earsOnly: boolean;
  /** tap mode with confirm: the count the child said 我敲好了 at, or null */
  confirmed: number | null;
  [k: string]: unknown;
}

/**
 * 聽得到的數感: counting what you hear. Every beat also adds a dot (grouped in
 * fives), so the same count can be heard, seen, or both. Nothing is timed and
 * nothing needs to be fast: beats play only when the child asks, and tapping
 * waits for the child. The total is never said or labelled in listen mode.
 */
export default function BeatsWidget({ props, state, setState, hintLevel }: WidgetProps<BeatsWidgetProps>) {
  const { assessment } = useSpeechScope();
  const { settings } = useSettings();
  const sound = settings.soundEffects;
  const mode = props.mode ?? 'listen';
  const count = clamp(props.count ?? 3, 0, MAX_BEATS);
  const max = clamp(props.max ?? 10, 1, MAX_BEATS);
  const s: BeatsState = { plays: 0, taps: 0, earsOnly: false, confirmed: null, ...(state as Partial<BeatsState>) };

  // Which beat is sounding right now. Not saved: beats only play when asked.
  const [shown, setShown] = useState<number | null>(null);
  const [heard, setHeard] = useState(false);
  const timers = useRef<number[]>([]);
  const stopAll = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setShown(null);
  };
  // A different count or mode (toolbox controls) stops what is playing.
  useEffect(() => stopAll, [mode, count]);

  const play = (n: number, after?: () => void) => {
    stopAll();
    unlockAudio(); // inside the click: lets browsers that need a gesture play the later beats
    setHeard(false);
    setShown(0);
    const times = beatTimes(n);
    timers.current = times.map((ms, i) =>
      window.setTimeout(() => {
        playBeat(sound);
        setShown(i + 1);
        if (i === times.length - 1)
          timers.current.push(
            window.setTimeout(() => {
              setShown(null);
              setHeard(true);
              after?.();
            }, 600),
          );
      }, ms + 300),
    );
  };
  const playing = shown !== null;
  const listen = () => {
    if (playing) return; // aria-disabled: the button keeps focus while the beats play
    play(count);
    setState({ ...s, plays: s.plays + 1 });
  };

  // listen: dots appear only while the beats play (so it stays a listening task);
  // they stay afterwards when sound is off or as the level-3 picture help.
  const keepDots = !sound || hintLevel >= 3;
  const listenDots = playing ? shown : keepDots && s.plays > 0 ? count : 0;
  const showListenDots = !s.earsOnly || !sound || hintLevel >= 3;

  const tap = (d: 1 | -1) => {
    if (d > 0) {
      unlockAudio();
      playBeat(sound);
    }
    setState({ ...s, taps: stepBeats(s.taps, d, max), confirmed: null });
  };

  if (mode === 'tap') {
    return (
      <div className="widget widget-beats">
        {!sound && (
          <p className="beats-note">
            <Zh>{'音效關掉了：看十格板，也可以數。'}</Zh>
          </p>
        )}
        <div className="beats-board">
          {s.taps <= 10 && <TenFrame solid={s.taps} size={28} highlightEmpty={hintLevel >= 3} label={assessment ? false : undefined} />}
        </div>
        {!assessment && (
          <p className="widget__status" aria-live="polite" data-speak={`敲了${s.taps}下`} data-speak-kind="content">
            <Zh>{`敲了 ${s.taps} 下`}</Zh>
          </p>
        )}
        <div className="nl-controls" role="group" aria-label="敲一敲">
          <div className="nl-controls__row">
            <Button label="少一下" icon="minus" size="lg" disabled={s.taps <= 0} onClick={() => tap(-1)} />
            <Button label="咚" icon="plus" size="xl" variant="primary" disabled={s.taps >= max} speak={false} data-tap-repeat="" onClick={() => tap(1)} />
          </div>
          <div className="nl-controls__row nl-controls__row--center">
            <Button label="聽我敲的" icon="speaker" variant="ghost" disabled={s.taps === 0} aria-disabled={playing || undefined} speak={false} onClick={() => !playing && play(s.taps)} />
            {props.confirm && <Button label="我敲好了" icon="check" variant="primary" disabled={s.taps === 0 || s.confirmed === s.taps} onClick={() => setState({ ...s, confirmed: s.taps })} />}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="widget widget-beats">
      {!sound && (
        <p className="beats-note">
          <Zh>{'音效關掉了：看圓點一個一個出現，也可以數。'}</Zh>
        </p>
      )}

      <div className="beats-board">
        {showListenDots && listenDots > 0 ? (
          <ol className="beats-dots" aria-label="聽到的聲音">
            {beatGroups(listenDots).map((g, gi) => (
              <li key={gi} className="beats-dots__five">
                {Array.from({ length: g }, (_, i) => (
                  <span key={i} className={`beats-dot ${playing && gi * 5 + i === (shown ?? 0) - 1 ? 'is-now' : ''}`} aria-hidden="true" />
                ))}
              </li>
            ))}
          </ol>
        ) : (
          <p className="beats-ears">
            <Zh>{playing ? '仔細聽……' : s.plays > 0 ? '想一想，聽到幾下？可以再聽一次。' : '按「聽一聽」，用耳朵數。'}</Zh>
          </p>
        )}
      </div>
      {/* tells screen-reader users the beats are over — never the number */}
      <p className="sr-only" aria-live="polite">
        {heard ? '聽完了' : ''}
      </p>

      <div className="nl-controls">
        <div className="nl-controls__row nl-controls__row--center">
          <Button
            label={s.plays > 0 ? '再聽一次' : '聽一聽'}
            icon={s.plays > 0 ? 'replay' : 'speaker'}
            size="lg"
            variant="primary"
            aria-disabled={playing || undefined}
            speak={false}
            onClick={listen}
          />
        </div>
        {sound && <Switch label="只用聽的（不看圓點）" checked={s.earsOnly} onChange={(earsOnly) => setState({ ...s, earsOnly })} />}
      </div>
    </div>
  );
}
