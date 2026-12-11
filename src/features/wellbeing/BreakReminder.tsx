import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button } from '../../components/accessibility/Button';
import { FrogMascot } from '../../components/branding/FrogMascot';
import { useSpeech } from '../../components/speech/SpeechProvider';
import { useSettings } from '../settings/SettingsContext';
import { loadJSON, saveJSON } from '../../engine/persistence/storage';
import { INITIAL_TIMER, advance, keepPlaying, minutes, phase, sanitizeTimer, sayBye, type TimerConfig, type TimerPhase, type TimerState } from './playTimer';
import './wellbeing.css';

const KEY = 'play-timer';
const TICK_MS = 15_000;
/** no click or key for this long = not playing right now */
const IDLE_MS = 2 * 60_000;
/** after time is up, wait for a page change, but at most this long */
const GRACE_MS = 3 * 60_000;

/** Small things to do away from the screen; they carry number sense home (BLUEPRINT §4.3). */
const HOME_IDEAS = ['數一數門口有幾雙鞋。', '找一找家裡的數字：時鐘、門牌、遙控器、日曆。', '喝一口水，站起來伸伸懶腰。'];

/** The grown-ups corner is for adults: it neither counts as play nor shows the reminder. */
const isGrownupsPath = (path: string) => path === '/grownups' || path.startsWith('/grownups/');

/**
 * Site-wide daily reminder (設定 › 時間). After the day's suggested minutes of
 * active play the frog says 「今天先到這裡，明天見」. It REMINDS, never locks:
 * 「我還想再玩一下」 always works. Time is up → a note asks to finish the
 * current question; the goodbye opens at the next page change (or after a
 * short grace), so it never cuts into a task.
 */
export function BreakReminder() {
  const { settings } = useSettings();
  const { say } = useSpeech();
  const location = useLocation();
  const cfg: TimerConfig = { dailyMs: minutes(settings.dailyMinutes) };
  const [timer, setTimer] = useState<TimerState>(() => sanitizeTimer(loadJSON(KEY, INITIAL_TIMER)));
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const [soonDismissed, setSoonDismissed] = useState(false);
  const doneSince = useRef<number | null>(null);
  const lastInput = useRef(now);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstPath = useRef(location.pathname);
  const grownups = isGrownupsPath(location.pathname);
  const enabled = settings.breakReminder && !grownups;

  const commit = useCallback((next: TimerState) => {
    setTimer(next);
    saveJSON(KEY, next);
  }, []);

  // Count active play: page visible and the child did something recently.
  useEffect(() => {
    if (!enabled) return;
    const mark = () => (lastInput.current = Date.now());
    const tick = () => {
      const t = Date.now();
      const active = document.visibilityState === 'visible' && t - lastInput.current < IDLE_MS;
      setNow(t);
      setTimer((s) => {
        const next = advance(s, t, active);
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
  }, [enabled]);

  const p: TimerPhase = enabled ? phase(timer, now, cfg) : 'play';

  // Time is up: open the goodbye at the next page change, or after the grace period.
  useEffect(() => {
    if (p !== 'done') {
      doneSince.current = null;
      return;
    }
    if (doneSince.current === null) {
      doneSince.current = now;
      firstPath.current = location.pathname;
    }
    if (!open && (location.pathname !== firstPath.current || now - doneSince.current >= GRACE_MS)) setOpen(true);
  }, [p, now, location.pathname, open]);

  // Open/close the native dialog (focus is trapped and returned by the browser).
  const showing = (open && p === 'done') || p === 'bye';
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (showing && !d.open) {
      d.showModal?.();
      say(p === 'bye' ? '明天見！' : '今天先到這裡，明天見。', 'content');
    } else if (!showing && d.open) d.close();
  }, [showing, p, say]);

  // Back to 'play' (a new day, or after keep playing): the next "soon" note shows again.
  const [prevPhase, setPrevPhase] = useState(p);
  if (p !== prevPhase) {
    setPrevPhase(p);
    if (p === 'play') setSoonDismissed(false);
  }

  if (!enabled) return null;

  const more = () => {
    setOpen(false);
    commit(keepPlaying(timer, Date.now()));
  };
  const bye = () => commit(sayBye(timer, Date.now()));

  return (
    <>
      {(p === 'soon' && !soonDismissed) || (p === 'done' && !open) ? (
        <div className="break-note" role="status">
          <FrogMascot size={40} mood="default" />
          <Zh speak>{p === 'soon' ? '再玩一下，今天就先到這裡囉。' : '時間到了！做完手上這一題，今天就先到這裡。'}</Zh>
          {p === 'soon' ? (
            <Button label="知道了" variant="ghost" onClick={() => setSoonDismissed(true)} />
          ) : (
            <Button label="今天先到這裡" icon="pause" variant="secondary" onClick={() => setOpen(true)} />
          )}
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        className="break-dialog"
        aria-labelledby="break-title"
        onCancel={(e) => {
          // Esc = 「我還想再玩一下」: the reminder never locks.
          e.preventDefault();
          more();
        }}
      >
        {p === 'bye' ? (
          <div className="stack break-dialog__body">
            <FrogMascot size={130} mood="happy" pose="wave" />
            <h2 id="break-title">
              <Zh>明天見！</Zh>
            </h2>
            <p>
              <Zh speak>螢幕可以休息了。明天再一起玩數學。</Zh>
            </p>
            <Button label="我還想再玩一下" variant="ghost" onClick={more} />
          </div>
        ) : (
          <div className="stack break-dialog__body">
            <FrogMascot size={120} mood="default" pose="wave" />
            <h2 id="break-title">
              <Zh>今天先到這裡，明天見</Zh>
            </h2>
            <p>
              <Zh speak>今天玩得很認真！讓眼睛和身體休息一下，明天再一起玩。</Zh>
            </p>
            <HomeIdeas />
            <div className="break-dialog__actions">
              <Button label="我還想再玩一下" variant="ghost" onClick={more} />
              <Button label="明天見" iconAfter="arrow-right" variant="primary" size="lg" onClick={bye} />
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

function HomeIdeas() {
  return (
    <div className="break-ideas">
      <h3>
        <Zh>離開螢幕以後，可以：</Zh>
      </h3>
      <ul>
        {HOME_IDEAS.map((t) => (
          <li key={t}>
            <Zh speak>{t}</Zh>
          </li>
        ))}
      </ul>
    </div>
  );
}
