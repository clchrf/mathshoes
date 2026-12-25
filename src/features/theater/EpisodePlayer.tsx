// The 小劇場 player. The child moves the story: nothing advances by itself.
//   上一格 bottom-left · 重看 (from the start) · 下一格 bottom-right
// A 想想看 frame stops the story until the child picks and confirms (先選再確定,
// 重新選); 確定 then moves on to the frame that shows what happens with that
// pick. Captions are read aloud on the child's tap, never on load. Frames are
// static; with motion allowed a new frame fades in once (no movement, no
// flashing). The frame index and picks are saved so a reload resumes.
import { useCallback, useEffect, useState, type KeyboardEvent } from 'react';
import { Button } from '../../components/accessibility/Button';
import { ChoiceGroup, SpeakButton } from '../../components/accessibility/Controls';
import { CAST_BY_ID } from '../../components/characters/cast';
import type { CharacterMood } from '../../components/characters/types';
import { useSpeech } from '../../components/speech/SpeechProvider';
import { UiIcon } from '../../components/icons/UiIcon';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { useMotionAllowed } from '../settings/SettingsContext';
import { StageSvg } from './stage/Stage';
import { speakerOf, textOf, type Episode, type EpisodeFrame, type FrameCtx } from './types';
import './theater.css';

export interface EpisodeSave {
  v: 1;
  frame: number;
  picks: Record<string, string>;
  /** pauses already recorded (only the first viewing is recorded) */
  recorded: string[];
  /** the last frame was reached in this viewing */
  finished: boolean;
}

export function readSave(raw: Record<string, unknown> | undefined, frames: number): EpisodeSave {
  if (raw && raw.v === 1 && typeof raw.frame === 'number' && raw.picks && typeof raw.picks === 'object') {
    const s = raw as unknown as EpisodeSave;
    return { ...s, frame: Math.max(0, Math.min(frames - 1, s.frame)), recorded: Array.isArray(s.recorded) ? s.recorded : [] };
  }
  return { v: 1, frame: 0, picks: {}, recorded: [], finished: false };
}

/** The caption head's mood: stuck / breathe beats show on the speaker too. */
function captionMood(f: EpisodeFrame): CharacterMood {
  if (f.beats?.includes('stuck')) return 'stuck';
  if (f.beats?.includes('breathe')) return 'breathe';
  if (f.pause) return 'thinking';
  return 'default';
}

export interface EpisodePlayerProps {
  episode: Episode;
  save: Record<string, unknown> | undefined;
  onSave: (s: EpisodeSave) => void;
  /** skills observed at a pause that tests something */
  onRecord: (skills: string[], fits: boolean) => void;
  /** reached the last frame (once per viewing) */
  onFinish: () => void;
  /** what the last frame's main button does (e.g. go back to the shop) */
  onExit?: () => void;
  exitLabel?: string;
}

export function EpisodePlayer({ episode, save, onSave, onRecord, onFinish, onExit, exitLabel = '回到小鞋店' }: EpisodePlayerProps) {
  const frames = episode.frames;
  const last = frames.length - 1;
  const [st, setSt] = useState<EpisodeSave>(() => readSave(save, frames.length));
  const [selected, setSelected] = useState<string | null>(null);
  const motion = useMotionAllowed();
  const { say, stop } = useSpeech();
  const frame = frames[st.frame];
  const ctx: FrameCtx = { picks: st.picks };
  const caption = textOf(frame.caption, ctx);
  const speech = frame.speech ? textOf(frame.speech, ctx) : caption;
  const pause = frame.pause;
  const picked = pause ? st.picks[pause.id] : undefined;
  const blocked = !!pause && picked === undefined;
  const speaker = CAST_BY_ID[speakerOf(frame, ctx)];

  const commit = useCallback(
    (next: EpisodeSave) => {
      setSt(next);
      onSave(next);
    },
    [onSave],
  );

  useEffect(() => () => stop(), [stop]);

  const go = (i: number, base: EpisodeSave = st) => {
    const k = Math.max(0, Math.min(last, i));
    const f = frames[k];
    const c: FrameCtx = { picks: base.picks };
    // reaching the last frame counts as watching to the end (once per viewing)
    const finishing = k === last && !base.finished;
    commit({ ...base, frame: k, finished: base.finished || finishing });
    if (finishing) onFinish();
    setSelected(null);
    say(f.speech ? textOf(f.speech, c) : textOf(f.caption, c), 'content');
  };

  const replay = () => {
    // a fresh viewing: picks are cleared, the story starts over (records are kept)
    go(0, { ...st, picks: {}, finished: false });
  };

  const confirm = () => {
    if (!pause || selected === null) return;
    const next: EpisodeSave = { ...st, picks: { ...st.picks, [pause.id]: selected } };
    if (pause.fits !== undefined && pause.skills?.length && !st.recorded.includes(pause.id)) {
      onRecord(pause.skills, selected === pause.fits);
      next.recorded = [...st.recorded, pause.id];
    }
    go(st.frame + 1, next);
  };

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const t = e.target as HTMLElement;
    if (t.tagName === 'INPUT' || t.isContentEditable) return; // radios use the arrow keys themselves
    if (e.key === 'ArrowRight' && st.frame < last && !blocked) {
      e.preventDefault();
      go(st.frame + 1);
    } else if (e.key === 'ArrowLeft' && st.frame > 0) {
      e.preventDefault();
      go(st.frame - 1);
    }
  };

  const Head = speaker.Component;
  const isLast = st.frame === last;
  return (
    <section className={`theater-player ${motion ? '' : 'no-motion'}`} aria-label={`小劇場：${episode.title}`} onKeyDown={onKey} data-frame={frame.id}>
      <div className="theater-screen">
        <div className="theater-frame" key={`${st.frame}`} data-beats={frame.beats?.join(' ')}>
          <StageSvg set={frame.set} label={caption}>
            {frame.scene(ctx)}
          </StageSvg>
        </div>
      </div>

      <div className="theater-talk">
        <div className="theater-caption">
          <span className="theater-caption__head">
            <Head mood={captionMood(frame)} size={56} />
          </span>
          <p className="theater-caption__text" aria-live="polite">
            <span className="theater-caption__who">
              <Zh>{speaker.name}</Zh>
            </span>
            <Zh speak={speech}>{caption}</Zh>
          </p>
          <SpeakButton text={speech} label="再聽一次" iconOnly size="lg" />
        </div>

        {pause && (
          <div className="theater-pause" role="group" aria-labelledby={`pause-${pause.id}`} data-pause={pause.id}>
            <h2 className="theater-pause__title" id={`pause-${pause.id}`}>
              <span className="theater-pause__badge" aria-hidden="true">
                <UiIcon name="hint" size={20} />
              </span>
              <Zh speak={pause.question}>{'想想看'}</Zh>
            </h2>
            <ChoiceGroup
              legend={pause.question}
              options={pause.options.map((o) => ({ value: o.value, label: o.label, visual: o.art }))}
              selected={selected ?? picked ?? null}
              onSelect={setSelected}
              columns={pause.options.length}
            />
            <div className="theater-pause__actions">
              <Button label="重新選" icon="reselect" variant="ghost" onClick={() => setSelected(null)} disabled={selected === null} />
              <Button label="確定" icon="check" variant="primary" size="lg" onClick={confirm} disabled={selected === null || selected === picked} />
            </div>
          </div>
        )}

        {isLast && (
          <aside className="theater-home" aria-labelledby="theater-home-title">
            <h2 id="theater-home-title" className="theater-home__title">
              <UiIcon name="home" size={22} />
              <Zh>{'回家試試看'}</Zh>
            </h2>
            <p className="theater-home__text">
              <Zh speak>{episode.home}</Zh>
            </p>
            <p className="theater-home__mantra">
              <Zh speak>{`今天的口訣：${episode.mantra}`}</Zh>
            </p>
          </aside>
        )}
      </div>

      <ol className="theater-dots" aria-hidden="true">
        {frames.map((f, i) => (
          <li key={f.id} className={[i < st.frame ? 'is-past' : '', i === st.frame ? 'is-current' : '', f.pause ? 'is-pause' : ''].filter(Boolean).join(' ')} />
        ))}
      </ol>
      <p className="sr-only" aria-live="polite">{`第${st.frame + 1}格，共${frames.length}格`}</p>

      <div className="theater-controls">
        <Button label="上一格" icon="arrow-left" size="lg" onClick={() => go(st.frame - 1)} disabled={st.frame === 0} />
        {isLast && onExit ? (
          <Button label={exitLabel} iconAfter="arrow-right" variant="primary" size="lg" onClick={onExit} className="theater-exit" />
        ) : (
          <Button label="下一格" iconAfter="arrow-right" variant="primary" size="lg" onClick={() => go(st.frame + 1)} disabled={isLast || blocked} />
        )}
      </div>
      {/* Leaving and starting over sit in their own row at the bottom left, well
          away from 下一格 (pressed again and again), and come last when scanning. */}
      <div className="theater-tools" data-scan-group="tools">
        {onExit && !isLast && <Button label={exitLabel} icon="arrow-left" variant="ghost" onClick={onExit} />}
        <Button label="重看" icon="replay" variant="ghost" onClick={replay} disabled={st.frame === 0} />
      </div>
    </section>
  );
}
