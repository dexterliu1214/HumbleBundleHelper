# Humble Bundle Steam Helper

一個開源、免費、免打包（Manifest V3）的 Chrome 擴充功能，在瀏覽 **Humble Bundle** 頁面時自動顯示每款遊戲的 **Steam 即時價格、好評率、是否已擁有**，並讓你**勾選真正想玩的遊戲，自動判斷買這個包到底划不划算**！

## 功能特色

- **Steam 即時價格與折扣**：顯示各款遊戲目前的 Steam 售價、原價與折扣百分比（支援切換台灣 `NT$`、美國 `USD`、香港 `HKD`、日本 `JPY`、歐盟 `EUR` 等多地區幣別）。
- **Steam 好評率與評論數**：顯示好評百分比、繁中評等標籤（壓倒性好評、極度好評、褒貶不一等）與總評論數，滑鼠移上去可看詳細正負評數，點擊直達 Steam 商店頁。
- **自動偵測 Steam 與 Epic Games 是否已擁有 / 願望清單**：
  - **Steam**：只要在同一個 Chrome 瀏覽器登入過 Steam 商店，自動標示 `✓ 已擁有`（並淡化封面方便快速掃描）與 `★ 願望清單`；也支援選用 **Steam Web API Key + SteamID64**。
  - **Epic Games**：在 Popup 點擊「同步 Epic 遊戲庫」即可讀取你瀏覽器已登入 Epic 帳號的領取/購買紀錄（也支援手動貼上清單），已領過的遊戲會顯示紫色 `✓ Epic 已有`（或雙平台 `✓ Steam+Epic`），避免重複花錢買到以前在 Epic 免費領過的遊戲！
- **勾選想要遊戲 & 買包划算度分析**：
  - 每張遊戲卡片下方皆可勾選「想要」，並提供「全選未擁有 / 選願望清單 / 清除」快捷鈕。
  - 自動偵測目前選擇的 Humble Bundle 檔位價格並依匯率換算成你的 Steam 幣別（也可手動微調金額），即時給出四級購買建議（🔥 超級划算 / ✅ 值得入手 / 🤔 普通可等特價 / ❌ 不划算單買更省）。
- **支援頁面**：Humble Game Bundles（含新版 Next.js 頁面與舊版）、Humble Choice、Humble Store。
- **抗改版自動熱修復**：內建結構啟發式備援，並每 24 小時自動同步本專案的 [`selectors.json`](selectors.json) 選擇器規則（純 JSON、不含程式碼），若 Humble 改版無需重新下載 ZIP 即可熱修復，同時搭配 GitHub Actions 每日自動巡檢。
- **隱私友善**：無任何後端追蹤伺服器，所有查詢與快取僅在瀏覽器本機執行（詳見 [PRIVACY.md](PRIVACY.md)）。

---

## 安裝方式（Chrome / Edge / Brave 等 Chromium 瀏覽器）

### 方法一：直接下載 Release 壓縮檔（推薦，免裝任何開發工具）

1. 前往本頁右側的 [**Releases**](../../releases/latest) 下載最新的 `humble-bundle-steam-helper-v*.zip` 並**解壓縮**到固定資料夾（安裝後請勿刪除該資料夾）。
2. 在瀏覽器網址列輸入 `chrome://extensions/`（Edge 為 `edge://extensions/`）。
3. 開啟右上角的 **「開發人員模式（Developer mode）」**。
4. 點擊左上角的 **「載入未封裝項目（Load unpacked）」**，選擇剛剛解壓縮出來的資料夾（內含 `manifest.json` 的那一層）。
5. 前往任一 Humble Bundle 遊戲包頁面即可開始使用！

### 方法二：使用 Git Clone（方便日後 `git pull` 更新）

```bash
git clone https://github.com/dexterliu1214/HumbleBundleHelper.git
```

接著同樣到 `chrome://extensions/` 開啟「開發人員模式」→「載入未封裝項目」→ 選擇 `HumbleBundleHelper` 資料夾即可。

---

## 如何顯示「Steam 是否已擁有」

1. **自動偵測（推薦，免設定）**：在同一個瀏覽器開啟並登入 [Steam 商店](https://store.steampowered.com/login/)，再點一下擴充功能圖示（或右下角面板的 `↻` 按鈕）同步即可。
2. **進階備援（Steam Web API）**：若不想在瀏覽器登入 Steam，可點擊擴充功能圖示 → 展開「進階：使用 Steam Web API」填入你的 Steam Web API Key 與 17 位數 SteamID64。

---

## 開發與打包

本專案採用純原生 JavaScript（Manifest V3），無任何外部 npm 依賴：

```bash
# 執行單元測試（需要 Node.js 18+）
npm test

# 測試線上 Humble Bundle DOM 與 Steam API 健康度
npm run health-check

# 打包純淨的擴充功能 Release ZIP 到 dist/
npm run package
```

## License

[MIT](LICENSE)
