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
    countryCode: 'TW',
    dimOwned: true,
    showSummaryBar: true,
  };

  let steamLibrary = {
    loggedIn: false,
    ownedApps: [],
    wishlistApps: [],
    ownedCount: 0,
    wishlistCount: 0,
  };

  let exchangeRates = { ...FALLBACK_USD_RATES };

  let selectorConfig = {
    schemaVersion: 1,
    updatedAt: '2026-12-06',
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
    },
  };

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
    if (selectedCount <= 0) {
      return {
        verdict: 'none',
        emoji: '👆',
        headline: '勾選卡片上的「想要」開始評估',
        reason: '勾選你真正想玩的遊戲，立即與 Steam 現價及史低價比較是否划算。',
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
        headline: '請輸入 Bundle 價格',
        reason: `已選 ${selectedCount} 款（Steam 現價合計 ${formatMinorTotal(selectedSteamMinor, currency)}），填入方案金額即可判斷是否划算。`,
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
        headline: '等待所選遊戲 Steam 價格',
        reason: '目前所選遊戲尚未取得有效 Steam 售價（或皆為免費遊戲）。',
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
      warnings.push(`所選遊戲平均好評率偏低 (${selectedAvgReview}%)`);
    }
    if (selectedOwnedCount > 0) {
      warnings.push(`含 ${selectedOwnedCount} 款你已擁有的遊戲`);
    }
    const warning = warnings.length > 0 ? warnings.join('；') : null;

    if (valueRatio < 1.0) {
      const lowExtra = hasHistoricalLow
        ? `（史低合計僅 ${formatMinorTotal(selectedHistoricalLowMinor, currency)}）`
        : '';
      return {
        verdict: 'poor',
        emoji: '❌',
        headline: '不划算，Steam 單買更省',
        reason: `買包比現在 Steam 單買這 ${selectedCount} 款還貴 ${savingsText}${lowExtra}，直接到 Steam 單買就好。`,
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
          headline: '超級划算！比 Steam 史低還便宜',
          reason: `就算全等 Steam 史低合計也要 ${lowTotalText}，買包還多省 ${lowDiffText}（比史低再省 ${lowDiscountPct}%，均價 ${perGameText}/款）！`,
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
          headline: '值得入手！低於 Steam 史低總價',
          reason: `比 Steam 史低合計（${lowTotalText}）還省 ${lowDiffText}、比現價省 ${savingsText}（均價 ${perGameText}/款），直接買包很划算。`,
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
        headline: '普通，等 Steam 史低會更省',
        reason: `雖比 Steam 現價省 ${savingsText}，但等 Steam 史低單買合計只要 ${lowTotalText}（比買包便宜 ${lowDiffText}），不急著玩建議等特賣。`,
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
        headline: '超級划算！閉眼入手',
        reason: `比 Steam 直接買省 ${savingsText}（相當於 -${effectiveDiscountPct}%，均價 ${perGameText}/款），就算等特賣也很難更低。`,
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
        headline: '值得入手',
        reason: `比 Steam 現價省 ${savingsText}（相當於 -${effectiveDiscountPct}%，均價 ${perGameText}/款），近期想玩買包很划算。`,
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
      headline: '普通，可考慮等 Steam 特價',
      reason: `僅比 Steam 現價省 ${savingsText}（-${effectiveDiscountPct}%）；若不急著玩，等 Steam 史低特賣可能更便宜。`,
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

    // Also inspect Next.js App Router flight scripts for explicit Steam links & untranslated titles
    const hashMap = new Map();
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

  function createBadgeElement(layout) {
    const isOverlay = layout !== 'store-detail';
    const badge = document.createElement('div');
    badge.className = `${BADGE_CLASS} ${isOverlay ? 'hbsh-mode-overlay' : 'hbsh-mode-inline'} hbsh-layout-${layout} hbsh-state-loading`;

    if (isOverlay) {
      badge.innerHTML = `
        <div class="hbsh-ov-top"></div>
        <div class="hbsh-ov-bottom-bar">
          <span class="hbsh-ov-price-pill hbsh-ov-loading">
            ${createSteamSvg()}
            <span class="hbsh-loading-text">讀取 Steam...</span>
          </span>
        </div>
      `;
    } else {
      badge.innerHTML = `
        <div class="hbsh-row hbsh-loading-row">
          ${createSteamSvg()}
          <span class="hbsh-loading-text">讀取 Steam 價格與評價...</span>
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

    const isOverlay = badgeEl.classList.contains('hbsh-mode-overlay');
    const isWanted = wantedKeys.has(normalizeKey(title));

    if (!data || data.error) {
      badgeEl.classList.add('hbsh-state-notfound');
      const searchUrl = `https://store.steampowered.com/search/?term=${encodeURIComponent(title)}`;
      if (isOverlay) {
        badgeEl.innerHTML = `
          <div class="hbsh-ov-top"></div>
          <div class="hbsh-ov-bottom-bar">
            <a class="hbsh-ov-price-pill hbsh-ov-link" href="${searchUrl}" target="_blank" rel="noopener noreferrer" title="點擊前往 Steam 手動搜尋">
              ${createSteamSvg()}
              <span class="hbsh-muted">查詢失敗 • 搜尋 ↗</span>
            </a>
          </div>
        `;
      } else {
        badgeEl.innerHTML = `
          <a class="hbsh-link hbsh-row" href="${searchUrl}" target="_blank" rel="noopener noreferrer" title="點擊前往 Steam 手動搜尋">
            ${createSteamSvg()}
            <span class="hbsh-muted">Steam 查詢失敗，點擊搜尋 ↗</span>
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
      if (isOverlay) {
        badgeEl.innerHTML = `
          <div class="hbsh-ov-top"></div>
          <div class="hbsh-ov-bottom-bar">
            <a class="hbsh-ov-price-pill hbsh-ov-link" href="${searchUrl}" target="_blank" rel="noopener noreferrer" title="在 Steam 商店搜尋「${escapeHtml(title)}」">
              ${createSteamSvg()}
              <span class="hbsh-muted">Steam 查無資料 • 搜尋 ↗</span>
            </a>
          </div>
        `;
      } else {
        badgeEl.innerHTML = `
          <a class="hbsh-link hbsh-row" href="${searchUrl}" target="_blank" rel="noopener noreferrer" title="在 Steam 商店搜尋「${escapeHtml(title)}」">
            ${createSteamSvg()}
            <span class="hbsh-muted">Steam 查無資料 • 手動搜尋 ↗</span>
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
    let priceHtml = `<span class="hbsh-price-main">${escapeHtml(price.finalFormatted || '無定價')}</span>`;
    if (price.discountPercent > 0) {
      priceHtml = `
        <span class="hbsh-discount">-${price.discountPercent}%</span>
        ${price.initialFormatted ? `<span class="hbsh-price-old">${escapeHtml(price.initialFormatted)}</span>` : ''}
        <span class="hbsh-price-main hbsh-price-sale">${escapeHtml(price.finalFormatted)}</span>
      `;
    } else if (price.isFree) {
      priceHtml = `<span class="hbsh-price-main hbsh-price-free">免費遊玩</span>`;
    }

    // Ownership pills (Steam + Epic + Wishlist)
    const pills = [];
    if (ownedOnSteam && ownedOnEpic) {
      pills.push(
        `<span class="hbsh-pill hbsh-pill-owned" title="Steam 與 Epic Games 皆已擁有（Epic：${escapeHtml(data.epicMatchedTitle || title)}）">✓ Steam+Epic</span>`
      );
    } else if (ownedOnSteam) {
      const label = data.epicSynced ? '✓ Steam' : '✓ 已擁有';
      pills.push(`<span class="hbsh-pill hbsh-pill-owned" title="你的 Steam 遊戲庫已擁有此遊戲">${label}</span>`);
    } else if (ownedOnEpic) {
      pills.push(
        `<span class="hbsh-pill hbsh-pill-epic" title="你的 Epic Games 遊戲庫已擁有此遊戲（對應：${escapeHtml(data.epicMatchedTitle || title)}）">✓ Epic 已有</span>`
      );
    }
    if (!ownedOnSteam && data.wishlisted) {
      pills.push(`<span class="hbsh-pill hbsh-pill-wishlist" title="此遊戲在你的 Steam 願望清單中">★ 願望清單</span>`);
    }
    const statusPill = pills.join('');

    // Review markup
    const review = data.review || {};
    let reviewHtml = `<span class="hbsh-review hbsh-review-none">暫無評價</span>`;
    if (review.available) {
      reviewHtml = `
        <span class="hbsh-review hbsh-review-${escapeHtml(review.tier || 'none')}">
          <span class="hbsh-review-pct">${review.percent}%</span>
          <span class="hbsh-review-label">${escapeHtml(review.labelZh)}</span>
          <span class="hbsh-review-count">(${escapeHtml(review.compactCount)})</span>
        </span>
      `;
    }

    // Metacritic markup (only shown when a Metascore exists)
    const mc = data.metacritic || {};
    const mcBadgeHtml = mc.available
      ? `<a class="hbsh-mc-pill hbsh-mc-${escapeHtml(mc.tier || 'high')}" href="${escapeHtml(mc.url || 'https://www.metacritic.com/')}" target="_blank" rel="noopener noreferrer" title="Metacritic 媒體評分：${mc.score} / 100（點擊查看 Metacritic）">
          <span class="hbsh-mc-tag">MC</span>
          <span class="hbsh-mc-score">${mc.score}</span>
        </a>`
      : '';

    // Historical lowest price markup
    const hist = data.historicalLow || {};
    let histShortHtml = '';
    if (hist.available && hist.formatted && !price.isFree) {
      histShortHtml = hist.isCurrentAtLowest
        ? `<span class="hbsh-low-tag hbsh-low-now" title="目前 Steam 價格即為歷史低價">史低</span>`
        : `<span class="hbsh-low-tag" title="Steam 歷史低價 ${escapeHtml(hist.formatted)}${hist.cut > 0 ? ` (-${hist.cut}%)` : ''}">史低 ${escapeHtml(hist.formatted)}</span>`;
    }

    // Detailed hover tooltip
    const tooltipLines = [`Steam 對應遊戲：${data.steamName}`];
    if (price.available) {
      tooltipLines.push(
        price.discountPercent > 0
          ? `目前價格：${price.finalFormatted}（原價 ${price.initialFormatted}，-${price.discountPercent}%）`
          : `目前價格：${price.finalFormatted}`
      );
    }
    if (hist.available) {
      const datePart = hist.timestamp ? `，${String(hist.timestamp).slice(0, 10)}` : '';
      const cutPart = hist.cut > 0 ? `-${hist.cut}%` : '原價';
      tooltipLines.push(`Steam 歷史低價：${hist.formatted}（${cutPart}${datePart}）`);
    }
    if (review.available) {
      tooltipLines.push(
        `Steam 評價：${review.percent}% ${review.labelZh}（好評 ${review.totalPositive.toLocaleString()} / 總計 ${review.totalReviews.toLocaleString()}）`
      );
    }
    if (mc.available) {
      tooltipLines.push(`Metacritic 評分：${mc.score} / 100`);
    }
    if (data.steamLoggedIn) {
      tooltipLines.push(
        ownedOnSteam
          ? 'Steam：✓ 已擁有'
          : data.wishlisted
            ? 'Steam：★ 在願望清單中'
            : 'Steam：尚未擁有'
      );
    } else {
      tooltipLines.push('Steam：請先在 Chrome 登入 Steam 以顯示擁有狀態');
    }
    if (data.epicSynced) {
      tooltipLines.push(
        ownedOnEpic
          ? `Epic Games：✓ 已擁有（${data.epicMatchedTitle || title}）`
          : 'Epic Games：尚未擁有'
      );
    }
    tooltipLines.push('點擊開啟 Steam 商店頁面');

    if (isOverlay) {
      const tooltipAttr = escapeHtml(tooltipLines.join('\n'));
      badgeEl.innerHTML = `
        <div class="hbsh-ov-top">
          ${mcBadgeHtml}
          <a class="hbsh-review-pill hbsh-review-pill-${escapeHtml(review.tier || 'none')}" href="${escapeHtml(data.storeUrl)}" target="_blank" rel="noopener noreferrer" title="${tooltipAttr}">
            ${reviewHtml}
          </a>
        </div>
        <div class="hbsh-ov-bottom-bar">
          <label class="hbsh-want-pill ${isWanted ? 'hbsh-want-checked' : ''}" title="勾選真正想要的遊戲，右下角自動判斷買這包划不划算">
            <input type="checkbox" class="hbsh-want-input" ${isWanted ? 'checked' : ''} />
            <span>${isWanted ? '已選' : '想要'}</span>
          </label>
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
    } else {
      const mcInlineHtml = mc.available
        ? `<span class="hbsh-mc-inline hbsh-mc-${escapeHtml(mc.tier || 'high')}" title="Metacritic 媒體評分 ${mc.score}/100">MC ${mc.score}</span>`
        : '';
      badgeEl.innerHTML = `
        <a class="hbsh-link" href="${escapeHtml(data.storeUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(tooltipLines.join('\n'))}">
          <div class="hbsh-row hbsh-row-top">
            <div class="hbsh-price-group">
              ${createSteamSvg()}
              ${priceHtml}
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
        const lowPctText =
          evaluation.lowDiscountPct >= 0
            ? `比史低 -${evaluation.lowDiscountPct}%`
            : `比史低 +${Math.abs(evaluation.lowDiscountPct)}%`;
        metaBadges = `
          <span class="hbsh-verdict-tags">
            <span class="hbsh-vtag">${lowPctText}</span>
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
            <span>Steam 史低合計${historicalLowCount < pricedSelectedCount ? `（${historicalLowCount}/${pricedSelectedCount} 有史低）` : ''}</span>
            <strong class="hbsh-text-hist">${escapeHtml(selectedLowFormatted)}</strong>
          </div>`
        : '';

    return `
      ${
        selectedCount > 0
          ? `<div class="hbsh-selected-box">
              <div class="hbsh-selected-line">
                <span>已勾選 <strong>${selectedCount}</strong> 款 • Steam 現價</span>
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

    bar.className = summaryCollapsed ? 'hbsh-summary hbsh-summary-collapsed' : 'hbsh-summary';

    const totalFormatted = metrics.hasCurrency
      ? formatMinorTotal(metrics.totalMinor, metrics.currency)
      : '—';

    if (summaryCollapsed) {
      const verdictPill =
        metrics.selectedCount > 0 && metrics.evaluation.verdict !== 'none'
          ? `<span class="hbsh-pill hbsh-pill-verdict-${escapeHtml(metrics.evaluation.verdict)}">${metrics.evaluation.emoji} ${metrics.selectedCount}款</span>`
          : '';
      bar.innerHTML = `
        <button class="hbsh-summary-toggle-pill" type="button" title="點擊展開，或按住拖曳移動位置">
          ${createSteamSvg()}
          <span>Steam 划算分析 (${metrics.foundCount}/${metrics.totalEntries})</span>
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
          <span class="hbsh-stat-label">已擁有${metrics.epicOwnedCount > 0 ? ' (含Epic)' : ' / 願望'}</span>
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
          <span class="hbsh-stat-label">擁有狀態</span>
          <a class="hbsh-login-link" href="https://store.steampowered.com/login/" target="_blank" rel="noopener noreferrer">
            登入 Steam ↗
          </a>
        </div>
      `;

    bar.innerHTML = `
      <div class="hbsh-summary-header" title="按住拖曳移動面板，雙擊恢復預設右下角">
        <div class="hbsh-summary-title">
          <span class="hbsh-drag-grip" aria-hidden="true">⋮⋮</span>
          ${createSteamSvg()}
          <span>Steam 划算度分析</span>
          <span class="hbsh-summary-progress">${metrics.loadedCount}/${metrics.totalEntries}</span>
        </div>
        <div class="hbsh-summary-actions">
          <button class="hbsh-icon-btn" type="button" data-action="sync" title="重新同步 Steam 遊戲庫">↻</button>
          <button class="hbsh-icon-btn" type="button" data-action="collapse" title="收合">−</button>
        </div>
      </div>

      <div class="hbsh-summary-grid hbsh-summary-grid-3">
        <div class="hbsh-stat">
          <span class="hbsh-stat-label">全包 Steam 價</span>
          <span class="hbsh-stat-val">${escapeHtml(totalFormatted)}</span>
        </div>
        <div class="hbsh-stat">
          <span class="hbsh-stat-label">平均好評</span>
          <span class="hbsh-stat-val">${metrics.avgReview !== null ? `${metrics.avgReview}%` : '—'}</span>
        </div>
        ${ownershipStat}
      </div>

      <div class="hbsh-calc-section">
        <div class="hbsh-quick-actions">
          <button class="hbsh-chip-btn" type="button" data-select="unowned">全選未擁有</button>
          ${
            metrics.wishlistCount > 0
              ? `<button class="hbsh-chip-btn hbsh-chip-wishlist" type="button" data-select="wishlist">選願望清單 (${metrics.wishlistCount})</button>`
              : ''
          }
          ${
            metrics.selectedCount > 0
              ? `<button class="hbsh-chip-btn hbsh-chip-clear" type="button" data-select="clear">清除 (${metrics.selectedCount})</button>`
              : ''
          }
        </div>

        <div class="hbsh-price-row">
          <label class="hbsh-price-label" for="hbsh-bundle-price-input">
            Bundle 價${detectedHint ? ` <span class="hbsh-price-origin">(${escapeHtml(detectedHint)})</span>` : ''}
          </label>
          <div class="hbsh-price-input-wrap">
            <span class="hbsh-price-prefix">${escapeHtml(currencySymbol)}</span>
            <input
              id="hbsh-bundle-price-input"
              class="hbsh-price-input"
              type="number"
              min="0"
              step="any"
              placeholder="輸入金額"
              value="${metrics.activeBundleMajor !== null ? escapeHtml(String(metrics.activeBundleMajor)) : ''}"
            />
            ${
              manualBundlePriceMajor !== null && metrics.autoConvertedMajor !== null
                ? `<button class="hbsh-reset-price-btn" type="button" data-action="reset-price" title="恢復自動偵測的方案價格">自動</button>`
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
      convertedSpan.title = `原標價 MSRP ${(priceEl.textContent || '').trim()} ${parsed.currency}（依匯率換算為 ${targetCurrency}）`;

      priceEl.classList.add(MSRP_HIDDEN_CLASS);
      priceEl.insertAdjacentElement('afterend', convertedSpan);
    }
  }

  function clearAllInjections() {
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
          if (target.closest(`.${BADGE_CLASS}`) || target.closest(`#${SUMMARY_ID}`)) {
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

    // React immediately when the user switches bundle tiers on Humble Bundle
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
      },
      true
    );

    // Detect SPA client-side route transitions
    setInterval(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        manualBundlePriceMajor = null;
        loadWantedFromSession();
        clearAllInjections();
        scheduleScan(500);
      }
    }, 1000);
  }

  function handleSettingsUpdate(newSettings) {
    const prevCountry = settings.countryCode;
    const prevEnabled = settings.enabled;
    settings = { ...settings, ...newSettings };

    if (!settings.enabled) {
      clearAllInjections();
      return;
    }

    if (!prevEnabled || prevCountry !== settings.countryCode) {
      manualBundlePriceMajor = null;
      clearAllInjections();
      scanPage(false);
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
      selectorConfig = changes.hbsh_selectors_cache.newValue.config;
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
        selectorConfig = res.selectors;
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
