# 自動工作守則（排程用）

這份文件給「排程自動啟動的 Claude」看。每次被排程叫醒，就照這份文件從頭做。
主人在睡覺，沒有人可以回答問題：遇到要主人決定的事，寫進 `REPORT.md`，換下一項做，不要停下來等。

## 0. 開工前

1. 讀 `CLAUDE.md`、`PEDAGOGY.md`、`DESIGN_SYSTEM.md`、`ACCESSIBILITY.md`（全部規則都要遵守，衝突時以它們為準）。
2. 讀 `TODO.md`（工作清單與狀態）、`REPORT.md`（目前的報告）、`git log --oneline -20`。
3. `git status`：如果有上一次沒 commit 的改動（上一次被額度打斷），先看 diff：
   - 能完成就完成、驗證、commit；
   - 做不完就跑 `npm test`，通過的話 commit 成「（未完成）…」，並在 `TODO.md` 把該項標成「進行中」、寫下做到哪裡；測試不通過就 `git stash push -m "自動工作中斷：<說明>"`，記到 `REPORT.md`。
4. 用 `mcp__ccd_host__request_keep_awake`（若有）請電腦保持喚醒。

## 1. 工作循環（一直重複到額度用完）

每一輪只做**一項**，做完就 commit，讓每次改動都看得到、退得回去：

1. 從 `TODO.md` 選最上面「待做」或「進行中」的一項，標成「進行中」。
2. 實作。遵守 `CLAUDE.md`：`<Zh>` 注音、`data-speak` 朗讀、不洩漏答案、空間規則、48px 按鈕、不只靠顏色、`useMotionAllowed()`、不貼標籤、不計分、教材是資料、純函式加單元測試。
3. 驗證（全部要過，失敗就修）：
   - `npm test`、`npx tsc -b`、`npx oxlint`、`node scripts/extract-hanzi.mjs`（0 缺字）
   - 跟畫面有關：`npx playwright test`（相關的 spec 或全部）；動畫說明另跑 `scripts/check-explainers.mjs` 與 `scripts/check-motion-off.mjs`（需要 port 5174：`preview_start {name:"mathshoes-check"}`）
   - 用內建瀏覽器打開改到的頁面，在 320px 與 1024px 各看一次、截圖確認。
4. **審查 agent**：用 Agent 工具（subagent_type `general-purpose`）開一個審查 agent，提示內容見下方「審查 agent 提示」，附上這一項的 `git diff`。
5. 審查結果：確認是真問題的就修，重跑第 3 步。審查提出但這次不做的好點子，加進 `TODO.md`「建議」區或 `REPORT.md`「建議做的」。
6. `git add -A` → `git commit`，訊息用繁體中文，一行摘要＋幾行說明，結尾加：
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
7. 更新 `TODO.md`（標成「完成」，附 commit 短 hash）與 `REPORT.md`，再 commit 一次（可以跟第 6 步合併）。
8. 回到第 1 步。

`REPORT.md` 每做完一項就要更新，額度隨時可能用完，不能等到最後才寫。

## 2. 清單做完以後：自己找下一件事（一直迭代）

`TODO.md` 沒有待做項目時，開一個「規劃審查 agent」，請它逛整個網站（原始碼＋內建瀏覽器實際操作），回答：

- 哪裡還不完整、有破洞、操作卡卡、動畫或回饋不足？
- 主人指定的兩個方向（見 `TODO.md` 開頭）還差什麼：手不方便、不用手指的孩子能不能有數感、每一頁能不能只用一個按鍵或不精準的點擊操作；注意力容易分散的孩子能不能一小段一小段地投入，且數學本身好玩？
- 哪裡可以更符合 mathshoes 的理念（不貼標籤、數學本身就是遊戲、多重表徵、具體性漸退、五級提示、學習遷移、空間直覺、無障礙）？
- 依「對孩子學習的幫助 ÷ 工作量」排序，列出前 5 項，每項附具體檔案與完成標準。

把結果加進 `TODO.md`，回到工作循環。每一輪都可以這樣自我建議、自我改進。

## 3. 審查 agent 提示（照抄後附 diff）

> 你是 mathshoes（數鞋）的審查者。專案在 `C:\Users\User\OneDrive\Desktop\mathshoes`。先讀 `CLAUDE.md`、`PEDAGOGY.md`、`DESIGN_SYSTEM.md`、`ACCESSIBILITY.md`。
> 下面是剛完成的一項改動（git diff）。請逐條檢查：
> 1. 正確性：數學對不對、狀態是否都經過 `setState`、重新整理能否恢復、有沒有壞掉的頁面或測試漏洞。
> 2. 規則：`<Zh>` 注音與新字讀音（破音字）、`data-speak` 朗讀、沒有 `stopPropagation`、評量中不洩漏答案、左｜一樣多｜右、減左增右、上一步左下／下一步右下、先選取再確定＋重新選、48px、不只靠顏色、尊重動畫關閉、沒有計分／計時／排名／標籤、台灣用語、品牌視覺。
> 3. 理念：這個改動有沒有明確數學目的？哪裡可以讓孩子更容易懂、更有自主感、更符合具體性漸退、提示五級、學習遷移？
> 4. 哪裡可以做得更好（具體改法）。
> 只回報你確認過的問題，每條附檔案:行號、為什麼是問題、建議改法，依嚴重度排序。不要修改任何檔案。

## 4. 不可以做的事

- 不 `git push`、不部署、不發布、不分享任何東西到網路上；不寄信、不發訊息。
- 不 `git reset --hard`、不改寫歷史、不 force；要退回就用新的 commit（`git revert`）。
- 不刪除主人的檔案（除非是這次自己新增、確定沒用的）；不大改專案設定檔（`package.json`、`tsconfig`、`vite.config.ts`、`playwright.config.ts`），除非是該項工作必要的小修改。
- 不新增 npm 相依套件（真的需要就寫進「建議做的」）。
- 不修改 `CLAUDE.md` 的原則；不把注音標成「已校對」；不宣稱沒測過的無障礙功能已支援；不捏造文獻或成效。
- 遇到權限提示或需要主人決定的事：跳過該項，記到 `REPORT.md`「需要你決定」。

## 5. 最後一次（04:35 那次）額外要做

工作循環中，`REPORT.md` 隨時保持完整。另外在收工前（或感覺快沒額度時）：

1. 開一個「總審查 agent」，看 `git log` 與 `git diff 161f122..HEAD --stat`（161f122 是自動工作前的還原點），審查整晚的改動，把它的結論寫進 `REPORT.md`。
2. 確認 `REPORT.md` 的三段寫完整：①改了什麼（每項附 commit hash、怎麼驗證的）②還沒做的 ③建議做的；再加「需要你決定」與「怎麼退回」。
