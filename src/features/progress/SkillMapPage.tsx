import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton } from '../../components/accessibility/Button';
import { FrogSays } from '../../components/branding/Brand';
// planned skills stay off the map until their activity ships (skills.ts MAP_SKILLS)
import { MAP_SKILLS as SKILLS, MAP_STAGES as STAGES } from '../../curriculum/skills/skills';
import { LESSONS } from '../../curriculum/lessons';
import { skillStatus } from '../../engine/assessment/skillStatus';
import { useProgress } from './ProgressContext';
import { StatusMark, StatusShape, STATUS_ORDER } from './StatusMark';
import { SKILL_STATUS_LABELS } from '../../engine/assessment/skillStatus';
import './pages.css';

export function SkillMapPage() {
  const { progress } = useProgress();
  return (
    <main id="main" className="page stack-lg">
      <h1>
        <Zh>能力探索地圖</Zh>
      </h1>
      <FrogSays mood="default" size={64}>
        {'這張地圖記錄你探索過的數學。它不是成績，也不會跟別人比較。答錯一次不代表不懂，跳過的題目只是還沒有資料。'}
      </FrogSays>

      <section aria-labelledby="legend-title" className="panel">
        <h2 id="legend-title" className="h-small">
          <Zh>圖示說明</Zh>
        </h2>
        <ul className="status-legend list-plain">
          {STATUS_ORDER.map((s) => (
            <li key={s}>
              <StatusShape status={s} />
              <Zh>{SKILL_STATUS_LABELS[s]}</Zh>
            </li>
          ))}
        </ul>
      </section>

      {STAGES.map((stage) => {
        const skills = SKILLS.filter((s) => s.stage === stage.id);
        const lessons = LESSONS.filter((l) => l.skillIds.some((id) => id.startsWith(stage.id)));
        return (
          // 摺疊區塊: every stage starts closed, so the page is a short list of
          // stage names; opening one (tap, Enter, or going in while scanning)
          // shows its skills and lessons.
          <details key={stage.id} className="panel skill-stage" data-scan-block={stage.title}>
            <summary className="stage-head" data-speak={stage.title} data-speak-kind="ui">
              <span className="stage-head__badge num" aria-hidden="true">
                {stage.id}
              </span>
              <h2 id={`stage-${stage.id}`}>
                <Zh>{stage.title}</Zh>
              </h2>
              <span className="muted skill-stage__about">
                <Zh>{stage.description}</Zh>
              </span>
            </summary>
            <div className="stack skill-stage__body">
              <ul className="skill-list list-plain">
                {skills.map((sk) => (
                  <li key={sk.id} className="skill-row" data-speak={`${sk.name}：${SKILL_STATUS_LABELS[skillStatus(progress.skills[sk.id])]}`} data-speak-kind="content">
                    <div className="skill-row__text">
                      <span className="skill-row__name">
                        <Zh>{sk.name}</Zh>
                      </span>
                      <span className="muted">
                        <Zh>{sk.description}</Zh>
                      </span>
                    </div>
                    <StatusMark status={skillStatus(progress.skills[sk.id])} />
                  </li>
                ))}
              </ul>
              {lessons.length > 0 && (
                <div className="row">
                  {lessons.map((l) => (
                    <LinkButton key={l.id} to={`/learn/${l.id}`} label={l.title} variant="secondary" iconAfter="arrow-right" />
                  ))}
                </div>
              )}
            </div>
          </details>
        );
      })}
    </main>
  );
}
