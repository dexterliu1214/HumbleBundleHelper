# Humble Bundle Steam Helper

> 🌐 **繁體中文** | [English](README.en.md) | [☕ 請作者喝杯咖啡 (Portaly)](https://portaly.cc/cloudsky)

一個開源、免費、免打包（Manifest V3）的 Chrome 擴充功能（支援**繁體中文 / English 自動偵測與一鍵切換**）。在瀏覽 **Humble Bundle** 時直接將 **Steam 現價、歷史低價、好評率、Metacritic 評分、Steam / Epic Games 擁有狀態** 整合進每張遊戲卡片，並提供 **可任意拖曳的買包划算度分析面板**。

---

## 功能亮點

### 1. 卡片內嵌四角資訊（零額外高度，不擋原生排版）
- **卡片右上角**：**Metacritic 媒體評分**（綠/黃/紅經典分級徽章，點擊前往 Metacritic 頁面）+ **Steam 好評率**、繁中評等標籤（壓倒性好評 / 極度好評 / 褒貶不一等）與評論總數，點擊直達 Steam 商店頁面。
- **卡片封面圖左下角**：「想要」勾選框（自動避開 Humble 原生左上角評價 / 獎項標籤，且不與底部價格擠壓，勾選不誤開彈窗）。
- **卡片右下角（緊貼 `MSRP` 下方）**：
  - **Steam 即時價格、折扣與歷史低價（史低）**（支援切換台灣 `NT$`、美國 `USD`、香港 `HKD`、日本 `JPY`、歐盟 `EUR` 等 9 種地區幣別，滑鼠移入顯示史低折扣與日期）。
  - **雙平台擁有標籤**：綠色 `✓ Steam`、紫色 `✓ Epic 已有`、雙平台 `✓ Steam+Epic`，以及藍色 `★ 願望清單`。
- **MSRP 自動換算幣別**：將卡片上原本的美金 `MSRP $XX.XX` 依每日匯率自動換算成你設定的幣別（預設台幣 `NT$`），滑鼠移上可檢視原美金標價。
- **淡化已擁有卡片**：Steam 或 Epic 任一平台已擁有的遊戲會自動淡化封面（滑鼠移入恢復清晰），一眼看出哪些還沒收。

### 2. Steam + Epic Games 雙平台遊戲庫比對
- **Steam（免設定自動偵測）**：只要在同一個瀏覽器登入過 Steam 商店，即可自動同步已擁有遊戲與願望清單；也支援在 Popup 進階區改填 **Steam Web API Key + SteamID64**。
- **Epic Games（避免重複買到限免遊戲）**：在 Popup 點擊 **「同步 Epic 遊戲庫」**，自動分頁讀取瀏覽器已登入 Epic 帳號的領取與購買紀錄（最多掃描 250 頁 / 2,500 筆，自動排除已退款訂單）。Popup 內亦提供**清單關鍵字搜尋框**與**手動貼上清單**備援。

### 3. 勾選想要遊戲 & 可拖曳買包划算度分析面板
- 右下角浮動面板自動彙總全包 Steam 總價值、平均好評率與已擁有數量，並支援**按住標題列任意拖曳**到畫面任一角落（位置自動記憶）與一鍵收合。
- 支援一鍵快捷選取：**全選未擁有**（同時排除 Steam 與 Epic 已擁有遊戲）、**選願望清單**、**清除**。
- **自動偵測 Humble Bundle 檔位價格**：切換不同購買檔位時即時重算，並依即時匯率換算成你的 Steam 幣別（亦支援手動修改金額）。
- **四級購買建議（同時比對 Steam 現價與 Steam 史低總價）**：
  - 🔥 **超級划算！比 Steam 史低還便宜**（買包比全部等 Steam 史低還省 26%+）
  - ✅ **值得入手！低於 Steam 史低總價**（買包比等全部 Steam 史低便宜）
  - 🤔 **普通，等 Steam 史低會更省**（雖比 Steam 現價便宜，但等 Steam 史低單買更省）
  - ❌ **不划算，Steam 單買更省**（比現在直接買 Steam 還貴）

### 4. 免疫 Chrome 網頁翻譯 & 高準度比對
- 直接從 Humble Bundle 頁面內嵌 Next.js 資料透過封面圖檔名還原**未經翻譯的原始英文名稱**，即使開啟 Chrome 整頁自動翻譯成中文，依然能準確查詢（例如 *V Rising / 夜族崛起*）。
- 結合 Steam `IStoreBrowseService`、`storesearch` 與 `search/results`（支援中文關鍵字且不受年齡 / 偏好過濾），並內建 DLC / 原聲帶誤配防呆。

### 5. 抗改版熱修復與自動巡檢
- **遠端選擇器熱修復（[`selectors.json`](selectors.json)）**：每 24 小時自動同步本專案的純 JSON 選擇器規則（不含任何執行程式碼，也可在 Popup 手動點「更新規則」）。若 Humble Bundle 改版，免重新下載安裝即可修復。
- **結構啟發式備援**：即使官方變更 `data-testid` 或 CSS class，仍會嘗試依遊戲卡片結構自動抓出清單。
- **GitHub Actions 每日巡檢**：每天自動驗證線上 Humble Bundle DOM 與 Steam API 健康度，異常時自動建立 Issue 通知維護者。

---

## 支援的 Humble Bundle 頁面

- Humble Game Bundles（`humblebundle.com/games/*`、`humblebundle.com/bundles/*`，支援新版 Next.js 與舊版）
- Humble Choice（`humblebundle.com/membership*`，自動展開本月全部遊戲總覽卡片、標示 Steam / Battle.net 等序號平台，並自動帶入月費與 Steam 史低比較划算度）
- Humble Store（`humblebundle.com/store*`）

---

## 安裝方式（Chrome / Edge / Brave 等 Chromium 瀏覽器）

### 方法一：下載 Release 壓縮檔（推薦，免裝開發工具）

1. 前往右側 [**Releases**](https://github.com/dexterliu1214/HumbleBundleHelper/releases/latest) 下載最新的 `humble-bundle-steam-helper-v*.zip` 並**解壓縮**到固定資料夾（安裝後請勿刪除）。
2. 在瀏覽器網址列開啟 `chrome://extensions/`（Edge 為 `edge://extensions/`）。
3. 開啟右上角的 **「開發人員模式（Developer mode）」**。
4. 點擊左上角的 **「載入未封裝項目（Load unpacked）」**，選擇解壓縮出來的資料夾（內含 `manifest.json` 的那一層）。
5. 前往任一 Humble Bundle 遊戲包頁面即可使用！

### 方法二：使用 Git Clone（方便日後 `git pull` 更新）

```bash
git clone https://github.com/dexterliu1214/HumbleBundleHelper.git
```

同樣到 `chrome://extensions/` 開啟「開發人員模式」→「載入未封裝項目」→ 選擇 `HumbleBundleHelper` 資料夾。日後更新只要執行 `git pull` 再到擴充功能頁點一下 **重新載入（↻）** 即可。

---

## 快速設定教學

1. **同步 Steam 已擁有遊戲**：在同一個瀏覽器登入 [Steam 商店](https://store.steampowered.com/login/)，點開擴充功能圖示按「重新同步遊戲庫」（或改用 Steam Web API Key + SteamID64）。
2. **同步 Epic Games 已擁有遊戲**：先點「開啟 Epic 交易頁」確認已登入 [Epic 帳號](https://www.epicgames.com/account/transactions)，再回到擴充功能 Popup 點「同步 Epic 遊戲庫」。
3. **切換語言、幣別與顯示偏好**：在 Popup 可切換介面語言（自動偵測 / 繁體中文 / English）、Steam 地區幣別（依瀏覽器語系自動預設，支援 9 種地區）、開關「淡化已擁有封面」與「右下角總覽統計列」。

---

## 專案結構

```text
HumbleBundleHelper/
├── manifest.json                  # Chrome Extension Manifest V3 設定
├── selectors.json                 # 可熱更新的純 JSON 頁面選擇器規則
├── icons/                         # 擴充功能圖示 (16 / 48 / 128 px)
├── src/
│   ├── shared.js                  # 標題比對、價格/評價格式化、Epic 比對、划算度評估、規則驗證
│   ├── background.js              # Service Worker：Steam/Epic 同步、限流佇列、快取、匯率與遠端規則
│   ├── content.js                 # Humble DOM / Next.js 資料解析、卡片內嵌 UI、MSRP 換算與浮動面板
│   ├── content.css                # 注入卡片四角標籤與右下角划算度面板樣式
│   ├── popup.html / .css / .js    # 擴充功能設定與同步介面
├── scripts/
│   ├── build-zip.sh               # 打包純淨 Release ZIP 至 dist/
│   └── health-check.mjs           # 線上 Humble DOM 與 Steam API 健康度檢查腳本
├── tests/
│   └── shared.test.js             # 單元測試（Node 內建 test runner）
└── .github/workflows/
    └── health-check.yml           # 每日自動巡檢與異常開 Issue Workflow
```

## 開發、測試與打包

本專案為純原生 JavaScript（Manifest V3），零外部 npm 依賴：

```bash
# 執行單元測試（需要 Node.js 18+）
npm test

# 執行線上 Humble Bundle DOM 與 Steam API 巡檢
npm run health-check

# 打包純淨的擴充功能 Release ZIP 到 dist/
npm run package
```

## 隱私權與授權

- 所有查詢、偏好設定與 Steam / Epic 遊戲庫快取皆**僅儲存在你的瀏覽器本機**，無任何後端追蹤伺服器，詳見 [PRIVACY.md](PRIVACY.md)。
- 本專案採用 [MIT License](LICENSE) 開源釋出。

<a id="support"></a>

## ☕ 支持這個專案 / Support

這個擴充功能完全免費、無廣告、無追蹤。如果它幫你省下了買包踩雷或重複購買的錢，歡迎用以下方式支持作者持續維護：

- ☕ **[透過 Portaly 請作者喝杯咖啡](https://portaly.cc/cloudsky)**（支援 LINE Pay / 信用卡 / 超商 / ATM）
- ⭐ 在本專案右上角按一顆 **GitHub Star**，並分享給身邊常買 Humble Bundle 的朋友
- 🐛 遇到 Humble 改版或配對異常時，歡迎到 [Issues](https://github.com/dexterliu1214/HumbleBundleHelper/issues) 回報
