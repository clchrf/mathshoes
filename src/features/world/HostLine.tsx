// A place's host and the one thing it says. The line is text through <Zh>
// (click to hear it), spoken once on arrival when allowed; when the browser
// or the speech preference does not allow that, a big 聽 button sits in the
// bubble. Afterwards a small 再聽一次 stays (BLUEPRINT §4.2: the child keeps
// one "listen again").
import { Button } from '../../components/accessibility/Button';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { CAST_BY_ID, type CastId } from '../../components/characters/cast';
import type { CharacterMood, CharacterPose } from '../../components/characters/types';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { useArrivalSpeech, type ArriveMode } from './arrival';

export function HostFigure({ host, mood = 'default', pose, size = 96, shoes }: { host: CastId; mood?: CharacterMood; pose?: CharacterPose; size?: number; shoes?: boolean }) {
  if (host === 'frog') {
    const frogPose = pose === 'point' ? 'wave' : pose === 'sit' ? 'stand' : pose;
    return <FrogMascot mood={mood} pose={frogPose} size={size} shoes={shoes && !!frogPose} />;
  }
  const C = CAST_BY_ID[host].Component;
  return <C mood={mood} pose={pose} size={size} />;
}

export interface HostLineProps {
  host: CastId;
  text: string;
  mood?: CharacterMood;
  /** full body; omit for the head (small places) */
  pose?: CharacterPose;
  size?: number;
  /** the frog wears its shoes (full body only) */
  shoes?: boolean;
  /** speak the line when it appears (default true); 'once' = only the first time it is ever shown */
  arrive?: ArriveMode;
  /** row: figure left of the bubble; stack: figure above it */
  layout?: 'row' | 'stack';
  /** announce changes to screen readers (lines that change while playing) */
  live?: boolean;
  className?: string;
}

export function HostLine({ host, text, mood = 'default', pose, size = 96, shoes, arrive = true, layout = 'row', live, className }: HostLineProps) {
  const { heard, canSpeak, listen } = useArrivalSpeech(text, arrive);
  return (
    <div className={['host-line', `host-line--${layout}`, className].filter(Boolean).join(' ')} data-host={host}>
      <span className="host-line__figure" aria-hidden="true">
        <HostFigure host={host} mood={mood} pose={pose} size={size} shoes={shoes} />
      </span>
      <div className="host-line__bubble">
        <p className="host-line__text" aria-live={live ? 'polite' : undefined}>
          <Zh speak>{text}</Zh>
        </p>
        {canSpeak &&
          (heard ? (
            <Button className="host-line__again" label="再聽一次" icon="replay" iconOnly size="lg" speak={false} onClick={(e) => listen(e.currentTarget)} />
          ) : (
            <Button className="host-line__listen" label="聽" icon="speaker" size="lg" speak={false} onClick={(e) => listen(e.currentTarget)} />
          ))}
      </div>
    </div>
  );
}
