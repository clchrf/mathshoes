// 孩子在學什麼 (家長角落 › learning). The skill map rewritten for parents:
// nine strands A–I, each skill in plain words, what the RECORD says
// (還沒玩到｜正在學｜已經能自己做), where it is practised in the child's
// world, and what usually comes next. No scores, percents or comparisons.
import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton } from '../../components/accessibility/Button';
// planned skills stay off the map until their activity ships (skills.ts MAP_SKILLS)
import { MAP_SKILLS as SKILLS, MAP_STAGES as STAGES } from '../../curriculum/skills/skills';
import type { Skill } from '../../curriculum/types';
import { TRIAL_NOTE, activityPath, recommendable } from '../../world/activities';
import { WORLD_PLACE_BY_ID } from '../../world/places';
import { useProgress } from '../progress/ProgressContext';
import { activitiesFor, comesNext, hasRecords, learningNow, parentStatus, readyNext, statusDetail, strandTitle } from './guide';
import { SKILL_GUIDE, STRAND_GUIDE } from './content/skillGuide';
import { ParentStatusMark, ParentStatusShape } from './ParentStatusMark';
import { PARENT_STATUS_LABELS, type ParentStatus } from './guide';
import './grownups.css';

const LEGEND: ParentStatus[] = ['none', 'learning', 'can'];

/**
 * Where a skill is practised. A 試用中 activity (not reviewed yet) says so here,
 * in the grown-ups corner only; `suggest` lists reviewed activities only, for
 * the 最近正在學／接下來可以試 suggestions.
 */
function ActivityLinks({ skillId, max = 4, suggest = false }: { skillId: string; max?: number; suggest?: boolean }) {
  const all = activitiesFor(skillId);
  const acts = (suggest ? recommendable(all) : all).slice(0, max);
  if (!acts.length) return null;
  return (
    <>
      {acts.map((a, i) => {
        const label = `${a.name}（${WORLD_PLACE_BY_ID[a.placeId]?.name ?? ''}${a.trial ? `，${TRIAL_NOTE}` : ''}）`;
        return (
          <Fragment key={a.id}>
            {/* The 、 goes inside this item's text, so <Zh> glues it to the last
                character and a wrapped line never starts with punctuation. */}
            <Link className="gu-link" to={activityPath(a)} data-speak={label} data-speak-kind="ui">
              <Zh>{i < acts.length - 1 ? `${label}、` : label}</Zh>
            </Link>
          </Fragment>
        );
      })}
    </>
  );
}

function SkillCard({ skill, records }: { skill: Skill; records: ReturnType<typeof useProgress>['progress']['skills'] }) {
  const obs = records[skill.id];
  const next = comesNext(skill.id);
  const hasActs = activitiesFor(skill.id).length > 0;
  return (
    <li className="gu-skill" id={`skill-${skill.id}`}>
      <div className="gu-skill__head">
        <h3 className="gu-skill__name">
          <Zh>{skill.name}</Zh>
        </h3>
        <ParentStatusMark status={parentStatus(obs)} detail={statusDetail(obs)} />
      </div>
      <p className="gu-skill__desc">
        <Zh>{SKILL_GUIDE[skill.id] ?? skill.description}</Zh>
      </p>
      <p className="gu-skill__line">
        <span className="gu-skill__key">
          <Zh>在哪裡玩：</Zh>
        </span>
        {hasActs ? (
          <ActivityLinks skillId={skill.id} />
        ) : (
          <Link className="gu-link" to="/grownups/together" data-speak="這週一起玩" data-speak-kind="ui">
            <Zh>這週一起玩的點子</Zh>
          </Link>
        )}
      </p>
      {next.length > 0 && (
        <p className="gu-skill__line">
          <span className="gu-skill__key">
            <Zh>接下來通常是：</Zh>
          </span>
          <Zh>{next.map((s) => s.name).join('、')}</Zh>
        </p>
      )}
    </li>
  );
}

function Summary({ records }: { records: ReturnType<typeof useProgress>['progress']['skills'] }) {
  const now = learningNow(records);
  const next = readyNext(records);
  return (
    <section className="gu-summary" aria-labelledby="summary-title">
      <h2 id="summary-title" className="sr-only">
        <Zh>重點</Zh>
      </h2>
      <div className="gu-summary__col panel">
        <h3>
          <Zh>最近正在學</Zh>
        </h3>
        {now.length ? (
          <ul className="gu-summary__list list-plain">
            {now.map((s) => (
              <li key={s.id}>
                <span className="gu-summary__name">
                  <span className="gu-strand-tag num">{s.stage}</span>
                  <Zh>{s.name}</Zh>
                </span>
                <span className="gu-summary__meta">
                  <ActivityLinks skillId={s.id} max={2} suggest />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            <Zh>目前沒有正在學的紀錄。</Zh>
          </p>
        )}
      </div>
      <div className="gu-summary__col panel">
        <h3>
          <Zh>接下來可以試</Zh>
        </h3>
        {next.length ? (
          <ul className="gu-summary__list list-plain">
            {next.map((s) => (
              <li key={s.id}>
                <span className="gu-summary__name">
                  <span className="gu-strand-tag num">{s.stage}</span>
                  <Zh>{s.name}</Zh>
                </span>
                <span className="gu-summary__meta">
                  {recommendable(activitiesFor(s.id)).length ? (
                    <ActivityLinks skillId={s.id} max={2} suggest />
                  ) : (
                    <Link className="gu-link" to="/grownups/together" data-speak="這週一起玩" data-speak-kind="ui">
                      <Zh>這週一起玩的點子</Zh>
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            <Zh>先在正在學的地方多玩一玩。</Zh>
          </p>
        )}
      </div>
    </section>
  );
}

type Records = ReturnType<typeof useProgress>['progress']['skills'];

/** Open the strand a jump link (or the address #strand-X) points at. */
function openStrand(id: string) {
  const el = document.getElementById(id);
  if (el instanceof HTMLDetailsElement) el.open = true;
}

const STATUS_ORDER: ParentStatus[] = ['learning', 'can', 'none'];

/** "◐ 正在學 2 · ✓ 已經能自己做 3": counts in words, each with its shape. */
function StrandCounts({ stageId, records }: { stageId: string; records: Records }) {
  const skills = SKILLS.filter((s) => s.stage === stageId);
  const counts = STATUS_ORDER.map((st) => [st, skills.filter((s) => parentStatus(records[s.id]) === st).length] as const).filter(([, n]) => n > 0);
  return (
    <span className="gu-strand__counts">
      {counts.map(([st, n], i) => (
        <Fragment key={st}>
          {i > 0 && (
            <span className="gu-strand__sep" aria-hidden="true">
              ·
            </span>
          )}
          <span className="gu-strand__count">
            <ParentStatusShape status={st} size={18} />
            <Zh>{`${PARENT_STATUS_LABELS[st]} ${n}`}</Zh>
          </span>
        </Fragment>
      ))}
    </span>
  );
}

function countsText(stageId: string, records: Records): string {
  const skills = SKILLS.filter((s) => s.stage === stageId);
  return STATUS_ORDER.map((st) => [st, skills.filter((s) => parentStatus(records[s.id]) === st).length] as const)
    .filter(([, n]) => n > 0)
    .map(([st, n]) => `${PARENT_STATUS_LABELS[st]} ${n} 個`)
    .join('，');
}

/**
 * One strand as a native disclosure: works with keyboard and screen readers
 * without scripts. Closed by default, so a phone shows eight short lines.
 */
function StrandDetails({ stageId, records, open }: { stageId: Skill['stage']; records: Records; open: boolean }) {
  // Initial state only: after that the grown-up opens and closes it.
  const [initiallyOpen] = useState(open);
  const title = strandTitle(stageId);
  return (
    <details id={`strand-${stageId}`} className="gu-strand" open={initiallyOpen}>
      <summary className="gu-strand__summary" data-speak={`${title}。${countsText(stageId, records)}`} data-speak-kind="ui">
        <span className="gu-strand__badge num" aria-hidden="true">
          {stageId}
        </span>
        <span className="gu-strand__heading">
          <h2 id={`strand-title-${stageId}`}>
            <Zh>{title}</Zh>
          </h2>
          <StrandCounts stageId={stageId} records={records} />
        </span>
      </summary>
      <div className="gu-strand__body">
        <p className="muted">
          <Zh>{STRAND_GUIDE[stageId]}</Zh>
        </p>
        <ul className="gu-skills list-plain">
          {SKILLS.filter((s) => s.stage === stageId).map((s) => (
            <SkillCard key={s.id} skill={s} records={records} />
          ))}
        </ul>
      </div>
    </details>
  );
}

export function LearningPage() {
  const { progress } = useProgress();
  const records = progress.skills;
  // Open the strands where something is 正在學 (fixed at first render).
  const [openStrands] = useState(() => new Set(SKILLS.filter((s) => parentStatus(records[s.id]) === 'learning').map((s) => s.stage)));
  // Arriving with #strand-X in the address opens that strand too.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id.startsWith('strand-')) {
      openStrand(id);
      document.getElementById(id)?.scrollIntoView();
    }
  }, []);
  return (
    <div className="stack-lg gu-learning">
      <div className="gu-intro">
        <h1>
          <Zh>孩子在學什麼</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>數鞋把 3～8 歲的數學分成九條學習路線。這一頁用孩子在這台裝置上的紀錄，說說他正在學什麼、接下來通常是什麼。</Zh>
        </p>
        <p className="muted">
          <Zh>這是紀錄，不是成績：答錯一次不代表不懂，答對一次也不代表已經學會，跳過只是還沒有資料。使用注音、朗讀或大按鈕都不會被記錄。</Zh>
        </p>
        <ul className="gu-legend list-plain" aria-label="圖示說明">
          {LEGEND.map((s) => (
            <li key={s}>
              <ParentStatusShape status={s} />
              <Zh>{PARENT_STATUS_LABELS[s]}</Zh>
            </li>
          ))}
        </ul>
      </div>

      {hasRecords(records) ? (
        <>
          <Summary records={records} />
          <p className="gu-share">
            <Zh>要和老師、治療師分享時，可以把這些紀錄整理成一頁印出來：</Zh>
            <LinkButton to="/grownups/summary" label="給老師、治療師看的一頁" icon="page" variant="secondary" />
          </p>
        </>
      ) : (
        <section className="panel gu-empty" aria-labelledby="empty-title">
          <h2 id="empty-title">
            <Zh>還沒有紀錄</Zh>
          </h2>
          <p>
            <Zh>孩子在這台裝置上玩過以後，這裡會慢慢長出來。在那之前，可以從「這週一起玩」開始。</Zh>
          </p>
          <LinkButton to="/grownups/together" label="這週一起玩" iconAfter="arrow-right" variant="secondary" />
        </section>
      )}

      <nav className="gu-strand-index" aria-label="九條學習路線">
        <ul className="list-plain">
          {STAGES.map((st) => (
            <li key={st.id}>
              <a
                className="gu-strand-index__link"
                href={`#strand-${st.id}`}
                data-speak={st.title}
                data-speak-kind="ui"
                onClick={() => openStrand(`strand-${st.id}`)}
              >
                <span className="num">{st.id}</span>
                <Zh>{st.title}</Zh>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="gu-strands">
        {STAGES.map((stage) => (
          <StrandDetails key={stage.id} stageId={stage.id} records={records} open={openStrands.has(stage.id)} />
        ))}
      </div>
    </div>
  );
}
