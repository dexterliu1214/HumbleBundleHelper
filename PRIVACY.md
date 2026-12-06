# Privacy Policy / 隱私權政策

**Last updated / 最後更新日期:** 2026-12-06  
**Extension Name / 擴充功能名稱:** Humble Bundle Steam Helper

---

## 繁體中文

**Humble Bundle Steam Helper** 重視你的隱私。本擴充功能**不會**收集、追蹤、出售或將任何個人資料傳輸至開發者或任何第三方分析伺服器。

### 1. 本擴充功能讀取哪些資料？
- **Humble Bundle 頁面內容**：僅在 `https://www.humblebundle.com/*` 讀取頁面上的遊戲名稱與方案價格，用來向 Steam 查詢對應遊戲的價格與評價。
- **Steam 擁有遊戲與願望清單（僅本機使用）**：
  - 若你在 Chrome 瀏覽器中已登入 `store.steampowered.com`，擴充功能會直接向 Steam 官方端點 `https://store.steampowered.com/dynamicstore/userdata/` 讀取你的已擁有 AppID 清單與願望清單，以在 Humble Bundle 頁面上標示「已擁有」與「願望清單」。
  - 若你在設定中自行填寫選用的 Steam Web API Key 與 SteamID64，這些設定僅儲存於你的瀏覽器 `chrome.storage`，僅用於向 Steam 官方 `api.steampowered.com` 查詢你擁有的遊戲清單。
- **Epic Games 擁有遊戲清單（選用，僅本機使用）**：當你主動在 Popup 點擊「同步 Epic 遊戲庫」時，擴充功能會向 Epic 官方帳號交易紀錄端點（`epicgames.com/account/v2/payment/ajaxGetOrderHistory`）讀取你已領取/購買的遊戲名稱並僅儲存在本機 `chrome.storage.local`，用於標示「✓ Epic 已有」。
- **Steam 歷史低價資料**：向公開的 Augmented Steam / IsThereAnyDeal 價格查詢端點（`https://api.augmentedsteam.com/prices/v2`）僅傳送遊戲 AppID 與地區代碼（如 `TW`）以取得 Steam 歷史低價，不包含任何使用者個人資料。
- **匯率資料**：向 `https://open.er-api.com/v6/latest/USD` 取得公開匯率以換算 Bundle 價格。此請求不包含任何使用者資訊。
- **頁面解析規則**：每 24 小時向本開源專案的 `selectors.json`（`raw.githubusercontent.com`）讀取純 JSON CSS 選擇器設定檔以因應網站改版。此請求不包含任何使用者資訊，且不含任何遠端執行程式碼。

### 2. 資料儲存位置
- 所有偏好設定（地區幣別、顯示選項、選用 API Key）與遊戲價格 / 遊戲庫快取皆**僅儲存在你的 Chrome 本機瀏覽器（`chrome.storage.local` / `chrome.storage.sync`）與分頁暫存（`sessionStorage`）**。
- 我們沒有建立任何後端伺服器，也不會將你的資料傳送給開發者或任何第三方。

### 3. 資料刪除
- 你隨時可在擴充功能 Popup 中點擊「清除快取」、移除選填的 API Key，或直接從 Chrome 移除本擴充功能，所有本機儲存資料將一併刪除。

---

## English

**Humble Bundle Steam Helper** respects your privacy. This extension does **not** collect, track, sell, or transmit any personal data to the developer or any third-party analytics servers.

### 1. Data Accessed
- **Humble Bundle Page Content**: Only on `https://www.humblebundle.com/*`, the extension reads visible game titles and bundle tier prices to look up corresponding Steam prices and user reviews.
- **Steam Owned Games & Wishlist (Local Only)**:
  - When you are signed in to `store.steampowered.com` in Chrome, the extension queries Steam's official endpoint `https://store.steampowered.com/dynamicstore/userdata/` directly from your browser to check which games you already own or have wishlisted.
  - If you optionally enter a Steam Web API Key and SteamID64 in the popup settings, they are stored strictly in your browser's `chrome.storage` and sent only to Steam's official API (`https://api.steampowered.com/`) to retrieve your owned games list.
- **Exchange Rates**: Queries `https://open.er-api.com/v6/latest/USD` for public currency exchange rates. No user data is included in this request.
- **Selector Rules**: Fetches the public `selectors.json` file (pure JSON CSS selectors, no executable code) from this repository on `raw.githubusercontent.com` once every 24 hours so DOM layout changes can be fixed without reinstalling. No user data is included in this request.

### 2. Data Storage & Sharing
- All settings and cached game/library metadata remain strictly inside your browser (`chrome.storage.local`, `chrome.storage.sync`, and `sessionStorage`).
- We operate no external backend servers and never share, sell, or transfer user data to third parties.

### 3. Data Deletion
- You can clear cached data or remove your optional Steam API credentials at any time from the extension popup, or uninstall the extension to remove all stored data immediately.
