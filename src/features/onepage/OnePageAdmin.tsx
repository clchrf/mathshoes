// 一題一頁 in the grown-ups corner (/grownups/one-page): paste a worksheet or
// open a PDF / text file, check how it was split, then give it to the child
// or print it. Everything happens in this browser; nothing is uploaded.
// The tool only splits and lays out. Changing a problem's words is the
// grown-up's own choice (the textareas below), never the tool's.
import { useId, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Zh } from '../../components/zhuyin/ZhuyinText';
import { Button, LinkButton } from '../../components/accessibility/Button';
import { missingReadings } from '../../components/zhuyin/annotate';
import { cleanText, splitProblems } from '../../engine/onepage/split';
import { EMPTY_SET, MAX_PROBLEMS, MAX_SOURCE_CHARS, clearSet, loadSet, restartPlace, saveSet, type OnePageSet } from './store';
import '../grownups/grownups.css';
import './onepage.css';

interface Item {
  id: number;
  text: string;
}

type Status = { kind: 'busy' | 'ok' | 'problem'; text: string } | null;

/** React keys for the problem boxes, so merging or deleting never mixes them up. */
let nextId = 0;
const toItems = (problems: string[]): Item[] => problems.map((text) => ({ id: nextId++, text }));

export function OnePageAdmin() {
  const [saved] = useState(loadSet);
  const [source, setSource] = useState(saved.source);
  const [items, setItems] = useState<Item[]>(() => toItems(saved.problems));
  const [status, setStatus] = useState<Status>(null);
  const [confirm, setConfirm] = useState<null | 'replace' | 'delete'>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const ids = useId();

  /** Every change is saved at once (this browser only). */
  const commit = (nextSource: string, nextItems: Item[]) => {
    setSource(nextSource);
    setItems(nextItems);
    const set: OnePageSet = { source: nextSource, problems: nextItems.map((i) => i.text) };
    saveSet(set);
  };

  const splitNow = (text: string) => {
    const problems = splitProblems(text).slice(0, MAX_PROBLEMS);
    commit(text, toItems(problems));
    restartPlace();
    setConfirm(null);
    return problems.length;
  };

  const onSplit = () => {
    if (items.length && confirm !== 'replace') {
      setConfirm('replace');
      return;
    }
    const n = splitNow(source);
    setStatus(n ? { kind: 'ok', text: `分成 ${n} 題了。請看一看下面分得對不對。` } : { kind: 'problem', text: '沒有找到題目。請確定上面有貼上文字。' });
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // the same file can be opened again
    if (!file) return;
    const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    const isText = /\.txt$/i.test(file.name) || file.type.startsWith('text/');
    if (!isPdf && !isText) {
      setStatus({ kind: 'problem', text: '這個檔案打不開。請選 PDF 或 .txt 文字檔。' });
      return;
    }
    try {
      let text: string;
      let note = '';
      if (isPdf) {
        setStatus({ kind: 'busy', text: '正在讀 PDF……' });
        const { readPdfText, MAX_PDF_BYTES, MAX_PDF_PAGES } = await import('./readPdf');
        if (file.size > MAX_PDF_BYTES) {
          setStatus({ kind: 'problem', text: '這個 PDF 太大了，打不開。可以只把需要的幾頁另存成新的 PDF 再試試。' });
          return;
        }
        const result = await readPdfText(await file.arrayBuffer());
        text = result.text;
        if (result.read < result.pages) note = `這個 PDF 有 ${result.pages} 頁，只讀了前 ${MAX_PDF_PAGES} 頁。`;
      } else {
        text = await file.text();
      }
      text = cleanText(text);
      if (!text) {
        setStatus({
          kind: 'problem',
          text: isPdf ? '這個 PDF 裡沒有讀得到的文字。它可能是掃描或拍照做成的（只有圖片），這種 PDF 讀不出來。' : '這個檔案裡沒有文字。',
        });
        return;
      }
      if (text.length > MAX_SOURCE_CHARS) {
        setStatus({ kind: 'problem', text: '這份文字太長了。請只放一份學習單的題目。' });
        return;
      }
      const n = splitNow(text);
      setStatus({ kind: 'ok', text: `讀好了，分成 ${n} 題。${note}請看一看下面分得對不對，字和數字有沒有讀錯。` });
    } catch {
      setStatus({ kind: 'problem', text: '這個檔案打不開。它可能壞了，或是有密碼保護。' });
    }
  };

  const edit = (id: number, text: string) => commit(source, items.map((i) => (i.id === id ? { ...i, text } : i)));
  const mergeUp = (k: number) => {
    const prev = items[k - 1];
    const merged = { ...prev, text: [prev.text.trim(), items[k].text.trim()].filter(Boolean).join('\n') };
    commit(source, [...items.slice(0, k - 1), merged, ...items.slice(k + 1)]);
  };
  const remove = (k: number) => commit(source, items.filter((_, j) => j !== k));
  const add = () => {
    commit(source, [...items, ...toItems([''])]);
    // the new box gets the focus, ready to type
    requestAnimationFrame(() => listRef.current?.querySelector<HTMLTextAreaElement>('li:last-child textarea')?.focus());
  };
  const removeAll = () => {
    clearSet();
    setSource(EMPTY_SET.source);
    setItems([]);
    setConfirm(null);
    setStatus({ kind: 'ok', text: '這份題目已經刪除了。' });
  };

  const problems = items.map((i) => i.text).filter((t) => t.trim());
  const allText = problems.join('\n');
  const missing = useMemo(() => missingReadings(allText), [allText]);

  return (
    <div className="stack-lg op-admin">
      <div className="gu-intro">
        <h1>
          <Zh>一題一頁</Zh>
        </h1>
        <p className="gu-lead">
          <Zh>把學習單的題目一題一題分開。孩子一次只看一題：字比較大、有注音、可以聽題目，也可以一頁一題印出來。</Zh>
        </p>
        <p className="gu-lead">
          <Zh>貼上的文字和打開的檔案都只在這台裝置的瀏覽器裡處理，不會上傳到任何地方。工具只負責分開和排版，不會改題目的字和數字。</Zh>
        </p>
      </div>

      <section className="panel stack" aria-labelledby={`${ids}-in`}>
        <h2 id={`${ids}-in`} className="gu-small-title">
          <Zh>放進題目</Zh>
        </h2>
        <label htmlFor={`${ids}-source`} className="op-label">
          <Zh>把題目貼在這裡</Zh>
        </label>
        <textarea
          id={`${ids}-source`}
          className="op-textarea op-textarea--source"
          rows={8}
          value={source}
          maxLength={MAX_SOURCE_CHARS}
          onChange={(e) => {
            commit(e.target.value, items);
            setConfirm(null);
          }}
          spellCheck={false}
        />
        <div className="row">
          <Button label="分成一題一題" variant="primary" disabled={!source.trim()} onClick={onSplit} />
          <Button label="打開 PDF" onClick={() => fileRef.current?.click()} />
          <input ref={fileRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" hidden onChange={onFile} data-testid="onepage-file" />
        </div>
        {confirm === 'replace' && (
          <div className="op-confirm" role="group" aria-label="換成新分好的題目">
            <p>
              <Zh>下面已經有分好的題目。要換成重新分好的題目嗎？下面改過的地方會不見。</Zh>
            </p>
            <div className="row">
              <Button label="換成新的" variant="primary" onClick={onSplit} />
              <Button label="不要換" variant="ghost" onClick={() => setConfirm(null)} />
            </div>
          </div>
        )}
        <p className="muted op-note">
          <Zh>只讀得出「有文字」的 PDF（可以選取、複製文字的那種）。掃描或拍照做成的 PDF 只有圖片，讀不出來。也可以打開 .txt 文字檔。</Zh>
        </p>
        <p className={`op-status ${status ? `op-status--${status.kind}` : ''}`} role="status">
          {status && <Zh>{status.text}</Zh>}
        </p>
      </section>

      {items.length > 0 && (
        <section className="stack" aria-labelledby={`${ids}-list`}>
          <h2 id={`${ids}-list`} className="gu-small-title">
            <Zh>分好的題目</Zh>
          </h2>
          <p className="gu-lead">
            <Zh>{`一共 ${problems.length} 題。分錯的地方可以合併、刪掉，或直接修改文字。要不要改，由大人決定；工具不會自己改題目。`}</Zh>
          </p>
          <ZhuyinNote missing={missing} />
          <ol className="op-edit-list list-plain" ref={listRef}>
            {items.map((item, k) => (
              <li key={item.id} className="panel panel--tight op-edit">
                <div className="op-edit__head">
                  <h3 id={`${ids}-p${item.id}`} className="op-edit__title">
                    <Zh>{`第 ${k + 1} 題`}</Zh>
                  </h3>
                  <div className="op-edit__actions">
                    <Button label="和上一題合併" icon="arrow-up" disabled={k === 0} onClick={() => mergeUp(k)} />
                    <Button label="刪掉這一題" icon="close" variant="ghost" onClick={() => remove(k)} />
                  </div>
                </div>
                <textarea
                  className="op-textarea"
                  aria-labelledby={`${ids}-p${item.id}`}
                  rows={Math.min(10, Math.max(2, item.text.split('\n').length + 1))}
                  value={item.text}
                  maxLength={4000}
                  onChange={(e) => edit(item.id, e.target.value)}
                  spellCheck={false}
                />
              </li>
            ))}
          </ol>
          <div>
            <Button label="加一題" icon="plus" onClick={add} disabled={items.length >= MAX_PROBLEMS} />
          </div>
        </section>
      )}

      {problems.length > 0 && (
        <section className="panel stack" aria-labelledby={`${ids}-use`}>
          <h2 id={`${ids}-use`} className="gu-small-title">
            <Zh>給孩子</Zh>
          </h2>
          <div className="row">
            <LinkButton to="/one-page" label="給孩子用" iconAfter="arrow-right" variant="primary" size="lg" />
            <LinkButton to="/grownups/one-page/print" label="印出來" icon="print" size="lg" />
          </div>
          <p className="muted op-note">
            <Zh>孩子的畫面一次只有一題，不會顯示還剩幾題，也不計時、不打分數。四個小步驟（讀題、圈數字、算、檢查）只給孩子自己勾，不會記錄下來。</Zh>
          </p>
        </section>
      )}

      {(items.length > 0 || source) && (
        <section className="panel stack" aria-labelledby={`${ids}-del`}>
          <h2 id={`${ids}-del`} className="gu-small-title">
            <Zh>刪除</Zh>
          </h2>
          {confirm === 'delete' ? (
            <div className="op-confirm" role="group" aria-label="刪除這份題目">
              <p>
                <Zh>確定要刪除這份題目嗎？貼上的文字和分好的題目都會從這台裝置刪掉。</Zh>
              </p>
              <div className="row">
                <Button label="刪除" variant="primary" onClick={removeAll} />
                <Button label="不要刪除" variant="ghost" onClick={() => setConfirm(null)} />
              </div>
            </div>
          ) : (
            <div>
              <Button label="刪除這份題目" icon="close" variant="ghost" onClick={() => setConfirm('delete')} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** Honest note about zhuyin: the dictionary only covers the characters the site itself uses. */
function ZhuyinNote({ missing }: { missing: string[] }) {
  return (
    <div className="panel panel--tight op-zhuyin-note">
      {missing.length > 0 ? (
        <>
          <p>
            <Zh>{`這 ${missing.length} 個字網站的注音字典裡沒有，孩子看到時旁邊不會有注音：`}</Zh>
          </p>
          <p className="op-missing" data-missing="">
            <Zh noZhuyin>{missing.join('、')}</Zh>
          </p>
          <p className="muted">
            <Zh>網站的注音字典只收網站自己用到的字。其他的字有注音，但是是電腦自動配的，破音字可能標錯，請大人看一下。</Zh>
          </p>
        </>
      ) : (
        <p className="muted">
          <Zh>每個字都有注音。注音是電腦自動配的，破音字可能標錯，請大人看一下。</Zh>
        </p>
      )}
    </div>
  );
}
