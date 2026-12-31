// 給老師、治療師看的一頁 (家長角落 › summary). The record stays on this
// device; a page the parent chooses to print (or save as a PDF) is how it
// leaves, under the parent's control. On screen: a short note, the 列出使用的
// 偏好 switch (off by default) and 列印這一頁; then the page itself, which is
// what prints: one sheet of A4, black on white.
//
// It reads the current child's record through ProgressContext and the
// settings through SettingsContext only, so it follows whatever record the
// site has open. The words come from buildSummary.ts.
import { useMemo, useState } from 'react';
import { Zh } from '../../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../../components/accessibility/Button';
import { Switch } from '../../../components/accessibility/Controls';
import { useProgress } from '../../progress/ProgressContext';
import { useSettings } from '../../settings/SettingsContext';
import { ParentStatusShape } from '../ParentStatusMark';
import type { ParentStatus } from '../guide';
import { SUMMARY_TEXT as T, buildSummary, preferenceLines, type LearningSummary, type SummaryList, type SummarySkill } from './buildSummary';
import '../grownups.css';
import './summary.css';

/** Lines left to write on in 老師、治療師的觀察. */
const NOTE_LINES = 5;

/** Words on the paper: it is for adults, so no zhuyin beside them (like the story sheet's 給大人：答案). */
function P({ children }: { children: string }) {
  return <Zh noZhuyin>{children}</Zh>;
}

function SkillSection({ id, title, none, list, mark }: { id: string; title: string; none: string; list: SummaryList<SummarySkill>; mark: ParentStatus }) {
  return (
    <section className="sum-sec" aria-labelledby={id}>
      <h3 id={id} className="sum-h">
        <P>{title}</P>
      </h3>
      {list.items.length ? (
        <ul className="sum-list">
          {list.items.map((s) => (
            <li key={s.id}>
              <ParentStatusShape status={mark} size={16} />
              <span className="sum-list__name">
                <P>{s.name}</P>
              </span>
              {s.date && (
                <span className="sum-list__date">
                  <P>{s.date}</P>
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="sum-soft">
          <P>{none}</P>
        </p>
      )}
      {list.more && (
        <p className="sum-soft">
          <P>{list.more}</P>
        </p>
      )}
    </section>
  );
}

/** The page that prints. Headings start at h2 (the screen's h1 is the page title, not printed). */
export function SummarySheet({ summary, prefs }: { summary: LearningSummary; prefs: string[] | null }) {
  return (
    <article className="sum-sheet" aria-labelledby="sum-title">
      <div className="sum-head">
        <div>
          <h2 id="sum-title" className="sum-title">
            <P>{T.title}</P>
          </h2>
          <p className="sum-sub">
            <P>{T.subtitle}</P>
          </p>
        </div>
        <div className="sum-fill">
          {[T.child, T.date].map((label) => (
            <p key={label} className="sum-fill__line">
              <P>{label}</P>
              <span className="sum-blank" />
            </p>
          ))}
        </div>
      </div>
      <p className="sum-period">
        <P>{summary.period}</P>
      </p>

      <div className="sum-pair">
        <SkillSection id="sum-mastered" title={T.mastered} none={T.masteredNone} list={summary.mastered} mark="can" />
        <SkillSection id="sum-learning" title={T.learning} none={T.learningNone} list={summary.learning} mark="learning" />
      </div>

      <section className="sum-sec" aria-labelledby="sum-hints">
        <h3 id="sum-hints" className="sum-h">
          <P>{T.hints}</P>
        </h3>
        {summary.hints.items.length ? (
          <>
            <p className="sum-soft">
              <P>{T.hintsLead}</P>
            </p>
            <ul className="sum-hints">
              {summary.hints.items.map((h) => (
                <li key={h.id}>
                  <span className="sum-list__name">
                    <P>{h.name}</P>
                  </span>
                  {h.where && (
                    <span className="sum-hints__where">
                      <P>{h.where}</P>
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {summary.hints.more && (
              <p className="sum-soft">
                <P>{summary.hints.more}</P>
              </p>
            )}
          </>
        ) : (
          <p className="sum-soft">
            <P>{T.hintsNone}</P>
          </p>
        )}
      </section>

      <section className="sum-sec" aria-labelledby="sum-acts">
        <h3 id="sum-acts" className="sum-h">
          <P>{T.activities}</P>
        </h3>
        <p className="sum-soft">
          <P>{T.activitiesLead}</P>
        </p>
        <div className="sum-groups">
          {summary.activities.groups.map((g) => (
            <div key={g.strand || 'other'} className="sum-group">
              <h4 className="sum-group__title">
                {g.strand && (
                  <span className="sum-letter num" aria-hidden="true">
                    {g.strand}
                  </span>
                )}
                <P>{g.title}</P>
              </h4>
              <ul className="sum-acts">
                {g.activities.map((a) => (
                  <li key={a.id} className={a.trial ? 'is-trial' : undefined}>
                    <span className="sum-list__name">
                      <P>{a.name}</P>
                    </span>
                    {a.days && (
                      <span className="sum-list__date">
                        <P>{a.days}</P>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {summary.activities.more && (
          <p className="sum-soft">
            <P>{summary.activities.more}</P>
          </p>
        )}
      </section>

      {prefs && (
        <section className="sum-sec" aria-labelledby="sum-prefs">
          <h3 id="sum-prefs" className="sum-h">
            <P>{T.prefs}</P>
          </h3>
          <p className="sum-soft">
            <P>{T.prefsLead}</P>
          </p>
          <p className="sum-prefs">
            <P>{prefs.length ? prefs.join('、') : T.prefsNone}</P>
          </p>
        </section>
      )}

      <section className="sum-sec sum-notes" aria-labelledby="sum-notes">
        <h3 id="sum-notes" className="sum-h">
          <P>{T.notes}</P>
        </h3>
        <p className="sr-only">
          <P>留白，給老師、治療師手寫。</P>
        </p>
        <div className="sum-lines" aria-hidden="true">
          {Array.from({ length: NOTE_LINES }, (_, i) => (
            <span key={i} className="sum-line" />
          ))}
        </div>
      </section>

      <div className="sum-foot">
        {T.footer.map((line) => (
          <p key={line}>
            <P>{line}</P>
          </p>
        ))}
      </div>
    </article>
  );
}

export function SummaryPage() {
  const { progress } = useProgress();
  const { settings } = useSettings();
  // off every time the page opens: listing preferences is the parent's choice
  const [withPrefs, setWithPrefs] = useState(false);
  const summary = useMemo(() => buildSummary(progress), [progress]);
  const prefs = withPrefs ? preferenceLines(settings) : null;

  return (
    <div className="stack-lg sum-page">
      <div className="gu-intro no-print">
        <h1>
          <Zh>給老師、治療師看的一頁</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>把孩子在這台裝置上的學習紀錄整理成一頁，可以印出來或存成 PDF，和老師、治療師見面的時候參考。</Zh>
        </p>
        <p className="muted">
          <Zh>紀錄只存在這台裝置；要不要印、給誰看，都由你決定。這一頁沒有分數、百分比和排名，也不和別人比。網站不知道孩子的名字，名字和日期請印出來以後自己寫。</Zh>
        </p>
      </div>

      {summary.empty ? (
        // no page to print: printing now gives this note, never an empty sheet
        <section className="panel gu-empty" aria-labelledby="sum-empty-title">
          <h2 id="sum-empty-title">
            <Zh>還沒有紀錄</Zh>
          </h2>
          <p>
            <Zh>孩子在這台裝置上玩過以後，這一頁才會有內容。現在印出來只會是一張空白的紙，所以先不放列印。</Zh>
          </p>
          <LinkButton to="/grownups/together" label="這週一起玩" iconAfter="arrow-right" variant="secondary" />
        </section>
      ) : (
        <>
          <div className="panel sum-options no-print">
            <Switch
              label="列出使用的偏好"
              description="例如注音、朗讀、大按鈕。預設不列出，要不要讓別人知道由你決定。"
              checked={withPrefs}
              onChange={setWithPrefs}
            />
            <div className="row">
              <Button label="列印這一頁" icon="print" variant="primary" size="lg" onClick={() => window.print()} />
              <span className="muted">
                <Zh>A4 直印一頁，黑白印也看得清楚。想存成 PDF，在列印視窗的印表機選「另存為 PDF」。</Zh>
              </span>
            </div>
          </div>
          <p className="muted no-print">
            <Zh>下面就是印出來的樣子：</Zh>
          </p>
          <div className="sum-paper">
            <SummarySheet summary={summary} prefs={prefs} />
          </div>
        </>
      )}
    </div>
  );
}
