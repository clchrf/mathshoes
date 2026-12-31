import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button } from '../../components/accessibility/Button';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { useSpeech } from '../../components/speech/SpeechProvider';
import { useSettings } from '../settings/SettingsContext';
import { loadJSON, saveJSON } from '../../engine/persistence/storage';
import { advance, readTimer, finishRest, keepPlaying, minutes, phase, restProgress, startRest, type TimerConfig, type TimerPhase, type TimerState } from './playTimer';
import './wellbeing.css';

const KEY = 'play-timer';
const TICK_MS = 15_000;
/** no click or key for this long = not playing right now */
const IDLE_MS = 2 * 60_000;
/** after time is up, wait for a page change, but at most this long */
const GRACE_MS = 3 * 60_000;

/** Things to do away from the screen; the last one carries number sense home. */
const REST_IDEAS = ['喝一口水。', '看看窗外遠遠的地方。', '站起來，伸伸懶腰。', '找一找家裡的數字：時鐘、門牌、遙控器、日曆。'];

/**
 * Site-wide play-time reminder (設定 › 休息提醒). It REMINDS, never locks:
 * the child can always choose 「我還想再玩一下」. Time is up → a note asks to
 * finish the current question; the rest window opens at the next page change
 * (or after a short grace), so it never cuts into a task.
 */
export function BreakReminder() {
  const { settings } = useSettings();
  const { say } = useSpeech();
  const location = useLocation();
  const cfg: TimerConfig = { playMs: minutes(settings.playMinutes), restMs: minutes(settings.restMinutes) };
  const [timer, setTimer] = useState<TimerState>(() => readTimer(loadJSON<unknown>(KEY, null)));
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const [soonDismissed, setSoonDismissed] = useState(false);
  const breakSince = useRef<number | null>(null);
  const lastInput = useRef(Date.now());
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstPath = useRef(location.pathname);

  const commit = useCallback((next: TimerState) => {
    setTimer(next);
    saveJSON(KEY, next);
  }, []);

  // Count active play: page visible and the child did something recently.
  useEffect(() => {
    if (!settings.breakReminder) return;
    const mark = () => (lastInput.current = Date.now());
    const tick = () => {
      const t = Date.now();
      const active = document.visibilityState === 'visible' && t - lastInput.current < IDLE_MS;
      setNow(t);
      setTimer((s) => {
        const next = advance(s, t, active, { playMs: minutes(settings.playMinutes), restMs: minutes(settings.restMinutes) });
        saveJSON(KEY, next);
        return next;
      });
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    document.addEventListener('pointerdown', mark, true);
    document.addEventListener('keydown', mark, true);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('pointerdown', mark, true);
      document.removeEventListener('keydown', mark, true);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [settings.breakReminder, settings.playMinutes, settings.restMinutes]);

  const p: TimerPhase = settings.breakReminder ? phase(timer, now, cfg) : 'play';

  // Time is up: open the rest window at the next page change, or after the grace period.
  useEffect(() => {
    if (p !== 'break') {
      breakSince.current = null;
      return;
    }
    if (breakSince.current === null) {
      breakSince.current = now;
      firstPath.current = location.pathname;
    }
    if (!open && (location.pathname !== firstPath.current || now - breakSince.current >= GRACE_MS)) setOpen(true);
  }, [p, now, location.pathname, open]);

  // Open/close the native dialog (focus is trapped and returned by the browser).
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const shouldShow = open || p === 'resting' || p === 'rested';
    if (shouldShow && !d.open) {
      // open after the page under it has painted once, so a slow phone spends
      // the dialog's rise on the dialog, not on drawing the new page
      let raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => {
          if (d.open) return;
          d.showModal?.();
          say(p === 'rested' ? '休息好了！歡迎回來。' : '休息一下吧。', 'content');
        });
      });
      return () => cancelAnimationFrame(raf);
    } else if (!shouldShow && d.open) d.close();
  }, [open, p, say]);

  useEffect(() => {
    if (p === 'play') setSoonDismissed(false);
  }, [p]);

  if (!settings.breakReminder) return null;

  const rest = () => commit(startRest(timer, Date.now()));
  const more = () => {
    setOpen(false);
    commit(keepPlaying(timer, Date.now()));
  };
  const back = () => {
    setOpen(false);
    commit(finishRest(Date.now()));
  };
  const progress = restProgress(timer, now, cfg);
  const restedMin = Math.floor(progress * settings.restMinutes);

  return (
    <>
      {(p === 'soon' && !soonDismissed) || (p === 'break' && !open) ? (
        <div className="break-note" role="status">
          <FrogMascot size={40} mood="default" />
          <Zh speak>{p === 'soon' ? '再玩一下就要休息囉。' : '時間到了！做完手上這一題，就休息一下吧。'}</Zh>
          {p === 'soon' ? (
            <Button label="知道了" variant="ghost" onClick={() => setSoonDismissed(true)} />
          ) : (
            <Button label="現在休息" icon="pause" variant="secondary" onClick={() => setOpen(true)} />
          )}
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        className="break-dialog"
        aria-labelledby="break-title"
        onCancel={(e) => {
          // Esc = 「我還想再玩一下」 while asking; while resting it also just ends the rest.
          e.preventDefault();
          if (p === 'rested') back();
          else more();
        }}
      >
        {p === 'rested' ? (
          <div className="stack break-dialog__body">
            <FrogMascot size={130} mood="happy" pose="jump" />
            <h2 id="break-title">
              <Zh>休息好了！歡迎回來</Zh>
            </h2>
            <Button label="回來玩" iconAfter="arrow-right" variant="primary" size="lg" onClick={back} />
          </div>
        ) : p === 'resting' ? (
          <div className="stack break-dialog__body">
            <FrogMascot size={120} mood="default" pose="stand" />
            <h2 id="break-title">
              <Zh>休息中</Zh>
            </h2>
            <p>
              <Zh speak>{`離開螢幕，休息 ${settings.restMinutes} 分鐘。休息好了，這裡會告訴你。`}</Zh>
            </p>
            {/* near the top, far from where 我去休息了 was: a double tap on that never ends the rest */}
            <Button label="我還想再玩一下" variant="ghost" settle="leave" onClick={more} />
            <div className="break-progress" role="progressbar" aria-label="休息了多久" aria-valuemin={0} aria-valuemax={settings.restMinutes} aria-valuenow={restedMin} aria-valuetext={`休息了 ${restedMin} 分鐘`}>
              <span style={{ transform: `scaleX(${Math.round(progress * 100) / 100})` }} />
            </div>
            <RestIdeas />
          </div>
        ) : (
          <div className="stack break-dialog__body">
            <FrogMascot size={120} mood="default" pose="wave" />
            <h2 id="break-title">
              <Zh>休息一下吧</Zh>
            </h2>
            <p>
              <Zh speak>{`你已經玩了 ${settings.playMinutes} 分鐘。讓眼睛和身體休息 ${settings.restMinutes} 分鐘，再回來玩。`}</Zh>
            </p>
            <RestIdeas />
            <div className="break-dialog__actions">
              <Button label="我還想再玩一下" variant="ghost" settle="leave" onClick={more} />
              <Button label="我去休息了" icon="pause" variant="primary" size="lg" settle="leave" onClick={rest} />
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

function RestIdeas() {
  return (
    <div className="break-ideas">
      <h3>
        <Zh>休息的時候，可以：</Zh>
      </h3>
      <ul>
        {REST_IDEAS.map((t) => (
          <li key={t}>
            <Zh speak>{t}</Zh>
          </li>
        ))}
      </ul>
    </div>
  );
}
