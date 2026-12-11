import {
  DEFAULT_SELECTOR_CONFIG,
  DEFAULT_SETTINGS,
  FALLBACK_USD_RATES,
  SELECTORS_REMOTE_URL,
  buildEpicTitleIndex,
  buildSearchQueries,
  detectDefaultCountryCode,
  formatHistogramReviews,
  formatHistoricalLow,
  formatMetacritic,
  formatReviewSummary,
  formatSteamPrice,
  formatStoreBrowseReviews,
  isNonGameItem,
  matchEpicOwnership,
  normalizeTitle,
  parseEpicOrdersResponse,
  parseSteamSearchResultsHtml,
  pickBestSteamMatch,
  validateAndMergeSelectorConfig,
} from './shared.js';

const GAME_CACHE_PREFIX = 'hbsh_game_v8:';
const LEGACY_CACHE_PREFIXES = [
  'hbsh_game:',
  'hbsh_game_v2:',
  'hbsh_game_v3:',
  'hbsh_game_v4:',
  'hbsh_game_v5:',
  'hbsh_game_v6:',
  'hbsh_game_v7:',
];
const USERDATA_CACHE_KEY = 'hbsh_steam_userdata';
const EPIC_LIBRARY_CACHE_KEY = 'hbsh_epic_library';
const RATES_CACHE_KEY = 'hbsh_fx_rates';
const SELECTORS_CACHE_KEY = 'hbsh_selectors_cache';
const SETTINGS_KEY = 'hbsh_settings';
const USERDATA_TTL_MS = 15 * 60 * 1000; // 15 minutes
const RATES_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const SELECTORS_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const NOT_FOUND_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_CACHE_ENTRIES = 600;
const MAX_CONCURRENCY = 3;
const EPIC_MAX_PAGES = 250;
const EPIC_PAGE_SIZE = 10;

// Concurrency queue for Steam API requests
let activeRequests = 0;
const requestQueue = [];

function enqueueTask(fn) {
  return new Promise((resolve, reject) => {
    const run = async () => {
      activeRequests++;
      try {
        resolve(await fn());
      } catch (err) {
        reject(err);
      } finally {
        activeRequests--;
        if (requestQueue.length > 0) {
          const next = requestQueue.shift();
          next();
        }
      }
    };

    if (activeRequests < MAX_CONCURRENCY) {
      run();
    } else {
      requestQueue.push(run);
    }
  });
}

// In-flight deduplication map
const inFlightGames = new Map();
let inFlightLibrary = null;
let inFlightRates = null;
let inFlightSelectors = null;

async function getSelectorConfig(forceRefresh = false) {
  if (!forceRefresh) {
    const cached = await chrome.storage.local.get(SELECTORS_CACHE_KEY);
    const entry = cached[SELECTORS_CACHE_KEY];
    if (entry && entry.config && Date.now() - entry.fetchedAt < SELECTORS_TTL_MS) {
      return {
        ...entry,
        config: validateAndMergeSelectorConfig(entry.config),
      };
    }
  }

  if (inFlightSelectors && !forceRefresh) return inFlightSelectors;

  inFlightSelectors = (async () => {
    try {
      const remote = await fetchJsonWithRetry(
        `${SELECTORS_REMOTE_URL}?t=${Math.floor(Date.now() / 60000)}`,
        { method: 'GET', cache: 'no-store' },
        0
      );
      const config = validateAndMergeSelectorConfig(remote);
      const entry = {
        config,
        source: 'remote',
        fetchedAt: Date.now(),
      };
      await chrome.storage.local.set({ [SELECTORS_CACHE_KEY]: entry });
      return entry;
    } catch {
      const cached = await chrome.storage.local.get(SELECTORS_CACHE_KEY);
      if (cached[SELECTORS_CACHE_KEY]?.config) {
        return {
          ...cached[SELECTORS_CACHE_KEY],
          config: validateAndMergeSelectorConfig(cached[SELECTORS_CACHE_KEY].config),
        };
      }
      return {
        config: validateAndMergeSelectorConfig(DEFAULT_SELECTOR_CONFIG),
        source: 'builtin',
        fetchedAt: Date.now(),
      };
    }
  })().finally(() => {
    inFlightSelectors = null;
  });

  return inFlightSelectors;
}

async function getExchangeRates() {
  const cached = await chrome.storage.local.get(RATES_CACHE_KEY);
  const entry = cached[RATES_CACHE_KEY];
  if (entry && entry.rates && Date.now() - entry.fetchedAt < RATES_TTL_MS) {
    return entry.rates;
  }

  if (inFlightRates) return inFlightRates;

  inFlightRates = (async () => {
    try {
      const data = await fetchJsonWithRetry('https://open.er-api.com/v6/latest/USD', { method: 'GET' }, 0);
      if (data && data.result === 'success' && data.rates) {
        const rates = { ...FALLBACK_USD_RATES };
        for (const code of Object.keys(FALLBACK_USD_RATES)) {
          if (typeof data.rates[code] === 'number' && data.rates[code] > 0) {
            rates[code] = data.rates[code];
          }
        }
        await chrome.storage.local.set({
          [RATES_CACHE_KEY]: { rates, fetchedAt: Date.now() },
        });
        return rates;
      }
    } catch {
      // Fall back to built-in reference rates
    }
    return FALLBACK_USD_RATES;
  })().finally(() => {
    inFlightRates = null;
  });

  return inFlightRates;
}

function getBrowserLocale() {
  try {
    return chrome.i18n?.getUILanguage?.() || navigator.language || 'en';
  } catch {
    return 'en';
  }
}

async function getSettings() {
  const defaultCountry = detectDefaultCountryCode(getBrowserLocale());
  const baseDefaults = { ...DEFAULT_SETTINGS, countryCode: defaultCountry };
  try {
    const result = await chrome.storage.sync.get(SETTINGS_KEY);
    return { ...baseDefaults, ...(result[SETTINGS_KEY] || {}) };
  } catch {
    const result = await chrome.storage.local.get(SETTINGS_KEY);
    return { ...baseDefaults, ...(result[SETTINGS_KEY] || {}) };
  }
}

async function saveSettings(partial) {
  const current = await getSettings();
  const next = { ...current, ...partial };
  try {
    await chrome.storage.sync.set({ [SETTINGS_KEY]: next });
  } catch {
    await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  }
  return next;
}

async function fetchJsonWithRetry(url, options = {}, retries = 1) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const response = await fetch(url, options);
    if (response.status === 429 || response.status >= 500) {
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
        continue;
      }
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} for ${url}`);
    }
    return response.json();
  }
  throw new Error(`Failed to fetch ${url}`);
}

/**
 * Fetch user's Steam owned apps & wishlist.
 * Primary: Steam store session cookies via dynamicstore/userdata.
 * Secondary (optional): Steam Web API GetOwnedGames if apiKey + steamId64 are configured.
 */
async function fetchSteamLibraryFresh(settings) {
  const ownedSet = new Set();
  const wishlistSet = new Set();
  let source = 'none';
  let loggedIn = false;
  let error = null;

  // 1. Try browser Steam session first (zero-config)
  try {
    const data = await fetchJsonWithRetry(
      'https://store.steampowered.com/dynamicstore/userdata/',
      {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json, text/javascript, */*; q=0.01',
          'X-Requested-With': 'XMLHttpRequest',
        },
      },
      1
    );

    const ownedApps = Array.isArray(data?.rgOwnedApps) ? data.rgOwnedApps : [];
    const ownedPackages = Array.isArray(data?.rgOwnedPackages) ? data.rgOwnedPackages : [];
    const wishlist = Array.isArray(data?.rgWishlist) ? data.rgWishlist : [];

    if (ownedApps.length > 0 || ownedPackages.length > 0 || wishlist.length > 0) {
      loggedIn = true;
      source = 'browser_session';
      for (const id of ownedApps) ownedSet.add(Number(id));
      for (const id of wishlist) wishlistSet.add(Number(id));
    }
  } catch (err) {
    error = err.message;
  }

  // 2. Optionally merge Steam Web API owned games if configured
  const apiKey = (settings.steamApiKey || '').trim();
  const steamId64 = (settings.steamId64 || '').trim();
  if (apiKey && /^\d{17}$/.test(steamId64)) {
    try {
      const apiUrl =
        `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/` +
        `?key=${encodeURIComponent(apiKey)}&steamid=${encodeURIComponent(steamId64)}` +
        `&include_played_free_games=1&format=json`;
      const apiData = await fetchJsonWithRetry(apiUrl, { method: 'GET' }, 1);
      const games = apiData?.response?.games;
      if (Array.isArray(games)) {
        loggedIn = true;
        source = source === 'browser_session' ? 'both' : 'web_api';
        error = null;
        for (const g of games) {
          if (g && g.appid) ownedSet.add(Number(g.appid));
        }
      }
    } catch (err) {
      if (!loggedIn) {
        error = `Steam Web API 失敗: ${err.message}`;
      }
    }
  }

  const library = {
    loggedIn,
    source,
    ownedApps: Array.from(ownedSet),
    wishlistApps: Array.from(wishlistSet),
    ownedCount: ownedSet.size,
    wishlistCount: wishlistSet.size,
    fetchedAt: Date.now(),
    error,
  };

  await chrome.storage.local.set({ [USERDATA_CACHE_KEY]: library });
  return library;
}

async function getSteamLibrary(forceRefresh = false) {
  if (!forceRefresh) {
    const cached = await chrome.storage.local.get(USERDATA_CACHE_KEY);
    const entry = cached[USERDATA_CACHE_KEY];
    if (entry && Date.now() - entry.fetchedAt < USERDATA_TTL_MS) {
      return entry;
    }
  }

  if (inFlightLibrary && !forceRefresh) {
    return inFlightLibrary;
  }

  const settings = await getSettings();
  inFlightLibrary = fetchSteamLibraryFresh(settings).finally(() => {
    inFlightLibrary = null;
  });
  return inFlightLibrary;
}

async function searchSteamResultsFallback(rawTitle, queries, countryCode) {
  const hasCjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(rawTitle);
  const lang = hasCjk ? 'tchinese' : 'english';

  // Try top 2 query variants on Steam's full /search/results endpoint (supports CJK + ignore_preferences=1)
  for (let qi = 0; qi < Math.min(2, queries.length); qi++) {
    const query = queries[qi];
    const url =
      `https://store.steampowered.com/search/results/` +
      `?term=${encodeURIComponent(query)}&l=${lang}&cc=${encodeURIComponent(countryCode)}` +
      `&ignore_preferences=1&infinite=1`;
    try {
      const data = await fetchJsonWithRetry(
        url,
        {
          method: 'GET',
          credentials: 'omit',
        },
        1
      );
      const items = parseSteamSearchResultsHtml(data?.results_html || '');
      const match = pickBestSteamMatch(rawTitle, items, { allowLocalizedTopMatch: true });
      if (match) {
        return { match, hadSuccess: true };
      }
      if (data && data.success === 1) {
        return { match: null, hadSuccess: true };
      }
    } catch {
      // Try next variant
    }
  }
  return { match: null, hadSuccess: false };
}

async function searchSteamApp(rawTitle, countryCode) {
  const queries = buildSearchQueries(rawTitle);
  const hasCjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(rawTitle);
  let hadSuccessfulResponse = false;
  let lastError = null;

  // Step 1: Fast JSON storesearch API (skip directly to full search if title is CJK-translated)
  if (!hasCjk) {
    for (let qi = 0; qi < queries.length; qi++) {
      const query = queries[qi];
      const url =
        `https://store.steampowered.com/api/storesearch/` +
        `?term=${encodeURIComponent(query)}&l=english&cc=${encodeURIComponent(countryCode)}`;
      try {
        const data = await fetchJsonWithRetry(
          url,
          {
            method: 'GET',
            credentials: 'omit',
            headers: {
              'Accept-Language': 'en-US,en;q=0.9',
            },
          },
          2
        );
        hadSuccessfulResponse = true;
        const match = pickBestSteamMatch(rawTitle, data?.items || [], {
          allowLocalizedTopMatch: qi <= 1,
        });
        if (match) {
          return { match, hadError: false };
        }
      } catch (err) {
        lastError = err;
      }
    }
  }

  // Step 2: Full Steam search fallback (handles CJK / translated titles, mature titles, and store aliases)
  const fallbackRes = await searchSteamResultsFallback(rawTitle, queries, countryCode);
  if (fallbackRes.hadSuccess) {
    hadSuccessfulResponse = true;
  }
  if (fallbackRes.match) {
    return { match: fallbackRes.match, hadError: false };
  }

  return {
    match: null,
    hadError: !hadSuccessfulResponse,
    error: lastError?.message || null,
  };
}

async function fetchStoreBrowseItem(appId, countryCode) {
  const payload = {
    ids: [{ appid: Number(appId) }],
    context: {
      language: 'tchinese',
      country_code: countryCode,
    },
    data_request: {
      include_reviews: true,
    },
  };
  const url =
    `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/` +
    `?input_json=${encodeURIComponent(JSON.stringify(payload))}`;
  try {
    const data = await fetchJsonWithRetry(url, { method: 'GET', credentials: 'omit' }, 2);
    const item = data?.response?.store_items?.[0];
    if (item && item.success === 1) {
      return item;
    }
  } catch {
    // Fall back to appdetails + appreviewhistogram
  }
  return null;
}

async function fetchSteamHistoricalLow(appId, countryCode) {
  try {
    const data = await fetchJsonWithRetry(
      'https://api.augmentedsteam.com/prices/v2',
      {
        method: 'POST',
        credentials: 'omit',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          country: (countryCode || 'TW').toUpperCase(),
          apps: [Number(appId)],
          subs: [],
          bundles: [],
          voucher: false,
          shops: [61], // Steam store only
        }),
      },
      1
    );
    return data?.prices?.[`app/${appId}`] || null;
  } catch {
    return null;
  }
}

async function fetchAppMetacritic(appId) {
  const url =
    `https://store.steampowered.com/api/appdetails` +
    `?appids=${encodeURIComponent(appId)}&filters=metacritic`;
  try {
    const data = await fetchJsonWithRetry(url, { method: 'GET', credentials: 'omit' }, 1);
    const entry = data?.[String(appId)];
    if (entry && entry.success && entry.data?.metacritic) {
      return entry.data.metacritic;
    }
  } catch {
    // Gracefully fall back to storesearch metascore
  }
  return null;
}

async function fetchAppDetails(appId, countryCode) {
  const url =
    `https://store.steampowered.com/api/appdetails` +
    `?appids=${encodeURIComponent(appId)}&cc=${encodeURIComponent(countryCode)}&l=tchinese`;
  try {
    const data = await fetchJsonWithRetry(url, { method: 'GET', credentials: 'omit' }, 1);
    const entry = data?.[String(appId)];
    if (entry && entry.success && entry.data) {
      return entry.data;
    }
  } catch {
    // Gracefully fall back to storesearch price
  }
  return null;
}

async function fetchAppReviewHistogram(appId) {
  const url = `https://store.steampowered.com/appreviewhistogram/${encodeURIComponent(appId)}?l=english`;
  try {
    const data = await fetchJsonWithRetry(url, { method: 'GET', credentials: 'omit' }, 1);
    if (data && data.success === 1) {
      return formatHistogramReviews(data);
    }
  } catch {
    // Ignore transient review failure
  }
  return formatReviewSummary(null);
}

async function pruneGameCacheIfNeeded() {
  const all = await chrome.storage.local.get(null);
  const legacyKeys = Object.keys(all).filter((k) =>
    LEGACY_CACHE_PREFIXES.some((prefix) => k.startsWith(prefix))
  );
  const gameEntries = Object.entries(all)
    .filter(([k]) => k.startsWith(GAME_CACHE_PREFIX))
    .sort((a, b) => (a[1]?.fetchedAt || 0) - (b[1]?.fetchedAt || 0));

  const toRemove = [...legacyKeys];
  if (gameEntries.length > MAX_CACHE_ENTRIES) {
    toRemove.push(
      ...gameEntries
        .slice(0, gameEntries.length - Math.floor(MAX_CACHE_ENTRIES * 0.8))
        .map(([k]) => k)
    );
  }
  if (toRemove.length > 0) {
    await chrome.storage.local.remove(toRemove);
  }
}

async function lookupGameMetadata({ title, knownAppId = null, forceRefresh = false }) {
  const settings = await getSettings();
  const countryCode = (settings.countryCode || 'TW').toUpperCase();
  const ttlMs = (settings.cacheTtlHours || 6) * 60 * 60 * 1000;

  if (!knownAppId && isNonGameItem(title)) {
    return { skipped: true, found: false, title };
  }

  const normKey = knownAppId ? `app_${knownAppId}` : normalizeTitle(title);
  if (!normKey) {
    return { skipped: true, found: false, title };
  }

  const cacheKey = `${GAME_CACHE_PREFIX}${countryCode}:${normKey}`;

  if (!forceRefresh) {
    const stored = await chrome.storage.local.get(cacheKey);
    const cached = stored[cacheKey];
    if (cached) {
      const maxAge = cached.found ? ttlMs : NOT_FOUND_TTL_MS;
      if (Date.now() - cached.fetchedAt < maxAge) {
        return cached;
      }
    }
  }

  if (inFlightGames.has(cacheKey)) {
    return inFlightGames.get(cacheKey);
  }

  const task = enqueueTask(async () => {
    let appId = knownAppId ? Number(knownAppId) : null;
    let searchMatch = null;
    let searchErrored = false;
    let searchErrorMsg = null;

    if (!appId) {
      const searchRes = await searchSteamApp(title, countryCode);
      searchMatch = searchRes.match;
      searchErrored = searchRes.hadError;
      searchErrorMsg = searchRes.error;
      if (searchMatch) {
        appId = Number(searchMatch.id);
      }
    }

    if (!appId) {
      // Do NOT cache transient network / 429 failures as "not found"
      if (searchErrored) {
        return {
          found: false,
          error: searchErrorMsg || 'Steam 搜尋暫時受限，請稍後重試',
          title,
          countryCode,
          searchUrl: `https://store.steampowered.com/search/?term=${encodeURIComponent(title)}`,
        };
      }
      const notFoundResult = {
        found: false,
        title,
        countryCode,
        searchUrl: `https://store.steampowered.com/search/?term=${encodeURIComponent(title)}`,
        fetchedAt: Date.now(),
      };
      await chrome.storage.local.set({ [cacheKey]: notFoundResult });
      return notFoundResult;
    }

    const [storeItem, metacriticData, itadEntry] = await Promise.all([
      fetchStoreBrowseItem(appId, countryCode),
      fetchAppMetacritic(appId),
      fetchSteamHistoricalLow(appId, countryCode),
    ]);

    let review = formatStoreBrowseReviews(storeItem?.reviews);
    let appDetails = null;

    const needsPriceFallback = !storeItem?.is_free && !storeItem?.best_purchase_option;
    const needsReviewFallback = !review.available;

    if (needsPriceFallback || needsReviewFallback) {
      const [fallbackDetails, fallbackReview] = await Promise.all([
        needsPriceFallback ? fetchAppDetails(appId, countryCode) : Promise.resolve(null),
        needsReviewFallback ? fetchAppReviewHistogram(appId) : Promise.resolve(null),
      ]);
      appDetails = fallbackDetails;
      if (fallbackReview?.available) {
        review = fallbackReview;
      }
    }

    const price = formatSteamPrice({
      storeItem,
      appDetails,
      searchPrice: searchMatch?.price || null,
      countryCode,
    });

    const historicalLow = formatHistoricalLow({
      itadEntry,
      currentPrice: price,
      countryCode,
    });

    const metacritic = formatMetacritic({
      metacriticData,
      appDetails,
      searchMetascore: searchMatch?.metascore ?? null,
      title: storeItem?.name || searchMatch?.name || title,
    });

    const result = {
      found: true,
      appId,
      title,
      steamName: storeItem?.name || appDetails?.name || searchMatch?.name || title,
      storeUrl: `https://store.steampowered.com/app/${appId}/`,
      price,
      historicalLow,
      review,
      metacritic,
      matchScore: searchMatch?.matchScore ?? 1,
      countryCode,
      fetchedAt: Date.now(),
    };

    await chrome.storage.local.set({ [cacheKey]: result });
    pruneGameCacheIfNeeded().catch(() => {});
    return result;
  }).finally(() => {
    inFlightGames.delete(cacheKey);
  });

  inFlightGames.set(cacheKey, task);
  return task;
}

const DEFAULT_EPIC_LIBRARY = {
  connected: false,
  source: 'none',
  autoTitles: [],
  manualTitles: [],
  titles: [],
  count: 0,
  fetchedAt: null,
  error: null,
};

let inFlightEpicSync = null;
let cachedEpicIndexSource = null;
let cachedEpicIndex = new Map();

function mergeUniqueTitles(a = [], b = []) {
  const seen = new Set();
  const out = [];
  for (const list of [a, b]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const cleaned = typeof item === 'string' ? item.trim() : '';
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(cleaned);
      }
    }
  }
  return out;
}

async function getEpicLibrary() {
  const stored = await chrome.storage.local.get(EPIC_LIBRARY_CACHE_KEY);
  const entry = stored[EPIC_LIBRARY_CACHE_KEY];
  if (!entry || typeof entry !== 'object') {
    return { ...DEFAULT_EPIC_LIBRARY };
  }
  return { ...DEFAULT_EPIC_LIBRARY, ...entry };
}

function getEpicIndexForLibrary(epicLibrary) {
  const titles = epicLibrary?.titles || [];
  if (cachedEpicIndexSource === titles) {
    return cachedEpicIndex;
  }
  cachedEpicIndex = buildEpicTitleIndex(titles);
  cachedEpicIndexSource = titles;
  return cachedEpicIndex;
}

async function fetchEpicOrderHistoryPage(baseUrl, { nextPageToken = '', pageIndex = null } = {}, retries = 3) {
  const qs = new URLSearchParams({
    count: String(EPIC_PAGE_SIZE),
    sortDir: 'DESC',
    sortBy: 'DATE',
    locale: 'en-US',
  });
  if (nextPageToken) {
    qs.set('nextPageToken', nextPageToken);
  } else if (typeof pageIndex === 'number' && pageIndex > 0) {
    qs.set('page', String(pageIndex));
  }
  const url = `${baseUrl}?${qs.toString()}`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json, text/plain, */*',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });

      if (res.status === 429 || res.status >= 500) {
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
      }

      if (res.status === 401 || res.status === 403) {
        throw new Error(`HTTP_${res.status}`);
      }
      if (!res.ok) {
        throw new Error(`HTTP_${res.status}`);
      }

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('json')) {
        throw new Error('NOT_LOGGED_IN');
      }

      return await res.json();
    } catch (err) {
      if (err?.message === 'HTTP_401' || err?.message === 'HTTP_403' || err?.message === 'NOT_LOGGED_IN') {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }

  throw new Error('EPIC_FETCH_FAILED');
}

async function syncEpicLibraryFresh() {
  if (inFlightEpicSync) return inFlightEpicSync;

  inFlightEpicSync = (async () => {
    const existing = await getEpicLibrary();
    const endpoints = [
      'https://accounts.epicgames.com/account/v2/payment/ajaxGetOrderHistory',
      'https://www.epicgames.com/account/v2/payment/ajaxGetOrderHistory',
    ];

    let activeBase = null;
    let firstPageData = null;
    let lastErr = null;

    for (const base of endpoints) {
      try {
        const data = await fetchEpicOrderHistoryPage(base, {}, 1);
        if (data && Array.isArray(data.orders)) {
          activeBase = base;
          firstPageData = data;
          break;
        }
      } catch (err) {
        lastErr = err;
      }
    }

    if (!activeBase || !firstPageData) {
      const errCode = lastErr?.message || '';
      const friendlyError =
        errCode === 'HTTP_403'
          ? 'Epic 帳號未登入或需要驗證：請先點「開啟 Epic 交易頁」登入後再重試，或改用下方手動匯入。'
          : '尚未偵測到 Epic 登入狀態：請先在 Chrome 登入 epicgames.com 後再按同步，或使用手動匯入。';

      const manualTitles = existing.manualTitles || [];
      const merged = mergeUniqueTitles(existing.autoTitles, manualTitles);
      const updated = {
        ...existing,
        connected: merged.length > 0,
        titles: merged,
        count: merged.length,
        error: friendlyError,
      };
      await chrome.storage.local.set({ [EPIC_LIBRARY_CACHE_KEY]: updated });
      return updated;
    }

    const collected = [];
    const seenOrderIds = new Set();
    const seenTokens = new Set();
    let pageData = firstPageData;
    let pageCount = 0;
    let totalOrders = 0;
    let truncated = false;
    let usingPageOffset = false;

    while (pageData && pageCount < EPIC_MAX_PAGES) {
      pageCount++;
      const parsed = parseEpicOrdersResponse(pageData);

      // Guard against repeating identical pages when using page= offset fallback
      let newOrdersInPage = 0;
      for (const oid of parsed.orderIds) {
        if (!seenOrderIds.has(oid)) {
          seenOrderIds.add(oid);
          newOrdersInPage++;
        }
      }
      if (pageCount > 1 && parsed.orderIds.length > 0 && newOrdersInPage === 0) {
        break;
      }

      totalOrders += parsed.orderCount;
      collected.push(...parsed.titles);

      const nextToken = parsed.nextPageToken;
      if (nextToken && !seenTokens.has(nextToken)) {
        seenTokens.add(nextToken);
        await new Promise((r) => setTimeout(r, 150));
        try {
          pageData = await fetchEpicOrderHistoryPage(activeBase, { nextPageToken: nextToken }, 3);
        } catch {
          truncated = true;
          break;
        }
      } else if (!nextToken && parsed.orderCount >= EPIC_PAGE_SIZE) {
        // Fallback: probe legacy numeric page= pagination in case nextPageToken is omitted
        usingPageOffset = true;
        await new Promise((r) => setTimeout(r, 150));
        try {
          pageData = await fetchEpicOrderHistoryPage(activeBase, { pageIndex: pageCount }, 2);
        } catch {
          truncated = true;
          break;
        }
      } else {
        break;
      }
    }

    if (pageCount >= EPIC_MAX_PAGES && !usingPageOffset) {
      truncated = true;
    }

    const autoTitles = mergeUniqueTitles(collected);
    const manualTitles = existing.manualTitles || [];
    const allTitles = mergeUniqueTitles(autoTitles, manualTitles);

    const updated = {
      connected: true,
      source: manualTitles.length > 0 ? 'both' : 'browser_session',
      autoTitles,
      manualTitles,
      titles: allTitles,
      count: allTitles.length,
      pagesFetched: pageCount,
      totalOrders,
      truncated,
      fetchedAt: Date.now(),
      error: truncated
        ? `同步到第 ${pageCount} 頁時遇到 Epic 限流中斷（已取得 ${allTitles.length} 款），可稍後再按一次同步補齊。`
        : null,
    };

    await chrome.storage.local.set({ [EPIC_LIBRARY_CACHE_KEY]: updated });
    return updated;
  })().finally(() => {
    inFlightEpicSync = null;
  });

  return inFlightEpicSync;
}

async function saveEpicManualTitles(rawList) {
  const existing = await getEpicLibrary();
  const manualTitles = mergeUniqueTitles(rawList);
  const autoTitles = existing.autoTitles || [];
  const allTitles = mergeUniqueTitles(autoTitles, manualTitles);

  const updated = {
    connected: allTitles.length > 0,
    source:
      autoTitles.length > 0 && manualTitles.length > 0
        ? 'both'
        : manualTitles.length > 0
          ? 'manual'
          : autoTitles.length > 0
            ? 'browser_session'
            : 'none',
    autoTitles,
    manualTitles,
    titles: allTitles,
    count: allTitles.length,
    fetchedAt: existing.fetchedAt || Date.now(),
    error: null,
  };

  await chrome.storage.local.set({ [EPIC_LIBRARY_CACHE_KEY]: updated });
  return updated;
}

async function clearEpicLibrary() {
  const cleared = { ...DEFAULT_EPIC_LIBRARY };
  await chrome.storage.local.set({ [EPIC_LIBRARY_CACHE_KEY]: cleared });
  return cleared;
}

function attachOwnership(gameData, library, epicLibrary) {
  const epicIndex = getEpicIndexForLibrary(epicLibrary);
  const { ownedOnEpic, epicMatchedTitle } = matchEpicOwnership(
    {
      title: gameData?.title || '',
      steamName: gameData?.steamName || '',
    },
    epicIndex
  );
  const epicSynced = Boolean(epicLibrary?.connected && (epicLibrary?.count || 0) > 0);

  if (!gameData || !gameData.found || !gameData.appId) {
    return {
      ...gameData,
      owned: false,
      wishlisted: false,
      steamLoggedIn: Boolean(library?.loggedIn),
      ownedOnEpic,
      epicMatchedTitle,
      epicSynced,
    };
  }
  const appId = Number(gameData.appId);
  const owned = Array.isArray(library?.ownedApps) && library.ownedApps.includes(appId);
  const wishlisted = Array.isArray(library?.wishlistApps) && library.wishlistApps.includes(appId);
  return {
    ...gameData,
    owned,
    wishlisted,
    steamLoggedIn: Boolean(library?.loggedIn),
    ownedOnEpic,
    epicMatchedTitle,
    epicSynced,
  };
}

async function getCacheStats() {
  const all = await chrome.storage.local.get(null);
  const gameKeys = Object.keys(all).filter((k) => k.startsWith(GAME_CACHE_PREFIX));
  return {
    gameCacheCount: gameKeys.length,
    userdata: all[USERDATA_CACHE_KEY] || null,
  };
}

const CACHE_BUST_KEY = 'hbsh_cache_cleared_at';

async function clearGameCache() {
  const all = await chrome.storage.local.get(null);
  const gameKeys = Object.keys(all).filter(
    (k) =>
      k.startsWith(GAME_CACHE_PREFIX) ||
      LEGACY_CACHE_PREFIXES.some((prefix) => k.startsWith(prefix))
  );
  if (gameKeys.length > 0) {
    await chrome.storage.local.remove(gameKeys);
  }
  await chrome.storage.local.set({ [CACHE_BUST_KEY]: Date.now() });
  return { cleared: gameKeys.length };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || !message.type) return false;

  (async () => {
    switch (message.type) {
      case 'GET_SETTINGS': {
        const [settings, library, epicLibrary, rates, selectorsEntry] = await Promise.all([
          getSettings(),
          getSteamLibrary(false),
          getEpicLibrary(),
          getExchangeRates(),
          getSelectorConfig(false),
        ]);
        return {
          settings,
          library,
          epicLibrary,
          rates,
          selectors: selectorsEntry.config,
          selectorsMeta: {
            source: selectorsEntry.source,
            updatedAt: selectorsEntry.config.updatedAt,
            fetchedAt: selectorsEntry.fetchedAt,
          },
        };
      }

      case 'SYNC_EPIC_LIBRARY': {
        const epicLibrary = await syncEpicLibraryFresh();
        return { ok: true, epicLibrary };
      }

      case 'SAVE_EPIC_MANUAL_TITLES': {
        const epicLibrary = await saveEpicManualTitles(message.titles || []);
        return { ok: true, epicLibrary };
      }

      case 'CLEAR_EPIC_LIBRARY': {
        const epicLibrary = await clearEpicLibrary();
        return { ok: true, epicLibrary };
      }

      case 'REFRESH_SELECTORS': {
        const selectorsEntry = await getSelectorConfig(true);
        return {
          ok: true,
          selectors: selectorsEntry.config,
          selectorsMeta: {
            source: selectorsEntry.source,
            updatedAt: selectorsEntry.config.updatedAt,
            fetchedAt: selectorsEntry.fetchedAt,
          },
        };
      }

      case 'GET_EXCHANGE_RATES': {
        const rates = await getExchangeRates();
        return { ok: true, rates };
      }

      case 'SAVE_SETTINGS': {
        const settings = await saveSettings(message.payload || {});
        if (message.refreshLibrary) {
          await getSteamLibrary(true);
        }
        return { ok: true, settings };
      }

      case 'GET_STEAM_LIBRARY': {
        const library = await getSteamLibrary(Boolean(message.forceRefresh));
        return { ok: true, library };
      }

      case 'LOOKUP_GAME': {
        const [meta, library, epicLibrary] = await Promise.all([
          lookupGameMetadata({
            title: message.title,
            knownAppId: message.knownAppId || null,
            forceRefresh: Boolean(message.forceRefresh),
          }),
          getSteamLibrary(false),
          getEpicLibrary(),
        ]);
        return attachOwnership(meta, library, epicLibrary);
      }

      case 'GET_CACHE_STATS': {
        return await getCacheStats();
      }

      case 'CLEAR_CACHE': {
        return await clearGameCache();
      }

      default:
        return { error: `Unknown message type: ${message.type}` };
    }
  })()
    .then(sendResponse)
    .catch((err) => {
      sendResponse({ error: err?.message || String(err) });
    });

  return true; // Keep message channel open for async response
});
