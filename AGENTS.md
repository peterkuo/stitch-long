# stitch-long 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，再依固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`、`docs/RIGHTS.md` 和 Git 工作區。
- App 交付內容修改後先核對 `origin/main`，第一次預覽前執行 `node tools/prepare-preview.mjs` 編版並建置 `offline.html`，再跑 `node --test tools/verify.mjs`、`stability-lint.mjs stitch-long` 與 `stability-smoke.mjs stitch-long`。
- 新 App 首發採 **GH 單線解耦**：本對話僅完成本機驗證、填齊 `tools/directory-names.json` 與 `docs/HANDOFF.md`、乾淨本機 `git commit`、登記 Local `catalog.mjs` 並釋放鎖，GitHub 建倉、推送與公開目錄收錄統一由「GH 發布員」接手。

## 本專案特有設定

- **版號顯示**：`version.js` 維持嚴格格式 `const RELEASE = 'v001';`，介面頁首顯示 `v001 · Beta`（試作期標記）。
- **語言策略**：通用型工具，Beta 首版介面提供完整繁中（`zh-TW`）與英文（`en`）並安全回退英文（共用 Help / 更新 / 安裝 / 許願箱字串維持完整 18 語）；`tools/directory-names.json` 已填齊 18 語系簡短在地名稱。轉正式版（移除 `Beta`）前再依規劃評估補齊 18 語 UI 與執行 5 角色黑盒假人驗貨（Persona QA）。
- **R053 分享二分**：屬純個人即時圖片處理工具，分享按鈕（「複製工具連結」）收進「？」說明頁頂端，主頁保持極簡 80/20。
- **許願箱白名單**：`index.html` 與 `offline.html` 僅於「？」說明頁底部保留低調連結 `https://peterkuo.github.io/webApps/feedback/?app=stitch-long&...`，`tools/verify.mjs` 僅放行此精確前綴。
- **零上傳與記憶體原則**：圖片只存在記憶體 Canvas / DataURL 縮圖，嚴禁寫入 `localStorage` 或傳送任何網路請求。
