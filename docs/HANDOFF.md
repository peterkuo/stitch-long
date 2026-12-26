# 專案交接（stitch-long）

> 狀態：**已完成本機交付與驗收（`v001 · Beta`），待 GH 發布員統一建倉發布**

## 目標與使用情境

純本機、零上傳、無浮水印的多張截圖拼接工具（Long Screenshot Stitcher），覆蓋手機聊天紀錄連截、網頁分段截圖與桌面雙螢幕並排拼接。

- **專案路徑**：`C:\projects\webApp\stitch-long`
- **版號**：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`）
- **產品賣點草稿（供公開清單參考）**：
  - 繁中：純本機無浮水印拼接多張截圖，快速裁掉重複狀態列與導覽列並自動對齊接縫。
  - 英文：Stitch screenshots locally with no watermark — crop repeated bars, align seams, and export PNG or WebP.

## 使用者已確認的偏好、專案例外及原因

- 通用型非硬地區限定工具：Beta 首版介面提供完整 `zh-TW` 與 `en` 並安全回退英文（共用 Help / 更新 / 安裝 / 許願箱字串維持完整 18 語）；`tools/directory-names.json` 已填齊 18 語系簡短在地名稱。
- 依 `R053` 分享二分原則，本工具屬純個人即時工具，複製工具連結按鈕收在「？」說明頁頂端。
- 許願箱連結低調置於「？」說明頁底部（`https://peterkuo.github.io/webApps/feedback/?app=stitch-long&v=v001&lang=...`），`offline.html` 保留並由 `tools/verify.mjs` 精確前綴放行。
- 嚴守新 App 首發 GH 單線解耦：未執行 `gh repo create`、`git push` 或啟用 Pages，交由常駐窗口「GH 發布員」統一處理。

## 檔案分工、資料保存、版本與快取機制

- `index.html` / `style.css` / `app.js`：主介面、響應式左右分欄／手機單欄佈局與全部互動邏輯。
- `stitch-core.js`：純演算法核心（裁切夾限、直橫向對齊排版、Canvas 安全降採樣、灰階條帶 SAD 重疊自動偵測、設定防損毀清洗、匯出檔名與容量格式）。
- `samples.js`：本機 Canvas 產生 3 張模擬對話範例截圖（零外部素材）。
- `locales.js`：完整 18 語系共用說明 + `uiMessages`（`zh-TW` / `en` 安全回退）。
- `sw.js`：瀏覽器自動查版與主畫面手動更新快取隔離，已收錄 `stitch-core.js`、`samples.js` 及新圖示。
- `site.js`：GoatCounter 固定路徑 `/stitch-long/`（僅正式站連線啟用），`canApplyUpdate()` 保護 `activeImageCount > 0`。
- `localStorage` 鍵名：`stitch-long.language`、`stitch-long.settings`（不含圖片本體）。

## 單檔離線版產生與驗收、授權和素材來源

- 執行 `node tools/offline.mjs` 或 `node tools/prepare-preview.mjs` 產生 `offline.html`（內嵌 CSS、核心 JS、完整 MIT `LICENSE`，無外部資源，僅保留精確白名單 `#feedback` 連結）。
- 授權與素材詳見 `docs/RIGHTS.md`：全數為原創程式碼與 Canvas/SVG 繪製，MIT License，`by TaiOne`。

## 本機預覽、測試、建置及發布指令

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

共用庫驗收指令（於 `C:\projects\webApp\webapp-kit` 執行）：

```sh
node tools/stability-lint.mjs stitch-long
node tools/stability-smoke.mjs stitch-long
node tools/catalog.mjs --add stitch-long
```

## GitHub 儲存庫、分支、Pages 來源、正式網址（待 GH 發布員接手）

- **預計儲存庫**：`peterkuo/stitch-long`（Public，尚未建倉）
- **預計分支與 Pages 來源**：`main` 根目錄
- **預計正式網址**：`https://peterkuo.github.io/stitch-long/`
- **預計 GitHub About**：`Local, watermark-free long screenshot stitcher with crop sliders, overlap alignment and PNG/WebP export.`
- **待辦**：GH 發布員單線建立 `peterkuo/stitch-long` → 推送 `main` → 啟用 Pages（`main` `/`）→ 驗證正式網址與 `offline.html` → 投遞 `directory-queue`（`beta` 標籤與 18 語系 `tools/directory-names.json`）。

## 已測項目與結果、實機待測項目

- **單元與靜態範本驗證**（`node --test tools/verify.mjs`）：**PASS 21/21**（涵蓋 `offline.html` 一致性、`history.mjs` 封存相容、18 語系共用說明與 `tools/directory-names.json`、SW 與 `preview.mjs` 資源一致、`Beta` 標記、R053 許願箱白名單、`stitch-core.js` 裁切夾限／直橫排版／安全降採樣／SAD 重疊偵測／損毀設定清洗）。
- **靜態穩定度快篩**（`node webapp-kit/tools/stability-lint.mjs stitch-long`）：**PASS**（0 error, 0 warn）。
- **通用 5 關混沌煙霧測試**（`node webapp-kit/tools/stability-smoke.mjs stitch-long --wait 180`，經 `concurrency-gate`）：**PASS 5/5 gates**。
- **專案端對端無頭驗證**（Edge CDP + `concurrency-gate`）：**PASS**（0 `console.error` / `pageerror` / HTTP 錯誤；範例載入 → 智慧套用全部裁切 `2468 px` → 全部自動對齊 `#1↔#2 (105)` / `#2↔#3 (105)` → `2258 px` → 直橫切換 → PNG `214,844 B` / WebP `117,856 B` 匯出 → 刪除 Undo／兩段式清空 Undo → `1280×800` / `390×844` / `844×390` Hit-Test 全過（30 / 11 / 8 控件）→ `de` 與 `ar` RTL 無溢位 → `Help` 對話框含分享／離線／許願箱 → `file://` 實開 `offline.html` 互動正常）。
- **實機待測**：iOS Safari / Android Chrome 實機「加入主畫面」更新隔離、手機真實相簿多張高解析度連截匯出記憶體表現、桌面 `Ctrl/⌘+V` 剪貼簿貼圖手感。

## 已知限制與下一步

- Beta 首版介面主要文字為 `zh-TW` / `en`（其餘語系回退英文）；轉正式版（移除 `Beta`）前再評估補齊全 18 語系介面文案與完成 5 角色黑盒假人驗貨（Persona QA）。
- 自動對齊偵測針對有明確文字／UI 紋理的重疊區效果最佳；純色背景或動態透明浮層請配合滑桿手動微調。
- 尚未在 iOS Safari / Android Chrome 實機驗證「加入主畫面」與大張數手機連截匯出記憶體表現。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T18:15:38.239Z
- **GitHub 儲存庫**：https://github.com/peterkuo/stitch-long（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/stitch-long/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs stitch-long --sync --queue` 投遞至 `webApps` 待合批收錄。
