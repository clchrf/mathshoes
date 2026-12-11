# mathshoes 數鞋

**學數學的一小步**

數鞋是一個免費、開放的台灣繁體中文數學自主學習網站，內容是 0～100 的數感與整數加減法。
它不追求讓孩子多花時間在網站上，而是幫每個孩子找到適合自己的數學學習方式。

- 沒有分數、排名、計時、生命值或排行榜。
- 注音、朗讀、大按鈕、簡單畫面都是**學習偏好**，每個人都可以用，也不會影響任何紀錄。
- 學習紀錄只存在瀏覽器的 `localStorage`，不需要帳號，不蒐集個人資料，沒有第三方追蹤。

**v2 改版**：孩子的畫面是一個小世界（步道、夜空、倉庫、花園、小鎮、小鞋店），每個地方由一位朋友主持；大人的東西集中在「家長角落」。研究整理與改版計畫見 [docs/design/BLUEPRINT.md](docs/design/BLUEPRINT.md)；程式架構見 [docs/design/ARCHITECTURE_V2.md](docs/design/ARCHITECTURE_V2.md)；美術方向見 [docs/design/ART_DIRECTION.md](docs/design/ART_DIRECTION.md)；角色設定見 [docs/design/CHARACTERS.md](docs/design/CHARACTERS.md)；角色庫與素材在 `/studio`（`node scripts/export-assets.mjs` 可匯出 SVG 檔）。

開發守則見 [CLAUDE.md](CLAUDE.md)；教學設計見 [PEDAGOGY.md](PEDAGOGY.md)；視覺規範見 [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)；無障礙狀態見 [ACCESSIBILITY.md](ACCESSIBILITY.md)；文獻依據見 [EVIDENCE.md](EVIDENCE.md)。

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
npm run zhuyin:check     # 列出網站裡還沒有讀音的漢字
```

第一次跑 E2E 前要安裝瀏覽器：`npx playwright install chromium`。
E2E 會在 port 5287 自己開一個開發伺服器，截圖輸出到 `docs/screenshots/`。
自動測試時朗讀與音效一律靜音（`navigator.webdriver` 時音量 0，並加上 `--mute-audio`），功能照常執行、測試照常檢查。

## 網站結構

孩子看得到的：

| 路徑 | 內容 |
| --- | --- |
| `/` | 首頁：小青蛙打招呼、一個「出發」，和六個地方（寬螢幕是地圖，手機是清單） |
| `/explore` | 第一次來：和小青蛙走一段步道，找到今天的起點（沒有分數） |
| `/today` | 今天的冒險：先暖身 → 新的一步 → 你來選 → 今天的發現；每天上限預設 15 分鐘，到了只提醒、不上鎖 |
| `/place/:id` | 一個地方：path 數鞋步道、night 螢火蟲夜空、warehouse 熊熊倉庫、garden 規律花園、town 小鎮、shop 小鞋店 |
| `/go/:activityId` | v2 遊戲（GameShell）：走步道、跳到荷葉、一眼看、鞋子接龍、聽數字裝箱、接著種花、你怎麼想 |
| `/learn/:id` | 課程（六階段流程、五級提示） |
| `/town/:id` | 小鎮情境：早餐店、鞋櫃、超市、公車站、生日派對、電梯 |
| `/play/:id` | 經典小遊戲：青蛙跳格子、蘋果裝箱、湊十、小商店 |
| `/theater/:episodeId` | 小劇場第一季（六集）：看故事、中途停下來想一想，兩種想法都會試試看 |
| `/studio` | 角色庫與設計素材展示 |

大人的（`/grownups`，進入前有一個小小的大人確認，不是安全機制）：總覽、孩子在學什麼、這週一起玩、今晚的故事、列印、工具箱、設定、關於數鞋。舊網址（`/settings`、`/tools`、`/print`、`/map`、`/about`、`/learn`、`/lab`、`/play`、`/town`、`/design`）會自動轉到新位置。

課程：圓球數量探索、點數辨識、數量比較、數量守恆實驗室、數字小青蛙、數字組合實驗室、公平分配、十格板與湊十、十進位裝箱、百數表小青蛙、直式加法 28＋15、直式減法 42－17。

不靠手指的數感（每個人都能用的表徵，不是分類）：百數表（大按鈕走 1 或 10，走過的路留在畫面上）、兩隻手（用按鈕舉起畫裡的手指，和十格板對照）、聽聲音數數（聽「咚」或自己敲，和圓點、十格板對照）。這些設計的效果都是**尚未驗證的假設**。

設定裡的使用偏好（每個人都能用、都不影響紀錄）：
- **一小段一小段學**（預設開啟）：課程每 3 步停一下，說出剛剛發現了什麼，再選「休息一下｜換一個｜再一小段」。是否幫助專注是假設。
- **一個按鍵也能玩**（預設關閉）：選項一個一個亮起，用一或兩個按鍵選取。只用鍵盤模擬測過，**尚未**和實體開關或真實使用者測試。
- **誤觸保護**（預設關閉）：很快地按兩下只算一下（0.3～1.5 秒）。只用模擬點擊測過。

## 原始碼

```
src/
  app/                 路由、版面、404、舊網址轉址
  world/               世界資料：地方（places.ts）、活動目錄（activities.ts）、每日路線（journey.ts）
  components/
    zhuyin/            <Zh> 粗體右側注音、注音資料（core + extra/*.ts）
    speech/            唯一的語音管理器、點擊朗讀、SpeechScope
    accessibility/     Button、Stepper、Segmented、Switch、ChoiceGroup、Icon
    branding/          FrogMascot（五種表情）、Logo、FrogSays
    math/              BallGroup、TenFrame、NumberLine、BaseTen、Equation、ColumnMath
  curriculum/          課程資料、技能地圖、探險題庫、文獻清單
  engine/              純函式：數學、適性探索、技能紀錄、儲存
  features/            各頁面與互動元件（widgets）
    games/<id>/        v2 遊戲：<Name>.game.tsx 匯出 GameDef，自動註冊（見 ARCHITECTURE_V2）
    world/             首頁世界、地方頁、今天的冒險、GameShell
    grownups/          家長角落
    theater/           小劇場（episodes/ep-*.episode.tsx）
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
- 新字讀音加在 `src/components/zhuyin/data/extra/<區域>.ts`：`CHARS`（單字）、`PHRASES`（詞語，用來處理破音字與輕聲，例如「數一數」ㄕㄨˇ、「數學」ㄕㄨˋ、「喇叭」ㄌㄚˇ ˙ㄅㄚ）。
- `npm test` 的注音覆蓋測試會擋下缺字。
- 朗讀：在元素加 `data-speak="要念的文字"` 與 `data-speak-kind="ui"`／`"content"`。數字與算式會自動轉成中文念法。不要在 onClick 呼叫 `e.stopPropagation()`。

### 注音校對（上線前必做）

目前所有讀音都由 AI 依教育部《國語辭典》台灣讀音起草，**尚未經過人工校對**。上線前請由熟悉注音的老師逐一檢查：

1. `src/components/zhuyin/data/core.ts`（常用字與破音字詞）
2. `src/components/zhuyin/data/extra/*.ts`（各區域新增字）
3. 打開 `/design` 檢查單一、兩個、三個符號，一到四聲、輕聲、破音字、中英混合、數學符號、多行的排版。

## 部署

建置結果是純靜態檔案（`dist/`），可放在任何靜態主機。
網站使用前端路由，主機需要把找不到的路徑導回 `index.html`。
部署在子路徑時，用環境變數指定：

```bash
VITE_BASE=/mathshoes/ npm run build
```

### GitHub Pages

網址：<https://clchrf.github.io/mathshoes/>

推到 `main` 時，`.github/workflows/deploy-pages.yml` 會自動：執行 `npm test` → 用 `VITE_BASE=/mathshoes/` 建置 → 把 `index.html` 複製成 `404.html`（GitHub Pages 沒有前端路由的導回，靠它讓 `/mathshoes/town/lift` 這類網址直接打開或重新整理也能用）→ 發布。測試沒過就不會發布。

## 授權與素材

青蛙吉祥物、圖示與數學圖像都是本專案自行繪製的 SVG。字型為 Noto Sans TC 與 Poppins（SIL Open Font License）。教材內容為原創，未複製教科書或其他網站的內容。
