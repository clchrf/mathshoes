import { useEffect, useState, type ReactNode } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { Segmented, Stepper, Switch } from '../../components/accessibility/Controls';
import { BallGroup } from '../../components/math/BallGroup';
import { Equation } from '../../components/math/Equation';
import { useSpeech } from '../../components/speech/SpeechProvider';
import { useProgress } from '../progress/ProgressContext';
import { clearExploreRun } from '../assessment/exploreRun';
import { useSettings } from './SettingsContext';
import { VOICE_SAMPLE, VoicePicker } from './VoicePicker';
import { AdultGate } from '../grownups/AdultGate';
import { isGatePassed, rememberGate } from '../grownups/gate';
import { useProfiles } from '../profiles/ProfilesContext';
import { animalName } from '../profiles/profiles';
import { LIMITS, type MotionMode, type PieceSize, type ScanKeys, type ScanMode, type SpeechMode, type ZhuyinMode } from './settingsModel';
import '../progress/pages.css';

const pct = (v: number) => `${Math.round(v * 100)}%`;

const SUPPORT_TEXT: Record<string, string> = {
  'zh-TW': '這台裝置有台灣華語的聲音。',
  'zh-other': '這台裝置有中文聲音，但不是台灣華語，念法可能不太一樣。',
  default: '這台裝置沒有中文聲音，朗讀可能念不出中文。',
  unsupported: '這個瀏覽器不能朗讀，其他功能都可以正常使用。',
  loading: '正在找可以用的聲音……',
};

/** Live preview: every change above shows here right away. */
function Preview() {
  return (
    <div className="settings-preview" aria-label="預覽">
      <p className="settings-preview__text">
        <Zh speak>3 顆加 4 顆，一共是 7 顆。</Zh>
      </p>
      <div className="row">
        {/* the picture is the equation: 3 solid and 4 hollow-with-a-dot (the second group) */}
        <span className="tray">
          <BallGroup count={7} ringCount={4} size={32} groupLabel="3 顆圓球和 4 顆圓球" />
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

/**
 * One group of settings. The common ones start open; the others stay closed
 * until needed — except a group that already holds a changed setting, which
 * opens by itself so nothing that is turned on is hidden.
 */
type GrownupGroup = 'set-rest' | 'set-data';

function SettingsGroup({ id, title, open, children }: { id: string; title: string; open: boolean; children: ReactNode }) {
  return (
    <details className="panel settings-group" open={open || undefined} data-scan-block={title}>
      <summary data-speak={title} data-speak-kind="ui">
        <h2 id={id}>
          <Zh>{title}</Zh>
        </h2>
      </summary>
      <div className="stack settings-group__body">{children}</div>
    </details>
  );
}

export function SettingsPage() {
  const { settings: s, update, reset } = useSettings();
  const { snapshot, say } = useSpeech();
  const { clearProgress } = useProgress();
  // two or more children: settings and records are this child's own
  const { current, mode } = useProfiles();
  const who = current ? animalName(current.animal) : null;
  const [confirmClear, setConfirmClear] = useState(false);
  const [cleared, setCleared] = useState(false);
  // 休息提醒 and clearing records are for grown-ups (owner decision 2026-12-20);
  // every other setting is a child's own preference and stays open to them.
  const [grownup, setGrownup] = useState(isGatePassed);
  const [asking, setAsking] = useState<GrownupGroup | null>(null);
  const [backTo, setBackTo] = useState<GrownupGroup | null>(null);
  useEffect(() => {
    if (!backTo || asking) return;
    const summary = document.getElementById(backTo)?.closest('summary');
    summary?.scrollIntoView?.({ block: 'start' });
    summary?.focus();
  }, [backTo, asking]);

  // 設定改回預設 is the child's choice too, so it keeps the grown-up rest settings
  const resetOwn = () => {
    const { breakReminder, playMinutes, restMinutes } = s;
    reset();
    if (!grownup) update({ breakReminder, playMinutes, restMinutes });
  };

  if (asking) {
    const leave = (passed: boolean) => {
      if (passed) {
        rememberGate();
        setGrownup(true);
      }
      setBackTo(asking);
      setAsking(null);
    };
    return <AdultGate back={{ label: '回到學習設定', onClick: () => leave(false) }} onPass={() => leave(true)} />;
  }

  const askGrownup = (group: GrownupGroup) => (
    <>
      <p>
        <Zh>這裡請大人來設定。</Zh>
      </p>
      <div className="row">
        <Button label="請大人確認" icon="parent" onClick={() => setAsking(group)} />
      </div>
    </>
  );

  return (
    <main id="main" className="page stack-lg">
      <h1>
        <Zh>學習設定</Zh>
      </h1>
      <p className="muted">
        <Zh speak>這些是每個人都可以用的學習方式。選你覺得舒服的就好，改了以後馬上就會看到。</Zh>
      </p>
      {who && (
        <p className="muted">
          <Zh speak>{`這裡是${who}的設定，其他孩子的設定不會改變。`}</Zh>
        </p>
      )}

      <div className="settings-layout">
        <div className="stack-lg">
          <SettingsGroup id="set-zhuyin" title="注音和文字" open={true}>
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
          </SettingsGroup>

          <SettingsGroup id="set-speech" title="朗讀" open={true}>
            <p className="muted" role="status">
              <Zh>{SUPPORT_TEXT[snapshot.support] ?? ''}</Zh>
            </p>
            <Segmented<SpeechMode>
              legend="什麼時候朗讀"
              value={s.speechMode}
              onChange={(v) => update({ speechMode: v })}
              options={[
                { value: 'all', label: '點什麼都念' },
                { value: 'content', label: '只念題目和數學' },
                { value: 'manual', label: '按喇叭才念' },
                { value: 'off', label: '關閉朗讀' },
              ]}
            />
            <Stepper label="朗讀速度" value={s.speechRate} {...LIMITS.speechRate} format={pct} onChange={(v) => update({ speechRate: v })} decreaseLabel="變慢" increaseLabel="變快" />
            <Stepper label="朗讀音量" value={s.speechVolume} {...LIMITS.speechVolume} format={pct} onChange={(v) => update({ speechVolume: v })} decreaseLabel="變小聲" increaseLabel="變大聲" />
            <VoicePicker />
            {/* the voice list has its own 試聽 buttons; this one is for devices without a list */}
            {s.speechMode !== 'off' && snapshot.support !== 'unsupported' && snapshot.voices.length === 0 && (
              <div>
                <Button label="試聽" icon="speaker" speak={false} onClick={() => say(VOICE_SAMPLE, 'manual')} />
              </div>
            )}
            <Switch label="輕柔的音效" checked={s.soundEffects} onChange={(v) => update({ soundEffects: v })} description="按確定時有一聲輕輕的「收到了」，對或不對都一樣；完成時再一聲。沒有答錯的聲音。" />
          </SettingsGroup>

          <SettingsGroup id="set-screen" title="畫面和操作" open={true}>
            <Switch label="讓畫面簡單一點" checked={s.focusMode} onChange={(v) => update({ focusMode: v })} description="上課時把上方的選單收起來。" />
            <Switch label="更大的按鈕" checked={s.largeButtons} onChange={(v) => update({ largeButtons: v })} description="只有圖示的按鈕也會加上文字。" />
            <Switch label="按鈕之間空大一點" checked={s.buttonSpacing} onChange={(v) => update({ buttonSpacing: v })} description="按鈕和選項之間留更多空間，手一滑比較不會按到旁邊的。" />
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
          </SettingsGroup>

          <SettingsGroup id="set-scan" title="一個按鍵也能玩" open={s.scanMode !== 'off'}>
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
            {s.scanMode !== 'off' && (
              <Segmented<ScanKeys>
                legend="用哪些按鍵（給大人：選開關介面送出的按鍵）"
                value={s.scanKeys}
                onChange={(v) => update({ scanKeys: v })}
                options={[
                  { value: 'space-enter', label: '空白鍵和 Enter' },
                  { value: 'digits', label: '1 和 2' },
                  { value: 'arrows', label: '→ 和 Enter' },
                ]}
              />
            )}
            {s.scanMode === 'keys' && (
              <p className="muted">
                <Zh>
                  {s.scanKeys === 'digits'
                    ? '1：亮到下一個。2：選這個。3：回到上一個。'
                    : s.scanKeys === 'arrows'
                      ? '→：亮到下一個。Enter 鍵：選這個。←：回到上一個。'
                      : '空白鍵：亮到下一個。Enter 鍵：選這個。←：回到上一個。'}
                </Zh>
              </p>
            )}
            {s.scanMode === 'auto' && (
              <>
                <p className="muted">
                  <Zh>{s.scanKeys === 'digits' ? '亮光會自己往下走。按 1 或 2：選這個。' : s.scanKeys === 'arrows' ? '亮光會自己往下走。按 → 或 Enter 鍵：選這個。' : '亮光會自己往下走。按空白鍵或 Enter 鍵：選這個。'}</Zh>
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
          </SettingsGroup>

          <SettingsGroup id="set-tap" title="誤觸保護" open={s.tapGuard}>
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
          </SettingsGroup>

          <SettingsGroup id="set-learn" title="學習方式" open={false}>
            <Switch label="一步一步學" checked={s.stepByStep} onChange={(v) => update({ stepByStep: v })} description="一次只看一個小步驟。關掉的話，上課前可以先看全部步驟。" />
            <Switch label="一小段一小段學" checked={s.shortPieces} onChange={(v) => update({ shortPieces: v })} description={`每做完 ${s.pieceSize} 件事停一下，說說剛剛發現了什麼，再選要「再一小段」「換一個」還是「休息一下」。`} />
            {s.shortPieces && (
              <Segmented<PieceSize>
                legend="一小段要做幾件事（有些活動會照內容分段）"
                value={s.pieceSize}
                onChange={(v) => update({ pieceSize: v })}
                options={[
                  { value: 2, label: '2 件' },
                  { value: 3, label: '3 件' },
                  { value: 5, label: '5 件' },
                ]}
              />
            )}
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
          </SettingsGroup>

          <SettingsGroup id="set-rest" title="休息提醒" open={backTo === 'set-rest'}>
            <p className="muted">
              <Zh>玩一段時間後，小青蛙會提醒休息。只是提醒，孩子可以選擇再玩一下。</Zh>
            </p>
            {!grownup && (
              <p>
                <Zh>{s.breakReminder ? `現在：玩 ${s.playMinutes} 分鐘提醒休息。` : '現在：不提醒休息。'}</Zh>
              </p>
            )}
            {!grownup && askGrownup('set-rest')}
            {grownup && <Switch label="提醒休息" checked={s.breakReminder} onChange={(v) => update({ breakReminder: v })} />}
            {grownup && s.breakReminder && (
              <>
                <Stepper label="玩多久提醒" value={s.playMinutes} {...LIMITS.playMinutes} format={(v) => `${v} 分鐘`} onChange={(v) => update({ playMinutes: v })} decreaseLabel="少一點" increaseLabel="多一點" />
                <Stepper label="建議休息多久" value={s.restMinutes} {...LIMITS.restMinutes} format={(v) => `${v} 分鐘`} onChange={(v) => update({ restMinutes: v })} decreaseLabel="少一點" increaseLabel="多一點" />
              </>
            )}
          </SettingsGroup>

          <SettingsGroup id="set-data" title="學習紀錄" open={backTo === 'set-data'}>
            <p className="muted">
              <Zh>學習紀錄只存在這台裝置的瀏覽器裡，不會傳到網路上。</Zh>
            </p>
            <p className="muted">
              <Zh>要換手機或平板？可以先在家長角落把紀錄存成檔案，再到另一台裝置載入。</Zh>
            </p>
            <div className="row">
              <LinkButton to="/grownups/backup" label="紀錄備份和搬家" icon="box" />
            </div>
            {mode === 'demo' && (
              <p>
                <Zh>現在是大人示範：示範時做的事都不會記錄。</Zh>
              </p>
            )}
            <div className="row">
              <Button label="設定改回預設" icon="replay" onClick={resetOwn} />
              {grownup && !confirmClear && mode !== 'demo' ? (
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
            {!grownup && mode !== 'demo' && askGrownup('set-data')}
            {grownup && confirmClear && (
              <div className="confirm-box" role="alert">
                <p>
                  <Zh>
                    {who
                      ? `確定要清除${who}的學習紀錄嗎？${who}上過的課程、探險結果和能力地圖都會刪掉，不能復原。設定會保留，其他孩子的紀錄不會改變。`
                      : '確定要清除嗎？上過的課程、探險結果和能力地圖都會刪掉，不能復原。設定會保留。'}
                  </Zh>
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
                <Zh>{who ? `${who}的學習紀錄已經清除了。` : '學習紀錄已經清除了。'}</Zh>
              </p>
            )}
          </SettingsGroup>
        </div>

        <aside className="settings-aside" aria-labelledby="preview-title">
          <div className="panel stack settings-aside__inner">
            <h2 id="preview-title">
              <Zh>預覽</Zh>
            </h2>
            <Preview />
          </div>
        </aside>
      </div>
    </main>
  );
}
