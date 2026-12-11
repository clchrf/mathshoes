# 數鞋 v2 程式架構（給開發者與 AI）

這份文件說明 v2 改版的程式結構與「誰負責哪些檔案」。設計理由在 `BLUEPRINT.md`，美術規則在 `ART_DIRECTION.md`，角色在 `CHARACTERS.md`；`CLAUDE.md` 的規則全部照舊。

## 1. 孩子的世界（資料）

| 檔案 | 內容 |
| --- | --- |
| `src/world/places.ts` | 六個地點：五個在地圖上（步道、夜空、倉庫、花園、小鎮），加上青蛙的小鞋店（小劇場）。每個地點**只有一個主持角色**。 |
| `src/world/activities.ts` | 每個活動：在哪個地點、什麼種類、名字、主持角色怎麼邀請、觀察哪些技能、建議年齡。`activityPath()` 算出網址。 |
| `src/world/journey.ts` | 「今天的冒險」怎麼排（純函式＋測試）。 |
| `src/curriculum/skills/skills.ts` | 技能地圖 A～F，v2 新增 **G 規律與排序**、**H 空間**。 |

活動種類與網址：

| kind | 內容在哪 | 網址 |
| --- | --- | --- |
| `game` | `src/features/games/<id>/*.game.tsx`（v2 新遊戲） | `/go/<activityId>` |
| `lesson` | `src/curriculum/lessons/<id>.lesson.ts` | `/learn/<id>` |
| `town` | `src/features/town/places/` | `/town/<id>` |
| `classic` | `src/features/playground/games/` | `/play/<id>` |
| `episode` | `src/features/theater/episodes/` | `/theater/<id>` |

## 2. 網址

| 網址 | 頁面 |
| --- | --- |
| `/` | 孩子首頁：小青蛙、「出發」、五個地點（地圖） |
| `/today` | 今天的冒險（暖身 → 主題 → 自己選 → 結尾） |
| `/place/:placeId` | 一個地點：主持角色＋活動 |
| `/go/:activityId` | v2 遊戲（GameShell） |
| `/learn/:id`、`/town/:id`、`/play/:id`、`/theater/:id` | 其他活動 |
| `/explore` | 第一次來：和青蛙走一段步道（悄悄找起點） |
| `/grownups/*` | 家長角落（大人確認後進入） |
| `/studio`、`/studio/:id` | 素材庫（開發用） |

舊網址（`/settings`、`/tools`、`/print`、`/map`、`/about`、`/learn`、`/lab`、`/play`、`/town`）轉到新位置，舊連結不會壞。

## 3. 遊戲（`src/features/games/`）

- 契約：`types.ts` 的 `GameApi` 與 `GameDef`。**改契約要先改這份文件。**
- 註冊：`src/features/games/<id>/<Name>.game.tsx` 匯出 `game: GameDef`，`registry.ts` 自動收錄。`id` 和 `activities.ts` 裡那個活動的 `ref` 相同。
- 外框：`src/features/world/GameShell.tsx` 負責地點背景、上方主持角色與一句話、再聽一次、離開、一小段結束（再一小段｜換一個｜休息一下）。遊戲**只負責中間的舞台**。
- 共用小元件：`kit.tsx` 的 `HintHand`（舉手提示，五級）與 `PickAndConfirm`（先選再確定、重新選）。
- 數學邏輯寫成純函式放在 `src/engine/math/<id>.ts`，並寫單元測試。
- 每個遊戲至少：純函式測試、元件測試（狀態可恢復、不洩漏答案、鍵盤可操作）、一個 `e2e/game-<id>.spec.ts`（320 與 1024 寬、axe）。
- 遊戲裡孩子看得到的中文：讀音放在 `src/components/zhuyin/data/extra/game-<id>.ts`。

## 4. 紀錄

`ProgressContext` 新增：
- `games[gameId].state`：遊戲畫面（暫停、重新整理後恢復）。
- `activityLog[activityId]`：完成幾個一小段、最後一次的時間。只用來排「今天的冒險」與間隔複習，**不顯示成分數**。

技能觀察照舊（`recordSkills`）：一次答對不算精熟、一次答錯不代表不懂、跳過＝資料不足；使用注音、朗讀、大按鈕或其他操作方式**不會**被記錄。

## 5. 檔案負責分工（v2 第一輪）

同一時間每個檔案只有一個負責的人（或 agent）。要動別人的檔案，先說。

| 工作 | 負責的檔案 |
| --- | --- |
| **世界外殼** | `src/app/**`、`src/features/world/**`、`src/features/onboarding/**`（`AboutPage.tsx` 除外）、`src/features/assessment/**`、`src/world/journey.ts`、`src/features/learning/{LessonPage,MyLearningPage,ChunkParts}.tsx`、`src/features/town/TownPage.tsx`、`src/features/playground/**`、`src/features/laboratory/**`、刪除 `src/features/space`、`src/features/fossil`；`e2e/` 裡除了下面列給別人的檔案 |
| **家長角落** | `src/features/grownups/**`、`src/features/progress/SkillMapPage.tsx`、`src/features/settings/**`、`src/features/wellbeing/**`、`src/features/printables/**`、`src/features/toolbox/**`、`src/features/onboarding/AboutPage.tsx`；`e2e/grownups.spec.ts`、`e2e/helpers.ts`（只能新增） |
| **視覺系統** | `src/styles/**`、`index.html`、`package.json`（字型）、`src/main.tsx`、`src/components/accessibility/{Button,Icon,Controls}.tsx`、`src/components/branding/Brand.tsx`、`docs/DESIGN_SYSTEM.md` |
| **步道遊戲** | `src/features/games/shoe-path/**`、`src/features/games/lily-pad/**`、`src/engine/math/{shoePath,lilyPad}.ts` |
| **倉庫遊戲** | `src/features/games/shoe-trains/**`、`src/features/games/pack-tens/**`、`src/engine/math/{shoeTrains,packTens}.ts` |
| **夜空與花園遊戲** | `src/features/games/firefly-glance/**`、`src/features/games/garden-patterns/**`、`src/engine/math/{fireflyGlance,gardenPatterns}.ts` |
| **小鎮與小劇場** | `src/features/games/how-think/**`、`src/features/theater/**`、`src/engine/math/howThink.ts` |

共用、大家都可以「新增」但不可改別人內容的：`src/components/zhuyin/data/extra/`（各自一個檔案）、`e2e/`（各自的 spec 檔）。

## 完成狀態（2026-12-11）

七個部分都已完成並經過檢查：世界外殼、家長角落、視覺系統、步道遊戲（走步道、跳到荷葉）、倉庫遊戲（鞋子接龍、聽數字裝箱）、夜空與花園遊戲（一眼看、接著種花）、小鎮遊戲與小劇場（你怎麼想、第一季六集）。

整合時決定的事：
- **測試靜音**：`src/components/speech/automation.ts` 在 `navigator.webdriver` 時讓朗讀音量為 0、提示音不播放、節拍以音量 0 播放（測試仍可計數）；`playwright.config.ts` 另加 `--mute-audio`。
- **E2E port** 改為 5287（5199 被其他專案佔用時，`reuseExistingServer` 會默默測到別的網站）。多個 Playwright 同時執行時，用 `--output` 各自指定輸出資料夾。
- **重新選**全站使用橡皮擦圖示（`reselect`）。
- 按鈕需要補充情境時，用按鈕內的 `sr-only` 文字，不用 `aria-label`（注音會讓 WCAG 2.5.3 名稱比對失敗）。
- `GrownupsRoutes` 延遲載入，大人區出錯不會讓孩子的頁面空白。

仍需要人做的：注音全面人工校對（特別是破音字，例如「露出」ㄌㄡˋ、「阿嬤」ㄇㄚˋ）、小劇場故事與家長故事的文字校對、和真實孩子試玩、教育顧問審閱。
