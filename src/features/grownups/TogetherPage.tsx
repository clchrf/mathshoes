// 這週一起玩: three offline play ideas, picked from the child's current skills
// (guide.ts › weeklyIdeas), and every idea grouped by strand below.
import { useMemo, useState } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
// a strand whose skills are all planned waits until its first activity ships (skills.ts MAP_STAGES)
import { MAP_STAGES as STAGES } from '../../curriculum/skills/skills';
import { useProgress } from '../progress/ProgressContext';
import { hasRecords, ideasIn, learningNow, strandTitle, weeklyIdeas } from './guide';
import type { PlayIdea } from './content/playIdeas';
import './grownups.css';

function IdeaCard({ idea, headingLevel = 'h2', idPrefix }: { idea: PlayIdea; headingLevel?: 'h2' | 'h3'; idPrefix: string }) {
  const H = headingLevel;
  const id = `${idPrefix}-${idea.id}`;
  return (
    <article className="gu-idea" aria-labelledby={id}>
      <p className="gu-idea__strand">
        <span className="gu-strand-tag num">{idea.strand}</span>
        <Zh>{strandTitle(idea.strand)}</Zh>
      </p>
      <H id={id} className="gu-idea__title">
        <Zh>{idea.title}</Zh>
      </H>
      <p className="gu-idea__materials">
        <span className="gu-idea__key">
          <Zh>準備：</Zh>
        </span>
        <Zh>{idea.materials}</Zh>
      </p>
      <ol className="gu-idea__steps">
        {idea.steps.map((s) => (
          <li key={s}>
            <Zh>{s}</Zh>
          </li>
        ))}
      </ol>
      <p className="gu-idea__say">
        <span className="gu-idea__key">
          <Zh>可以這樣說：</Zh>
        </span>
        <Zh>{`「${idea.say}」`}</Zh>
      </p>
    </article>
  );
}

export function TogetherPage() {
  const { progress } = useProgress();
  const records = progress.skills;
  const [now] = useState(() => Date.now());
  const ideas = useMemo(() => weeklyIdeas(records, now), [records, now]);
  const learning = learningNow(records, 3);
  const why = hasRecords(records)
    ? learning.length
      ? `這三個點子跟著孩子最近在學的：${learning.map((s) => s.name).join('、')}。`
      : '這三個點子跟著孩子接下來可以試的內容挑。'
    : '還沒有紀錄，先從數數、規律和拆開合起來開始。';

  return (
    <div className="stack-lg gu-together">
      <div className="gu-intro">
        <h1>
          <Zh>這週一起玩</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>不用螢幕，用家裡的東西就能玩。每個點子玩五到十分鐘就好，孩子想再玩就再玩一次。點子每個星期一換一次。</Zh>
        </p>
        <p className="muted">
          <Zh>{why}</Zh>
        </p>
      </div>

      <div className="gu-ideas">
        {ideas.map((idea) => (
          <IdeaCard key={idea.id} idea={idea} idPrefix="week" />
        ))}
      </div>

      <section className="stack" aria-labelledby="all-ideas">
        <h2 id="all-ideas">
          <Zh>所有的點子</Zh>
        </h2>
        <p className="muted">
          <Zh>照九條學習路線排好，想玩哪一個都可以。</Zh>
        </p>
        <div className="gu-disclosures">
          {STAGES.map((st) => (
            <details key={st.id} className="gu-disclosure">
              <summary data-speak={st.title} data-speak-kind="ui">
                <span className="gu-strand-tag num">{st.id}</span>
                <Zh>{st.title}</Zh>
              </summary>
              <div className="gu-disclosure__body gu-ideas gu-ideas--compact">
                {ideasIn(st.id).map((idea) => (
                  <IdeaCard key={idea.id} idea={idea} headingLevel="h3" idPrefix="all" />
                ))}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
