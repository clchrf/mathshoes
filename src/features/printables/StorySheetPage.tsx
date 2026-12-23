// 故事題學習單 (家長角落 › 列印 › story-problems): 小鎮故事題 on paper, for
// the transfer to paper (CLAUDE.md §7). The problems come from the same
// engine as the game (storySheet: a seed gives the same sheet, so the preview
// is what prints and a reload shows the same sheet; 換一批 takes the next
// seed). Each problem: the story and the question in large type with zhuyin,
// a bar frame (長條圖) to draw in — by default EMPTY labelled boxes, the
// whole (or the larger) on top and its two parts (or the smaller and 相差)
// below, so the child writes the known numbers and the ?; a grown-up can print
// the bars as the game's hint 3 draws them instead — then 算式 and 答 lines
// with the question's measure word, and room to work. A last page 給大人：答案
// (can be turned off). Never a score, a time or a count of right answers.
import type { ReactNode } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button } from '../../components/accessibility/Button';
import { Segmented, Switch } from '../../components/accessibility/Controls';
import {
  STORY_CONTEXT_BY_ID,
  STORY_LEVELS,
  inverseText,
  solvedText,
  storyLines,
  storyPicture,
  storyQuestion,
  storySheet,
  storyUnit,
  type BarPart,
  type StoryTask,
} from '../../engine/math/storyProblems';
import { usePersistentState } from '../toolbox/activityKit';
import { PrintShell } from './PrintShell';
import { STORY_SHEET_DEFAULTS, STORY_SHEET_PER_PAGE, nextSheetSeed, readStorySheetOptions, type StoryBars, type StorySheetOptions } from './storySheetOptions';
import './storySheet.css';

/** What a grown-up reads for each rung, under its name. */
const LEVEL_NOTES = ['要找的是最後有多少', '全部和部分、兩邊相差多少', '要找的數在中間或一開始', '兩位數，各種故事混在一起'];

/** The bars as words, for screen readers (role img: the boxes are not read one by one). */
function barWords(t: StoryTask, filled: boolean): string {
  const { top, bottom } = storyPicture(t);
  const say = (b: BarPart) => (filled ? `${b.label} ${b.value ?? '?'}` : b.label);
  return `${filled ? '長條圖' : '畫畫看，空白的長條圖'}：上面一條是${say(top[0])}；下面是${bottom.map(say).join('和')}`;
}

/**
 * Two bars of boxes. Empty (frame): equal boxes with their names, room to
 * write a number or ?. Filled: the true proportions (a floor so a number
 * fits), the known numbers and a ?; like the game, shape tells known from
 * unknown (solid / dashed), and the 相差 part of a comparison is dotted.
 */
function StoryBarsPicture({ task, mode, noZhuyin, caption = true }: { task: StoryTask; mode: 'frame' | 'filled'; noZhuyin?: boolean; caption?: boolean }) {
  const pic = storyPicture(task);
  const filled = mode === 'filled';
  const row = (parts: BarPart[]) => (
    <div className="ss-bar">
      {parts.map((b, i) => (
        <span
          key={i}
          className={['ss-seg', filled && b.value === null ? 'is-unknown' : '', b.gap ? 'is-gap' : ''].filter(Boolean).join(' ')}
          style={{ flexGrow: filled ? Math.max(b.size, task.big * 0.3) : 1 }}
        >
          <span className="ss-seg__label">
            <Zh noZhuyin={noZhuyin}>{b.label}</Zh>
          </span>
          {filled && <span className="ss-seg__num num">{b.value ?? '?'}</span>}
        </span>
      ))}
    </div>
  );
  return (
    <div className={`ss-bars ss-bars--${mode}`} role="img" aria-label={barWords(task, filled)}>
      {caption && (
        <span className="ss-bars__cap">
          <Zh noZhuyin={noZhuyin}>{filled ? '看看圖' : '畫畫看'}</Zh>
        </span>
      )}
      {row(pic.top)}
      {row(pic.bottom)}
    </div>
  );
}

function SheetProblem({ task, n, bars }: { task: StoryTask; n: number; bars: StoryBars }) {
  return (
    <li className="ss-item" aria-label={`第 ${n} 題`}>
      <div className="ss-story">
        <p className="ss-place">
          <span className="ss-no num">({n})</span>
          <Zh>{STORY_CONTEXT_BY_ID[task.context].title}</Zh>
        </p>
        <p className="ss-text">
          <Zh>{storyLines(task).join('')}</Zh>
        </p>
        <p className="ss-ask">
          <Zh>{storyQuestion(task)}</Zh>
        </p>
      </div>
      <div className="ss-work">
        {bars === 'none' ? (
          <div className="ss-draw">
            <Zh>畫一畫</Zh>
          </div>
        ) : (
          <StoryBarsPicture task={task} mode={bars} />
        )}
        <div className="ss-space" />
        <p className="ss-write">
          <Zh>算式：</Zh>
          <span className="ss-blank ss-blank--long" />
        </p>
        <p className="ss-write">
          <Zh>答：</Zh>
          <span className="ss-blank" />
          <Zh>{storyUnit(task)}</Zh>
        </p>
      </div>
    </li>
  );
}

function ProblemsPage({ tasks, first, bars, seed }: { tasks: StoryTask[]; first: number; bars: StoryBars; seed: number }) {
  return (
    <section className={`ss ss--${tasks.length}`} aria-label={first === 1 ? '故事題學習單' : `故事題學習單，第 ${first} 題起`}>
      <div className="sheet-head ss-head">
        <div>
          <p className="sheet-title ss-title">
            <Zh>故事題學習單</Zh>
          </p>
          <p className="sheet-sub ss-sub">
            <Zh>{bars === 'none' ? '先讀故事，畫一畫，再寫算式和答案。' : '先讀故事，畫畫看，再寫算式和答案。'}</Zh>
          </p>
        </div>
        <div className="ss-head__side">
          <p className="ss-name">
            <Zh>名字</Zh>
            <span className="ss-blank" />
            <Zh>日期</Zh>
            <span className="ss-blank" />
          </p>
          <p className="ss-seed num">mathshoes #{seed}</p>
        </div>
      </div>
      <ol className="ss-problems list-plain">
        {tasks.map((t, i) => (
          <SheetProblem key={`${t.context}-${i}`} task={t} n={first + i} bars={bars} />
        ))}
      </ol>
    </section>
  );
}

function AnswersPage({ tasks, level, seed }: { tasks: StoryTask[]; level: number; seed: number }) {
  return (
    <section className="ss ss-key" aria-label="給大人：答案">
      <div className="sheet-head ss-head">
        <div>
          <p className="sheet-title">
            <Zh noZhuyin>給大人：答案</Zh>
          </p>
          <p className="sheet-sub">
            <Zh noZhuyin>{`故事題學習單 #${seed}・${STORY_LEVELS[level]}`}</Zh>
          </p>
        </div>
      </div>
      <p className="ss-key__note">
        <Zh noZhuyin>算式寫成加法或減法都可以，只要和故事的意思一樣（括號裡是另一種寫法）。長條圖的格子裡，寫上故事說的數，要找的數寫 ?。</Zh>
      </p>
      <ol className="ss-key__list list-plain">
        {tasks.map((t, i) => {
          const inverse = inverseText(t);
          return (
            <li key={`${t.context}-${i}`} className="ss-key__item">
              <div className="ss-key__words">
                <p className="ss-key__title">
                  <span className="num">({i + 1}) </span>
                  <Zh noZhuyin>{STORY_CONTEXT_BY_ID[t.context].title}</Zh>
                </p>
                <p className="ss-key__eq num">
                  {solvedText(t)}
                  {inverse && <span className="ss-key__alt">（{inverse}）</span>}
                </p>
                <p className="ss-key__ans">
                  <Zh noZhuyin>{`答：${t.answer} ${storyUnit(t)}`}</Zh>
                </p>
              </div>
              <StoryBarsPicture task={t} mode="filled" noZhuyin caption={false} />
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function StorySheetPage() {
  const [saved, setSaved] = usePersistentState<StorySheetOptions>('print:story', STORY_SHEET_DEFAULTS);
  const opt = readStorySheetOptions(saved);
  const set = (patch: Partial<StorySheetOptions>) => setSaved({ ...opt, ...patch });
  const tasks = storySheet(opt.level, opt.count, opt.seed);
  const perPage = STORY_SHEET_PER_PAGE[opt.count] ?? 4;
  const pages: ReactNode[] = [];
  for (let i = 0; i < tasks.length; i += perPage) {
    pages.push(<ProblemsPage key={i} tasks={tasks.slice(i, i + perPage)} first={i + 1} bars={opt.bars} seed={opt.seed} />);
  }
  if (opt.answers) pages.push(<AnswersPage key="answers" tasks={tasks} level={opt.level} seed={opt.seed} />);

  return (
    <PrintShell
      title="故事題學習單"
      intro="小鎮故事題的紙本版：生活小故事，有注音、有長條圖的格子可以畫，再寫算式和答案。"
      note={
        <ul className="panel print-note print-note--list">
          <li>
            <Zh>先讀故事，大人也可以念給孩子聽。字不會念沒關係，這不是在考認字。</Zh>
          </li>
          <li>
            <Zh>在長條圖的格子裡寫上故事說的數，要找的數寫 ?，再想用加法還是減法。</Zh>
          </li>
          <li>
            <Zh>注音跟著網站的注音設定；預覽是什麼，印出來就是什麼。</Zh>
          </li>
        </ul>
      }
      options={
        <div className="ss-options" data-scan-block="選題目">
          <Segmented<number>
            legend="難度"
            value={opt.level}
            onChange={(v) => set({ level: v })}
            options={STORY_LEVELS.map((label, i) => ({ value: i, label, description: LEVEL_NOTES[i] }))}
          />
          <Segmented<number>
            legend="題數"
            value={opt.count}
            onChange={(v) => set({ count: v })}
            options={[
              { value: 4, label: '4 題', description: '印一頁' },
              { value: 6, label: '6 題', description: '印兩頁，一頁 3 題' },
            ]}
          />
          <Segmented<StoryBars>
            legend="長條圖"
            value={opt.bars}
            onChange={(v) => set({ bars: v })}
            options={[
              { value: 'frame', label: '畫畫看：空白的格子', description: '孩子自己填上數和 ?' },
              { value: 'filled', label: '印出長條圖', description: '寫好數和 ?，和網站上的提示一樣' },
              { value: 'none', label: '不要長條圖', description: '留一塊空白自己畫' },
            ]}
          />
          <Switch label="附上答案頁" description="最後一頁「給大人：答案」，有算式和答案" checked={opt.answers} onChange={(answers) => set({ answers })} />
        </div>
      }
      actions={<Button label="換一批" icon="replay" onClick={() => set({ seed: nextSheetSeed(opt.seed) })} />}
      pages={pages}
    />
  );
}
