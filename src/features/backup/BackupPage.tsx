// 紀錄備份和搬家 (/grownups/backup, behind 大人確認): save this device's
// records to a file, or load a file saved on another device. Everything
// happens in this browser; the file is never uploaded. Loading shows what the
// file holds and asks before anything on this device changes.
import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button } from '../../components/accessibility/Button';
import {
  MAX_FILE_BYTES,
  applyBackup,
  backupFileName,
  backupText,
  buildBackup,
  downloadText,
  forgetLoaded,
  markLoaded,
  readBackup,
  readFileText,
  reloadApp,
  wasLoaded,
  type LoadedBackup,
} from './backup';
import { PROBLEM_TEXT, summaryLines, type Problem } from './words';
import { useProfiles } from '../profiles/ProfilesContext';
import '../grownups/grownups.css';
import './backup.css';

type Saved = { kind: 'ok'; name: string; big: boolean } | { kind: 'failed' } | null;

export function BackupPage() {
  const ids = useId();
  // 大人示範 keeps nothing, so there is nothing of its own to save, and a file
  // must not land over a child unseen: both wait until the demo ends.
  const { mode, shared, children, endDemo } = useProfiles();
  const [saved, setSaved] = useState<Saved>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [pending, setPending] = useState<LoadedBackup | null>(null);
  const [loaded] = useState(wasLoaded);
  const fileRef = useRef<HTMLInputElement>(null);
  const loadButton = useRef<HTMLButtonElement>(null);
  const summaryTitle = useRef<HTMLHeadingElement>(null);
  const loadedNote = useRef<HTMLParagraphElement>(null);

  // after the reload: say it once, calmly, and start reading there
  useEffect(() => {
    if (!loaded) return;
    forgetLoaded();
    loadedNote.current?.focus();
  }, [loaded]);

  // the summary is where to read next
  useEffect(() => {
    if (pending) summaryTitle.current?.focus();
  }, [pending]);

  const onDownload = () => {
    const now = Date.now();
    const text = backupText(buildBackup(now));
    const name = backupFileName(now);
    if (!downloadText(text, name)) {
      setSaved({ kind: 'failed' });
      return;
    }
    setSaved({ kind: 'ok', name, big: new Blob([text]).size > MAX_FILE_BYTES });
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // the same file can be chosen again
    if (!file) return;
    setPending(null);
    setProblem(null);
    if (file.size > MAX_FILE_BYTES) {
      setProblem('too-big');
      return;
    }
    let text: string;
    try {
      text = await readFileText(file);
    } catch {
      setProblem('unreadable');
      return;
    }
    const result = readBackup(text);
    if (result.ok) setPending(result.backup);
    else setProblem(result.problem);
  };

  const cancel = () => {
    setPending(null);
    loadButton.current?.focus();
  };

  const replace = () => {
    if (!pending) return;
    if (!applyBackup(pending)) {
      setPending(null);
      setProblem('write-failed');
      loadButton.current?.focus();
      return;
    }
    markLoaded();
    reloadApp();
  };

  return (
    <div className="stack-lg backup">
      <div className="gu-intro">
        <h1>
          <Zh>紀錄備份和搬家</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>學習紀錄只存在這台裝置的瀏覽器裡。換手機、換平板，或是清除瀏覽器資料以前，可以先把紀錄存成一個檔案，再到另一台裝置載入。</Zh>
        </p>
      </div>

      {mode === 'demo' && (
        <section className="panel stack" aria-labelledby={`${ids}-demo`}>
          <h2 id={`${ids}-demo`} className="gu-small-title">
            <Zh>現在是大人示範</Zh>
          </h2>
          <p>
            <Zh>示範時做的事不會存下來，所以這裡不能下載紀錄檔，也不能載入紀錄檔。結束示範以後，就可以存孩子們的紀錄或載入檔案。</Zh>
          </p>
          <div className="row">
            <Button label="結束示範" icon="close" onClick={endDemo} />
          </div>
        </section>
      )}

      {loaded && (
        <p className="backup__note backup__note--ok" role="status" tabIndex={-1} ref={loadedNote}>
          <Zh>紀錄已經載入了。這台裝置現在用的是檔案裡的紀錄，孩子可以接著玩。</Zh>
        </p>
      )}

      {mode !== 'demo' && (
        <>
          <section className="panel stack" aria-labelledby={`${ids}-save`}>
            <h2 id={`${ids}-save`} className="gu-small-title">
              <Zh>存成檔案</Zh>
            </h2>
            <p>
              <Zh>檔案裡是這台裝置上的學習紀錄和學習設定。數鞋不會把它上傳到任何地方，它只會存在你存的地方（通常是「下載」資料夾）。</Zh>
            </p>
            {shared && (
              <p>
                <Zh>{`這台裝置有 ${children.length} 個孩子：檔案裡是每個孩子的紀錄和設定，載入以後每個孩子都在（還是選同一隻小動物）。`}</Zh>
              </p>
            )}
            <p>
              <Zh>請把它當成個人文件收好，只在自己的裝置之間搬，不要傳給不認識的人。</Zh>
            </p>
            <div className="row">
              <Button label="下載紀錄檔" icon="box" variant="primary" onClick={onDownload} />
            </div>
            <div role="status">
              {saved?.kind === 'ok' && (
                <p className="backup__note backup__note--ok">
                  <Zh>{`已經存成「${saved.name}」。`}</Zh>
                </p>
              )}
              {saved?.kind === 'ok' && saved.big && (
                <p className="backup__note backup__note--problem">
                  <Zh>這個檔案比較大，之後可能沒有辦法載入。可以先在一題一頁刪掉用不到的題目，再存一次。</Zh>
                </p>
              )}
              {saved?.kind === 'failed' && (
                <p className="backup__note backup__note--problem">
                  <Zh>這個瀏覽器沒有辦法存檔案。可以換一個瀏覽器試試。</Zh>
                </p>
              )}
            </div>
          </section>

          <section className="panel stack" aria-labelledby={`${ids}-load`}>
            <h2 id={`${ids}-load`} className="gu-small-title">
              <Zh>從檔案載入</Zh>
            </h2>
            <p>
              <Zh>在新的裝置打開數鞋，到這裡選剛剛存的紀錄檔。載入以前會先告訴你檔案裡有什麼，你確定了才會換。</Zh>
            </p>
            <div className="row">
              <Button ref={loadButton} label="從檔案載入" icon="unbox" onClick={() => fileRef.current?.click()} />
              {/* hidden: the big button above opens it (keyboard and switch scanning reach the button) */}
              <input ref={fileRef} type="file" accept=".json,application/json,.txt,text/plain" hidden onChange={onFile} data-testid="backup-file" />
            </div>
            <div role="status">
              {problem && (
                <p className="backup__note backup__note--problem">
                  <Zh>{PROBLEM_TEXT[problem]}</Zh>
                </p>
              )}
            </div>
            {pending && (
              <div className="backup__confirm" role="group" aria-labelledby={`${ids}-sum`}>
                <h3 id={`${ids}-sum`} className="backup__confirm-title" tabIndex={-1} ref={summaryTitle}>
                  <Zh>這個紀錄檔裡有</Zh>
                </h3>
                <ul className="backup__summary">
                  {summaryLines(pending.summary, pending.skipped).map((line) => (
                    <li key={line}>
                      <Zh>{line}</Zh>
                    </li>
                  ))}
                </ul>
                <p className="backup__warn">
                  <Zh>
                    {shared
                      ? '要換成這個檔案的紀錄嗎？這台裝置上現在每個孩子的學習紀錄都會被換掉，不能復原。'
                      : '要換成這個檔案的紀錄嗎？這台裝置上現在的學習紀錄會被換掉，不能復原。'}
                  </Zh>
                </p>
                <p>
                  <Zh>想留著現在的紀錄，可以先按上面的「下載紀錄檔」存一份。</Zh>
                </p>
                <div className="row backup__choices">
                  <Button label="不要換" icon="close" variant="ghost" onClick={cancel} />
                  <Button label="換成這個檔案的紀錄" icon="check" variant="primary" onClick={replace} />
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
