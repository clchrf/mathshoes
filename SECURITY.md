# 安全與隱私（mathshoes 數鞋）

數鞋是給孩子用的網站，安全的原則是：**不蒐集、不連外、壞了也不會卡住孩子。**

## 網站怎麼保護孩子

- **沒有帳號、沒有伺服器、沒有輸入個人資料的地方。** 學習紀錄只存在這台裝置的瀏覽器（`localStorage`，名稱以 `mathshoes:v1:` 開頭），不會傳到任何地方。
- **不連到別的網站**：字型打包在網站裡（不用 Google Fonts），沒有分析工具、廣告或追蹤碼。孩子能點到的地方都在網站裡面。
- **內容安全政策（CSP）**：正式網站的 `index.html` 有 `Content-Security-Policy`，只允許載入網站自己的程式、樣式、字型和圖片（見 `vite.config.ts` 的 `CSP`），也不允許表單送出到別處。另有 `referrer` 設定為 `no-referrer`。GitHub Pages 不能自訂回應標頭，所以「禁止被別的網站嵌入」（`frame-ancestors`）目前做不到。
- **存下來的紀錄都會檢查**：讀回學習紀錄、休息計時、遊戲畫面時逐欄檢查型別（`src/features/progress/sanitizeProgress.ts`、`playTimer.ts` 的 `readTimer`、`usePersistentState`）；壞掉的部分丟掉，好的部分留著。存下的「最近打開」連結只能指向網站裡面。
- **出錯也不會白畫面**：每一頁都有錯誤保護（`src/app/ErrorBoundary.tsx`）。孩子看到的是「這一頁沒有順利打開，不是你的錯」，可以再試一次或回到池塘；大人可以清除學習紀錄（設定會留著）。錯誤只寫在這台裝置的開發者主控台，不會回報到任何地方。
- **一題一頁的 PDF 也只在這台裝置上讀**：大人打開的 PDF 或文字檔只在瀏覽器裡讀，不會上傳。讀 PDF 的 pdf.js 是網站自己附的程式（用到時才載入），它的背景執行緒（worker）和中文字碼表（`pdfjs/cmaps/`）也都從網站自己載入，不連到別的網站；CSP 不用放寬（不允許 `eval`，也不用 WebAssembly）。讀出來的題目只存在這台裝置（`mathshoes:v1:onepage`），讀回時檢查格式；檔案大小（40 MB）和頁數（前 60 頁）有上限。
- **大人確認**：家長角落前面的「大人確認」只是減速丘（擋住誤觸），不是密碼。家長角落裡沒有外部連結、付款或個人資料。學習設定裡的「休息提醒」和「清除學習紀錄」也要先通過大人確認（擁有者 2026-12-20 決定）；其他設定是孩子自己的使用偏好，孩子可以自己改。「設定改回預設」不會改到休息提醒。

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
