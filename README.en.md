# Humble Bundle Steam Helper

> 🌐 [繁體中文](README.md) | **English** | [☕ Buy me a coffee (Portaly)](https://portaly.cc/cloudsky)

A free, open-source, zero-build Chrome Extension (Manifest V3) that embeds **Steam regional prices, Steam historical lows, user review scores, Metacritic scores, and Steam + Epic Games ownership badges** directly onto Humble Bundle game cards — complete with a **freely draggable Bundle Value Analyzer** that compares your selected games against both Steam current prices and Steam historical lows.

---

## Features

### 1. Clean 4-Corner Card Overlay (Zero Extra Height)
- **Top-Right**: **Metacritic score badge** (green/yellow/red, links to Metacritic) + **Steam review percentage, rating label, and review count** (links directly to the Steam store page).
- **Cover Image Bottom-Left**: **"Want" checkbox** (intentionally positioned away from Humble's native top-left award/review pills and separate from the bottom price row, never accidentally triggering Humble's modal).
- **Bottom-Right (right under `MSRP`)**:
  - **Steam current price, discount %, and Steam Historical Low** (powered by Augmented Steam / IsThereAnyDeal; hover for historical low discount & date).
  - **Dual-platform ownership badges**: `✓ Steam`, `✓ Epic Owned`, `✓ Steam+Epic`, and `★ Wishlist`.
- **Auto-Converted MSRP**: Converts USD `MSRP $XX.XX` on cards into your selected Steam currency using daily exchange rates (hover to inspect the original USD price).
- **Dim Owned Games**: Automatically dims cards you already own on Steam or Epic Games (hover to restore full clarity).

### 2. Steam + Epic Games Library Detection
- **Steam (Zero-Config Auto-Sync)**: Automatically reads your owned games and wishlist when you're signed into Steam in the same browser. Optionally supports **Steam Web API Key + SteamID64** in the Popup.
- **Epic Games (Stop Buying Freebies You Already Claimed)**: Click **"Sync Epic Library"** in the Popup to scan your signed-in Epic Games order history (up to 250 pages / 2,500 orders, automatically excluding refunded orders). Includes an in-popup library search inspector and manual title import fallback.

### 3. Interactive "Want" Selection & Draggable Value Analyzer
- Floating summary panel shows total Steam value, average review score, and owned count — **drag the header bar to place it anywhere on screen** (position persists across sessions) or collapse it with one click.
- Quick-select actions: **Unowned** (skips both Steam and Epic owned games), **Wishlist**, and **Clear**.
- **Auto-detects Humble Bundle tier prices** as you switch tiers and converts them to your selected currency (manual override also supported).
- **4-Tier Verdict (compared against both Steam Current & Steam Historical Low)**:
  - 🔥 **Steal! Beats Steam Hist. Low** (saves 26%+ even compared to waiting for Steam historical lows)
  - ✅ **Worth It! Under Steam Hist. Low** (cheaper than buying all selected games at their Steam historical lows)
  - 🤔 **Meh — Steam Hist. Low is Cheaper** (cheaper than Steam today, but waiting for Steam sales costs less)
  - ❌ **Not Worth It — Cheaper on Steam** (buying your selected games directly on Steam costs less right now)

### 4. Auto-Translate Proof & High-Accuracy Matching
- Extracts original untranslated English game titles from Humble Bundle's embedded Next.js payload using cover image hashes, so matching stays accurate even if Chrome Auto-Translate is enabled.
- Combines Steam `IStoreBrowseService`, `storesearch`, and `search/results` with DLC/Soundtrack/Pack mismatch guards.

### 5. Bilingual UI & Self-Healing Selectors
- **Bilingual UI (`English` / `繁體中文`)**: Automatically matches your browser language and auto-selects your default Steam region (`US`, `TW`, `HK`, `JP`, `GB`, `DE/EU`, `CA`, `AU`, `CN`), with one-click switching in the Popup.
- **Remote Selector Hotfix ([`selectors.json`](selectors.json))**: Syncs pure-JSON DOM selector rules every 24 hours (zero executable code) with heuristic fallback and a daily GitHub Actions health check.

---

## Supported Pages

- Humble Game Bundles (`humblebundle.com/games/*`, `humblebundle.com/bundles/*`)
- Humble Choice (`humblebundle.com/membership*` — automatically expands the full monthly game lineup grid beneath the carousel, tags Steam vs non-Steam keys like Battle.net, and auto-detects the monthly subscription price)
- Humble Store (`humblebundle.com/store*`)

---

## Installation (Chrome / Edge / Brave / Chromium)

### Option 1: Download Release ZIP (Recommended)

1. Go to [**Releases**](https://github.com/dexterliu1214/HumbleBundleHelper/releases/latest), download the latest `humble-bundle-steam-helper-v*.zip`, and **extract** it to a permanent folder.
2. Open `chrome://extensions/` (or `edge://extensions/`).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted folder (the one containing `manifest.json`).
5. Visit any Humble Bundle page and enjoy!

### Option 2: Git Clone

```bash
git clone https://github.com/dexterliu1214/HumbleBundleHelper.git
```

Load the cloned folder via `chrome://extensions/` → **Developer mode** → **Load unpacked**. To update later, run `git pull` and click **Reload (↻)** on the extension card.

---

## Quick Setup

1. **Sync Steam Library**: Sign in to [Steam Store](https://store.steampowered.com/login/) in the same browser, then open the extension popup and click **Sync Library** (or use a Steam Web API Key + SteamID64).
2. **Sync Epic Library**: Click **Epic Transactions** in the popup to make sure you're signed in, then click **Sync Epic Library**.
3. **Customize**: Choose your UI language, Steam region/currency, owned-card dimming, and summary bar visibility in the popup.

---

## Development & Testing

Zero-build vanilla JavaScript (Manifest V3) with zero npm runtime dependencies:

```bash
# Run unit tests (Node.js 18+)
npm test

# Run live Humble Bundle DOM & Steam API health check
npm run health-check

# Build a clean release ZIP into dist/
npm run package
```

## Privacy & License

- All queries, settings, and Steam/Epic library caches are stored **locally in your browser only**. No analytics, no tracking servers. See [PRIVACY.md](PRIVACY.md).
- Released under the [MIT License](LICENSE).

<a id="support"></a>

## ☕ Support

This extension is 100% free, open-source, ad-free, and tracker-free. If it saved you money or stopped you from buying duplicates, you can support ongoing maintenance by:

- ☕ **[Support the developer on Portaly](https://portaly.cc/cloudsky)**
- ⭐ Giving this repository a **GitHub Star** and sharing it with fellow bundle hunters
- 🐛 Reporting broken pages or matching bugs in [Issues](https://github.com/dexterliu1214/HumbleBundleHelper/issues)
