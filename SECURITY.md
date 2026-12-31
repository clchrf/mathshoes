# 安全與隱私（mathshoes 數鞋）

數鞋是給孩子用的網站，安全的原則是：**不蒐集、不連外、壞了也不會卡住孩子。**

## 網站怎麼保護孩子

- **沒有帳號、沒有伺服器、沒有輸入個人資料的地方。** 學習紀錄只存在這台裝置的瀏覽器（`localStorage`，名稱以 `mathshoes:v1:` 開頭），不會傳到任何地方。
- **不連到別的網站**：字型打包在網站裡（不用 Google Fonts），沒有分析工具、廣告或追蹤碼。孩子能點到的地方都在網站裡面。
- **內容安全政策（CSP）**：正式網站的 `index.html` 有 `Content-Security-Policy`，只允許載入網站自己的程式、樣式、字型和圖片（見 `vite.config.ts` 的 `CSP`），也不允許表單送出到別處。另有 `referrer` 設定為 `no-referrer`。GitHub Pages 不能自訂回應標頭，所以「禁止被別的網站嵌入」（`frame-ancestors`）目前做不到。
- **存下來的紀錄都會檢查**：讀回學習紀錄、休息計時、遊戲畫面時逐欄檢查型別（`src/features/progress/sanitizeProgress.ts`、`playTimer.ts` 的 `readTimer`、`usePersistentState`）；壞掉的部分丟掉，好的部分留著。存下的「最近打開」連結只能指向網站裡面。
- **紀錄檔（家長角落 › 紀錄備份）只在這台裝置上做、只在這台裝置上讀**：下載的檔案由瀏覽器直接存到大人選的地方，數鞋不會上傳到任何地方；頁面上請大人把它當成個人文件收好。載入時把檔案當成不可信的資料（`src/features/backup/backup.ts`）：
  - 檔案超過 2 MB 不讀；JSON 解析失敗、`app` 不是 `mathshoes`、`kind` 不是 `records` 都不載入；`version` 比網站新的檔案另外好好說明（請重新整理成最新版），不會硬讀。
  - 只寫入通過 `isRecordKey` 的鍵：鍵名要符合嚴格的格式（英數字和 `.` `_` `-`，最多 6 段、120 字），不能自帶 `mathshoes:` 之類的前綴，不能是 `__proto__`、`constructor`、`prototype`；這台裝置自己的鍵（休息計時、大人確認、測試用的鍵）不能從檔案寫進來。全部只寫在網站自己的 `mathshoes:v1:` 底下，最多 2000 個鍵。
  - 每個值重新組成單純的 JSON（只有 null、布林、有限的數字、字串、陣列、一般物件），巢狀最多 32 層、每個值最多 20 萬個節點、字串最多 25 萬字；超過的整個值不載入；`__proto__`、`constructor`、`prototype` 這些鍵一律丟掉。學習紀錄、學習設定、一題一頁再經過網站原本讀回時用的檢查（`sanitizeProgress`、`sanitizeSettings`、`sanitizeSet`／`sanitizePlace`）；其他的值由各自的頁面讀回時照原本的方式檢查（例如 `usePersistentState` 只留型別相符的欄位）。
  - 檔案裡的文字不會顯示在頁面上，也不會被執行：載入前的說明只有網站自己算出來的日期和數量；壞檔案只顯示固定的說明。
  - 大人確認後才寫入，而且全部成功或全部還原（`storage.ts` 的 `replaceSaved`）；寫入失敗（空間滿了）時，這台裝置的紀錄維持原樣。
  - CSP 沒有改：下載用 Blob 網址和 `<a download>`，讀檔用 `File.text()`（舊瀏覽器用 `FileReader`），都不需要放寬 CSP；已在建置後有 CSP 的網站上用 Chromium 試過下載和載入。
- **出錯也不會白畫面**：每一頁都有錯誤保護（`src/app/ErrorBoundary.tsx`）。孩子看到的是「這一頁沒有順利打開，不是你的錯」，可以再試一次或回到池塘；大人可以清除學習紀錄（設定會留著）。錯誤只寫在這台裝置的開發者主控台，不會回報到任何地方。
- **一題一頁的 PDF 也只在這台裝置上讀**：大人打開的 PDF 或文字檔只在瀏覽器裡讀，不會上傳。讀 PDF 的 pdf.js 是網站自己附的程式（用到時才載入），它的背景執行緒（worker）和中文字碼表（`pdfjs/cmaps/`）也都從網站自己載入，不連到別的網站；CSP 不用放寬（不允許 `eval`，也不用 WebAssembly）。讀出來的題目只存在這台裝置（`mathshoes:v1:onepage`），讀回時檢查格式；檔案大小（40 MB）和頁數（前 60 頁）有上限。
- **離線用的 service worker（`src/offline/serviceWorker.js`）只拿網站自己的檔案**：它只在網站自己的路徑範圍內運作（註冊時的 scope 就是網站的路徑），只處理同一個網站、同一個路徑底下的 GET 請求，其他一律不碰；不讀學習紀錄、不計數、不送出任何東西，也沒有推播或背景同步。它存的只有網站的程式、樣式、圖片、用過的字型和大人用過的 PDF 讀取器（瀏覽器的 Cache Storage，名稱以 `mathshoes-` 開頭）。頁面傳給它的訊息只有一種（「這些字型檔已經下載過」），而且只接受同一個網站範圍內的 `.woff2` 網址、最多 400 個。
- **CSP 沒有因為離線功能放寬**：service worker 的程式來自網站自己（`worker-src` 沒有另外設定時，依序沿用 `script-src 'self'`），網頁應用程式資訊檔（`manifest.webmanifest`）由原本就有的 `manifest-src 'self'` 允許，圖示是網站自己的 PNG（`img-src 'self'`）。`vite.config.ts` 的 `CSP` 一個字都沒改。
- **大人確認**：家長角落前面的「大人確認」只是減速丘（擋住誤觸），不是密碼。家長角落裡沒有付款或個人資料；通往網站外面的只有「意見回饋」的 `mailto:` 連結（見下一點）。紀錄備份和搬家在家長角落裡，所以也在大人確認後面。學習設定裡的「休息提醒」和「清除學習紀錄」也要先通過大人確認（擁有者 2026-12-20 決定）；其他設定是孩子自己的使用偏好，孩子可以自己改。「設定改回預設」不會改到休息提醒。
- **意見回饋是大人自己寄的電子郵件**（`/grownups/feedback`，`src/features/feedback/`）：網站不送出任何東西，沒有表單、伺服器或第三方服務。「用電子郵件寄出」是 `mailto:` 連結，由大人自己的電子郵件程式寄出；「複製內容」只把文字放進剪貼簿。寄出以前，頁面列出信裡的每一樣東西：大人自己寫的話、大人來以前孩子在的頁面（只有路徑，不含查詢字串和 `#`，只記在這個分頁的 `sessionStorage`）、日期、網站版本、粗略的裝置和瀏覽器、螢幕大小、注音和朗讀設定、改過的設定、朗讀聲音。**不會**放進學習紀錄、能力狀態、玩過的活動清單或孩子的任何資料，也不讀 `localStorage` 裡設定以外的東西（單元測試檢查）。頁面請大人不要寫孩子的名字、學校或診斷，不要附上看得到孩子臉的照片。這一頁不用大人確認（它只是開一封信），頁尾只連到這一頁，孩子的畫面上沒有直接寄信的連結。收件地址是擁有者自己的 Gmail，擁有者要求放在網站上，只寫在 `src/config/contact.ts`；公開的網站和 repo 都看得到這個地址。CSP 沒有改（`mailto:` 不受 `form-action` 或 `connect-src` 管）。
- **幾個孩子一起用，也不存名字**：同一台裝置有幾個孩子時，每個孩子是一隻小動物；**沒有輸入名字、照片、年齡或生日的地方**，存下來的只有一個隨機的短代號和小動物（`mathshoes:v1:device:children`，讀回時只留這兩欄，其他欄位一律丟掉）。每個孩子的紀錄和設定分開存：第一個孩子用原本的名稱（所以只有一個孩子的裝置什麼都沒變），之後加的孩子用 `mathshoes:v1:c:<代號>:` 開頭。整台裝置共用的只有：孩子的清單、選好的朗讀聲音（`mathshoes:v1:device:speech-voice`），以及只存在這個分頁的大人確認、重新載入保護、現在是哪個孩子、是否在示範（`sessionStorage`）。版面寫在 `src/engine/persistence/storage.ts` 的開頭。加孩子、刪孩子（連同他的紀錄）和大人示範都在家長角落裡（大人確認後面）；刪除前會說清楚刪掉什麼。換人不用大人確認，所以這只是把紀錄分開，**不是保護**：任何人都可以選任何一隻小動物。
- **大人示範什麼都不寫**：示範時所有讀寫都只在記憶體裡（`storage.ts` 的記憶體範圍），學習紀錄、能力、今天的冒險、遊戲畫面、設定、一題一頁……都不會寫進 `localStorage`；e2e 測試逐字元比對示範前後的 `localStorage`。只有「正在示範」這個記號存在這個分頁的 `sessionStorage`，重新整理後還是示範，但從頭開始。
- **紀錄檔和幾個孩子**：紀錄檔帶走這台裝置上每個孩子的紀錄（`c:<代號>:…`）、孩子的清單和共用的朗讀聲音；不帶走「這個分頁是哪個孩子」「是否在示範」，檔案也不能寫入這兩個鍵。大人示範時，紀錄備份頁不提供下載和載入（示範沒有可存的紀錄，也不讓檔案在示範時蓋掉孩子的紀錄）；儲存層在示範時也拒絕寫入（`replaceSaved` 回傳失敗），下載只讀真正的 `localStorage`，不會把示範的記憶體當成孩子的紀錄。

## 程式與發布

- `npm audit`：0 個已知漏洞（2026-12-20 檢查）。
- 發布流程（`.github/workflows/deploy-pages.yml`）：測試沒過不會發布；建置只有讀取權限，只有發布步驟能寫入 Pages；所有 Action 都固定到完整的 commit。
- `.github/dependabot.yml` 每週提出套件與 Action 的更新 PR，需要人看過再合併。

## 需要擁有者在 GitHub 上設定（程式改不到）

1. **保護 main 分支**：Settings → Branches → 新增規則，要求 PR、不允許強制推送。
2. **驗證自訂網域** `mathshoes.clchrf.com`：個人帳號 Settings → Pages → Verified domains。可以防止別人接管網址。
3. **開啟 Dependabot 安全提醒**：repo 的 Settings → Code security。
4. **開啟私下回報**：Settings → Code security → Private vulnerability reporting，讓別人能私下回報問題。
5. **（可選）隱藏 email**：commit 作者欄位會公開 email；個人 Settings → Emails →「Keep my email addresses private」。

## 回報問題

發現安全或隱私問題，請不要開公開 issue；請用 GitHub repo 的 Security →「Report a vulnerability」私下回報。
