// 今晚的數學故事: one short story a night, three questions (小小｜中等｜大一點).
// The grown-up reads, the child answers. /grownups/stories shows tonight's
// story; /grownups/stories/:storyId shows any other one.
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton } from '../../components/accessibility/Button';
import { CAST_BY_ID } from '../../components/characters/cast';
import { STORIES, STORY_BY_ID, STORY_LEVELS, type Story } from './content/stories';
import { storyFor, strandTitle } from './guide';
import './grownups.css';

const storyPath = (s: Story) => `/grownups/stories/${s.id}`;

function StoryCard({ story, tonight }: { story: Story; tonight: boolean }) {
  const host = CAST_BY_ID[story.cast];
  const Host = host.Component;
  return (
    <article className="gu-story" aria-labelledby="story-title">
      <div className="gu-story__head">
        <Host size={64} mood="default" />
        <div>
          <p className="gu-story__kicker">
            <Zh>{tonight ? `今晚的故事・${story.place}` : story.place}</Zh>
          </p>
          <h2 id="story-title" className="gu-story__title">
            <Zh>{story.title}</Zh>
          </h2>
        </div>
      </div>
      <p className="gu-story__text">
        <Zh speak>{story.text}</Zh>
      </p>
      <p className="gu-story__strands muted">
        <Zh>{`會用到：${story.strands.map((s) => `${s} ${strandTitle(s)}`).join('、')}`}</Zh>
      </p>
      <ol className="gu-questions list-plain">
        {STORY_LEVELS.map((lv) => {
          const q = story.questions[lv.id];
          return (
            <li key={lv.id} className={`gu-question gu-question--${lv.id}`}>
              <p className="gu-question__level">
                <span className="gu-question__badge">
                  <Zh>{lv.label}</Zh>
                </span>
                <span className="muted">
                  <Zh>{lv.ages}</Zh>
                </span>
              </p>
              <p className="gu-question__q">
                <Zh speak>{q.q}</Zh>
              </p>
              <details className="gu-answer">
                <summary data-speak="看答案" data-speak-kind="ui">
                  <Zh>看答案</Zh>
                </summary>
                <p>
                  <Zh>{q.a}</Zh>
                </p>
              </details>
            </li>
          );
        })}
      </ol>
    </article>
  );
}

export function StoriesPage() {
  const { storyId } = useParams();
  const [tonight] = useState(() => storyFor(Date.now()));
  const story = (storyId && STORY_BY_ID[storyId]) || tonight;
  const missing = Boolean(storyId && !STORY_BY_ID[storyId]);
  const i = STORIES.indexOf(story);
  const prev = STORIES[(i - 1 + STORIES.length) % STORIES.length];
  const next = STORIES[(i + 1) % STORIES.length];

  return (
    <div className="stack-lg gu-stories">
      <div className="gu-intro">
        <h1>
          <Zh>今晚的數學故事</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>大人念故事，念完選一題問孩子。選孩子覺得剛剛好的那一題就好，不用每一題都問。</Zh>
        </p>
        <p className="muted">
          <Zh>答不出來也沒關係，可以一起用手指、豆子或畫圖想。問問孩子「你是怎麼想的？」，聽他說說看。</Zh>
        </p>
      </div>

      {missing && (
        <p className="panel" role="status">
          <Zh>找不到這個故事，先念今晚的故事吧。</Zh>
        </p>
      )}

      <StoryCard story={story} tonight={story === tonight} />

      <div className="gu-pager">
        <LinkButton to={storyPath(prev)} label="上一個故事" icon="arrow-left" variant="secondary" />
        <LinkButton to={storyPath(next)} label="下一個故事" iconAfter="arrow-right" variant="secondary" />
      </div>

      <section className="panel stack gu-evidence" aria-labelledby="why-stories">
        <h2 id="why-stories" className="gu-small-title">
          <Zh>為什麼要一起說數學故事</Zh>
        </h2>
        <p>
          <Zh>
            美國一項有 587 位一年級孩子參加的隨機分組研究（Berkowitz 等，2015，Science）發現：家長和孩子一起用平板上的數學小故事題，學年結束時孩子的數學進步比較多；平常比較擔心數學的家長，他們的孩子進步最明顯。也有學者重新分析資料，認為這份證據沒有那麼強（Frank，2016）。
          </Zh>
        </p>
        <p>
          <Zh>數鞋的故事是我們自己寫的，效果還沒有被研究驗證。</Zh>
        </p>
      </section>

      <section className="stack" aria-labelledby="all-stories">
        <h2 id="all-stories">
          <Zh>所有的故事</Zh>
        </h2>
        <ul className="gu-story-list list-plain">
          {STORIES.map((s) => (
            <li key={s.id}>
              <Link className="gu-story-list__link" to={storyPath(s)} aria-current={s === story ? 'page' : undefined} data-speak={s.title} data-speak-kind="ui">
                <Zh>{s.title}</Zh>
                <span className="gu-story-list__place">
                  <Zh>{s === tonight ? `${s.place}・今晚` : s.place}</Zh>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
