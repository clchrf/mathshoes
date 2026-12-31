# mathshoes 數鞋

**學數學的一小步**

數鞋是一個免費、開放的台灣繁體中文數學自主學習網站，內容是 0～100 的數感與整數加減法。
它不追求讓孩子多花時間在網站上，而是幫每個孩子找到適合自己的數學學習方式。

- 沒有分數、排名、生命值或排行榜；預設不計時，只有孩子自己選的挑戰才可能計時，而且時間到不算錯。
- 注音、朗讀、大按鈕、簡單畫面都是**學習偏好**，每個人都可以用，也不會影響任何紀錄。
- 學習紀錄只存在瀏覽器的 `localStorage`，不需要帳號，不蒐集個人資料，沒有第三方追蹤。換手機或平板時，大人可以在家長角落把紀錄存成一個檔案，再到另一台裝置載入（見「紀錄備份和搬家」）。

開發守則見 [CLAUDE.md](CLAUDE.md)；教學設計見 [PEDAGOGY.md](PEDAGOGY.md)；視覺規範見 [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)；無障礙狀態見 [ACCESSIBILITY.md](ACCESSIBILITY.md)；文獻依據見 [EVIDENCE.md](EVIDENCE.md)；數鞋能力和 108 課綱（第一學習階段）、幼兒園教保活動課程大綱的對照見 [docs/CURRICULUM_MAP.md](docs/CURRICULUM_MAP.md)；台灣公開數學資源能不能用、要怎麼標示出處，見 [docs/OPEN_SOURCES.md](docs/OPEN_SOURCES.md)（網站上的說明在「關於數鞋 › 資料來源」）。

## 安裝與執行

需要 Node.js 20 以上。

```bash
npm install
npm run dev          # 開發伺服器 http://localhost:5173
npm run build        # 型別檢查 + 正式版建置到 dist/
npm run preview      # 預覽 dist/
```

## 測試

```bash
npm test                 # Vitest：數學、注音資料與覆蓋、適性探索、推薦、設定、語音、元件
npm run test:e2e         # Playwright：完整流程、6 種寬度、axe、注音與朗讀、截圖
npm run test:preview     # 建置後的網站：模擬手機（WebKit／Chromium）、慢速網路、第一個畫面、離線
npm run zhuyin:check     # 列出網站裡還沒有讀音的漢字
```

第一次跑 E2E 前要安裝瀏覽器：`npx playwright install chromium`。
E2E 會在 port 5199 自己開一個開發伺服器，截圖輸出到 `docs/screenshots/`。

## 網站結構

| 路徑 | 內容 |
| --- | --- |
| `/` | 池塘冒險（孩子的首頁）：小青蛙、出發（今天的冒險）、池塘地圖上的各個地方 |
| `/start` | 我喜歡的學習方式：學習偏好、出發去探險、各個入口 |
| `/place/:id`、`/today` | 池塘地圖上的地方（步道、螢火蟲夜空、熊熊倉庫、規律花園、小鎮、小鞋店）、今天的冒險 |
| `/explore` | 探險小任務：示範題 + 最多五題適性任務，推薦起點 |
| `/learn`、`/learn/:id` | 我的學習、課程（六階段流程、五級提示） |
| `/map` | 能力探索地圖（形狀＋文字，不用顏色區分） |
| `/town/:id` | 小鎮裡的地方：早餐店、鞋櫃整理、超市、公車站、生日派對、電梯（生活情境的數學）；`/town` 轉到 `/place/town` |
| `/lab` | 數學實驗室：自由操作，沒有對錯 |
| `/play/:id` | 數學本身就是玩法的遊戲（都放在池塘地圖的地方裡）；`/play` 轉到首頁 |
| `/tools` | 數學工具箱：十格板、數線、百數表、兩隻手、聽聲音數數、積木、直式運算板…… |
| `/print` | 紙本學習單（列印） |
| `/grownups/summary` | 家長角落：給老師、治療師看的一頁（一頁 A4 的學習摘要：學會的和日子、正在練習的、常用提示的地方、玩過的活動和天數；不放分數，偏好預設不列出） |
| `/settings` | 學習設定（即時預覽、清除紀錄） |
| `/grownups/assign` | 家長角落 › 指定今天的冒險（先通過大人確認）：選 1～2 個活動，每天排在孩子今天的冒險最前面，直到清除指定；一天不會變長，孩子的畫面只寫「練一練」（見 PEDAGOGY.md §8.5） |
| `/grownups/backup` | 家長角落 › 紀錄備份和搬家：把學習紀錄存成檔案、在另一台裝置載入（要先通過大人確認） |
| `/about` | 關於數鞋 |
| `/grownups/feedback` | 意見回饋：幫大人寫一封電子郵件給數鞋（頁尾、家長角落、關於數鞋都有連結；不用大人確認） |

課程：圓球數量探索、點數辨識、數量比較、數量守恆實驗室、數字小青蛙、數字組合實驗室、公平分配、十格板與湊十、十進位裝箱、百數表小青蛙、直式加法 28＋15、直式減法 42－17。

不靠手指的數感（每個人都能用的表徵，不是分類）：百數表（大按鈕走 1 或 10，走過的路留在畫面上）、兩隻手（用按鈕舉起畫裡的手指，和十格板對照）、聽聲音數數（聽「咚」或自己敲，和圓點、十格板對照）。這些設計的效果都是**尚未驗證的假設**。

設定裡的使用偏好（每個人都能用、都不影響紀錄）：
- **一小段一小段學**（預設開啟）：課程每 3 步停一下（小鎮和遊樂場較早的遊戲是每 3 輪，件數可在設定改成 2 或 5），說出剛剛發現了什麼，再選「休息一下｜動一動｜換一個｜再一小段」。是否幫助專注是假設。
- **一個按鍵也能玩**（預設關閉）：選項一個一個亮起，用一或兩個按鍵選取。只用鍵盤模擬測過，**尚未**和實體開關或真實使用者測試。
- **誤觸保護**（預設關閉）：很快地按兩下只算一下（0.3～1.5 秒）。只用模擬點擊測過。

幾個孩子一起用（家長角落 › 孩子和示範，大人確認後）：
- **兄弟姊妹或幾個學生用同一台裝置**：每個孩子選一隻小動物（不打名字，也不存名字、照片或年齡），學習紀錄、能力、今天的冒險和設定都分開存。有兩個以上的孩子時，打開網站會先問「誰要玩？」；孩子可以按頂列的小動物自己換人。只有一個孩子時什麼都不變（沿用原本的紀錄，不會問）。刪除一個孩子只刪他的紀錄。
- **大人示範（不會記錄）**：在孩子面前示範時用。從頭開始、用預設設定，做的每一件事都不會存下來（只在記憶體裡）；畫面最上面一直有「大人示範中，不會記錄」和「結束示範」。
- 只用 Chromium 和模擬輸入測過，**沒有和真實使用者測試**。

## 意見回饋（給試用的家長和老師）

網站頁尾、家長角落和「關於數鞋」都有「意見回饋」，打開 `/grownups/feedback`。它不用「大人確認」，因為它只是幫大人寫好一封信；頁尾只連到這一頁，孩子的畫面上沒有直接寄信的連結。

- **網站自己不送出任何東西**：沒有伺服器、沒有表單後端，也不用第三方服務。「用電子郵件寄出」是一個 `mailto:` 連結，由大人自己的電子郵件程式寄出；「複製內容」把同一封信複製起來，給沒有設定電子郵件程式的裝置（很多 Chromebook、學校的平板），頁面上也直接寫出收件地址。瀏覽器沒有 `navigator.clipboard`（例如舊的 Safari）或不允許複製時，會打開「看整封信」並把整封信選好，請大人用裝置上的「複製」。CSP 不用改。
- **寄出以前看得到全部內容**：大人自己寫的話（一開始有四個提示：孩子在哪裡卡住或不知道要按哪裡、哪裡讓孩子覺得有壓力或煩、注音或念法有錯的地方、其他想說的；沒寫的提示寄出時會拿掉，完全沒動的話提示會留著，可以在信裡再寫），加上「會一起附上的資料」，「看整封信」是一字不差的全文。大人寫的字只在這一頁，沒有存起來。
- **自動附上**：大人來這一頁以前孩子在的頁面（只有路徑，不含 `?` 後面的查詢字串和 `#`；只在這個分頁記得，`sessionStorage` 的 `mathshoes:v1:feedback-from`，`src/features/feedback/lastPage.ts`）、日期、網站版本（建置日期和 git commit 的前 7 碼，`vite.config.ts` 的 `buildId()`；只有意見回饋這一頁讀它）、粗略的裝置和瀏覽器（例如「iPad，Safari 17」，`src/features/feedback/device.ts`）、螢幕大小、注音和朗讀的設定、改過的設定、正在用的朗讀聲音。
- **不會附上**：學習紀錄、能力狀態、學到哪裡、玩過的活動清單、孩子的任何資料，也不讀 `localStorage` 裡設定以外的東西（單元測試放進學習紀錄和孩子資料，確定信裡沒有，也確定頁面只讀了設定）。頁面請大人不要寫孩子的名字、學校或任何診斷，也不要附上看得到孩子臉的照片。
- **長度**：`mailto:` 連結限制在 1800 個字元以內（舊的電子郵件程式放不下更長的）。中文一個字編碼後占 9 個字元，所以自動附上的資料加上提示已經用掉一大半，大概只剩六十個中文字的空間；寫得比較長時，連結裡只放前面一段並註明，頁面會請大人改用「複製內容」。
- **收件地址**只寫在 `src/config/contact.ts` 一個地方：是擁有者自己的 Gmail，擁有者要求放在網站上（2026-12）。要換地址只改那裡。
- **測試狀態**：單元測試（`src/features/feedback/feedback.test.tsx`）和 Playwright（`e2e/feedback.spec.ts`，Chromium：頁尾連結、內容、`mailto:` 連結、有剪貼簿和沒有剪貼簿時的複製、axe、320px、鍵盤）。只用模擬的操作測過，**還沒有**在真的 iOS 15 Safari、Chrome 87、沒有電子郵件程式的 Chromebook，或真的電子郵件程式上試過；程式沒有用這些瀏覽器不支援的功能（建置目標是 `safari15`、`chrome87`）。

## 原始碼

```
src/
  app/                 路由、版面、404、設計展示頁 /design
  components/
    zhuyin/            <Zh> 粗體右側注音、注音資料（core + extra/*.ts）
    speech/            唯一的語音管理器、點擊朗讀、SpeechScope
    accessibility/     Button、Stepper、Segmented、Switch、ChoiceGroup、Icon
    branding/          FrogMascot（五種表情）、Logo、FrogSays
    math/              BallGroup、TenFrame、NumberLine、BaseTen、Equation、ColumnMath
  curriculum/          課程資料、技能地圖、探險題庫、文獻清單
  engine/              純函式：數學、適性探索、技能紀錄、儲存
  features/            各頁面與互動元件（widgets）
  styles/              tokens.css（色彩、字級、使用者變數）與共用樣式
e2e/                   Playwright 測試
scripts/               注音缺字檢查、截圖等開發工具
```

## 新增一堂課

1. 新增 `src/curriculum/lessons/<id>.lesson.ts`，`export default` 一個 `Lesson`（型別在 `src/curriculum/types.ts`；可參考 `balls-explore.lesson.ts`）。檔案會自動被收錄。
2. 每一步（`instructionSteps`）指定 `phase`、`prompt`、`widget`（互動元件）或 `choice`（選擇題）、`goal`、五級 `hints`。同一個 `stateKey` 可以讓多個步驟共用同一個畫面狀態。
3. 選項依空間與數字順序排列，不打亂（`左邊｜一樣多｜右邊`、由小到大）。
4. 在 `evidenceReferences` 填 `EVIDENCE.md` 裡的編號；沒有依據的寫成假設，不可捏造。
5. 執行 `npm run zhuyin:check` 補上新字讀音，再跑 `npm test`（`validateLesson` 會檢查課程資料）。

## 新增互動元件

在 `src/features/learning/widgets/<Name>Widget.tsx` 匯出 `widgetType` 與 default 元件，就會自動註冊。
元件的所有狀態都要透過 `setState` 保存（這樣暫停、重新整理後可以回到原畫面），並遵守 `widgets/types.ts`：`hintLevel ≥ 3` 顯示圖像輔助、`≥ 4` 示範一部分；`mode: 'assessment'` 時不可揭露答案或總數。

## 新增動畫說明

在 `src/features/learning/explainers/<id>.explainer.tsx` 用 `export default` 匯出一個 `ExplainerDef`（`id`、`title`、`frames`），檔案會自動註冊。
再在課程步驟加上 `explainer: '<id>'`，該步驟就會出現「看動畫說明」按鈕。單元測試會檢查 id 是否存在。
目前已有的動畫說明：
- `counting`：一個一個數
- `make-ten`：湊十 8＋5
- `exchange-ten`：十個一換成一個十
- `jump-add`：加法往右跳（數字小青蛙）
- `jump-sub`：減法往左跳 8－3（數字小青蛙「往回跳」，做完這一步才出現）
- `borrow-ten`：不夠減，拆一個十 23－8（直式減法「拆一個十」）
- `pair-up`：一個對一個配對（數量比較「配對」）
- `conservation`：拉開了還是一樣多（數量守恆「圍成一圈」，先猜、檢查完才出現）
- `see-groups`：分組一眼看出 7＝5＋2（點數辨識「一邊五、一邊二」）
- `share-turns`：輪流一次給一片（公平分配「一次給一片」）
- `split-five`：5 的組合（數字組合「看看清單」，答完才出現）

課程步驟加上 `explainerAfter: true`，動畫說明就只在孩子做完這一步以後才出現，用在會直接說出這一步要孩子自己猜、自己發現的答案的說明。

`counting`、`make-ten`、`exchange-ten` 分別用在圓球數量探索、十格板與湊十、十進位裝箱與直式加法。

寫法與動畫積木見 `DESIGN_SYSTEM.md` 的「動態」。

開發用的檢查工具（開發伺服器要先在 port 5174 執行）：
- `npx playwright test e2e/explainers.spec.ts`：每一段動畫說明在 320px、動畫關閉時逐格檢查（不超出畫面、按鈕不重疊、字都有注音、直接顯示最後結果），也檢查「做完才出現」的說明不會提早出現。
- `node scripts/check-explainers.mjs`：檢查每段動畫說明在 320px 寬時，有沒有超出畫面或按鈕重疊。
- `node scripts/check-motion-off.mjs`：檢查動畫關閉時，每個畫面都直接顯示最後結果。
- `node scripts/shot-explainer.mjs <課程 id> <步驟序號> [寬度]`：截下每一格的畫面。
- `node scripts/shot-all-explainers.mjs [寬度] [課程 id 片段]`：直接開到每一段動畫說明所在的步驟，截下所有格（動畫關閉，所以每格都是最後的樣子），存到 `docs/screenshots/explainers/`；寬度小於 600 時存到 `docs/screenshots/m320/`。

## 注音與朗讀資料

- 孩子看得到的中文一律用 `<Zh>{'文字'}</Zh>`。
- 新字讀音加在 `src/components/zhuyin/data/extra/<區域>.ts`：`CHARS`（單字）、`PHRASES`（詞語，用來處理破音字與輕聲，例如「數一數」ㄕㄨˇ、「數學」ㄕㄨˋ、「東西」ㄉㄨㄥ ˙ㄒㄧ）。讀音參照教育部《國語辭典簡編本》，新詞先查辭典再加。
- `npm test` 的注音覆蓋測試會擋下缺字。
- 朗讀：在元素加 `data-speak="要念的文字"` 與 `data-speak-kind="ui"`／`"content"`。數字與算式會自動轉成中文念法。不要在 onClick 呼叫 `e.stopPropagation()`。

### 注音校對（上線前必做）

讀音由 AI 起草，讀音參照教育部《國語辭典簡編本》（版本編號 2014_20260929）。2026-12-24 已用電腦把每一筆讀音、網站上每一句話裡的辭典詞語和辭典比對過，改了 50 項，另有 3 項請擁有者決定，見 [`docs/ZHUYIN_CHECK.md`](docs/ZHUYIN_CHECK.md)。電腦比對不等於人工校對：字在句子裡的意思對不對，電腦看不出來，所以讀音**仍未經過人工校對**。上線前請由熟悉注音的老師逐一檢查：

1. `src/components/zhuyin/data/core.ts`（常用字與破音字詞）
2. `src/components/zhuyin/data/extra/*.ts`（各區域新增字）
3. 打開 `/design` 檢查單一、兩個、三個符號，一到四聲、輕聲、破音字、中英混合、數學符號、多行的排版。

## 紀錄備份和搬家

學習紀錄只存在這台裝置的瀏覽器，換裝置或清除瀏覽器資料就會不見。沒有伺服器，所以由大人自己搬：家長角落 › 紀錄備份（`/grownups/backup`，在大人確認後面）。程式在 `src/features/backup/`。

- **下載紀錄檔**：一個 JSON 檔，檔名 `mathshoes-records-YYYY-MM-DD.json`（這台裝置的日期），內容是 `{ "app": "mathshoes", "kind": "records", "version": 1, "exportedAt": "<ISO 時間>", "data": { "<不含前綴的鍵>": <值>, … } }`。用 Blob、`URL.createObjectURL` 和 `<a download>` 下載，iOS 15 Safari、Chrome 87 都有這些功能，CSP 不用改（下載不是頁面載入的資源）。檔名原本想用中文（`數鞋紀錄-….json`），但 Chromium 在系統語系不是 UTF-8 的 Linux 上會把任何非 ASCII 檔名換成沒有副檔名的 `download`，所以用英文字母；要換回中文，只要改 `backupFileName`。
- **哪些鍵會帶走**：只寫在一個函式 `isRecordKey`（`src/features/backup/backup.ts`）。`mathshoes:v1:` 底下全部帶走（學習紀錄、學習設定、大人指定的練習、工具和小鎮存下來的畫面、列印的選擇……），只留下這台裝置、這次瀏覽自己的鍵：休息提醒的計時（`play-timer`）、大人確認、重新載入的記號、遊戲外框的暫存、意見回饋記住的上一頁、這個分頁現在是哪個孩子（`child`）和是否在大人示範（`demo`）（這些多半在 `sessionStorage`）和測試留下的 `test:*`。每個孩子自己的鍵 `c:<id>:<鍵>` 照 `<鍵>` 的規則，不用另外寫；孩子的清單（`device:children`）和共用的朗讀聲音（`device:speech-voice`）也會帶走，所以換到新裝置時每個孩子都在。大人示範時不能下載也不能載入紀錄檔（頁面會說明，先結束示範）。
- **從檔案載入**：先檢查（見 `SECURITY.md`），再列出檔案裡有什麼（存檔時間、最近一次練習、紀錄裡有練習的日子、有紀錄的能力、上過的課程、玩過的遊戲和活動、有沒有學習設定），大人按「換成這個檔案的紀錄」才換。換的時候這台裝置上要帶走的鍵全部換成檔案裡的（檔案裡沒有設定時，這台裝置的設定留著）；不帶走的鍵不動。寫入經過 `storage.ts` 的 `replaceSaved`，全部成功或全部還原。換好以後重新整理一次，頁面上說「紀錄已經載入了」。
- 只在 Chromium（開發伺服器，和建置後有 CSP 的網站）用模擬操作測過：`e2e/backup.spec.ts`、`src/features/backup/*.test.ts(x)`。iOS／Android 的下載和選檔案視窗沒有實機試過，也沒有和真的家長一起試用過。

## 部署

建置結果是純靜態檔案（`dist/`），可放在任何靜態主機。
網站使用前端路由，主機需要把找不到的路徑導回 `index.html`。
部署在子路徑時，用環境變數指定：

```bash
VITE_BASE=/mathshoes/ npm run build
```

### GitHub Pages

網址：<https://mathshoes.clchrf.com/>（自訂網域）

推到 `main` 時，`.github/workflows/deploy-pages.yml` 會自動：執行 `npm test` → 用 `VITE_BASE=/` 建置 → 把 `index.html` 複製成 `404.html`（GitHub Pages 沒有前端路由的導回，靠它讓 `/town/lift` 這類網址直接打開或重新整理也能用）→ 發布。測試沒過就不會發布。

### PR 自動檢查

每個 pull request（包括目標是另一個分支的疊加 PR）都會跑 `.github/workflows/pr-checks.yml`，三組同時進行：

- 型別、lint、單元測試（含注音覆蓋）、建置
- E2E（Chromium，開發伺服器）
- 建置後的網站：`npm run test:preview`（模擬小 iPhone 與小 Android 手機、大按鈕、慢速網路、第一個畫面、離線）

在 GitHub 上 Playwright 失敗會重試一次，重試才過的會標成 flaky。失敗時可以在 Actions 頁面下載 `test-results`（含 trace）。

## 沒有網路也能用、第一次打開比較輕

給舊手機、網路慢、要算流量或常常沒有網路的孩子。

**第一次打開只下載首頁需要的東西**
- 池塘首頁以外的每一頁、每個遊戲、小鎮的每個地方、遊樂場的每個遊戲、小劇場的每一集、每段動畫說明，都是第一次打開時才下載（`src/app/App.tsx` 的 `lazyNamed`、`src/app/lazyRegistry.ts`）。選單和今天的冒險要用的名稱、說明這些資料仍然一開始就有。
- 下載中的畫面：0.4 秒內什麼都不顯示，之後是一行安靜的「準備中……」（不轉圈、不閃爍，`src/app/Preparing.tsx`）。在網站裡換頁時，舊的一頁會留著，直到新的一頁準備好。
- 如果某一頁的檔案下載失敗（網路斷了，或剛好發布了新版），網站自己重新整理一次（同一次瀏覽只會一次，`src/app/chunkLoad.ts`）；再失敗就顯示「不是你的錯，可能是網路不太穩」，按「再試一次」會重新整理。
- 字型只放用到的粗細，不再另外附舊瀏覽器用的 `.woff`，也不把字型塞進 CSS 裡（`vite-plugins/fonts.ts`）。
- 新增遊戲、動畫說明、小劇場時要遵守的命名（單元測試會檢查）：遊戲資料夾名稱＝遊戲 id（`src/features/games/<id>/*.game.tsx`）；動畫說明、小劇場的檔名＝id（`<id>.explainer.tsx`、`<id>.episode.tsx`）。這樣不用先下載內容，就知道有哪些。

**沒有網路也能用（service worker）**
- 正式網站第一次打開後，瀏覽器會在背景把網站的程式、樣式和圖片存在這台裝置（約 2.1 MB，壓縮後下載約 0.6 MB）。之後沒有網路也能打開任何一頁。學習紀錄本來就只存在這台裝置，所以離線也照常記錄。
- 字型不先存：整套中文字型有好幾 MB，對要算流量的裝置太重。只存這台裝置真的用過的字型檔；離線時遇到沒用過的字，會用裝置內建的字型顯示。
- 大人的 PDF 讀取器（pdf.js）不先存，第一次用到時才存。
- 程式在 `src/offline/serviceWorker.js`，建置時由 `vite-plugins/offline.ts` 填入這一版的檔案清單，輸出成 `dist/sw.js`；只在正式版、而且瀏覽器支援時註冊（`src/offline/registerOffline.ts`），範圍就是網站的路徑（`VITE_BASE`）。開發伺服器（`npm run dev`）沒有 service worker。
- 也可以「加到主畫面」（`public/manifest.webmanifest`，圖示在 `public/icons/`，用 `node scripts/make-icons.mjs` 從 favicon 的青蛙產生）。

**發布新版以後**
- 照平常發布就好，不用改版本號：檔案清單的內容一變，`sw.js` 就不一樣，瀏覽器下次檢查（打開網站時，或開著網站超過一小時後再回到這個分頁）會在背景下載新版。
- 新版**不會**讓正在玩的畫面突然重新整理；下一次打開或重新整理時才用新版。已經開著的舊畫面可以繼續用：上一版的檔案會留到再下一版。
- 檔名沒變的檔案（內容一樣）不會重新下載；網站共用的程式放在 `shell` 檔案裡（`vite-plugins/chunks.ts`），改一個遊戲只會換掉那個遊戲和很小的入口檔。
- 測試離線：`npm run test:preview`（會先建置，再對預覽跑 `e2e/offline.spec.ts` 和 `e2e/phones.spec.ts`；平常的 E2E 會跳過這兩個）。要測正式網站：`PREVIEW_URL=https://mathshoes.clchrf.com npx playwright test -c playwright.preview.config.ts`。也可以在 Chrome 開發者工具 › Application › Service workers 勾「Offline」試。
- 萬一 service worker 本身有錯：修好再發布就好。瀏覽器檢查 `sw.js` 時不經過一般的快取，所以裝置會在下一次打開網站時拿到修好的版本；新版啟用時會刪掉舊版存的檔案（只留上一版）。

## 授權與素材

青蛙吉祥物、圖示與數學圖像都是本專案自行繪製的 SVG。字型為 Noto Sans TC 與 Poppins（SIL Open Font License）。教材內容為原創，未複製教科書或其他網站的內容。

注音讀音參照教育部《國語辭典簡編本》（創用 CC 姓名標示－禁止改作 3.0 臺灣）；repo 裡沒有放辭典的資料檔、釋義或例句，只比對讀音（`docs/ZHUYIN_CHECK.md`）。姓名標示：

> 中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：2014_20260929）網址：https://dict.concised.moe.edu.tw/
