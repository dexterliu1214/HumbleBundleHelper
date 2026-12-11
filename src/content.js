(() => {
  'use strict';

  const BADGE_CLASS = 'hbsh-badge';
  const HOST_CLASS = 'hbsh-card-host';
  const PADDED_CLASS = 'hbsh-card-padded';
  const MSRP_CONVERTED_CLASS = 'hbsh-msrp-converted';
  const MSRP_HIDDEN_CLASS = 'hbsh-msrp-orig-hidden';
  const OWNED_CARD_CLASS = 'hbsh-card-owned';
  const WANTED_CARD_CLASS = 'hbsh-card-wanted';
  const SUMMARY_ID = 'hbsh-summary-bar';
  const CHOICE_GRID_ID = 'hbsh-choice-grid-section';
  const SUMMARY_POS_STORAGE_KEY = 'hbsh_summary_pos';

  const FALLBACK_USD_RATES = {
    USD: 1,
    TWD: 32.5,
    HKD: 7.8,
    JPY: 154,
    CNY: 7.25,
    GBP: 0.79,
    EUR: 0.92,
    CAD: 1.38,
    AUD: 1.54,
  };

  const REGION_CURRENCY_MAP = {
    TW: 'TWD',
    US: 'USD',
    HK: 'HKD',
    JP: 'JPY',
    CN: 'CNY',
    GB: 'GBP',
    DE: 'EUR',
    CA: 'CAD',
    AU: 'AUD',
  };

  const CURRENCY_SYMBOL_MAP = {
    TWD: 'NT$',
    USD: '$',
    HKD: 'HK$',
    JPY: '¥',
    CNY: '¥',
    GBP: '£',
    EUR: '€',
    CAD: 'CDN$',
    AUD: 'A$',
  };

  const NON_GAME_PATTERNS = [
    /\b\d+%\s*off\b/i,
    /\bcoupon\b/i,
    /\bvoucher\b/i,
    /\bdiscount\b/i,
    /\bhumble\s+choice\b/i,
    /\bmonth(?:s)?\s+of\b/i,
    /\bsubscription\b/i,
    /\bstore\s+credit\b/i,
  ];

  let settings = {
    enabled: true,
    language: 'auto',
    countryCode: 'TW',
    dimOwned: true,
    showSummaryBar: true,
  };

  const UI_TEXT = {
    'zh-TW': {
      loadingShort: '讀取 Steam...',
      loadingFull: '讀取 Steam 價格與評價...',
      searchFailedShort: '查詢失敗 • 搜尋 ↗',
      searchFailedFull: 'Steam 查詢失敗，點擊搜尋 ↗',
      searchFailedTitle: '點擊前往 Steam 手動搜尋',
      notFoundShort: 'Steam 查無資料 • 搜尋 ↗',
      notFoundFull: 'Steam 查無資料 • 手動搜尋 ↗',
      notFoundTitle: (t) => `在 Steam 商店搜尋「${t}」`,
      freeToPlay: '免費遊玩',
      noPrice: '無定價',
      noReviews: '暫無評價',
      ownedBoth: '✓ Steam+Epic',
      ownedSteamShort: '✓ Steam',
      ownedDefault: '✓ 已擁有',
      ownedEpic: '✓ Epic 已有',
      wishlistPill: '★ 願望清單',
      ownedBothTip: (n) => `Steam 與 Epic Games 皆已擁有（Epic：${n}）`,
      ownedSteamTip: '你的 Steam 遊戲庫已擁有此遊戲',
      ownedEpicTip: (n) => `你的 Epic Games 遊戲庫已擁有此遊戲（對應：${n}）`,
      wishlistTip: '此遊戲在你的 Steam 願望清單中',
      wantUnchecked: '想要',
      wantChecked: '已選',
      wantTip: '勾選真正想要的遊戲，右下角自動判斷買這包划不划算',
      lowNow: '史低',
      lowNowTip: '目前 Steam 價格即為歷史低價',
      lowTag: (p) => `史低 ${p}`,
      lowTip: (p, cut) => `Steam 歷史低價 ${p}${cut > 0 ? ` (-${cut}%)` : ''}`,
      mcTip: (s) => `Metacritic 媒體評分：${s} / 100（點擊查看 Metacritic）`,
      tipMatched: (n) => `Steam 對應遊戲：${n}`,
      tipPriceSale: (f, i, d) => `目前價格：${f}（原價 ${i}，-${d}%）`,
      tipPrice: (f) => `目前價格：${f}`,
      tipLow: (f, cut, dt) => `Steam 歷史低價：${f}（${cut > 0 ? `-${cut}%` : '原價'}${dt ? `，${dt}` : ''}）`,
      tipReview: (p, l, pos, tot) => `Steam 評價：${p}% ${l}（好評 ${pos} / 總計 ${tot}）`,
      tipMc: (s) => `Metacritic 評分：${s} / 100`,
      tipSteamOwned: 'Steam：✓ 已擁有',
      tipSteamWish: 'Steam：★ 在願望清單中',
      tipSteamNone: 'Steam：尚未擁有',
      tipSteamLogin: 'Steam：請先在 Chrome 登入 Steam 以顯示擁有狀態',
      tipEpicOwned: (n) => `Epic Games：✓ 已擁有（${n}）`,
      tipEpicNone: 'Epic Games：尚未擁有',
      tipOpenSteam: '點擊開啟 Steam 商店頁面',
      msrpTip: (orig, from, to) => `原標價 MSRP ${orig} ${from}（依匯率換算為 ${to}）`,
      retailTip: (orig, from, to) => `原標價 Retail ${orig} ${from}（依匯率換算為 ${to}）`,
      choiceGridTitle: (n) => `本月 Humble Choice 遊戲總覽（${n} 款）`,
      choiceGridSub: '點擊卡片可切換上方介紹，勾選封面左下「想要」即時計算買月包划不划算',
      choiceNonSteamTip: (p) => `此遊戲在 Humble Choice 提供 ${p} 序號（非 Steam 序號），Steam 價格與評價僅供參考`,
      choiceSteamTip: '此遊戲提供 Steam 序號',
      panelTitle: 'Steam 划算度分析',
      panelDragTip: '按住拖曳移動面板，雙擊恢復預設右下角',
      pillExpandTip: '點擊展開，或按住拖曳移動位置',
      pillLabel: (f, tot) => `Steam 划算分析 (${f}/${tot})`,
      pillCount: (n) => `${n}款`,
      syncTip: '重新同步 Steam 遊戲庫',
      collapseTip: '收合',
      statTotal: '全包 Steam 價',
      statAvgRev: '平均好評',
      statOwnedEpic: '已擁有 (含Epic)',
      statOwnedWish: '已擁有 / 願望',
      statOwnStatus: '擁有狀態',
      loginSteamShort: '登入 Steam ↗',
      btnAllUnowned: '全選未擁有',
      btnWishlist: (n) => `選願望清單 (${n})`,
      btnClear: (n) => `清除 (${n})`,
      bundlePriceLabel: 'Bundle 價',
      bundlePricePlaceholder: '輸入金額',
      btnAutoPrice: '自動',
      btnAutoPriceTip: '恢復自動偵測的方案價格',
      selectedLine: (n) => `已勾選 <strong>${n}</strong> 款 • Steam 現價`,
      histLine: (c, p) => `Steam 史低合計${c < p ? `（${c}/${p} 有史低）` : ''}`,
      vsLowTag: (pct) => (pct >= 0 ? `比史低 -${pct}%` : `比史低 +${Math.abs(pct)}%`),
    },
    en: {
      loadingShort: 'Loading Steam...',
      loadingFull: 'Loading Steam price & reviews...',
      searchFailedShort: 'Lookup failed • Search ↗',
      searchFailedFull: 'Steam lookup failed • Search ↗',
      searchFailedTitle: 'Click to search on Steam',
      notFoundShort: 'Not on Steam • Search ↗',
      notFoundFull: 'Not found on Steam • Search ↗',
      notFoundTitle: (t) => `Search "${t}" on Steam`,
      freeToPlay: 'Free to Play',
      noPrice: 'No price',
      noReviews: 'No reviews',
      ownedBoth: '✓ Steam+Epic',
      ownedSteamShort: '✓ Steam',
      ownedDefault: '✓ Owned',
      ownedEpic: '✓ On Epic',
      wishlistPill: '★ Wishlist',
      ownedBothTip: (n) => `Owned on both Steam & Epic Games (Epic: ${n})`,
      ownedSteamTip: 'Already in your Steam library',
      ownedEpicTip: (n) => `Owned on Epic Games (${n})`,
      wishlistTip: 'On your Steam wishlist',
      wantUnchecked: 'Want',
      wantChecked: 'Picked',
      wantTip: 'Check games you actually want to calculate if this bundle is worth buying',
      lowNow: 'Hist. Low',
      lowNowTip: 'Current Steam price matches its historical low',
      lowTag: (p) => `Low ${p}`,
      lowTip: (p, cut) => `Steam historical low: ${p}${cut > 0 ? ` (-${cut}%)` : ''}`,
      mcTip: (s) => `Metacritic score: ${s} / 100 (click to view on Metacritic)`,
      tipMatched: (n) => `Steam match: ${n}`,
      tipPriceSale: (f, i, d) => `Steam price: ${f} (Reg. ${i}, -${d}%)`,
      tipPrice: (f) => `Steam price: ${f}`,
      tipLow: (f, cut, dt) => `Steam historical low: ${f} (${cut > 0 ? `-${cut}%` : 'Reg.'}${dt ? `, ${dt}` : ''})`,
      tipReview: (p, l, pos, tot) => `Steam reviews: ${p}% ${l} (${pos} positive / ${tot} total)`,
      tipMc: (s) => `Metacritic: ${s} / 100`,
      tipSteamOwned: 'Steam: ✓ Owned',
      tipSteamWish: 'Steam: ★ On Wishlist',
      tipSteamNone: 'Steam: Not owned',
      tipSteamLogin: 'Steam: Sign in to Steam in Chrome to check ownership',
      tipEpicOwned: (n) => `Epic Games: ✓ Owned (${n})`,
      tipEpicNone: 'Epic Games: Not owned',
      tipOpenSteam: 'Click to open Steam store page',
      msrpTip: (orig, from, to) => `Original MSRP ${orig} ${from} (converted to ${to})`,
      retailTip: (orig, from, to) => `Original Retail ${orig} ${from} (converted to ${to})`,
      choiceGridTitle: (n) => `This Month's Humble Choice Lineup (${n} games)`,
      choiceGridSub: 'Click a card to preview above • Check "Want" on covers to compare against Steam prices & lows',
      choiceNonSteamTip: (p) => `Redeems on ${p} (not a Steam key) — Steam price & reviews shown for reference`,
      choiceSteamTip: 'Redeems on Steam',
      panelTitle: 'Bundle Value Analyzer',
      panelDragTip: 'Drag to move panel • Double-click to reset position',
      pillExpandTip: 'Click to expand, or drag to move',
      pillLabel: (f, tot) => `Steam Value (${f}/${tot})`,
      pillCount: (n) => `${n} picked`,
      syncTip: 'Resync Steam library',
      collapseTip: 'Collapse',
      statTotal: 'Steam Total',
      statAvgRev: 'Avg Reviews',
      statOwnedEpic: 'Owned (+Epic)',
      statOwnedWish: 'Owned / Wish',
      statOwnStatus: 'Ownership',
      loginSteamShort: 'Sign in ↗',
      btnAllUnowned: 'All Unowned',
      btnWishlist: (n) => `Wishlist (${n})`,
      btnClear: (n) => `Clear (${n})`,
      bundlePriceLabel: 'Bundle Price',
      bundlePricePlaceholder: 'Amount',
      btnAutoPrice: 'Auto',
      btnAutoPriceTip: 'Restore auto-detected tier price',
      selectedLine: (n) => `Picked <strong>${n}</strong> • Steam Now`,
      histLine: (c, p) => `Steam Hist. Low${c < p ? ` (${c}/${p} found)` : ''}`,
      vsLowTag: (pct) => (pct >= 0 ? `-${pct}% vs Low` : `+${Math.abs(pct)}% vs Low`),
    },
  };

  function getUiLang() {
    if (settings.language === 'zh-TW' || settings.language === 'en') {
      return settings.language;
    }
    try {
      const loc = (chrome.i18n?.getUILanguage?.() || navigator.language || 'en').toLowerCase();
      return loc.startsWith('zh') ? 'zh-TW' : 'en';
    } catch {
      return 'en';
    }
  }

  function ui() {
    return UI_TEXT[getUiLang()] || UI_TEXT['zh-TW'];
  }

  let steamLibrary = {
    loggedIn: false,
    ownedApps: [],
    wishlistApps: [],
    ownedCount: 0,
    wishlistCount: 0,
  };

  let exchangeRates = { ...FALLBACK_USD_RATES };

  const DEFAULT_SELECTOR_CONFIG = {
    schemaVersion: 1,
    updatedAt: '2026-12-11',
    modernBundle: {
      card: ['[data-testid="bundle-item-card"]'],
      titleImg: ['[data-testid="product-thumbnail"] img[alt]', 'img[alt]'],
      titleText: ['.line-clamp-2', '.font-extrabold', 'h2', 'h3'],
      steamIcon: ['[aria-label="Steam"]', '[data-testid="platform-icons"] [aria-label*="Steam" i]'],
    },
    legacyBundle: {
      card: ['.tier-item-view', '.desktop-tier-item-view', '[data-component="mosaic-product-item"]'],
      title: ['.item-title', '.item-title-text', '.tier-item-title', '[class*="item-title"]'],
      mount: ['.item-details', '.tier-item-details', '.item-title-container'],
    },
    choice: {
      card: ['.content-choice', '.js-content-choice'],
      title: ['.content-choice-title', '[class*="choice-title"]'],
      mount: ['.content-choice-title-container', '.title-and-delivery-methods'],
      carousel: [
        'section[aria-label="Media carousel"]',
        '[role="region"][aria-roledescription="carousel"]',
      ],
    },
    store: {
      card: ['.entity-block-container', '.entity'],
      title: ['.entity-title'],
      mount: ['.entity-meta'],
      detailHeading: [
        '.human_name-view',
        'h1.human_name-view',
        '.product-header-view h1',
        '[data-entity-kind="product"] h1',
      ],
    },
    pricing: {
      customTierActive: ['[data-testid="bundle-custom-tier"][data-state="on"]'],
      activeTierRadio: [
        'button[role="radio"][aria-checked="true"]',
        'button[role="radio"][data-state="on"]',
      ],
      anyTierRadio: ['button[role="radio"][aria-label*="for "]'],
      legacyTier: ['.js-tier-selection.selected', '.tier-header', '.choice-price', '.membership-price'],
      choiceHero: [
        '[data-testid="full-width-promo"] h2',
        '[data-testid="full-width-promo"] h1',
        'main h2',
      ],
    },
  };

  function mergeSelectorConfig(incoming) {
    if (!incoming || typeof incoming !== 'object') return DEFAULT_SELECTOR_CONFIG;
    const mergeGroup = (key) => {
      const base = DEFAULT_SELECTOR_CONFIG[key];
      const inc = incoming[key] && typeof incoming[key] === 'object' ? incoming[key] : {};
      const out = {};
      for (const field of Object.keys(base)) {
        out[field] = Array.isArray(inc[field]) && inc[field].length > 0 ? inc[field] : base[field];
      }
      return out;
    };
    return {
      schemaVersion: incoming.schemaVersion || DEFAULT_SELECTOR_CONFIG.schemaVersion,
      updatedAt: incoming.updatedAt || DEFAULT_SELECTOR_CONFIG.updatedAt,
      modernBundle: mergeGroup('modernBundle'),
      legacyBundle: mergeGroup('legacyBundle'),
      choice: mergeGroup('choice'),
      store: mergeGroup('store'),
      pricing: mergeGroup('pricing'),
    };
  }

  let selectorConfig = mergeSelectorConfig(null);

  function safeQuerySelector(root, selectors) {
    if (!root || !Array.isArray(selectors)) return null;
    for (const sel of selectors) {
      if (typeof sel !== 'string' || !sel.trim()) continue;
      try {
        const el = root.querySelector(sel);
        if (el) return el;
      } catch {
        // Ignore invalid selector from remote config
      }
    }
    return null;
  }

  function safeQuerySelectorAll(root, selectors) {
    if (!root || !Array.isArray(selectors)) return [];
    const results = [];
    const seen = new Set();
    for (const sel of selectors) {
      if (typeof sel !== 'string' || !sel.trim()) continue;
      try {
        const nodes = root.querySelectorAll(sel);
        for (const node of nodes) {
          if (!seen.has(node)) {
            seen.add(node);
            results.push(node);
          }
        }
      } catch {
        // Ignore invalid selector from remote config
      }
    }
    return results;
  }

  // Set<normalizedTitle> of games the user marked as "想要" on the current page
  let wantedKeys = new Set();
  // Detected Humble Bundle tier price: { amount, currency, label } | null
  let detectedBundlePrice = null;
  // Optional user override in Steam currency (major units, e.g. 455 for NT$ 455)
  let manualBundlePriceMajor = null;
  // Humble Choice parsed monthly lineup & monthly price from Next.js RSC payload
  let choiceProducts = [];
  let choiceMonthlyPriceFromRsc = null;
  let choiceFetchAttemptedPath = null;

  function isHumbleChoicePage() {
    return /^\/membership(?:\/|$)/i.test(location.pathname || '');
  }

  // Map<normalizedTitle, steamAppId> extracted from Humble embedded JSON
  let embeddedAppIdMap = new Map();
  // Map<productMediaFilename, originalUntranslatedTitle> from Next.js RSC scripts (immune to Chrome Translate!)
  let imageHashToTitleMap = new Map();
  // Map<Element, { title, data, cardEl, badgeEl }>
  const trackedItems = new Map();

  let scanTimer = null;
  let lastUrl = location.href;
  let summaryCollapsed = false;
  let summaryPos = null; // { left, top } | null (default bottom-right)
  let summarySuppressClick = false;
  let isInitialized = false;

  function loadSummaryPos() {
    try {
      const raw = localStorage.getItem(SUMMARY_POS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.left === 'number' &&
        typeof parsed.top === 'number' &&
        !Number.isNaN(parsed.left) &&
        !Number.isNaN(parsed.top)
      ) {
        summaryPos = { left: parsed.left, top: parsed.top };
      }
    } catch {
      // Ignore storage errors
    }
  }

  function saveSummaryPos(pos) {
    summaryPos = pos;
    try {
      if (pos) {
        localStorage.setItem(SUMMARY_POS_STORAGE_KEY, JSON.stringify(pos));
      } else {
        localStorage.removeItem(SUMMARY_POS_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }

  function clampSummaryPosition(left, top, bar) {
    const margin = 8;
    const rect = bar.getBoundingClientRect();
    const width = rect.width || 345;
    const height = rect.height || 160;
    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const maxTop = Math.max(margin, window.innerHeight - height - margin);
    return {
      left: Math.round(Math.min(Math.max(left, margin), maxLeft)),
      top: Math.round(Math.min(Math.max(top, margin), maxTop)),
    };
  }

  function applySummaryPosition(bar) {
    if (!bar) return;
    if (!summaryPos) {
      bar.style.left = '';
      bar.style.top = '';
      bar.style.right = '18px';
      bar.style.bottom = '18px';
      return;
    }
    const clamped = clampSummaryPosition(summaryPos.left, summaryPos.top, bar);
    bar.style.right = 'auto';
    bar.style.bottom = 'auto';
    bar.style.left = `${clamped.left}px`;
    bar.style.top = `${clamped.top}px`;
  }

  function bindSummaryDrag(bar, handleEl) {
    if (!bar || !handleEl) return;

    handleEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const target = e.target;
      if (target instanceof Element && target.closest('.hbsh-icon-btn, input, a')) {
        return;
      }

      const rect = bar.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const originLeft = rect.left;
      const originTop = rect.top;
      let dragging = false;

      const onMove = (moveEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;
        if (!dragging && Math.hypot(dx, dy) < 4) return;

        if (!dragging) {
          dragging = true;
          bar.classList.add('hbsh-dragging');
        }

        moveEvent.preventDefault();
        const next = clampSummaryPosition(originLeft + dx, originTop + dy, bar);
        summaryPos = next;
        bar.style.right = 'auto';
        bar.style.bottom = 'auto';
        bar.style.left = `${next.left}px`;
        bar.style.top = `${next.top}px`;
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        bar.classList.remove('hbsh-dragging');

        if (dragging) {
          summarySuppressClick = true;
          saveSummaryPos(summaryPos);
          setTimeout(() => {
            summarySuppressClick = false;
          }, 80);
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  }

  function getWantedStorageKey() {
    return `hbsh_wanted:${location.pathname}`;
  }

  function loadWantedFromSession() {
    try {
      const raw = sessionStorage.getItem(getWantedStorageKey());
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          wantedKeys = new Set(arr.filter((x) => typeof x === 'string'));
          return;
        }
      }
    } catch {
      // Ignore storage errors
    }
    wantedKeys = new Set();
  }

  function saveWantedToSession() {
    try {
      sessionStorage.setItem(getWantedStorageKey(), JSON.stringify(Array.from(wantedKeys)));
    } catch {
      // Ignore storage errors
    }
  }

  function parsePriceFromText(text) {
    if (!text || typeof text !== 'string') return null;
    const cleaned = text.replace(/\s+/g, ' ').trim();
    const patterns = [
      { regex: /NT\$\s*([\d,]+(?:\.\d+)?)/i, currency: 'TWD' },
      { regex: /TWD\s*([\d,]+(?:\.\d+)?)/i, currency: 'TWD' },
      { regex: /HK\$\s*([\d,]+(?:\.\d+)?)/i, currency: 'HKD' },
      { regex: /(?:CA|CDN)\$\s*([\d,]+(?:\.\d+)?)/i, currency: 'CAD' },
      { regex: /A\$\s*([\d,]+(?:\.\d+)?)/i, currency: 'AUD' },
      { regex: /US\$\s*([\d,]+(?:\.\d+)?)/i, currency: 'USD' },
      { regex: /€\s*([\d,]+(?:\.\d+)?)/, currency: 'EUR' },
      { regex: /£\s*([\d,]+(?:\.\d+)?)/, currency: 'GBP' },
      { regex: /¥\s*([\d,]+(?:\.\d+)?)/, currency: 'JPY' },
      { regex: /\$\s*([\d,]+(?:\.\d+)?)/, currency: 'USD' },
    ];
    for (const { regex, currency } of patterns) {
      const m = cleaned.match(regex);
      if (m) {
        const amount = Number(m[1].replace(/,/g, ''));
        if (!Number.isNaN(amount) && amount > 0) {
          return { amount, currency };
        }
      }
    }
    return null;
  }

  function convertAmount(amount, fromCurrency, toCurrency) {
    if (typeof amount !== 'number' || Number.isNaN(amount)) return null;
    const from = (fromCurrency || 'USD').toUpperCase();
    const to = (toCurrency || 'TWD').toUpperCase();
    if (from === to) return amount;
    const fromRate = exchangeRates[from] || FALLBACK_USD_RATES[from];
    const toRate = exchangeRates[to] || FALLBACK_USD_RATES[to];
    if (!fromRate || !toRate) return null;
    return (amount / fromRate) * toRate;
  }

  /**
   * Detect currently selected Humble Bundle tier price from the page DOM.
   */
  function detectBundlePriceFromDom() {
    const pricingCfg = selectorConfig.pricing;

    // 1. Modern Next.js Bundle custom tier when active
    const customTierBtn = safeQuerySelector(document, pricingCfg.customTierActive);
    if (customTierBtn) {
      const inputEl = document.querySelector('input[type="number"], input[inputmode="decimal"]');
      if (inputEl && Number(inputEl.value) > 0) {
        const parsedHint = parsePriceFromText(customTierBtn.textContent || '');
        return {
          amount: Number(inputEl.value),
          currency: parsedHint?.currency || 'USD',
          label: '自訂金額',
        };
      }
    }

    // 2. Modern Next.js Bundle tier radio buttons (e.g. aria-label="9 items for $14.00")
    const activeRadios = safeQuerySelectorAll(document, pricingCfg.activeTierRadio);
    for (const btn of activeRadios) {
      const aria = btn.getAttribute('aria-label') || '';
      const fromAria = parsePriceFromText(aria);
      if (fromAria) {
        const itemsMatch = aria.match(/(\d+\s*items?)/i);
        return {
          amount: fromAria.amount,
          currency: fromAria.currency,
          label: itemsMatch ? itemsMatch[1] : '目前方案',
        };
      }

      // Fallback: grab the non-strikethrough price inside the active tier button
      const spans = Array.from(btn.querySelectorAll('span')).filter(
        (s) => !s.className.includes('line-through')
      );
      for (let i = spans.length - 1; i >= 0; i--) {
        const parsed = parsePriceFromText(spans[i].textContent || '');
        if (parsed) {
          return { amount: parsed.amount, currency: parsed.currency, label: '目前方案' };
        }
      }
    }

    // 3. Fallback: first available tier radio if none marked checked
    const anyRadio = safeQuerySelector(document, pricingCfg.anyTierRadio);
    if (anyRadio) {
      const parsed = parsePriceFromText(anyRadio.getAttribute('aria-label') || '');
      if (parsed) {
        return { amount: parsed.amount, currency: parsed.currency, label: '預設方案' };
      }
    }

    // 4. Legacy Humble Bundle / Humble Choice price selectors
    const legacyEl = safeQuerySelector(document, pricingCfg.legacyTier);
    if (legacyEl) {
      const parsed = parsePriceFromText(legacyEl.textContent || '');
      if (parsed) {
        return { amount: parsed.amount, currency: parsed.currency, label: '目前方案' };
      }
    }

    // 5. Modern Humble Choice (/membership) monthly subscription price
    if (isHumbleChoicePage()) {
      const heroCandidates = safeQuerySelectorAll(document, pricingCfg.choiceHero || []);
      for (const el of heroCandidates) {
        const text = (el.textContent || '').trim();
        if (!/choice|month|only|\$/i.test(text)) continue;
        const parsed = parsePriceFromText(text);
        if (parsed && parsed.amount > 0 && parsed.amount < 100) {
          return { amount: parsed.amount, currency: parsed.currency, label: 'Humble Choice' };
        }
      }
      if (choiceMonthlyPriceFromRsc) {
        return choiceMonthlyPriceFromRsc;
      }
      return { amount: 14.99, currency: 'USD', label: 'Humble Choice' };
    }

    return null;
  }

  function evaluateBundleWorth({
    selectedCount,
    pricedSelectedCount,
    selectedOwnedCount,
    selectedSteamMinor,
    selectedHistoricalLowMinor,
    historicalLowCount,
    bundleCostMinor,
    selectedAvgReview,
    currency,
  }) {
    const isEn = getUiLang() === 'en';

    if (selectedCount <= 0) {
      return {
        verdict: 'none',
        emoji: '👆',
        headline: isEn ? 'Check "Want" on games to evaluate' : '勾選卡片上的「想要」開始評估',
        reason: isEn
          ? 'Pick the games you actually want to compare against Steam current & historical low prices.'
          : '勾選你真正想玩的遊戲，立即與 Steam 現價及史低價比較是否划算。',
        savingsMinor: 0,
        lowSavingsMinor: null,
        effectiveDiscountPct: 0,
        lowDiscountPct: null,
        valueRatio: 0,
        lowRatio: null,
        costPerGameMinor: 0,
        hasHistoricalLow: false,
        warning: null,
      };
    }

    if (typeof bundleCostMinor !== 'number' || Number.isNaN(bundleCostMinor) || bundleCostMinor <= 0) {
      return {
        verdict: 'no_price',
        emoji: '💡',
        headline: isEn ? 'Enter the bundle price' : '請輸入 Bundle 價格',
        reason: isEn
          ? `${selectedCount} picked (Steam total ${formatMinorTotal(selectedSteamMinor, currency)}). Enter the bundle cost to evaluate.`
          : `已選 ${selectedCount} 款（Steam 現價合計 ${formatMinorTotal(selectedSteamMinor, currency)}），填入方案金額即可判斷是否划算。`,
        savingsMinor: 0,
        lowSavingsMinor: null,
        effectiveDiscountPct: 0,
        lowDiscountPct: null,
        valueRatio: 0,
        lowRatio: null,
        costPerGameMinor: 0,
        hasHistoricalLow: false,
        warning: null,
      };
    }

    if (pricedSelectedCount <= 0 || selectedSteamMinor <= 0) {
      return {
        verdict: 'no_steam_price',
        emoji: '⏳',
        headline: isEn ? 'Waiting for Steam prices' : '等待所選遊戲 Steam 價格',
        reason: isEn
          ? 'Selected games do not have paid Steam prices loaded yet (or are free to play).'
          : '目前所選遊戲尚未取得有效 Steam 售價（或皆為免費遊戲）。',
        savingsMinor: 0,
        lowSavingsMinor: null,
        effectiveDiscountPct: 0,
        lowDiscountPct: null,
        valueRatio: 0,
        lowRatio: null,
        costPerGameMinor: Math.round(bundleCostMinor / selectedCount),
        hasHistoricalLow: false,
        warning: null,
      };
    }

    const savingsMinor = selectedSteamMinor - bundleCostMinor;
    const valueRatio = selectedSteamMinor / bundleCostMinor;
    const effectiveDiscountPct = Math.round((1 - bundleCostMinor / selectedSteamMinor) * 100);
    const costPerGameMinor = Math.round(bundleCostMinor / selectedCount);
    const savingsText = formatMinorTotal(Math.abs(savingsMinor), currency);
    const perGameText = formatMinorTotal(costPerGameMinor, currency);

    const hasHistoricalLow =
      historicalLowCount > 0 &&
      typeof selectedHistoricalLowMinor === 'number' &&
      selectedHistoricalLowMinor > 0;
    const lowSavingsMinor = hasHistoricalLow ? selectedHistoricalLowMinor - bundleCostMinor : null;
    const lowRatio = hasHistoricalLow ? selectedHistoricalLowMinor / bundleCostMinor : null;
    const lowDiscountPct = hasHistoricalLow
      ? Math.round((1 - bundleCostMinor / selectedHistoricalLowMinor) * 100)
      : null;

    const warnings = [];
    if (selectedAvgReview !== null && selectedAvgReview < 65) {
      warnings.push(
        isEn
          ? `Low avg Steam review score (${selectedAvgReview}%)`
          : `所選遊戲平均好評率偏低 (${selectedAvgReview}%)`
      );
    }
    if (selectedOwnedCount > 0) {
      warnings.push(
        isEn
          ? `Includes ${selectedOwnedCount} already-owned game(s)`
          : `含 ${selectedOwnedCount} 款你已擁有的遊戲`
      );
    }
    const warning = warnings.length > 0 ? warnings.join(isEn ? '; ' : '；') : null;

    if (valueRatio < 1.0) {
      const lowExtra = hasHistoricalLow
        ? isEn
          ? ` (hist. low total is only ${formatMinorTotal(selectedHistoricalLowMinor, currency)})`
          : `（史低合計僅 ${formatMinorTotal(selectedHistoricalLowMinor, currency)}）`
        : '';
      return {
        verdict: 'poor',
        emoji: '❌',
        headline: isEn ? 'Not worth it — cheaper on Steam' : '不划算，Steam 單買更省',
        reason: isEn
          ? `Bundle costs ${savingsText} more than buying these ${selectedCount} directly on Steam${lowExtra}.`
          : `買包比現在 Steam 單買這 ${selectedCount} 款還貴 ${savingsText}${lowExtra}，直接到 Steam 單買就好。`,
        savingsMinor,
        lowSavingsMinor,
        effectiveDiscountPct,
        lowDiscountPct,
        valueRatio: Number(valueRatio.toFixed(2)),
        lowRatio: lowRatio !== null ? Number(lowRatio.toFixed(2)) : null,
        costPerGameMinor,
        hasHistoricalLow,
        warning,
      };
    }

    if (hasHistoricalLow) {
      const lowTotalText = formatMinorTotal(selectedHistoricalLowMinor, currency);
      const lowDiffText = formatMinorTotal(Math.abs(lowSavingsMinor), currency);

      if (lowRatio >= 1.35 || (lowRatio >= 1.0 && valueRatio >= 2.5)) {
        return {
          verdict: 'great',
          emoji: '🔥',
          headline: isEn ? 'Amazing deal! Beats Steam hist. low' : '超級划算！比 Steam 史低還便宜',
          reason: isEn
            ? `Even at all-time Steam lows (${lowTotalText}), this bundle saves ${lowDiffText} more (-${lowDiscountPct}% vs lows, ${perGameText}/game)!`
            : `就算全等 Steam 史低合計也要 ${lowTotalText}，買包還多省 ${lowDiffText}（比史低再省 ${lowDiscountPct}%，均價 ${perGameText}/款）！`,
          savingsMinor,
          lowSavingsMinor,
          effectiveDiscountPct,
          lowDiscountPct,
          valueRatio: Number(valueRatio.toFixed(2)),
          lowRatio: Number(lowRatio.toFixed(2)),
          costPerGameMinor,
          hasHistoricalLow,
          warning,
        };
      }

      if (lowRatio >= 1.0) {
        return {
          verdict: 'good',
          emoji: '✅',
          headline: isEn ? 'Good deal! Below Steam hist. low' : '值得入手！低於 Steam 史低總價',
          reason: isEn
            ? `Saves ${lowDiffText} vs Steam hist. lows (${lowTotalText}) and ${savingsText} vs current prices (${perGameText}/game).`
            : `比 Steam 史低合計（${lowTotalText}）還省 ${lowDiffText}、比現價省 ${savingsText}（均價 ${perGameText}/款），直接買包很划算。`,
          savingsMinor,
          lowSavingsMinor,
          effectiveDiscountPct,
          lowDiscountPct,
          valueRatio: Number(valueRatio.toFixed(2)),
          lowRatio: Number(lowRatio.toFixed(2)),
          costPerGameMinor,
          hasHistoricalLow,
          warning,
        };
      }

      return {
        verdict: 'fair',
        emoji: '🤔',
        headline: isEn ? 'Fair — Steam sale lows are cheaper' : '普通，等 Steam 史低會更省',
        reason: isEn
          ? `Saves ${savingsText} vs current Steam prices, but Steam hist. lows total ${lowTotalText} (${lowDiffText} cheaper). Wait for a sale if not in a rush.`
          : `雖比 Steam 現價省 ${savingsText}，但等 Steam 史低單買合計只要 ${lowTotalText}（比買包便宜 ${lowDiffText}），不急著玩建議等特賣。`,
        savingsMinor,
        lowSavingsMinor,
        effectiveDiscountPct,
        lowDiscountPct,
        valueRatio: Number(valueRatio.toFixed(2)),
        lowRatio: Number(lowRatio.toFixed(2)),
        costPerGameMinor,
        hasHistoricalLow,
        warning,
      };
    }

    if (valueRatio >= 2.2) {
      return {
        verdict: 'great',
        emoji: '🔥',
        headline: isEn ? 'Amazing deal! Easy buy' : '超級划算！閉眼入手',
        reason: isEn
          ? `Saves ${savingsText} vs Steam (-${effectiveDiscountPct}%, ${perGameText}/game). Hard to beat even during major sales.`
          : `比 Steam 直接買省 ${savingsText}（相當於 -${effectiveDiscountPct}%，均價 ${perGameText}/款），就算等特賣也很難更低。`,
        savingsMinor,
        lowSavingsMinor: null,
        effectiveDiscountPct,
        lowDiscountPct: null,
        valueRatio: Number(valueRatio.toFixed(2)),
        lowRatio: null,
        costPerGameMinor,
        hasHistoricalLow: false,
        warning,
      };
    }

    if (valueRatio >= 1.35) {
      return {
        verdict: 'good',
        emoji: '✅',
        headline: isEn ? 'Worth buying' : '值得入手',
        reason: isEn
          ? `Saves ${savingsText} vs current Steam prices (-${effectiveDiscountPct}%, ${perGameText}/game).`
          : `比 Steam 現價省 ${savingsText}（相當於 -${effectiveDiscountPct}%，均價 ${perGameText}/款），近期想玩買包很划算。`,
        savingsMinor,
        lowSavingsMinor: null,
        effectiveDiscountPct,
        lowDiscountPct: null,
        valueRatio: Number(valueRatio.toFixed(2)),
        lowRatio: null,
        costPerGameMinor,
        hasHistoricalLow: false,
        warning,
      };
    }

    return {
      verdict: 'fair',
      emoji: '🤔',
      headline: isEn ? 'Fair — consider waiting for a Steam sale' : '普通，可考慮等 Steam 特價',
      reason: isEn
        ? `Only saves ${savingsText} (-${effectiveDiscountPct}%) vs Steam right now; a future Steam sale may be cheaper.`
        : `僅比 Steam 現價省 ${savingsText}（-${effectiveDiscountPct}%）；若不急著玩，等 Steam 史低特賣可能更便宜。`,
      savingsMinor,
      lowSavingsMinor: null,
      effectiveDiscountPct,
      lowDiscountPct: null,
      valueRatio: Number(valueRatio.toFixed(2)),
      lowRatio: null,
      costPerGameMinor,
      hasHistoricalLow: false,
      warning,
    };
  }

  function normalizeKey(str) {
    return (str || '')
      .replace(/[™®©]/g, '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isNonGameTitle(title) {
    if (!title || title.trim().length < 2) return true;
    return NON_GAME_PATTERNS.some((p) => p.test(title));
  }

  function extractSteamAppIdFromText(text) {
    if (!text || typeof text !== 'string') return null;
    const m =
      text.match(/steampowered\.com\/app\/(\d+)/i) ||
      text.match(/steamcommunity\.com\/app\/(\d+)/i);
    return m ? Number(m[1]) : null;
  }

  /**
   * Scan Humble Bundle embedded JSON scripts to extract any explicit Steam AppIDs
   * associated with game titles (higher accuracy than title search alone).
   */
  function parseEmbeddedPageData() {
    const map = new Map();
    const scriptIds = [
      'webpack-bundle-page-data',
      'webpack-monthly-product-data',
      'webpack-choice-page-data',
      '__NEXT_DATA__',
    ];

    const walk = (node) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        for (const item of node) walk(item);
        return;
      }

      const candidateTitle =
        node.human_name || node.item_title || node.title || node.name || null;

      if (typeof candidateTitle === 'string' && candidateTitle.trim().length >= 2) {
        let appId = null;
        if (typeof node.steam_app_id === 'number' || /^\d+$/.test(String(node.steam_app_id || ''))) {
          appId = Number(node.steam_app_id);
        } else if (typeof node.steam_url === 'string') {
          appId = extractSteamAppIdFromText(node.steam_url);
        } else if (typeof node.description_text === 'string') {
          appId = extractSteamAppIdFromText(node.description_text);
        } else if (typeof node.callout_text === 'string') {
          appId = extractSteamAppIdFromText(node.callout_text);
        }

        if (appId) {
          map.set(normalizeKey(candidateTitle), appId);
        }
      }

      for (const value of Object.values(node)) {
        if (value && typeof value === 'object') {
          walk(value);
        }
      }
    };

    for (const id of scriptIds) {
      const el = document.getElementById(id);
      if (!el || !el.textContent) continue;
      try {
        const parsed = JSON.parse(el.textContent);
        walk(parsed);
      } catch {
        // Ignore malformed or non-JSON script blocks
      }
    }

    // Also inspect Next.js App Router flight scripts for explicit Steam links, untranslated titles & Choice lineup
    const hashMap = new Map();
    let parsedChoiceProducts = [];
    let parsedChoicePrice = null;
    const nextScripts = document.querySelectorAll('script:not([src])');
    for (const sc of nextScripts) {
      const text = sc.textContent || '';

      if (text.includes('thumbnailImageUrl') && text.includes('product-media/')) {
        const unescaped = text.replace(/\\"/g, '"');
        const pairRegex =
          /"title":"([^"]{2,160})","thumbnailImageUrl":"[^"]*product-media\/([A-Za-z0-9._-]+)"/g;
        for (const pm of unescaped.matchAll(pairRegex)) {
          const origTitle = pm[1].trim();
          const hash = pm[2];
          if (origTitle && hash && !hashMap.has(hash)) {
            hashMap.set(hash, origTitle);
          }
        }
      }

      if (parsedChoiceProducts.length === 0 && text.includes('subscriptionProducts')) {
        parsedChoiceProducts = parseChoiceProductsFromText(text);
        for (const cp of parsedChoiceProducts) {
          if (cp.mediaHash && cp.title && !hashMap.has(cp.mediaHash)) {
            hashMap.set(cp.mediaHash, cp.title);
          }
        }
      }

      if (!parsedChoicePrice && isHumbleChoicePage() && text.includes('price')) {
        parsedChoicePrice = parseChoiceMonthlyPriceFromText(text);
      }

      if (!text.includes('steampowered.com/app/')) continue;
      const matches = text.matchAll(/steampowered\.com\/app\/(\d+)\/([A-Za-z0-9_%-]+)/gi);
      for (const m of matches) {
        const appId = Number(m[1]);
        let decoded = m[2];
        try {
          decoded = decodeURIComponent(m[2]);
        } catch {
          // Keep raw slug if percent-encoding is malformed
        }
        const slug = decoded.replace(/[_-]+/g, ' ');
        const normSlug = normalizeKey(slug);
        if (normSlug && !map.has(normSlug)) {
          map.set(normSlug, appId);
        }
      }
    }

    embeddedAppIdMap = map;
    if (hashMap.size > 0) {
      imageHashToTitleMap = hashMap;
    }
    if (parsedChoiceProducts.length > 0) {
      choiceProducts = parsedChoiceProducts;
    }
    if (parsedChoicePrice) {
      choiceMonthlyPriceFromRsc = parsedChoicePrice;
    }
  }

  function extractBalancedJsonArray(text, startIdx) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = startIdx; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }
      if (ch === '"') {
        inString = true;
      } else if (ch === '[') {
        depth++;
      } else if (ch === ']') {
        depth--;
        if (depth === 0) {
          return text.slice(startIdx, i + 1);
        }
      }
    }
    return null;
  }

  function parseChoiceProductsFromText(rawText) {
    if (!rawText || typeof rawText !== 'string') return [];
    const unescaped = rawText.replace(/\\\\"/g, '"').replace(/\\"/g, '"');
    const marker = '"subscriptionProducts":[';
    const markerIdx = unescaped.indexOf(marker);
    const results = [];

    if (markerIdx !== -1) {
      const arrStart = unescaped.indexOf('[', markerIdx);
      const jsonSlice = arrStart !== -1 ? extractBalancedJsonArray(unescaped, arrStart) : null;
      if (jsonSlice) {
        try {
          const parsed = JSON.parse(jsonSlice);
          if (Array.isArray(parsed)) {
            parsed.forEach((p, idx) => {
              const title = typeof p?.title === 'string' ? p.title.trim() : '';
              if (!title || isNonGameTitle(title)) return;
              const thumbnail = typeof p?.thumbnail === 'string' ? p.thumbnail.trim() : '';
              const hashMatch = thumbnail.match(/product-media\/([A-Za-z0-9._-]+)/i);
              const curPrice = p?.displayPrice?.currentPrice;
              const centAmount =
                typeof curPrice?.centAmount === 'number' && !Number.isNaN(curPrice.centAmount)
                  ? Math.round(curPrice.centAmount)
                  : null;
              const deliveryMethods = Array.isArray(p?.deliveryMethods)
                ? p.deliveryMethods.filter((d) => typeof d === 'string')
                : [];
              results.push({
                id: typeof p?.id === 'string' ? p.id : `choice_${idx}`,
                title,
                thumbnail,
                mediaHash: hashMatch ? hashMatch[1] : null,
                retailCentAmount: centAmount,
                retailCurrency:
                  typeof curPrice?.currencyCode === 'string' ? curPrice.currencyCode.toUpperCase() : 'USD',
                deliveryMethods,
                slideIndex: idx,
              });
            });
            if (results.length > 0) return results;
          }
        } catch {
          // Fall through to regex extractor
        }
      }
    }

    const pairRegex =
      /"thumbnail":"(https?:\/\/[^"]*product-media\/([A-Za-z0-9._-]+))","title":"([^"]{2,160})"/g;
    let slideIdx = 0;
    const seen = new Set();
    for (const m of unescaped.matchAll(pairRegex)) {
      const thumbnail = m[1];
      const mediaHash = m[2];
      const title = m[3].trim();
      const currentSlide = slideIdx++;
      if (!title || isNonGameTitle(title) || seen.has(mediaHash)) continue;
      seen.add(mediaHash);
      results.push({
        id: `choice_${currentSlide}`,
        title,
        thumbnail,
        mediaHash,
        retailCentAmount: null,
        retailCurrency: 'USD',
        deliveryMethods: [],
        slideIndex: currentSlide,
      });
    }
    return results;
  }

  function parseChoiceMonthlyPriceFromText(rawText) {
    if (!rawText || typeof rawText !== 'string') return null;
    const unescaped = rawText.replace(/\\\\"/g, '"').replace(/\\"/g, '"');
    const rscPriceMatch = unescaped.match(/"price":"\$\$?([\d,]+(?:\.\d{1,2})?)"/);
    if (rscPriceMatch) {
      const amount = Number(rscPriceMatch[1].replace(/,/g, ''));
      if (!Number.isNaN(amount) && amount > 0 && amount < 100) {
        return { amount, currency: 'USD', label: 'Humble Choice' };
      }
    }
    const euroOrPound = unescaped.match(/"price":"([€£¥]\s*[\d,]+(?:\.\d{1,2})?)"/);
    if (euroOrPound) {
      const parsed = parsePriceFromText(euroOrPound[1]);
      if (parsed) return { ...parsed, label: 'Humble Choice' };
    }
    return null;
  }

  async function fetchChoiceHtmlFallback() {
    const path = location.pathname;
    if (!isHumbleChoicePage() || choiceFetchAttemptedPath === path) return;
    choiceFetchAttemptedPath = path;
    try {
      const res = await fetch(location.href, { credentials: 'omit' });
      if (!res.ok) return;
      const html = await res.text();
      const products = parseChoiceProductsFromText(html);
      const price = parseChoiceMonthlyPriceFromText(html);
      if (products.length > 0 && location.pathname === path) {
        choiceProducts = products;
        for (const cp of products) {
          if (cp.mediaHash && cp.title && !imageHashToTitleMap.has(cp.mediaHash)) {
            imageHashToTitleMap.set(cp.mediaHash, cp.title);
          }
        }
        if (price) choiceMonthlyPriceFromRsc = price;
        scheduleScan(50);
      }
    } catch {
      // Ignore network fallback failure
    }
  }

  function formatDeliveryBadgeInfo(deliveryMethods = []) {
    const methods = Array.isArray(deliveryMethods)
      ? deliveryMethods.map((m) => String(m || '').toLowerCase())
      : [];
    if (methods.length === 0 || methods.includes('steam')) {
      return { label: 'Steam', isSteam: true };
    }
    if (methods.includes('blizzard') || methods.includes('battlenet') || methods.includes('battle_net')) {
      return { label: 'Battle.net', isSteam: false };
    }
    if (methods.includes('epic') || methods.includes('epic_games')) {
      return { label: 'Epic', isSteam: false };
    }
    if (methods.includes('origin') || methods.includes('ea') || methods.includes('ea_app')) {
      return { label: 'EA App', isSteam: false };
    }
    if (methods.includes('gog')) {
      return { label: 'GOG', isSteam: false };
    }
    if (methods.includes('uplay') || methods.includes('ubisoft')) {
      return { label: 'Ubisoft', isSteam: false };
    }
    return { label: methods[0].replace(/_/g, ' ').toUpperCase(), isSteam: false };
  }

  function findChoiceShowcaseContainer() {
    const carousel =
      safeQuerySelector(document, selectorConfig.choice?.carousel || DEFAULT_SELECTOR_CONFIG.choice.carousel) ||
      document.querySelector('[data-media-index="0"]')?.closest('section');
    if (carousel) {
      // Climb up to the showcase card wrapper inside "This Month's Games"
      const flexCard = carousel.closest('.rounded-xl') || carousel.parentElement;
      if (flexCard) {
        const outerCard = flexCard.parentElement;
        if (outerCard && outerCard.classList.contains('rounded-lg')) {
          return outerCard;
        }
        return flexCard;
      }
    }
    // Fallback: insert right after the hero promo block if Choice uses an alternate layout
    const hero = document.querySelector('[data-testid="full-width-promo"]');
    if (hero) return hero;
    return null;
  }

  function getActiveChoiceSlideIndex() {
    const activeBtn = document.querySelector('[data-media-index] button.outline-primary');
    const slide = activeBtn?.closest('[data-media-index]');
    if (!slide) return 0;
    const idx = Number(slide.getAttribute('data-media-index'));
    return Number.isNaN(idx) ? 0 : idx;
  }

  function syncChoiceActiveHighlight(forcedIndex = null) {
    const grid = document.getElementById(CHOICE_GRID_ID);
    if (!grid) return;
    const activeIdx = typeof forcedIndex === 'number' ? forcedIndex : getActiveChoiceSlideIndex();
    grid.querySelectorAll('.hbsh-choice-card').forEach((card) => {
      const idx = Number(card.dataset.hbshChoiceSlide);
      card.classList.toggle('hbsh-choice-card-active', idx === activeIdx);
    });
  }

  function updateChoiceGridLocale() {
    const section = document.getElementById(CHOICE_GRID_ID);
    if (!section) return;
    const t = ui();
    const count = section.querySelectorAll('.hbsh-choice-card').length;
    const titleEl = section.querySelector('.hbsh-choice-grid-title');
    const subEl = section.querySelector('.hbsh-choice-grid-sub');
    if (titleEl) titleEl.textContent = t.choiceGridTitle(count);
    if (subEl) subEl.textContent = t.choiceGridSub;
    section.querySelectorAll('.hbsh-delivery-badge').forEach((badge) => {
      const platform = badge.dataset.hbshPlatform || 'Steam';
      const isSteam = badge.dataset.hbshIsSteam === '1';
      badge.title = isSteam ? t.choiceSteamTip : t.choiceNonSteamTip(platform);
    });
  }

  function convertChoiceShowcaseRetailPrice() {
    if (!isHumbleChoicePage()) return;
    const showcase = findChoiceShowcaseContainer();
    if (!showcase) return;
    const targetCurrency =
      REGION_CURRENCY_MAP[(settings.countryCode || 'TW').toUpperCase()] || 'TWD';

    const paragraphs = showcase.querySelectorAll('p');
    for (const p of paragraphs) {
      if (p.classList.contains(MSRP_CONVERTED_CLASS)) continue;
      const text = (p.textContent || '').trim();
      if (!/^Retail\s+/i.test(text)) continue;

      const parsed = parsePriceFromText(text);
      const nextSib = p.nextElementSibling;
      if (!parsed || parsed.currency === targetCurrency) {
        if (nextSib?.classList.contains(MSRP_CONVERTED_CLASS)) nextSib.remove();
        p.classList.remove(MSRP_HIDDEN_CLASS);
        continue;
      }

      if (
        nextSib?.classList.contains(MSRP_CONVERTED_CLASS) &&
        nextSib.dataset.hbshCurrency === targetCurrency &&
        nextSib.dataset.hbshSourceText === text
      ) {
        continue;
      }

      if (nextSib?.classList.contains(MSRP_CONVERTED_CLASS)) nextSib.remove();
      const converted = convertAmount(parsed.amount, parsed.currency, targetCurrency);
      if (converted === null) continue;

      const formatted = formatMinorTotal(Math.round(converted * 100), targetCurrency);
      const origPricePart = text.replace(/^Retail\s+/i, '').trim();
      const convertedP = document.createElement('p');
      convertedP.className = `${p.className} ${MSRP_CONVERTED_CLASS}`.trim();
      convertedP.dataset.hbshCurrency = targetCurrency;
      convertedP.dataset.hbshSourceText = text;
      convertedP.textContent = `Retail ${formatted}`;
      convertedP.title = ui().retailTip(origPricePart, parsed.currency, targetCurrency);

      p.classList.add(MSRP_HIDDEN_CLASS);
      p.insertAdjacentElement('afterend', convertedP);
    }
  }

  /**
   * On modern Humble Choice (/membership), inject a full game card grid directly beneath
   * Humble's Media Carousel so users can see all monthly games, Steam prices/lows/reviews/Metacritic,
   * Steam+Epic ownership, and check "Want" without clicking through 10 tiny carousel slides.
   */
  function ensureChoiceGridSection() {
    if (!isHumbleChoicePage()) {
      const stale = document.getElementById(CHOICE_GRID_ID);
      if (stale) stale.remove();
      return;
    }

    // Don't inject if legacy Humble Choice cards already exist on this page
    if (safeQuerySelectorAll(document, selectorConfig.choice.card).length > 0) {
      return;
    }

    if (choiceProducts.length === 0) {
      fetchChoiceHtmlFallback();
      return;
    }

    const showcase = findChoiceShowcaseContainer();
    if (!showcase) return;

    convertChoiceShowcaseRetailPrice();

    const sig = choiceProducts.map((p) => `${p.slideIndex}:${p.title}`).join('|');
    const targetCurrency =
      REGION_CURRENCY_MAP[(settings.countryCode || 'TW').toUpperCase()] || 'TWD';
    const existing = document.getElementById(CHOICE_GRID_ID);

    if (existing && existing.dataset.hbshChoiceSig === sig) {
      if (existing.dataset.hbshCurrency !== targetCurrency) {
        // Update retail prices when currency changes
        existing.dataset.hbshCurrency = targetCurrency;
        existing.querySelectorAll('.hbsh-choice-retail').forEach((el) => {
          const cents = Number(el.dataset.hbshRetailCents);
          const origCur = el.dataset.hbshRetailCurrency || 'USD';
          if (Number.isNaN(cents) || cents <= 0) return;
          const origFormatted = formatMinorTotal(cents, origCur);
          if (origCur === targetCurrency) {
            el.textContent = `MSRP ${origFormatted}`;
            el.removeAttribute('title');
          } else {
            const conv = convertAmount(cents / 100, origCur, targetCurrency);
            if (conv !== null) {
              el.textContent = `MSRP ${formatMinorTotal(Math.round(conv * 100), targetCurrency)}`;
              el.title = ui().msrpTip(origFormatted, origCur, targetCurrency);
            }
          }
        });
      }
      updateChoiceGridLocale();
      syncChoiceActiveHighlight();
      return;
    }

    if (existing) existing.remove();

    const t = ui();
    const section = document.createElement('section');
    section.id = CHOICE_GRID_ID;
    section.dataset.hbshChoiceSig = sig;
    section.dataset.hbshCurrency = targetCurrency;

    const header = document.createElement('div');
    header.className = 'hbsh-choice-grid-header';
    header.innerHTML = `
      <div class="hbsh-choice-grid-title">${escapeHtml(t.choiceGridTitle(choiceProducts.length))}</div>
      <div class="hbsh-choice-grid-sub">${escapeHtml(t.choiceGridSub)}</div>
    `;
    section.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'hbsh-choice-grid';

    const activeIdx = getActiveChoiceSlideIndex();

    for (const product of choiceProducts) {
      const slot = document.createElement('div');
      slot.className = 'hbsh-choice-card-slot';

      // Prefer the already-rendered carousel img src (Next.js optimized), else Imgix thumbnail
      const slideImg = document.querySelector(`[data-media-index="${product.slideIndex}"] img`);
      const thumbSrc =
        slideImg?.getAttribute('src') ||
        (product.thumbnail ? `${product.thumbnail}?auto=compress,format&w=640` : '');

      const delivery = formatDeliveryBadgeInfo(product.deliveryMethods);
      const deliveryTip = delivery.isSteam
        ? t.choiceSteamTip
        : t.choiceNonSteamTip(delivery.label);

      let retailHtml = '';
      if (typeof product.retailCentAmount === 'number' && product.retailCentAmount > 0) {
        const origCur = product.retailCurrency || 'USD';
        const origFormatted = formatMinorTotal(product.retailCentAmount, origCur);
        let displayRetail = origFormatted;
        let retailTitle = '';
        if (origCur !== targetCurrency) {
          const conv = convertAmount(product.retailCentAmount / 100, origCur, targetCurrency);
          if (conv !== null) {
            displayRetail = formatMinorTotal(Math.round(conv * 100), targetCurrency);
            retailTitle = t.msrpTip(origFormatted, origCur, targetCurrency);
          }
        }
        retailHtml = `<span class="hbsh-choice-retail" data-hbsh-retail-cents="${product.retailCentAmount}" data-hbsh-retail-currency="${escapeHtml(origCur)}" ${retailTitle ? `title="${escapeHtml(retailTitle)}"` : ''}>MSRP ${escapeHtml(displayRetail)}</span>`;
      }

      const card = document.createElement('div');
      card.className = `hbsh-choice-card${product.slideIndex === activeIdx ? ' hbsh-choice-card-active' : ''}`;
      card.dataset.hbshChoiceSlide = String(product.slideIndex);
      card.dataset.hbshChoiceTitle = product.title;
      card.innerHTML = `
        <div class="hbsh-choice-thumb-wrap">
          <div data-testid="product-thumbnail" class="hbsh-choice-thumb">
            ${thumbSrc ? `<img src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(product.title)}" loading="lazy" />` : ''}
          </div>
        </div>
        <div class="hbsh-choice-body">
          <div class="hbsh-choice-title" title="${escapeHtml(product.title)}">${escapeHtml(product.title)}</div>
          <div class="hbsh-choice-meta">
            <span class="hbsh-delivery-badge ${delivery.isSteam ? 'hbsh-delivery-steam' : 'hbsh-delivery-other'}" data-hbsh-platform="${escapeHtml(delivery.label)}" data-hbsh-is-steam="${delivery.isSteam ? '1' : '0'}" title="${escapeHtml(deliveryTip)}">${escapeHtml(delivery.label)}</span>
            ${retailHtml}
          </div>
        </div>
      `;

      card.addEventListener('click', (e) => {
        if (e.target instanceof Element && e.target.closest(`.${BADGE_CLASS}`)) return;
        const slideBtn = document.querySelector(`[data-media-index="${product.slideIndex}"] button`);
        if (slideBtn) {
          slideBtn.click();
          syncChoiceActiveHighlight(product.slideIndex);
          setTimeout(() => convertChoiceShowcaseRetailPrice(), 120);
          const rect = showcase.getBoundingClientRect();
          if (rect.top < 0 || rect.top > window.innerHeight * 0.65) {
            showcase.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      });

      slot.appendChild(card);
      grid.appendChild(slot);
    }

    section.appendChild(grid);
    showcase.insertAdjacentElement('afterend', section);
  }

  function extractProductMediaHash(cardEl) {
    if (!cardEl) return null;
    const img = cardEl.querySelector('img[src], img[srcset]');
    if (!img) return null;
    const rawUrl = `${img.getAttribute('src') || ''} ${img.getAttribute('srcset') || ''}`;
    const m = rawUrl.match(/product-media(?:%2F|\/)([A-Za-z0-9._-]+)/i);
    return m ? m[1] : null;
  }

  /**
   * Discover game cards on Humble Bundle pages (Next.js Bundles, Legacy Bundles, Choice, Store).
   * Returns array of { cardEl, mountEl, insertPosition, title, knownAppId, layout }.
   */
  function discoverGameCards() {
    const found = [];
    const seenCards = new Set();

    const addItem = (cardEl, mountEl, rawTitle, layout = 'card', insertPosition = 'append') => {
      if (!cardEl || seenCards.has(cardEl)) return;
      const title = (rawTitle || '').replace(/\s+/g, ' ').trim();
      if (!title || isNonGameTitle(title)) return;

      seenCards.add(cardEl);

      // Check for direct Steam link inside card or embedded JSON
      let knownAppId = embeddedAppIdMap.get(normalizeKey(title)) || null;
      if (!knownAppId) {
        const steamLink = cardEl.querySelector(
          'a[href*="steampowered.com/app/"], a[href*="steamcommunity.com/app/"]'
        );
        if (steamLink) {
          knownAppId = extractSteamAppIdFromText(steamLink.href);
        }
      }

      found.push({
        cardEl,
        mountEl: mountEl || cardEl,
        insertPosition,
        title,
        knownAppId,
        layout,
      });
    };

    // 1. Modern Next.js App Router Bundle pages (/games/*, /bundles/*, /software/*)
    const modernCfg = selectorConfig.modernBundle;
    const modernBundleCards = safeQuerySelectorAll(document, modernCfg.card);
    for (const card of modernBundleCards) {
      const bundleType = (card.getAttribute('data-bundle-type') || '').toLowerCase();
      const hasSteamIcon = Boolean(safeQuerySelector(card, modernCfg.steamIcon));
      // Skip non-Steam book/comic cards; keep all games or any card redeemable on Steam
      if (bundleType && bundleType !== 'games' && !hasSteamIcon) {
        continue;
      }

      const thumbImg = safeQuerySelector(card, modernCfg.titleImg);
      const titleEl = safeQuerySelector(card, modernCfg.titleText);
      const mediaHash = extractProductMediaHash(card);
      const originalTitle = mediaHash ? imageHashToTitleMap.get(mediaHash) : null;
      const title = originalTitle || thumbImg?.getAttribute('alt') || titleEl?.textContent || '';

      // Mount outside the wrapping <button> (inside its <li> parent) so links work cleanly
      const wrapperButton = card.closest('button');
      if (wrapperButton && wrapperButton.parentElement) {
        addItem(card, wrapperButton, title, 'bundle-modern', 'afterend');
      } else {
        addItem(card, card, title, 'bundle-modern', 'append');
      }
    }

    // 2. Legacy Humble Game Bundle tier items (/games/*, /bundles/*)
    const legacyCfg = selectorConfig.legacyBundle;
    const tierItems = safeQuerySelectorAll(document, legacyCfg.card);
    for (const card of tierItems) {
      const titleEl = safeQuerySelector(card, legacyCfg.title);
      const title =
        titleEl?.textContent ||
        card.querySelector('img[alt]')?.getAttribute('alt') ||
        '';
      addItem(card, card, title, 'bundle', 'append');
    }

    // 3. Humble Choice items (/membership/*)
    // 3a. Modern Next.js Humble Choice injected overview cards
    const modernChoiceCards = document.querySelectorAll(`#${CHOICE_GRID_ID} .hbsh-choice-card`);
    for (const card of modernChoiceCards) {
      const title = card.dataset.hbshChoiceTitle || card.querySelector('.hbsh-choice-title')?.textContent || '';
      addItem(card, card, title, 'bundle-modern', 'afterend');
    }

    // 3b. Legacy Humble Choice cards
    const choiceCfg = selectorConfig.choice;
    const choiceItems = safeQuerySelectorAll(document, choiceCfg.card);
    for (const card of choiceItems) {
      const titleEl = safeQuerySelector(card, choiceCfg.title);
      const title =
        titleEl?.textContent ||
        card.querySelector('img[alt]')?.getAttribute('alt') ||
        '';
      addItem(card, card, title, 'choice', 'append');
    }

    // 4. Humble Store product listing cards (/store/*)
    if (location.pathname.startsWith('/store')) {
      const storeCfg = selectorConfig.store;
      const storeCards = safeQuerySelectorAll(document, storeCfg.card);
      for (const card of storeCards) {
        // Avoid matching nested containers
        if (card.closest('.entity-block-container') && card.closest('.entity-block-container') !== card) {
          continue;
        }
        const titleEl = safeQuerySelector(card, storeCfg.title);
        if (!titleEl) continue;
        addItem(card, card, titleEl.textContent, 'store-card', 'append');
      }

      // 5. Humble Store single product detail page
      const detailHeading = safeQuerySelector(document, storeCfg.detailHeading);
      if (detailHeading && !seenCards.has(detailHeading)) {
        const container =
          detailHeading.closest('.product-header-view, .showcase-info-view, .entity-details') ||
          detailHeading.parentElement;
        if (container) {
          addItem(detailHeading, detailHeading, detailHeading.textContent, 'store-detail', 'afterend');
        }
      }
    }

    // 6. Structural Heuristic Fallback: if Humble changed class names / data-testid on bundle/choice pages
    const isBundleOrChoicePath =
      location.pathname.startsWith('/games/') ||
      location.pathname.startsWith('/bundles/') ||
      location.pathname.startsWith('/membership');

    if (found.length === 0 && isBundleOrChoicePath) {
      const candidateLists = document.querySelectorAll('ul, [class*="grid"]');
      for (const list of candidateLists) {
        if (list.closest('header, nav, footer')) continue;
        const children = Array.from(list.children).filter(
          (el) => el instanceof Element && !el.classList.contains(BADGE_CLASS)
        );
        if (children.length < 3 || children.length > 60) continue;

        const qualifying = [];
        for (const child of children) {
          const img = child.querySelector('img[alt]');
          const alt = (img?.getAttribute('alt') || '').trim();
          if (alt.length < 2 || alt.length > 120) continue;
          if (/^(humble|charity|logo|icon|avatar|world central)/i.test(alt)) continue;

          const text = child.textContent || '';
          const hasSignal =
            Boolean(child.querySelector('[aria-label*="Steam" i], button[aria-haspopup="dialog"]')) ||
            /\bMSRP\b/i.test(text) ||
            Boolean(parsePriceFromText(text));

          if (hasSignal) {
            qualifying.push({ child, title: alt });
          }
        }

        // Only accept if at least 3 peer cards share this game-card structure
        if (qualifying.length >= 3) {
          for (const { child, title } of qualifying) {
            const btn = child.querySelector(':scope > button');
            if (btn) {
              addItem(child, btn, title, 'bundle-modern', 'afterend');
            } else {
              addItem(child, child, title, 'bundle-modern', 'append');
            }
          }
          break;
        }
      }
    }

    return found;
  }

  function createSteamSvg() {
    return `<svg class="hbsh-steam-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M11.98 2a10 10 0 0 0-9.8 8.06l5.3 2.19a2.84 2.84 0 0 1 1.6-.5c.08 0 .16 0 .24.01l2.37-3.43v-.05a3.79 3.79 0 1 1 3.79 3.79h-.09l-3.37 2.41c0 .07.01.14.01.21a2.85 2.85 0 0 1-5.65.54l-3.8-1.57A10 10 0 1 0 11.98 2zm-4.1 13.7-1.22-.5a2.14 2.14 0 1 0 3.92-1.45 2.14 2.14 0 0 0-2.74-1.08l1.26.52a1.57 1.57 0 1 1-1.22 2.51zm7.6-5.02a2.53 2.53 0 1 0 0-5.06 2.53 2.53 0 0 0 0 5.06zm0-4.43a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z"/>
    </svg>`;
  }

  const observedThumbs = new WeakMap();
  const thumbResizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver((entries) => {
          for (const entry of entries) {
            const pair = observedThumbs.get(entry.target);
            if (pair) {
              syncBadgeImageArea(pair.cardEl, pair.badgeEl);
            }
          }
        })
      : null;

  function findCardThumbElement(cardEl) {
    if (!cardEl) return null;
    return (
      cardEl.querySelector('[data-testid="product-thumbnail"]') ||
      cardEl.querySelector('img[alt], img[src], img[srcset]')
    );
  }

  function syncBadgeImageArea(cardEl, badgeEl) {
    if (!cardEl || !badgeEl || !badgeEl.classList.contains('hbsh-mode-overlay')) return;
    const thumbEl = findCardThumbElement(cardEl);
    const hostEl = badgeEl.parentElement;
    if (!thumbEl || !hostEl) return;

    const thumbRect = thumbEl.getBoundingClientRect();
    const hostRect = hostEl.getBoundingClientRect();
    if (thumbRect.height >= 40 && hostRect.height > 0) {
      const topOffset = Math.max(0, Math.round(thumbRect.top - hostRect.top));
      const imgHeight = Math.round(thumbRect.height);
      badgeEl.style.setProperty('--hbsh-img-top', `${topOffset}px`);
      badgeEl.style.setProperty('--hbsh-img-height', `${imgHeight}px`);
    }

    if (thumbResizeObserver) {
      const alreadyObserved = observedThumbs.has(thumbEl);
      observedThumbs.set(thumbEl, { cardEl, badgeEl });
      if (!alreadyObserved) {
        thumbResizeObserver.observe(thumbEl);
      }
    }
  }

  function createBadgeElement(layout) {
    const t = ui();
    const isOverlay = layout !== 'store-detail';
    const badge = document.createElement('div');
    badge.className = `${BADGE_CLASS} ${isOverlay ? 'hbsh-mode-overlay' : 'hbsh-mode-inline'} hbsh-layout-${layout} hbsh-state-loading`;

    if (isOverlay) {
      badge.innerHTML = `
        <div class="hbsh-ov-img-area">
          <div class="hbsh-ov-top"></div>
          <div class="hbsh-ov-img-bottom"></div>
        </div>
        <div class="hbsh-ov-bottom-bar">
          <span class="hbsh-ov-price-pill hbsh-ov-loading">
            ${createSteamSvg()}
            <span class="hbsh-loading-text">${escapeHtml(t.loadingShort)}</span>
          </span>
        </div>
      `;
    } else {
      badge.innerHTML = `
        <div class="hbsh-row hbsh-loading-row">
          ${createSteamSvg()}
          <span class="hbsh-loading-text">${escapeHtml(t.loadingFull)}</span>
        </div>
      `;
    }

    return badge;
  }

  function applyCardStates(cardEl, { isOwned = false, isWanted = false } = {}) {
    if (!cardEl) return;
    if (isOwned && settings.dimOwned && !isWanted) {
      cardEl.classList.add(OWNED_CARD_CLASS);
    } else {
      cardEl.classList.remove(OWNED_CARD_CLASS);
    }
    if (isWanted) {
      cardEl.classList.add(WANTED_CARD_CLASS);
    } else {
      cardEl.classList.remove(WANTED_CARD_CLASS);
    }
  }

  function applyOwnedCardStyle(cardEl, isOwned) {
    const entry = trackedItems.get(cardEl);
    const isWanted = entry ? wantedKeys.has(normalizeKey(entry.title)) : false;
    applyCardStates(cardEl, { isOwned, isWanted });
  }

  function toggleWantedGame(title, cardEl, badgeEl, data) {
    const key = normalizeKey(title);
    if (!key) return;
    if (wantedKeys.has(key)) {
      wantedKeys.delete(key);
    } else {
      wantedKeys.add(key);
    }
    saveWantedToSession();
    renderBadge(badgeEl, cardEl, title, data);
    updateSummaryBar();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderBadge(badgeEl, cardEl, title, data) {
    badgeEl.classList.remove(
      'hbsh-state-loading',
      'hbsh-state-notfound',
      'hbsh-state-owned',
      'hbsh-state-wishlist',
      'hbsh-state-wanted'
    );

    const t = ui();
    const isEn = getUiLang() === 'en';
    const isOverlay = badgeEl.classList.contains('hbsh-mode-overlay');
    const isWanted = wantedKeys.has(normalizeKey(title));

    if (!data || data.error) {
      badgeEl.classList.add('hbsh-state-notfound');
      const searchUrl = `https://store.steampowered.com/search/?term=${encodeURIComponent(title)}`;
      if (isOverlay) {
        badgeEl.innerHTML = `
          <div class="hbsh-ov-img-area">
            <div class="hbsh-ov-top"></div>
            <div class="hbsh-ov-img-bottom"></div>
          </div>
          <div class="hbsh-ov-bottom-bar">
            <a class="hbsh-ov-price-pill hbsh-ov-link" href="${searchUrl}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(t.searchFailedTitle)}">
              ${createSteamSvg()}
              <span class="hbsh-muted">${escapeHtml(t.searchFailedShort)}</span>
            </a>
          </div>
        `;
      } else {
        badgeEl.innerHTML = `
          <a class="hbsh-link hbsh-row" href="${searchUrl}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(t.searchFailedTitle)}">
            ${createSteamSvg()}
            <span class="hbsh-muted">${escapeHtml(t.searchFailedFull)}</span>
          </a>
        `;
      }
      applyCardStates(cardEl, { isOwned: false, isWanted: false });
      return;
    }

    if (!data.found) {
      badgeEl.classList.add('hbsh-state-notfound');
      const searchUrl =
        data.searchUrl || `https://store.steampowered.com/search/?term=${encodeURIComponent(title)}`;
      const notFoundTip = escapeHtml(t.notFoundTitle(title));
      if (isOverlay) {
        badgeEl.innerHTML = `
          <div class="hbsh-ov-img-area">
            <div class="hbsh-ov-top"></div>
            <div class="hbsh-ov-img-bottom"></div>
          </div>
          <div class="hbsh-ov-bottom-bar">
            <a class="hbsh-ov-price-pill hbsh-ov-link" href="${searchUrl}" target="_blank" rel="noopener noreferrer" title="${notFoundTip}">
              ${createSteamSvg()}
              <span class="hbsh-muted">${escapeHtml(t.notFoundShort)}</span>
            </a>
          </div>
        `;
      } else {
        badgeEl.innerHTML = `
          <a class="hbsh-link hbsh-row" href="${searchUrl}" target="_blank" rel="noopener noreferrer" title="${notFoundTip}">
            ${createSteamSvg()}
            <span class="hbsh-muted">${escapeHtml(t.notFoundFull)}</span>
          </a>
        `;
      }
      applyCardStates(cardEl, { isOwned: false, isWanted: false });
      return;
    }

    const ownedOnSteam = Boolean(data.owned);
    const ownedOnEpic = Boolean(data.ownedOnEpic);
    const ownedAnywhere = ownedOnSteam || ownedOnEpic;

    if (ownedAnywhere) {
      badgeEl.classList.add('hbsh-state-owned');
    } else if (data.wishlisted) {
      badgeEl.classList.add('hbsh-state-wishlist');
    }
    if (isWanted) {
      badgeEl.classList.add('hbsh-state-wanted');
    }

    applyCardStates(cardEl, { isOwned: ownedAnywhere, isWanted });

    // Price markup
    const price = data.price || {};
    const priceDisplayText = price.isFree
      ? t.freeToPlay
      : price.available
        ? price.finalFormatted || t.noPrice
        : t.noPrice;
    let priceHtml = `<span class="hbsh-price-main">${escapeHtml(priceDisplayText)}</span>`;
    if (price.discountPercent > 0) {
      priceHtml = `
        <span class="hbsh-discount">-${price.discountPercent}%</span>
        ${price.initialFormatted ? `<span class="hbsh-price-old">${escapeHtml(price.initialFormatted)}</span>` : ''}
        <span class="hbsh-price-main hbsh-price-sale">${escapeHtml(price.finalFormatted)}</span>
      `;
    } else if (price.isFree) {
      priceHtml = `<span class="hbsh-price-main hbsh-price-free">${escapeHtml(t.freeToPlay)}</span>`;
    }

    // Ownership pills (Steam + Epic + Wishlist)
    const pills = [];
    if (ownedOnSteam && ownedOnEpic) {
      pills.push(
        `<span class="hbsh-pill hbsh-pill-owned" title="${escapeHtml(t.ownedBothTip(data.epicMatchedTitle || title))}">${escapeHtml(t.ownedBoth)}</span>`
      );
    } else if (ownedOnSteam) {
      const label = data.epicSynced ? t.ownedSteamShort : t.ownedDefault;
      pills.push(`<span class="hbsh-pill hbsh-pill-owned" title="${escapeHtml(t.ownedSteamTip)}">${escapeHtml(label)}</span>`);
    } else if (ownedOnEpic) {
      pills.push(
        `<span class="hbsh-pill hbsh-pill-epic" title="${escapeHtml(t.ownedEpicTip(data.epicMatchedTitle || title))}">${escapeHtml(t.ownedEpic)}</span>`
      );
    }
    if (!ownedOnSteam && data.wishlisted) {
      pills.push(`<span class="hbsh-pill hbsh-pill-wishlist" title="${escapeHtml(t.wishlistTip)}">${escapeHtml(t.wishlistPill)}</span>`);
    }
    const statusPill = pills.join('');

    // Review markup
    const review = data.review || {};
    const reviewLabel = isEn
      ? review.labelEn || review.labelZh || t.noReviews
      : review.labelZh || review.labelEn || t.noReviews;
    let reviewHtml = `<span class="hbsh-review hbsh-review-none">${escapeHtml(t.noReviews)}</span>`;
    if (review.available) {
      reviewHtml = `
        <span class="hbsh-review hbsh-review-${escapeHtml(review.tier || 'none')}">
          <span class="hbsh-review-pct">${review.percent}%</span>
          <span class="hbsh-review-label">${escapeHtml(reviewLabel)}</span>
          <span class="hbsh-review-count">(${escapeHtml(review.compactCount)})</span>
        </span>
      `;
    }

    // Metacritic markup (only shown when a Metascore exists)
    const mc = data.metacritic || {};
    const mcBadgeHtml = mc.available
      ? `<a class="hbsh-mc-pill hbsh-mc-${escapeHtml(mc.tier || 'high')}" href="${escapeHtml(mc.url || 'https://www.metacritic.com/')}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(t.mcTip(mc.score))}">
          <span class="hbsh-mc-tag">MC</span>
          <span class="hbsh-mc-score">${mc.score}</span>
        </a>`
      : '';

    // Historical lowest price markup
    const hist = data.historicalLow || {};
    let histShortHtml = '';
    if (hist.available && hist.formatted && !price.isFree) {
      histShortHtml = hist.isCurrentAtLowest
        ? `<span class="hbsh-low-tag hbsh-low-now" title="${escapeHtml(t.lowNowTip)}">${escapeHtml(t.lowNow)}</span>`
        : `<span class="hbsh-low-tag" title="${escapeHtml(t.lowTip(hist.formatted, hist.cut))}">${escapeHtml(t.lowTag(hist.formatted))}</span>`;
    }

    // Detailed hover tooltip
    const tooltipLines = [t.tipMatched(data.steamName)];
    if (price.available) {
      tooltipLines.push(
        price.discountPercent > 0
          ? t.tipPriceSale(price.finalFormatted, price.initialFormatted, price.discountPercent)
          : t.tipPrice(priceDisplayText)
      );
    }
    if (hist.available) {
      const datePart = hist.timestamp ? String(hist.timestamp).slice(0, 10) : '';
      tooltipLines.push(t.tipLow(hist.formatted, hist.cut, datePart));
    }
    if (review.available) {
      tooltipLines.push(
        t.tipReview(
          review.percent,
          reviewLabel,
          review.totalPositive.toLocaleString(),
          review.totalReviews.toLocaleString()
        )
      );
    }
    if (mc.available) {
      tooltipLines.push(t.tipMc(mc.score));
    }
    if (data.steamLoggedIn) {
      tooltipLines.push(
        ownedOnSteam ? t.tipSteamOwned : data.wishlisted ? t.tipSteamWish : t.tipSteamNone
      );
    } else {
      tooltipLines.push(t.tipSteamLogin);
    }
    if (data.epicSynced) {
      tooltipLines.push(ownedOnEpic ? t.tipEpicOwned(data.epicMatchedTitle || title) : t.tipEpicNone);
    }
    tooltipLines.push(t.tipOpenSteam);

    if (isOverlay) {
      const tooltipAttr = escapeHtml(tooltipLines.join('\n'));
      badgeEl.innerHTML = `
        <div class="hbsh-ov-img-area">
          <div class="hbsh-ov-top">
            ${mcBadgeHtml}
            <a class="hbsh-review-pill hbsh-review-pill-${escapeHtml(review.tier || 'none')}" href="${escapeHtml(data.storeUrl)}" target="_blank" rel="noopener noreferrer" title="${tooltipAttr}">
              ${reviewHtml}
            </a>
          </div>
          <div class="hbsh-ov-img-bottom">
            <label class="hbsh-want-pill ${isWanted ? 'hbsh-want-checked' : ''}" title="${escapeHtml(t.wantTip)}">
              <input type="checkbox" class="hbsh-want-input" ${isWanted ? 'checked' : ''} />
              <span>${escapeHtml(isWanted ? t.wantChecked : t.wantUnchecked)}</span>
            </label>
          </div>
        </div>
        <div class="hbsh-ov-bottom-bar">
          <div class="hbsh-ov-bottom-right">
            ${statusPill}
            <a class="hbsh-ov-price-pill hbsh-ov-link" href="${escapeHtml(data.storeUrl)}" target="_blank" rel="noopener noreferrer" title="${tooltipAttr}">
              ${createSteamSvg()}
              ${priceHtml}
              ${histShortHtml}
              <span class="hbsh-external-arrow" aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      `;
      syncBadgeImageArea(cardEl, badgeEl);
    } else {
      const mcInlineHtml = mc.available
        ? `<span class="hbsh-mc-inline hbsh-mc-${escapeHtml(mc.tier || 'high')}" title="${escapeHtml(t.mcTip(mc.score))}">MC ${mc.score}</span>`
        : '';
      badgeEl.innerHTML = `
        <a class="hbsh-link" href="${escapeHtml(data.storeUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(tooltipLines.join('\n'))}">
          <div class="hbsh-row hbsh-row-top">
            <div class="hbsh-price-group">
              ${createSteamSvg()}
              ${priceHtml}
              ${histShortHtml}
            </div>
            ${statusPill}
          </div>
          <div class="hbsh-row hbsh-row-bottom">
            <div class="hbsh-price-group">
              ${reviewHtml}
              ${mcInlineHtml}
            </div>
            <span class="hbsh-external-arrow" aria-hidden="true">↗</span>
          </div>
        </a>
      `;
    }

    // Stop clicks on interactive overlay children from bubbling to legacy card containers
    badgeEl.querySelectorAll('a, label').forEach((el) => {
      el.addEventListener('click', (e) => e.stopPropagation());
      el.addEventListener('mousedown', (e) => e.stopPropagation());
    });

    const checkbox = badgeEl.querySelector('.hbsh-want-input');
    if (checkbox) {
      checkbox.addEventListener('change', (e) => {
        e.stopPropagation();
        toggleWantedGame(title, cardEl, badgeEl, data);
      });
    }
  }

  function formatMinorTotal(totalMinor, currency = 'TWD') {
    const code = (currency || 'TWD').toUpperCase();
    const symbol = CURRENCY_SYMBOL_MAP[code] || `${code} `;
    const val = totalMinor / 100;
    if (code === 'JPY' || code === 'KRW' || (code === 'TWD' && Math.abs(val - Math.round(val)) < 0.001)) {
      return `${symbol} ${Math.round(val).toLocaleString('en-US')}`;
    }
    return `${symbol} ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function removeSummaryBar() {
    const existing = document.getElementById(SUMMARY_ID);
    if (existing) existing.remove();
  }

  function computeSummaryMetrics(activeEntries) {
    let loadedCount = 0;
    let foundCount = 0;
    let ownedCount = 0;
    let epicOwnedCount = 0;
    let wishlistCount = 0;
    let totalMinor = 0;
    let unownedMinor = 0;
    let currency = null;
    let reviewSum = 0;
    let reviewCount = 0;

    let selectedCount = 0;
    let pricedSelectedCount = 0;
    let selectedOwnedCount = 0;
    let selectedSteamMinor = 0;
    let selectedHistoricalLowMinor = 0;
    let historicalLowCount = 0;
    let totalHistoricalLowMinor = 0;
    let totalHistoricalLowCount = 0;
    let selectedReviewSum = 0;
    let selectedReviewCount = 0;

    for (const entry of activeEntries) {
      if (entry.loading) continue;
      loadedCount++;
      const d = entry.data;
      if (!d || !d.found) continue;
      foundCount++;

      const isWanted = wantedKeys.has(normalizeKey(entry.title));
      const ownedAnywhere = Boolean(d.owned || d.ownedOnEpic);
      if (ownedAnywhere) ownedCount++;
      if (d.ownedOnEpic) epicOwnedCount++;
      if (d.wishlisted) wishlistCount++;

      const hasCurrentPrice = d.price && d.price.available && typeof d.price.finalMinor === 'number';
      const hasHistLow =
        d.historicalLow &&
        d.historicalLow.available &&
        typeof d.historicalLow.minor === 'number' &&
        (!d.price?.currency || !d.historicalLow.currency || d.price.currency === d.historicalLow.currency);

      if (hasCurrentPrice) {
        if (!currency && d.price.currency) currency = d.price.currency;
        totalMinor += d.price.finalMinor;
        if (!ownedAnywhere) {
          unownedMinor += d.price.finalMinor;
        }
        if (hasHistLow) {
          totalHistoricalLowMinor += Math.min(d.price.finalMinor, d.historicalLow.minor);
          totalHistoricalLowCount++;
        } else {
          totalHistoricalLowMinor += d.price.finalMinor;
        }
      }

      if (d.review && d.review.available && typeof d.review.percent === 'number') {
        reviewSum += d.review.percent;
        reviewCount++;
      }

      if (isWanted) {
        selectedCount++;
        if (ownedAnywhere) selectedOwnedCount++;
        if (hasCurrentPrice && d.price.finalMinor > 0) {
          pricedSelectedCount++;
          selectedSteamMinor += d.price.finalMinor;
          if (hasHistLow) {
            selectedHistoricalLowMinor += Math.min(d.price.finalMinor, d.historicalLow.minor);
            historicalLowCount++;
          } else {
            selectedHistoricalLowMinor += d.price.finalMinor;
          }
        }
        if (d.review && d.review.available && typeof d.review.percent === 'number') {
          selectedReviewSum += d.review.percent;
          selectedReviewCount++;
        }
      }
    }

    const effectiveCurrency =
      currency || REGION_CURRENCY_MAP[(settings.countryCode || 'TW').toUpperCase()] || 'TWD';

    // Determine effective bundle cost in Steam currency (minor units)
    detectedBundlePrice = detectBundlePriceFromDom();
    let autoConvertedMajor = null;
    if (detectedBundlePrice) {
      const converted = convertAmount(
        detectedBundlePrice.amount,
        detectedBundlePrice.currency,
        effectiveCurrency
      );
      if (converted !== null) {
        autoConvertedMajor =
          effectiveCurrency === 'TWD' || effectiveCurrency === 'JPY'
            ? Math.round(converted)
            : Number(converted.toFixed(2));
      }
    }

    const activeBundleMajor =
      manualBundlePriceMajor !== null ? manualBundlePriceMajor : autoConvertedMajor;
    const bundleCostMinor =
      typeof activeBundleMajor === 'number' && !Number.isNaN(activeBundleMajor) && activeBundleMajor > 0
        ? Math.round(activeBundleMajor * 100)
        : null;

    const selectedAvgReview =
      selectedReviewCount > 0 ? Math.round(selectedReviewSum / selectedReviewCount) : null;

    const evaluation = evaluateBundleWorth({
      selectedCount,
      pricedSelectedCount,
      selectedOwnedCount,
      selectedSteamMinor,
      selectedHistoricalLowMinor,
      historicalLowCount,
      bundleCostMinor,
      selectedAvgReview,
      currency: effectiveCurrency,
    });

    return {
      totalEntries: activeEntries.length,
      loadedCount,
      foundCount,
      ownedCount,
      epicOwnedCount,
      wishlistCount,
      totalMinor,
      totalHistoricalLowMinor,
      totalHistoricalLowCount,
      unownedMinor,
      currency: effectiveCurrency,
      hasCurrency: Boolean(currency),
      avgReview: reviewCount > 0 ? Math.round(reviewSum / reviewCount) : null,
      selectedCount,
      pricedSelectedCount,
      selectedSteamMinor,
      selectedHistoricalLowMinor,
      historicalLowCount,
      activeBundleMajor,
      autoConvertedMajor,
      evaluation,
    };
  }

  function renderVerdictMarkup(metrics) {
    const t = ui();
    const {
      evaluation,
      selectedCount,
      pricedSelectedCount,
      selectedSteamMinor,
      selectedHistoricalLowMinor,
      historicalLowCount,
      currency,
    } = metrics;
    const selectedTotalFormatted = formatMinorTotal(selectedSteamMinor, currency);
    const selectedLowFormatted = formatMinorTotal(selectedHistoricalLowMinor, currency);

    let metaBadges = '';
    if (
      evaluation.verdict === 'great' ||
      evaluation.verdict === 'good' ||
      evaluation.verdict === 'fair' ||
      evaluation.verdict === 'poor'
    ) {
      if (evaluation.hasHistoricalLow && evaluation.lowDiscountPct !== null) {
        metaBadges = `
          <span class="hbsh-verdict-tags">
            <span class="hbsh-vtag">${escapeHtml(t.vsLowTag(evaluation.lowDiscountPct))}</span>
          </span>
        `;
      } else {
        const pctText =
          evaluation.effectiveDiscountPct >= 0
            ? `-${evaluation.effectiveDiscountPct}%`
            : `+${Math.abs(evaluation.effectiveDiscountPct)}%`;
        metaBadges = `
          <span class="hbsh-verdict-tags">
            <span class="hbsh-vtag">${pctText}</span>
            <span class="hbsh-vtag">${evaluation.valueRatio}x</span>
          </span>
        `;
      }
    }

    const histCompareHtml =
      selectedCount > 0 && historicalLowCount > 0
        ? `<div class="hbsh-selected-subline">
            <span>${escapeHtml(t.histLine(historicalLowCount, pricedSelectedCount))}</span>
            <strong class="hbsh-text-hist">${escapeHtml(selectedLowFormatted)}</strong>
          </div>`
        : '';

    return `
      ${
        selectedCount > 0
          ? `<div class="hbsh-selected-box">
              <div class="hbsh-selected-line">
                <span>${t.selectedLine(selectedCount)}</span>
                <strong>${escapeHtml(selectedTotalFormatted)}</strong>
              </div>
              ${histCompareHtml}
            </div>`
          : ''
      }
      <div class="hbsh-verdict hbsh-verdict-${escapeHtml(evaluation.verdict)}">
        <div class="hbsh-verdict-top">
          <span class="hbsh-verdict-headline">${evaluation.emoji} ${escapeHtml(evaluation.headline)}</span>
          ${metaBadges}
        </div>
        <div class="hbsh-verdict-reason">${escapeHtml(evaluation.reason)}</div>
        ${
          evaluation.warning
            ? `<div class="hbsh-verdict-warning">⚠ ${escapeHtml(evaluation.warning)}</div>`
            : ''
        }
      </div>
    `;
  }

  function bulkSelectGames(mode) {
    for (const [cardEl, entry] of trackedItems.entries()) {
      if (!document.contains(cardEl) || entry.loading || !entry.data?.found) continue;
      const key = normalizeKey(entry.title);
      if (!key) continue;

      if (mode === 'clear') {
        wantedKeys.delete(key);
      } else if (mode === 'unowned') {
        if (!entry.data.owned && !entry.data.ownedOnEpic) {
          wantedKeys.add(key);
        } else {
          wantedKeys.delete(key);
        }
      } else if (mode === 'wishlist') {
        if (entry.data.wishlisted) {
          wantedKeys.add(key);
        } else {
          wantedKeys.delete(key);
        }
      }
      renderBadge(entry.badgeEl, cardEl, entry.title, entry.data);
    }
    saveWantedToSession();
    updateSummaryBar();
  }

  function updateSummaryBar() {
    if (!settings.enabled || !settings.showSummaryBar) {
      removeSummaryBar();
      return;
    }

    // Only show summary bar when there are at least 2 game items (bundles / choice / listings)
    const activeEntries = [];
    for (const [cardEl, entry] of trackedItems.entries()) {
      if (document.contains(cardEl)) {
        activeEntries.push(entry);
      } else {
        trackedItems.delete(cardEl);
      }
    }

    if (activeEntries.length < 2) {
      removeSummaryBar();
      return;
    }

    const metrics = computeSummaryMetrics(activeEntries);

    let bar = document.getElementById(SUMMARY_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = SUMMARY_ID;
      document.body.appendChild(bar);
    }

    // Preserve typing focus if user is currently editing the bundle price input
    const activeInput = bar.querySelector('#hbsh-bundle-price-input');
    if (activeInput && document.activeElement === activeInput) {
      const verdictContainer = bar.querySelector('#hbsh-verdict-container');
      if (verdictContainer) {
        verdictContainer.innerHTML = renderVerdictMarkup(metrics);
      }
      return;
    }

    const t = ui();
    bar.className = summaryCollapsed ? 'hbsh-summary hbsh-summary-collapsed' : 'hbsh-summary';

    const totalFormatted = metrics.hasCurrency
      ? formatMinorTotal(metrics.totalMinor, metrics.currency)
      : '—';

    if (summaryCollapsed) {
      const verdictPill =
        metrics.selectedCount > 0 && metrics.evaluation.verdict !== 'none'
          ? `<span class="hbsh-pill hbsh-pill-verdict-${escapeHtml(metrics.evaluation.verdict)}">${metrics.evaluation.emoji} ${escapeHtml(t.pillCount(metrics.selectedCount))}</span>`
          : '';
      bar.innerHTML = `
        <button class="hbsh-summary-toggle-pill" type="button" title="${escapeHtml(t.pillExpandTip)}">
          ${createSteamSvg()}
          <span>${escapeHtml(t.pillLabel(metrics.foundCount, metrics.totalEntries))}</span>
          ${verdictPill}
        </button>
      `;
      const pillBtn = bar.querySelector('.hbsh-summary-toggle-pill');
      bindSummaryDrag(bar, pillBtn);
      pillBtn?.addEventListener('click', () => {
        if (summarySuppressClick) return;
        summaryCollapsed = false;
        updateSummaryBar();
      });
      applySummaryPosition(bar);
      return;
    }

    const currencySymbol = CURRENCY_SYMBOL_MAP[metrics.currency] || metrics.currency;
    const detectedHint =
      detectedBundlePrice && manualBundlePriceMajor === null
        ? `${CURRENCY_SYMBOL_MAP[detectedBundlePrice.currency] || detectedBundlePrice.currency}${detectedBundlePrice.amount}`
        : '';

    const ownershipStat =
      steamLibrary.loggedIn || metrics.epicOwnedCount > 0
        ? `
        <div class="hbsh-stat">
          <span class="hbsh-stat-label">${escapeHtml(metrics.epicOwnedCount > 0 ? t.statOwnedEpic : t.statOwnedWish)}</span>
          <span class="hbsh-stat-val">
            <span class="hbsh-text-owned">${metrics.ownedCount}</span>
            ${
              metrics.epicOwnedCount > 0
                ? `<span class="hbsh-stat-sep">·</span><span class="hbsh-text-epic">E:${metrics.epicOwnedCount}</span>`
                : `<span class="hbsh-stat-sep">/</span><span class="hbsh-text-wishlist">${metrics.wishlistCount}</span>`
            }
          </span>
        </div>
      `
        : `
        <div class="hbsh-stat">
          <span class="hbsh-stat-label">${escapeHtml(t.statOwnStatus)}</span>
          <a class="hbsh-login-link" href="https://store.steampowered.com/login/" target="_blank" rel="noopener noreferrer">
            ${escapeHtml(t.loginSteamShort)}
          </a>
        </div>
      `;

    bar.innerHTML = `
      <div class="hbsh-summary-header" title="${escapeHtml(t.panelDragTip)}">
        <div class="hbsh-summary-title">
          <span class="hbsh-drag-grip" aria-hidden="true">⋮⋮</span>
          ${createSteamSvg()}
          <span>${escapeHtml(t.panelTitle)}</span>
          <span class="hbsh-summary-progress">${metrics.loadedCount}/${metrics.totalEntries}</span>
        </div>
        <div class="hbsh-summary-actions">
          <button class="hbsh-icon-btn" type="button" data-action="sync" title="${escapeHtml(t.syncTip)}">↻</button>
          <button class="hbsh-icon-btn" type="button" data-action="collapse" title="${escapeHtml(t.collapseTip)}">−</button>
        </div>
      </div>

      <div class="hbsh-summary-grid hbsh-summary-grid-3">
        <div class="hbsh-stat">
          <span class="hbsh-stat-label">${escapeHtml(t.statTotal)}</span>
          <span class="hbsh-stat-val">${escapeHtml(totalFormatted)}</span>
        </div>
        <div class="hbsh-stat">
          <span class="hbsh-stat-label">${escapeHtml(t.statAvgRev)}</span>
          <span class="hbsh-stat-val">${metrics.avgReview !== null ? `${metrics.avgReview}%` : '—'}</span>
        </div>
        ${ownershipStat}
      </div>

      <div class="hbsh-calc-section">
        <div class="hbsh-quick-actions">
          <button class="hbsh-chip-btn" type="button" data-select="unowned">${escapeHtml(t.btnAllUnowned)}</button>
          ${
            metrics.wishlistCount > 0
              ? `<button class="hbsh-chip-btn hbsh-chip-wishlist" type="button" data-select="wishlist">${escapeHtml(t.btnWishlist(metrics.wishlistCount))}</button>`
              : ''
          }
          ${
            metrics.selectedCount > 0
              ? `<button class="hbsh-chip-btn hbsh-chip-clear" type="button" data-select="clear">${escapeHtml(t.btnClear(metrics.selectedCount))}</button>`
              : ''
          }
        </div>

        <div class="hbsh-price-row">
          <label class="hbsh-price-label" for="hbsh-bundle-price-input">
            ${escapeHtml(t.bundlePriceLabel)}${detectedHint ? ` <span class="hbsh-price-origin">(${escapeHtml(detectedHint)})</span>` : ''}
          </label>
          <div class="hbsh-price-input-wrap">
            <span class="hbsh-price-prefix">${escapeHtml(currencySymbol)}</span>
            <input
              id="hbsh-bundle-price-input"
              class="hbsh-price-input"
              type="number"
              min="0"
              step="any"
              placeholder="${escapeHtml(t.bundlePricePlaceholder)}"
              value="${metrics.activeBundleMajor !== null ? escapeHtml(String(metrics.activeBundleMajor)) : ''}"
            />
            ${
              manualBundlePriceMajor !== null && metrics.autoConvertedMajor !== null
                ? `<button class="hbsh-reset-price-btn" type="button" data-action="reset-price" title="${escapeHtml(t.btnAutoPriceTip)}">${escapeHtml(t.btnAutoPrice)}</button>`
                : ''
            }
          </div>
        </div>

        <div id="hbsh-verdict-container">
          ${renderVerdictMarkup(metrics)}
        </div>
      </div>
    `;

    const headerEl = bar.querySelector('.hbsh-summary-header');
    bindSummaryDrag(bar, headerEl);
    headerEl?.addEventListener('dblclick', (e) => {
      if (e.target instanceof Element && e.target.closest('.hbsh-icon-btn')) return;
      saveSummaryPos(null);
      applySummaryPosition(bar);
    });

    bar.querySelector('[data-action="collapse"]')?.addEventListener('click', () => {
      summaryCollapsed = true;
      updateSummaryBar();
    });

    applySummaryPosition(bar);

    bar.querySelector('[data-action="sync"]')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.classList.add('hbsh-spinning');
      try {
        const res = await chrome.runtime.sendMessage({
          type: 'GET_STEAM_LIBRARY',
          forceRefresh: true,
        });
        if (res?.library) {
          steamLibrary = res.library;
          reapplyOwnershipToTrackedItems();
        }
      } finally {
        btn.disabled = false;
        btn.classList.remove('hbsh-spinning');
      }
    });

    bar.querySelectorAll('[data-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        bulkSelectGames(btn.getAttribute('data-select'));
      });
    });

    bar.querySelector('[data-action="reset-price"]')?.addEventListener('click', () => {
      manualBundlePriceMajor = null;
      updateSummaryBar();
    });

    const priceInput = bar.querySelector('#hbsh-bundle-price-input');
    if (priceInput) {
      priceInput.addEventListener('input', () => {
        const val = Number(priceInput.value);
        manualBundlePriceMajor = !Number.isNaN(val) && val > 0 ? val : null;
        const freshMetrics = computeSummaryMetrics(activeEntries);
        const verdictContainer = bar.querySelector('#hbsh-verdict-container');
        if (verdictContainer) {
          verdictContainer.innerHTML = renderVerdictMarkup(freshMetrics);
        }
      });
    }
  }

  function reapplyOwnershipToTrackedItems() {
    const ownedSet = new Set(steamLibrary.ownedApps || []);
    const wishlistSet = new Set(steamLibrary.wishlistApps || []);

    for (const [cardEl, entry] of trackedItems.entries()) {
      if (!document.contains(cardEl)) {
        trackedItems.delete(cardEl);
        continue;
      }
      if (!entry.loading && entry.data) {
        if (entry.data.found && entry.data.appId) {
          entry.data.owned = ownedSet.has(Number(entry.data.appId));
          entry.data.wishlisted = wishlistSet.has(Number(entry.data.appId));
        }
        entry.data.steamLoggedIn = Boolean(steamLibrary.loggedIn);
        renderBadge(entry.badgeEl, cardEl, entry.title, entry.data);
      }
    }
    updateSummaryBar();
  }

  /**
   * Convert a card's USD MSRP text (e.g. "MSRP $24.99") into the user's Steam currency (e.g. TWD)
   * without mutating React's original text node.
   */
  function updateCardMsrpCurrency(cardEl) {
    if (!cardEl) return;
    const targetCurrency =
      REGION_CURRENCY_MAP[(settings.countryCode || 'TW').toUpperCase()] || 'TWD';

    const existingConverted = cardEl.querySelector(`.${MSRP_CONVERTED_CLASS}`);
    if (existingConverted && existingConverted.dataset.hbshCurrency === targetCurrency) {
      return;
    }

    // Clean up any previous conversion inside this card first
    cardEl.querySelectorAll(`.${MSRP_CONVERTED_CLASS}`).forEach((el) => el.remove());
    cardEl.querySelectorAll(`.${MSRP_HIDDEN_CLASS}`).forEach((el) => {
      el.classList.remove(MSRP_HIDDEN_CLASS);
    });

    const spans = cardEl.querySelectorAll('span');
    for (const sp of spans) {
      if ((sp.textContent || '').trim().toUpperCase() !== 'MSRP') continue;
      const priceEl = sp.nextElementSibling;
      if (!priceEl) continue;

      const parsed = parsePriceFromText(priceEl.textContent || '');
      if (!parsed || parsed.currency === targetCurrency) continue;

      const converted = convertAmount(parsed.amount, parsed.currency, targetCurrency);
      if (converted === null) continue;

      const formatted = formatMinorTotal(Math.round(converted * 100), targetCurrency);
      const convertedSpan = document.createElement('span');
      convertedSpan.className = `${priceEl.className} ${MSRP_CONVERTED_CLASS}`.trim();
      convertedSpan.dataset.hbshCurrency = targetCurrency;
      convertedSpan.textContent = formatted;
      convertedSpan.title = ui().msrpTip((priceEl.textContent || '').trim(), parsed.currency, targetCurrency);

      priceEl.classList.add(MSRP_HIDDEN_CLASS);
      priceEl.insertAdjacentElement('afterend', convertedSpan);
    }
  }

  function clearAllInjections() {
    const choiceGrid = document.getElementById(CHOICE_GRID_ID);
    if (choiceGrid) choiceGrid.remove();
    document.querySelectorAll(`.${BADGE_CLASS}, .${MSRP_CONVERTED_CLASS}`).forEach((el) => el.remove());
    document.querySelectorAll(`.${MSRP_HIDDEN_CLASS}`).forEach((el) => {
      el.classList.remove(MSRP_HIDDEN_CLASS);
    });
    document.querySelectorAll(`.${HOST_CLASS}, .${PADDED_CLASS}`).forEach((el) => {
      el.classList.remove(HOST_CLASS, PADDED_CLASS);
    });
    document.querySelectorAll(`.${OWNED_CARD_CLASS}, .${WANTED_CARD_CLASS}`).forEach((el) => {
      el.classList.remove(OWNED_CARD_CLASS, WANTED_CARD_CLASS);
      delete el.dataset.hbshTitle;
    });
    for (const cardEl of trackedItems.keys()) {
      delete cardEl.dataset.hbshTitle;
    }
    trackedItems.clear();
    removeSummaryBar();
  }

  async function processCard(item, forceRefresh = false) {
    const { cardEl, mountEl, insertPosition, title, knownAppId, layout } = item;
    const prevTitle = cardEl.dataset.hbshTitle;
    const existingEntry = trackedItems.get(cardEl);

    if (!forceRefresh && prevTitle === title && existingEntry && document.contains(existingEntry.badgeEl)) {
      return;
    }

    // Remove stale badge on this card if title changed or DOM was re-hydrated
    if (existingEntry?.badgeEl) {
      existingEntry.badgeEl.remove();
    }
    if (insertPosition === 'afterend') {
      if (mountEl.nextElementSibling?.classList.contains(BADGE_CLASS)) {
        mountEl.nextElementSibling.remove();
      }
    } else {
      mountEl.querySelectorAll(`:scope > .${BADGE_CLASS}`).forEach((el) => el.remove());
    }

    cardEl.dataset.hbshTitle = title;
    updateCardMsrpCurrency(cardEl);
    const badgeEl = createBadgeElement(layout);

    if (insertPosition === 'afterend') {
      if (layout !== 'store-detail') {
        mountEl.parentElement?.classList.add(HOST_CLASS);
        cardEl.classList.add(PADDED_CLASS);
      }
      mountEl.insertAdjacentElement('afterend', badgeEl);
    } else {
      if (layout !== 'store-detail') {
        mountEl.classList.add(HOST_CLASS);
        cardEl.classList.add(PADDED_CLASS);
      }
      mountEl.appendChild(badgeEl);
    }
    syncBadgeImageArea(cardEl, badgeEl);

    const entry = {
      title,
      knownAppId,
      cardEl,
      badgeEl,
      loading: true,
      data: null,
    };
    trackedItems.set(cardEl, entry);
    updateSummaryBar();

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'LOOKUP_GAME',
        title,
        knownAppId,
        forceRefresh,
      });

      // Verify card wasn't recycled for a different title while awaiting
      if (cardEl.dataset.hbshTitle !== title) return;

      entry.loading = false;
      entry.data = response;
      if (response && typeof response.steamLoggedIn === 'boolean') {
        steamLibrary.loggedIn = response.steamLoggedIn;
      }
      renderBadge(badgeEl, cardEl, title, response);
      updateSummaryBar();
    } catch (err) {
      if (cardEl.dataset.hbshTitle !== title) return;
      entry.loading = false;
      entry.data = { error: err?.message || 'Request failed' };
      renderBadge(badgeEl, cardEl, title, entry.data);
      updateSummaryBar();
    }
  }

  function scanPage(forceRefresh = false) {
    if (!settings.enabled) {
      clearAllInjections();
      return;
    }

    parseEmbeddedPageData();
    ensureChoiceGridSection();
    const cards = discoverGameCards();

    for (const item of cards) {
      processCard(item, forceRefresh);
    }

    updateSummaryBar();
  }

  function scheduleScan(delay = 350) {
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      scanTimer = null;
      scanPage(false);
    }, delay);
  }

  function setupObservers() {
    const observer = new MutationObserver((mutations) => {
      // Ignore mutations caused exclusively by our own injected elements
      const hasExternalMutation = mutations.some((m) => {
        const target = m.target;
        if (target instanceof Element) {
          if (
            target.closest(`.${BADGE_CLASS}`) ||
            target.closest(`#${SUMMARY_ID}`) ||
            target.closest(`#${CHOICE_GRID_ID}`)
          ) {
            return false;
          }
        }
        return true;
      });

      if (hasExternalMutation) {
        scheduleScan(400);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-checked', 'data-state'],
    });

    // React immediately when the user switches bundle tiers or Humble Choice carousel slides
    document.addEventListener(
      'click',
      (e) => {
        const target = e.target;
        if (!(target instanceof Element)) return;
        if (target.closest(`.${BADGE_CLASS}`) || target.closest(`#${SUMMARY_ID}`)) return;
        if (
          target.closest('button[role="radio"], [data-testid="bundle-custom-tier"], .js-tier-selection')
        ) {
          manualBundlePriceMajor = null;
          setTimeout(() => updateSummaryBar(), 120);
        }
        const mediaSlide = target.closest('[data-media-index]');
        if (mediaSlide && isHumbleChoicePage()) {
          const slideIdx = Number(mediaSlide.getAttribute('data-media-index'));
          setTimeout(() => {
            syncChoiceActiveHighlight(Number.isNaN(slideIdx) ? null : slideIdx);
            convertChoiceShowcaseRetailPrice();
          }, 120);
        }
      },
      true
    );

    // Detect SPA client-side route transitions
    setInterval(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        manualBundlePriceMajor = null;
        choiceProducts = [];
        choiceMonthlyPriceFromRsc = null;
        choiceFetchAttemptedPath = null;
        loadWantedFromSession();
        clearAllInjections();
        scheduleScan(500);
      }
    }, 1000);
  }

  function handleSettingsUpdate(newSettings) {
    const prevCountry = settings.countryCode;
    const prevEnabled = settings.enabled;
    const prevLang = getUiLang();
    settings = { ...settings, ...newSettings };
    const nextLang = getUiLang();

    if (!settings.enabled) {
      clearAllInjections();
      return;
    }

    if (!prevEnabled || prevCountry !== settings.countryCode) {
      manualBundlePriceMajor = null;
      clearAllInjections();
      scanPage(false);
    } else if (prevLang !== nextLang) {
      updateChoiceGridLocale();
      for (const [cardEl, entry] of trackedItems.entries()) {
        if (!document.contains(cardEl)) continue;
        if (!entry.loading && entry.data) {
          renderBadge(entry.badgeEl, cardEl, entry.title, entry.data);
        }
      }
      updateSummaryBar();
    } else {
      for (const [cardEl, entry] of trackedItems.entries()) {
        applyOwnedCardStyle(cardEl, Boolean(entry.data?.owned || entry.data?.ownedOnEpic));
      }
      updateSummaryBar();
    }
  }

  async function refreshTrackedOwnershipFromBackground() {
    const tasks = [];
    for (const [cardEl, entry] of trackedItems.entries()) {
      if (!document.contains(cardEl)) {
        trackedItems.delete(cardEl);
        continue;
      }
      if (entry.loading) continue;
      tasks.push(
        chrome.runtime
          .sendMessage({
            type: 'LOOKUP_GAME',
            title: entry.title,
            knownAppId: entry.knownAppId,
            forceRefresh: false,
          })
          .then((res) => {
            if (!document.contains(cardEl) || cardEl.dataset.hbshTitle !== entry.title) return;
            entry.data = res;
            renderBadge(entry.badgeEl, cardEl, entry.title, res);
          })
          .catch(() => {})
      );
    }
    await Promise.all(tasks);
    updateSummaryBar();
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (changes.hbsh_settings?.newValue) {
      handleSettingsUpdate(changes.hbsh_settings.newValue);
    }
    if (areaName === 'local' && changes.hbsh_steam_userdata?.newValue) {
      steamLibrary = changes.hbsh_steam_userdata.newValue;
      reapplyOwnershipToTrackedItems();
    }
    if (areaName === 'local' && changes.hbsh_epic_library?.newValue) {
      refreshTrackedOwnershipFromBackground();
    }
    if (areaName === 'local' && changes.hbsh_selectors_cache?.newValue?.config) {
      selectorConfig = mergeSelectorConfig(changes.hbsh_selectors_cache.newValue.config);
      clearAllInjections();
      scanPage(false);
    }
    if (areaName === 'local' && changes.hbsh_cache_cleared_at?.newValue) {
      clearAllInjections();
      scanPage(true);
    }
  });

  async function init() {
    if (isInitialized) return;
    isInitialized = true;

    loadWantedFromSession();
    loadSummaryPos();

    window.addEventListener('resize', () => {
      const bar = document.getElementById(SUMMARY_ID);
      if (bar && summaryPos) {
        applySummaryPosition(bar);
      }
    });

    try {
      const res = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
      if (res?.settings) {
        settings = { ...settings, ...res.settings };
      }
      if (res?.library) {
        steamLibrary = res.library;
      }
      if (res?.rates) {
        exchangeRates = { ...FALLBACK_USD_RATES, ...res.rates };
      }
      if (res?.selectors) {
        selectorConfig = mergeSelectorConfig(res.selectors);
      }
    } catch {
      // Fall back to defaults if SW is temporarily waking up
    }

    setupObservers();
    if (settings.enabled) {
      scanPage(false);
      // Secondary scan for late-hydrated React components
      setTimeout(() => scanPage(false), 1600);
    }
  }

  init();
})();
