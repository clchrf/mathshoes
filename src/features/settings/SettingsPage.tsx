// 設定 (家長角落 › settings). Four groups a grown-up can scan quickly:
// 孩子看得到的｜操作方式｜時間｜紀錄. Every option is a usage preference that
// anyone may use; none of them is recorded or lowers any record.
import { useState, type ReactNode } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button } from '../../components/accessibility/Button';
import { Segmented, Stepper, Switch } from '../../components/accessibility/Controls';
import { BallGroup } from '../../components/math/BallGroup';
import { Equation } from '../../components/math/Equation';
import { useSpeech } from '../../components/speech/SpeechProvider';
import { useProgress } from '../progress/ProgressContext';
import { clearExploreRun } from '../assessment/exploreRun';
import { useSettings } from './SettingsContext';
import { LIMITS, type MotionMode, type ScanMode, type SpeechMode, type ZhuyinMode } from './settingsModel';
import '../grownups/grownups.css';

const pct = (v: number) => `${Math.round(v * 100)}%`;

const SUPPORT_TEXT: Record<string, string> = {
  'zh-TW': '這台裝置有台灣華語的聲音。',
  'zh-other': '這台裝置有中文聲音，但不是台灣華語，念法可能不太一樣。',
  default: '這台裝置沒有中文聲音，朗讀可能念不出中文。',
  unsupported: '這個瀏覽器不能朗讀，其他功能都可以正常使用。',
  loading: '正在找可以用的聲音……',
};

const GROUPS: Array<{ id: string; title: string }> = [
  { id: 'set-child', title: '孩子看得到的' },
  { id: 'set-input', title: '操作方式' },
  { id: 'set-time', title: '時間' },
  { id: 'set-data', title: '紀錄' },
];

/** Live preview: every change shows here right away. */
function Preview() {
  return (
    <div className="gu-preview">
      <p className="gu-preview__text">
        <Zh speak>數一數，池塘裡有幾片荷葉？</Zh>
      </p>
      <div className="row">
        <span className="tray">
          <BallGroup count={3} size={32} />
        </span>
        <Equation text="3＋4＝7" size="md" />
      </div>
      <div className="row">
        <Button label="上一步" icon="arrow-left" />
        <Button label="下一步" variant="primary" iconAfter="arrow-right" />
      </div>
    </div>
  );
}

function Group({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="gu-set-group" aria-labelledby={id} id={`${id}-group`}>
      <div className="gu-set-group__head">
        <h2 id={id}>
          <Zh>{title}</Zh>
        </h2>
        {intro && (
          <p className="muted">
            <Zh>{intro}</Zh>
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <div className="panel stack gu-set-panel" role="group" aria-labelledby={id}>
      <h3 id={id}>
        <Zh>{title}</Zh>
      </h3>
      {children}
    </div>
  );
}

export function SettingsPage() {
  const { settings: s, update, reset } = useSettings();
  const { snapshot, say } = useSpeech();
  const { clearProgress } = useProgress();
  const [confirmClear, setConfirmClear] = useState(false);
  const [cleared, setCleared] = useState(false);

  return (
    <div className="stack-lg gu-settings">
      <div className="gu-intro">
        <h1>
          <Zh>設定</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>這些是每個人都可以用的使用方式，不會影響任何紀錄。改了以後馬上就會看到，設定只存在這台裝置。</Zh>
        </p>
        <nav className="gu-jump" aria-label="設定的分類">
          <ul className="list-plain">
            {GROUPS.map((g) => (
              <li key={g.id}>
                <a className="gu-jump__link" href={`#${g.id}-group`} data-speak={g.title} data-speak-kind="ui">
                  <Zh>{g.title}</Zh>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="gu-settings__layout">
        <div className="stack-lg">
          <Group id="set-child" title="孩子看得到的" intro="注音、朗讀、畫面和提示。">
            <Panel id="set-zhuyin" title="注音和文字">
              <Segmented<ZhuyinMode>
                legend="注音"
                value={s.zhuyinMode}
                onChange={(v) => update({ zhuyinMode: v })}
                options={[
                  { value: 'all', label: '全部都有注音' },
                  { value: 'hard', label: '只有難的字' },
                  { value: 'off', label: '不要注音' },
                ]}
              />
              <Stepper label="注音大小" value={s.zhuyinScale} {...LIMITS.zhuyinScale} format={pct} onChange={(v) => update({ zhuyinScale: v })} decreaseLabel="變小" increaseLabel="變大" />
              <Stepper
                label="注音粗細"
                value={s.zhuyinStroke}
                {...LIMITS.zhuyinStroke}
                format={(v) => String(Math.round(v / LIMITS.zhuyinStroke.step) + 1)}
                onChange={(v) => update({ zhuyinStroke: v })}
                decreaseLabel="變細"
                increaseLabel="變粗"
              />
              <Stepper label="文字大小" value={s.textScale} {...LIMITS.textScale} format={pct} onChange={(v) => update({ textScale: v })} decreaseLabel="變小" increaseLabel="變大" />
            </Panel>

            <Panel id="set-speech" title="朗讀">
              <p className="muted" role="status">
                <Zh>{SUPPORT_TEXT[snapshot.support] ?? ''}</Zh>
              </p>
              <Segmented<SpeechMode>
                legend="什麼時候朗讀"
                value={s.speechMode}
                onChange={(v) => update({ speechMode: v })}
                options={[
                  { value: 'all', label: '點什麼都念' },
                  { value: 'content', label: '念角色說的話、題目和數學', description: '預設：還不識字的孩子也聽得懂' },
                  { value: 'manual', label: '按喇叭才念' },
                  { value: 'off', label: '關閉朗讀' },
                ]}
              />
              <Stepper label="朗讀速度" value={s.speechRate} {...LIMITS.speechRate} format={pct} onChange={(v) => update({ speechRate: v })} decreaseLabel="變慢" increaseLabel="變快" />
              <Stepper label="朗讀音量" value={s.speechVolume} {...LIMITS.speechVolume} format={pct} onChange={(v) => update({ speechVolume: v })} decreaseLabel="變小聲" increaseLabel="變大聲" />
              {s.speechMode !== 'off' && snapshot.support !== 'unsupported' && (
                <div>
                  <Button label="試聽" icon="speaker" speak={false} onClick={() => say('你好，我是小青蛙。三加四等於七。', 'manual')} />
                </div>
              )}
              <Switch label="輕柔的音效" checked={s.soundEffects} onChange={(v) => update({ soundEffects: v })} description="完成時有一聲輕輕的聲音。答錯不會有聲音。" />
            </Panel>

            <Panel id="set-screen" title="畫面">
              <Switch label="讓畫面簡單一點" checked={s.focusMode} onChange={(v) => update({ focusMode: v })} description="上課時把上方的選單收起來，也不播動畫。" />
              <Switch label="更大的按鈕" checked={s.largeButtons} onChange={(v) => update({ largeButtons: v })} />
              <Switch label="更清楚的邊框" checked={s.highContrast} onChange={(v) => update({ highContrast: v })} description="加粗邊框和文字對比。" />
              <Segmented<MotionMode>
                legend="動畫"
                value={s.motion}
                onChange={(v) => update({ motion: v })}
                options={[
                  { value: 'auto', label: '跟著裝置設定' },
                  { value: 'on', label: '有動畫' },
                  { value: 'off', label: '不要動畫' },
                ]}
              />
            </Panel>

            <Panel id="set-learn" title="提示和步調">
              <Switch label="一步一步學" checked={s.stepByStep} onChange={(v) => update({ stepByStep: v })} description="一次只看一個小步驟。關掉的話，上課前可以先看全部步驟。" />
              <Segmented<1 | 2 | 3>
                legend="按「提示」的時候，先看到"
                value={s.hintStart}
                onChange={(v) => update({ hintStart: v })}
                options={[
                  { value: 1, label: '小提醒' },
                  { value: 2, label: '方法提示' },
                  { value: 3, label: '圖像提示' },
                ]}
              />
            </Panel>
          </Group>

          <Group id="set-input" title="操作方式" intro="手不方便、容易連按，或想用鍵盤、開關按鍵的時候。">
            <Panel id="set-scan" title="一個按鍵也能玩">
              <p className="muted">
                <Zh>{'畫面上的選項會一個一個亮起來（粗黑框加綠色外圈），也會照朗讀設定念出來。選到的就跟按下去一樣，還是要先選再按「確定」，也可以「重新選」。'}</Zh>
              </p>
              <Segmented<ScanMode>
                legend="怎麼亮起來"
                value={s.scanMode}
                onChange={(v) => update({ scanMode: v })}
                options={[
                  { value: 'off', label: '關閉' },
                  { value: 'keys', label: '用兩個按鍵' },
                  { value: 'auto', label: '自動輪流亮起' },
                ]}
              />
              {s.scanMode === 'keys' && (
                <p className="muted">
                  <Zh>{'空白鍵：亮到下一個。Enter 鍵：選這個。（Shift＋空白鍵：回到上一個）'}</Zh>
                </p>
              )}
              {s.scanMode === 'auto' && (
                <>
                  <p className="muted">
                    <Zh>{'亮光會自己往下走。按空白鍵或 Enter 鍵：選這個。'}</Zh>
                  </p>
                  <Stepper
                    label="每一個亮多久"
                    value={s.scanSeconds}
                    {...LIMITS.scanSeconds}
                    format={(v) => `${v} 秒`}
                    onChange={(v) => update({ scanSeconds: v })}
                    decreaseLabel="快一點"
                    increaseLabel="慢一點"
                  />
                </>
              )}
              <p className="muted">
                <Zh>{'這個功能已經用鍵盤模擬測試過，還沒有和真的開關按鍵或使用者一起測試。'}</Zh>
              </p>
            </Panel>

            <Panel id="set-tap" title="誤觸保護">
              <Switch
                label="不小心按兩下，只算一下"
                checked={s.tapGuard}
                onChange={(v) => update({ tapGuard: v })}
                description="按了一個按鈕以後，很快又按同一個按鈕的那一下不算；按別的按鈕照樣算。手比較容易抖、容易連按時可以打開。「咚」按鈕不受影響；要一直連按其他同一個按鈕時，可以把時間調短。"
              />
              {s.tapGuard && (
                <Stepper
                  label="多久以內不算"
                  value={s.tapGuardMs}
                  {...LIMITS.tapGuardMs}
                  format={(v) => `${(v / 1000).toFixed(1)} 秒`}
                  onChange={(v) => update({ tapGuardMs: v })}
                  decreaseLabel="短一點"
                  increaseLabel="長一點"
                />
              )}
              <p className="muted">
                <Zh>{'想要更好按，也可以一起打開「更大的按鈕」。用鍵盤按的不受影響。這個功能還沒有和小朋友一起試用過。'}</Zh>
              </p>
            </Panel>
          </Group>

          <Group id="set-time" title="時間" intro="數鞋不追求讓孩子多玩：一天玩一小段，然後去生活裡找數學。">
            <Panel id="set-daily" title="每天建議時間">
              <Stepper
                label="每天建議玩多久"
                value={s.dailyMinutes}
                {...LIMITS.dailyMinutes}
                format={(v) => `${v} 分鐘`}
                onChange={(v) => update({ dailyMinutes: v })}
                decreaseLabel="少一點"
                increaseLabel="多一點"
              />
              <p className="muted">
                <Zh>「今天的冒險」會照這個長度安排。預設是 15 分鐘，這裡適合由大人決定。</Zh>
              </p>
              <Switch
                label="時間到了提醒"
                checked={s.breakReminder}
                onChange={(v) => update({ breakReminder: v })}
                description="玩到這個時間，小青蛙會說『今天先到這裡，明天見』。只是提醒，不會鎖住，孩子還是可以選『我還想再玩一下』。"
              />
            </Panel>
            <Panel id="set-pieces" title="一小段一小段">
              <Switch
                label="一小段一小段學"
                checked={s.shortPieces}
                onChange={(v) => update({ shortPieces: v })}
                description="每做完 3 件事停一下，說說剛剛發現了什麼，再選要『再一小段』『換一個』還是『休息一下』。"
              />
            </Panel>
          </Group>

          <Group id="set-data" title="紀錄" intro="學習紀錄只存在這台裝置的瀏覽器裡，不會傳到網路上，也不需要帳號。">
            <div className="panel stack gu-set-panel">
              <div className="row">
                <Button label="設定改回預設" icon="replay" onClick={reset} />
                {!confirmClear ? (
                  <Button
                    label="清除學習紀錄"
                    icon="close"
                    variant="ghost"
                    onClick={() => {
                      setConfirmClear(true);
                      setCleared(false);
                    }}
                  />
                ) : null}
              </div>
              {confirmClear && (
                <div className="gu-confirm" role="alert">
                  <p>
                    <Zh>確定要清除嗎？玩過的活動、上過的課程和「孩子在學什麼」的紀錄都會刪掉，不能復原。設定會保留。</Zh>
                  </p>
                  <div className="row">
                    <Button label="取消" onClick={() => setConfirmClear(false)} />
                    <Button
                      label="確定清除"
                      variant="primary"
                      onClick={() => {
                        clearProgress();
                        clearExploreRun();
                        setConfirmClear(false);
                        setCleared(true);
                      }}
                    />
                  </div>
                </div>
              )}
              {cleared && (
                <p role="status">
                  <Zh>學習紀錄已經清除了。</Zh>
                </p>
              )}
            </div>
          </Group>
        </div>

        <aside className="gu-settings__aside" aria-labelledby="preview-title">
          <div className="panel stack gu-settings__aside-inner">
            <h2 id="preview-title">
              <Zh>預覽</Zh>
            </h2>
            <Preview />
          </div>
        </aside>
      </div>
    </div>
  );
}
