// 意見回饋 (/grownups/feedback): helps a grown-up write an email to the
// site's owner. Nothing is sent by the site: 「用電子郵件寄出」 is a mailto:
// link the grown-up's own mail app opens, and 「複製內容」 puts the same text
// on the clipboard for devices without a mail app (many Chromebooks and
// school tablets). The page shows everything the letter will hold before
// anything leaves; the grown-up's words are kept in this page only (not
// saved anywhere). No adult check: it only opens an email.
import { useId, useRef, useState } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button } from '../../components/accessibility/Button';
import { Icon } from '../../components/accessibility/Icon';
import { useSpeech } from '../../components/speech/SpeechProvider';
import { useSettings } from '../settings/SettingsContext';
import { FEEDBACK_EMAIL } from '../../config/contact';
import { SITE_VERSION } from './buildInfo';
import { describeDevice } from './device';
import { lastPageForFeedback } from './lastPage';
import { FEEDBACK_SUBJECT, PROMPT_TEMPLATE, buildMailto, factLines, letterBody, tidyNote, type FeedbackFacts } from './feedbackMail';
import '../grownups/grownups.css';
import './feedback.css';

type CopyState = 'idle' | 'copied' | 'selected';

const pad = (n: number) => String(n).padStart(2, '0');
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** What this device and browser are, read once when the page opens. */
function readDevice() {
  const nav = globalThis.navigator;
  const scr = globalThis.screen;
  return {
    page: lastPageForFeedback(),
    date: localDate(new Date()),
    device: describeDevice({ userAgent: nav?.userAgent ?? '', maxTouchPoints: nav?.maxTouchPoints ?? 0 }),
    screen: {
      width: Math.round(scr?.width ?? 0),
      height: Math.round(scr?.height ?? 0),
      viewWidth: Math.round(globalThis.innerWidth ?? 0),
      viewHeight: Math.round(globalThis.innerHeight ?? 0),
    },
  };
}

/** Select an element's text and ask the browser to copy it (for browsers without navigator.clipboard). */
function selectAndCopy(el: HTMLElement): boolean {
  const selection = globalThis.getSelection?.();
  if (!selection) return false;
  const range = document.createRange();
  range.selectNodeContents(el);
  selection.removeAllRanges();
  selection.addRange(range);
  try {
    // deprecated, but the only way some older browsers (old Safari) copy
    return typeof document.execCommand === 'function' && document.execCommand('copy');
  } catch {
    return false;
  }
}

export function FeedbackPage() {
  const ids = useId();
  const { settings } = useSettings();
  const { snapshot } = useSpeech();
  const [device] = useState(readDevice);
  const [note, setNote] = useState(PROMPT_TEMPLATE);
  const [copy, setCopy] = useState<CopyState>('idle');
  const letterRef = useRef<HTMLDetailsElement>(null);
  const letterTextRef = useRef<HTMLPreElement>(null);

  const voice = settings.speechMode === 'off' ? null : snapshot.support === 'unsupported' ? 'none' : snapshot.voiceName;
  const facts: FeedbackFacts = { ...device, version: SITE_VERSION, settings, voice };
  const lines = factLines(facts);
  // cheap enough to build on every keystroke (a few short strings)
  const tidy = tidyNote(note);
  const body = letterBody(tidy, lines);
  const mail = buildMailto(FEEDBACK_EMAIL, tidy, lines);

  const onCopy = async () => {
    const clip = globalThis.navigator?.clipboard;
    if (clip && typeof clip.writeText === 'function') {
      try {
        await clip.writeText(body);
        setCopy('copied');
        return;
      } catch {
        // not allowed here (permissions, an embedded page…): select the text instead
      }
    }
    const details = letterRef.current;
    const text = letterTextRef.current;
    if (!details || !text) return;
    details.open = true;
    const copied = selectAndCopy(text);
    text.scrollIntoView?.({ block: 'nearest' });
    setCopy(copied ? 'copied' : 'selected');
  };

  const status =
    copy === 'copied'
      ? `複製好了。打開你的電子郵件，貼在新的信裡，寄到 ${FEEDBACK_EMAIL} 就可以了。`
      : copy === 'selected'
        ? '這台裝置不讓網頁自動複製。下面「看整封信」的內容已經選好了，請用裝置上的「複製」，再貼到你的信裡。'
        : '';

  return (
    <div className="stack-lg fb">
      <div className="gu-intro">
        <h1>
          <Zh>意見回饋</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>試用的時候，孩子在哪裡卡住、覺得煩，或注音、念法有錯，都歡迎告訴我們。這一頁會幫你寫好一封電子郵件，由你自己寄出；數鞋網站不會自己送出任何東西。</Zh>
        </p>
      </div>

      <section className="panel stack fb-care" aria-labelledby={`${ids}-care`}>
        <h2 id={`${ids}-care`} className="gu-small-title">
          <Zh>寄出以前</Zh>
        </h2>
        <ul className="gu-list">
          <li>
            <Zh>信裡不會附上學習紀錄、學到哪裡、玩過的活動清單，或任何孩子的資料。</Zh>
          </li>
          <li>
            <Zh>請不要寫孩子的名字、學校或任何診斷，也不要附上看得到孩子臉的照片。</Zh>
          </li>
        </ul>
      </section>

      <section className="panel stack" aria-labelledby={`${ids}-write`}>
        <h2 id={`${ids}-write`} className="gu-small-title">
          <label htmlFor={`${ids}-note`}>
            <Zh>你想說的話</Zh>
          </label>
        </h2>
        <p className="muted" id={`${ids}-note-help`}>
          <Zh>可以直接寫在提示下面，用不到的提示可以刪掉；沒有寫的提示，寄出時會拿掉。也可以先不寫，等信打開以後再寫。</Zh>
        </p>
        <textarea
          id={`${ids}-note`}
          className="fb-note"
          rows={12}
          maxLength={4000}
          value={note}
          aria-describedby={`${ids}-note-help`}
          onChange={(e) => {
            setNote(e.target.value);
            setCopy('idle');
          }}
        />
      </section>

      <section className="panel stack" aria-labelledby={`${ids}-facts`}>
        <h2 id={`${ids}-facts`} className="gu-small-title">
          <Zh>會一起附上的資料</Zh>
        </h2>
        <p className="muted">
          <Zh>這些會自動放在信的最後面，幫我們找到問題出在哪裡。寄出以前，在信裡也可以刪掉。</Zh>
        </p>
        <dl className="fb-facts" data-testid="feedback-facts">
          {lines.map((l) => (
            <div key={l.label} className="fb-facts__row">
              <dt>
                <Zh>{l.label}</Zh>
              </dt>
              <dd>
                <Zh>{l.value}</Zh>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="panel stack" aria-labelledby={`${ids}-send`}>
        <h2 id={`${ids}-send`} className="gu-small-title">
          <Zh>寄出</Zh>
        </h2>
        <dl className="fb-facts">
          <div className="fb-facts__row">
            <dt>
              <Zh>收件人</Zh>
            </dt>
            <dd className="fb-address" translate="no">
              {FEEDBACK_EMAIL}
            </dd>
          </div>
          <div className="fb-facts__row">
            <dt>
              <Zh>主旨</Zh>
            </dt>
            <dd>
              <Zh>{FEEDBACK_SUBJECT}</Zh>
            </dd>
          </div>
        </dl>
        <div className="row">
          <a className="btn btn--primary btn--md" href={mail.href} data-speak="用電子郵件寄出" data-speak-kind="ui" data-testid="feedback-mailto">
            <Icon name="mail" />
            {/* a narrow button breaks between the words only */}
            <Zh words>{'用 電子郵件 寄出'}</Zh>
          </a>
          <Button label="複製內容" icon="copy" onClick={onCopy} />
        </div>
        <p className="fb-status" role="status">
          {status && <Zh>{status}</Zh>}
        </p>
        {mail.cut && (
          <p className="fb-long">
            <Zh>你寫得比較多，有些電子郵件程式放不下全部。請按「複製內容」，再貼到信裡寄出；按「用電子郵件寄出」的話，後面的字會少掉。</Zh>
          </p>
        )}
        <p className="muted">
          <Zh>按了「用電子郵件寄出」沒有反應？有些裝置（像學校的平板、Chromebook）沒有設定電子郵件程式。請按「複製內容」，再貼到你自己的信箱，寄到上面的地址。</Zh>
        </p>
        <details className="fb-letter" ref={letterRef}>
          <summary className="fb-letter__summary">
            <Zh>看整封信</Zh>
          </summary>
          <pre className="fb-letter__text" ref={letterTextRef} data-testid="feedback-letter">
            {body}
          </pre>
        </details>
      </section>
    </div>
  );
}
