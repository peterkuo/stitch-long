# stitch-long 素材與授權

起始程式、通用翻譯與工具來自本機 `webapp-kit`，包含既有 MIT 授權的共用部分，保留原聲明。應用程式圖示由 `tools/icons.mjs` 原創繪製幾何長圖拼接圖樣，介面圖示皆為原創內聯 SVG，使用系統字型，內建對話範例圖由 `samples.js` 在本機 Canvas 即時繪製。TaiOne 僅作個人筆名。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| 範本與共用工具 (`webapp-kit`) | TaiOne · MIT License | 保留原 MIT 授權聲明 | `LICENSE`、`offline.html` (2026-12-26) |
| 幾何圖示 (`tools/icons.mjs`、內聯 SVG) | TaiOne · 原創 MIT | 隨專案發布 | `icons/app-*.png`、`index.html` (2026-12-26) |
| 本機對話範例圖產生器 (`samples.js`) | TaiOne · 原創 MIT | 隨專案發布、無外部素材 | `samples.js` (2026-12-26) |
| 拼接與重疊對齊演算法 (`stitch-core.js`) | TaiOne · 原創 MIT | 隨專案發布、無第三方依賴 | `stitch-core.js` (2026-12-26) |

## 歷史版本

目前為首版 `v001 · Beta`，`history/index.json` 為 `[]`。後續正式發布時封存乾淨單檔並核對排除清單。

## 瀏覽統計

正式站（`https://peterkuo.github.io/stitch-long/`）僅於連線瀏覽時以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計一次瀏覽，採固定路徑 `/stitch-long/` 與標題，排除網址參數、檔名、圖片與任何使用者操作。本機預覽與離線 `offline.html` 不啟用統計。
