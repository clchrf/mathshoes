import { Zh } from '../../components/zhuyin/ZhuyinText';
import { LinkButton } from '../../components/accessibility/Button';
import { FrogSays } from '../../components/branding/Brand';
import { SKILLS, STAGES } from '../../curriculum/skills/skills';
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
          <section key={stage.id} className="panel stack" aria-labelledby={`stage-${stage.id}`} data-scan-block={stage.title}>
            <div className="stage-head">
              <span className="stage-head__badge num" aria-hidden="true">
                {stage.id}
              </span>
              <div>
                <h2 id={`stage-${stage.id}`}>
                  <Zh>{stage.title}</Zh>
                </h2>
                <p className="muted">
                  <Zh>{stage.description}</Zh>
                </p>
              </div>
            </div>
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
          </section>
        );
      })}
    </main>
  );
}
