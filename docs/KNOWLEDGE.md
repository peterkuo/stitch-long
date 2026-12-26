# stitch-long 專案知識庫（KNOWLEDGE）

> 結構遵循 `webapp-kit/docs/KNOWLEDGE.md` 四層黃金結構。

## 🎯 願景、憲法與真人原話

- 獨立純靜態 Web App「長截圖無縫拼接器（Long Screenshot Stitcher，slug: `stitch-long`）」。
- 純本機零浮水印的多張截圖拼接工具：支援拖放多張手機或桌面截圖（可拖拉調整順序）、直向／橫向拼接、頂部／底部裁切滑桿（快速切掉重複狀態列與導覽列）、重疊對齊微調與一鍵套用全部、即時預覽無縫長圖與高畫質匯出 PNG / WebP，並內建模擬對話範例圖一鍵體驗。
- 通用型工具：Beta 首版介面提供完整繁中（`zh-TW`）與英文（`en`）並安全回退，`tools/directory-names.json` 必須填齊 18 語系簡短在地名稱。
- 視覺品味嚴格遵守 `TASTE.md`（明快實體工具美學、零廉價 emoji 按鈕、等寬數字防抖動、80/20 主頁克制、手機單手直覺、100% 本機零上傳、離線單檔完整可用）。
- 依 `R053` 分享二分原則與許願箱規範：「？」說明頁頂端放複製工具連結，底部保留指向 `https://peterkuo.github.io/webApps/feedback/?app=stitch-long&v=v001&lang=...` 的低調連結。
- 新 App 首發採 GH 單線解耦：本對話不執行 `gh repo create` / `git push` / 啟用 Pages，交由「GH 發布員」統一建倉發布。

## 💡 給人看的技術真相與決策依據

- **圖片不進 `localStorage`**：手機截圖單張常達 1–4 MB，`localStorage` 上限僅約 5 MB，因此圖片僅存於記憶體 Canvas 與輕量 JPEG 縮圖中；只有語言、拼接方向、格式、畫質、底色與接縫線開關等偏好寫入 `localStorage`。
- **超大長圖安全降採樣**：多張高解析度截圖拼接容易超過手機瀏覽器 Canvas 單邊或總像素上限（會導致靜默匯出全黑／空白）。`stitch-core.js` 設定通用安全上限（單邊 14,000 px / 總像素 32M px），超過時自動等比降採樣並在匯出列明確提醒使用者。
- **自動對齊偵測邊界**：`findBestOverlap` 使用降採樣灰階條帶 SAD 比對，並要求紋理標準差 ≥ 5 才採信，避免純白或純色背景誤判；偵測信心不足時絕不亂改使用者手動值。
- **智慧「一鍵套用全部」**：套用裁切值時，預設保留第 1 張頂部與最後 1 張底部，只裁掉中間重複的狀態列與導覽列，並提供 Toast「復原」按鈕。
- **版號格式與 Beta 標記相容性**：`version.js` 維持嚴格 `const RELEASE = 'v001';` 供 `prepare-preview.mjs`、`sw.js`、`offline.mjs` 與 `verify.mjs` 解析；`Beta` 僅在頁首 UI 顯示 `v001 · Beta`。

## ⭐ 核心決策與踩坑解法

- **範例圖重疊率控制**：3 張模擬對話範例圖若訊息太少，相鄰重疊率會超過 60%；因此增加訊息筆數至 15 則，並將 `findBestOverlap` 的 `maxAllowed` 放寬至 72%，確保一鍵「載入範例 → 裁切 → 全部對齊」能精準咬合重疊區。
- **獨立 `uiMessages` 層**：保留範本 `locales.js` 中 18 語系的共用系統欄位（Help/更新/安裝/許願箱）不動，本 App 專用介面字串集中於 `uiMessages`（完整 `zh-TW` / `en` 並回退英文），同時兼顧 Beta 精簡與 `verify.mjs` 18 語系檢查。
- **排序雙通道**：除了 HTML5 Drag & Drop，每張卡片都提供無障礙的上下移 SVG 按鈕，避免手機觸控拖曳不便。
- **防誤觸設計**：清空全部採 3.5 秒二次點擊確認，移除單張／清空全部／一鍵套用全部均附 Toast「復原」按鈕；`site.js` 的 `canApplyUpdate()` 檢查 `activeImageCount === 0`，防止主畫面版手動更新重載時丟失編輯中圖片。

## 📥 近期收件區

- 2026-12-26：完成 `v001 · Beta` 本機建置與驗收，待 GH 發布員統一建倉發布。
