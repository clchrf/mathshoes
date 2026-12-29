import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { UiIcon } from '../../components/icons/UiIcon';
import { pickAssigned } from '../../world/assigned';
import { availableActivities } from '../world/available';
import { loadAssigned } from '../world/assignedStore';
import { storyFor } from './guide';
import { GROWNUPS_SECTIONS, sectionTo } from './sections';
import './grownups.css';

/** 家長角落 hub: one honest paragraph and a card for each section. */
export function GrownupsHome() {
  const [tonight] = useState(() => storyFor(Date.now()));
  // a small neutral note for grown-ups: what 今天的冒險 starts with now (大人指定練習)
  const [assigned] = useState(() => pickAssigned(loadAssigned(), availableActivities()).map((a) => a.name));
  return (
    <div className="stack-lg gu-home">
      <div className="gu-intro">
        <h1>
          <Zh>家長角落</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>數鞋是給 3～8 歲孩子玩數學的地方：數量、比多少、合起來和拆開、十個一包、規律和空間。</Zh>
        </p>
        <p className="gu-lead">
          <Zh>它不打分數、不排名，也不能用來判斷孩子的能力。學習紀錄只存在這台裝置，不需要帳號。</Zh>
        </p>
      </div>
      <ul className="gu-cards list-plain" aria-label="家長角落的地方">
        {GROWNUPS_SECTIONS.filter((s) => s.path).map((s) => {
          const title = s.title ?? s.label;
          const extra = s.path === 'stories' ? `今晚：${tonight.title}` : s.path === 'assign' && assigned.length ? `現在指定：${assigned.join('、')}` : null;
          return (
            <li key={s.path}>
              <Link className="gu-card" to={sectionTo(s)} data-speak={`${title}。${s.description}`} data-speak-kind="ui">
                <span className="gu-card__icon">
                  <UiIcon name={s.icon} size={26} />
                </span>
                <span className="gu-card__title">
                  <Zh>{title}</Zh>
                </span>
                <span className="gu-card__desc">
                  <Zh>{s.description}</Zh>
                </span>
                {extra && (
                  <span className="gu-card__extra">
                    <Zh>{extra}</Zh>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
