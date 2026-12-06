import { SUPPORTED_REGIONS, resolveLanguage } from './shared.js';

const POPUP_I18N = {
  'zh-TW': {
    subtitle: '價格・史低・好評・雙平台比對',
    enableSwitchTitle: '啟用或停用擴充功能',
    steamSyncTitle: 'Steam 擁有遊戲同步',
    checking: '檢查中...',
    loadingSteamStatus: '正在讀取 Steam 帳號狀態...',
    syncSteamBtn: '重新同步遊戲庫',
    syncing: '同步中...',
    steamLoginBtn: '前往 Steam 登入 ↗',
    steamApiSummary: '進階：使用 Steam Web API（選用）',
    steamApiHint: '預設會自動讀取瀏覽器已登入的 Steam 帳號；若未登入 Steam 網頁版，可改填 API Key 與 SteamID64。',
    steamApiKeyPlaceholder: '選填，可從 steamcommunity.com/dev/apikey 取得',
    steamIdLabel: 'SteamID64（17 位數字）',
    steamIdPlaceholder: '例如 76561198000000000',
    saveAndSyncBtn: '儲存並同步',
    savingAndSyncing: '儲存並同步中...',
    epicSyncTitle: 'Epic Games 擁有遊戲同步',
    notSynced: '未同步',
    epicDefaultHint: '可同步 Epic 帳號領取/購買紀錄，避免重複買到已在 Epic 免費領過的遊戲。',
    syncEpicBtn: '同步 Epic 遊戲庫',
    syncingEpic: '同步中（可能需數秒）...',
    epicLoginBtn: '開啟 Epic 交易頁 ↗',
    epicAdvancedSummary: '查看 / 手動匯入 Epic 清單',
    epicSearchLabel: '快速檢查某款遊戲是否已在同步清單中',
    epicSearchPlaceholder: '輸入關鍵字，例如 A Short Hike',
    epicManualHint: '手動補充清單（每行一款英文遊戲名，會與自動同步合併）：',
    saveManualBtn: '儲存手動清單',
    clearEpicBtn: '清除 Epic 資料',
    displaySettingsTitle: '顯示與地區設定',
    regionLabel: 'Steam 商店地區',
    languageLabel: '介面語言',
    langAuto: '自動 (Auto)',
    dimOwnedLabel: '淡化已擁有的遊戲卡片封面',
    showSummaryLabel: '顯示浮動划算度分析面板',
    cacheTitle: '遊戲價格快取',
    loading: '讀取中...',
    clearCacheBtn: '清除快取',
    rulesTitle: '頁面解析規則（免更新熱修復）',
    refreshRulesBtn: '更新規則',
    updating: '更新中...',
    supportBtn: '☕ 支持開發',
    reportIssueBtn: '回報問題 ↗',
    unknown: '未知',
    connected: '已連線',
    synced: '已同步',
    notLoggedInSteam: '未登入 Steam',
    needEpicLogin: '需登入 Epic',
    zeroGames: '0 款遊戲',
    steamNotSyncedYet: '尚未同步 Steam 遊戲庫。',
    steamLoginPrompt: '請在 Chrome 登入 store.steampowered.com 後點擊「重新同步」，或在下方填寫 Steam Web API。',
    epicNoGamesFound: '已完成同步，但在交易紀錄中未找到遊戲項目。',
    srcBoth: '瀏覽器 + Web API',
    srcWebApi: 'Steam Web API',
    srcSteamSession: 'Steam 瀏覽器登入',
    srcEpicSession: 'Epic 瀏覽器登入',
    srcManual: '手動匯入',
    srcEpicBoth: '自動同步 + 手動匯入',
    rulesRemote: 'GitHub 雲端規則',
    rulesBuiltin: '內建預設規則',
    toastEnabled: '已啟用擴充功能',
    toastPaused: '已暫停擴充功能',
    toastRegionChanged: (cc) => `已切換 Steam 地區為 ${cc}`,
    toastLangChanged: '已切換介面語言',
    toastSteamSynced: (n) => `同步成功！共 ${n} 款遊戲`,
    toastSteamNotLoggedIn: '尚未偵測到 Steam 登入狀態',
    toastInvalidSteamId: 'SteamID64 必須為 17 位數字',
    toastSavedSynced: '設定已儲存並同步',
    toastEpicSynced: (n) => `Epic 同步成功！共 ${n} 款遊戲`,
    toastEpicNeedLogin: '請先開啟 Epic 交易頁登入後再重試',
    toastEpicManualSaved: (n) => `已儲存手動清單（Epic 共 ${n} 款）`,
    toastEpicCleared: '已清除 Epic 遊戲庫快取',
    toastCacheCleared: (n) => `已清除 ${n} 筆快取`,
    toastRulesUpdated: (v) => `已同步最新規則 (${v})`,
    toastRulesFallback: '暫時無法連線 GitHub，維持現有規則',
    cacheCountText: (n) => `目前已快取 ${n} 款遊戲資料（6 小時自動更新）`,
    steamDetailText: (src, owned, wish, time) =>
      `來源：${src} • 已擁有 ${owned} 款、願望清單 ${wish} 款${time ? `（${time} 更新）` : ''}`,
    epicDetailText: (src, count, pages, time) =>
      `來源：${src} • 共 ${count} 款${pages ? `（掃描 ${pages} 頁）` : ''}${time ? ` • ${time}` : ''}`,
    epicSearchHint: (n) => `目前清單共 ${n} 款，輸入關鍵字可查詢。`,
    epicSearchNotFound: (n, q) => `在 ${n} 款 Epic 遊戲中找不到包含「${q}」的項目。`,
    epicSearchFound: (n, preview, more) => `找到 ${n} 筆：${preview}${more ? ' ...' : ''}`,
    epicLoadedCount: (n) => `已載入 ${n}`,
    rulesMetaText: (src, v) => `${src}（版本 ${v}）`,
    loadFailed: (m) => `載入設定失敗：${m}`,
  },
  en: {
    subtitle: 'Prices • Hist. Low • Reviews • Owned',
    enableSwitchTitle: 'Enable or disable extension',
    steamSyncTitle: 'Steam Library Sync',
    checking: 'Checking...',
    loadingSteamStatus: 'Checking Steam account status...',
    syncSteamBtn: 'Sync Steam Library',
    syncing: 'Syncing...',
    steamLoginBtn: 'Sign in to Steam ↗',
    steamApiSummary: 'Advanced: Steam Web API (Optional)',
    steamApiHint: 'Automatically reads your signed-in Chrome Steam session. Optionally enter an API Key & SteamID64 if not signed in.',
    steamApiKeyPlaceholder: 'Optional, from steamcommunity.com/dev/apikey',
    steamIdLabel: 'SteamID64 (17 digits)',
    steamIdPlaceholder: 'e.g. 76561198000000000',
    saveAndSyncBtn: 'Save & Sync',
    savingAndSyncing: 'Saving & syncing...',
    epicSyncTitle: 'Epic Games Library Sync',
    notSynced: 'Not synced',
    epicDefaultHint: 'Sync your Epic Games order/claim history so you avoid buying duplicates you already claimed free.',
    syncEpicBtn: 'Sync Epic Library',
    syncingEpic: 'Syncing (may take a few sec)...',
    epicLoginBtn: 'Open Epic Orders ↗',
    epicAdvancedSummary: 'Inspect / Manual Epic List',
    epicSearchLabel: 'Search your synced Epic library',
    epicSearchPlaceholder: 'Type a title, e.g. A Short Hike',
    epicManualHint: 'Manual additions (one English game title per line, merged with auto-sync):',
    saveManualBtn: 'Save Manual List',
    clearEpicBtn: 'Clear Epic Data',
    displaySettingsTitle: 'Display & Region',
    regionLabel: 'Steam Store Region',
    languageLabel: 'Language',
    langAuto: 'Auto',
    dimOwnedLabel: 'Dim covers of already-owned games',
    showSummaryLabel: 'Show floating bundle value panel',
    cacheTitle: 'Price Cache',
    loading: 'Loading...',
    clearCacheBtn: 'Clear Cache',
    rulesTitle: 'Page Selectors (Hotfix)',
    refreshRulesBtn: 'Update Rules',
    updating: 'Updating...',
    supportBtn: '☕ Support Project',
    reportIssueBtn: 'Report Issue ↗',
    unknown: 'Unknown',
    connected: 'Connected',
    synced: 'Synced',
    notLoggedInSteam: 'Not signed in',
    needEpicLogin: 'Sign in needed',
    zeroGames: '0 games',
    steamNotSyncedYet: 'Steam library not synced yet.',
    steamLoginPrompt: 'Sign in to store.steampowered.com in Chrome and click Sync, or configure Steam Web API below.',
    epicNoGamesFound: 'Sync complete, but no game items were found in your order history.',
    srcBoth: 'Browser + Web API',
    srcWebApi: 'Steam Web API',
    srcSteamSession: 'Steam Browser Session',
    srcEpicSession: 'Epic Browser Session',
    srcManual: 'Manual List',
    srcEpicBoth: 'Auto Sync + Manual',
    rulesRemote: 'GitHub Remote Rules',
    rulesBuiltin: 'Built-in Rules',
    toastEnabled: 'Extension enabled',
    toastPaused: 'Extension paused',
    toastRegionChanged: (cc) => `Steam region switched to ${cc}`,
    toastLangChanged: 'Language updated',
    toastSteamSynced: (n) => `Synced! ${n} owned Steam games`,
    toastSteamNotLoggedIn: 'No active Steam session detected',
    toastInvalidSteamId: 'SteamID64 must be 17 digits',
    toastSavedSynced: 'Settings saved & synced',
    toastEpicSynced: (n) => `Epic synced! ${n} games found`,
    toastEpicNeedLogin: 'Open Epic Orders to sign in, then retry',
    toastEpicManualSaved: (n) => `Saved manual list (${n} Epic games total)`,
    toastEpicCleared: 'Epic library cache cleared',
    toastCacheCleared: (n) => `Cleared ${n} cached games`,
    toastRulesUpdated: (v) => `Rules updated (${v})`,
    toastRulesFallback: 'Could not reach GitHub; kept current rules',
    cacheCountText: (n) => `${n} games cached locally (refreshes every 6h)`,
    steamDetailText: (src, owned, wish, time) =>
      `Source: ${src} • ${owned} owned, ${wish} wishlisted${time ? ` (${time})` : ''}`,
    epicDetailText: (src, count, pages, time) =>
      `Source: ${src} • ${count} games${pages ? ` (${pages} pages)` : ''}${time ? ` • ${time}` : ''}`,
    epicSearchHint: (n) => `${n} Epic games synced. Type to search.`,
    epicSearchNotFound: (n, q) => `No match for "${q}" among ${n} Epic games.`,
    epicSearchFound: (n, preview, more) => `Found ${n}: ${preview}${more ? ' ...' : ''}`,
    epicLoadedCount: (n) => `${n} loaded`,
    rulesMetaText: (src, v) => `${src} (v${v})`,
    loadFailed: (m) => `Failed to load settings: ${m}`,
  },
};

const enabledToggle = document.getElementById('enabledToggle');
const countrySelect = document.getElementById('countrySelect');
const languageSelect = document.getElementById('languageSelect');
const dimOwnedToggle = document.getElementById('dimOwnedToggle');
const showSummaryToggle = document.getElementById('showSummaryToggle');
const steamStatusBadge = document.getElementById('steamStatusBadge');
const steamStatusDetail = document.getElementById('steamStatusDetail');
const syncSteamBtn = document.getElementById('syncSteamBtn');
const steamLoginBtn = document.getElementById('steamLoginBtn');
const steamApiKeyInput = document.getElementById('steamApiKey');
const steamId64Input = document.getElementById('steamId64');
const saveApiBtn = document.getElementById('saveApiBtn');
const epicStatusBadge = document.getElementById('epicStatusBadge');
const epicStatusDetail = document.getElementById('epicStatusDetail');
const syncEpicBtn = document.getElementById('syncEpicBtn');
const epicSearchInput = document.getElementById('epicSearchInput');
const epicSearchResult = document.getElementById('epicSearchResult');
const epicManualInput = document.getElementById('epicManualInput');
const saveEpicManualBtn = document.getElementById('saveEpicManualBtn');
const clearEpicBtn = document.getElementById('clearEpicBtn');
const cacheStatsEl = document.getElementById('cacheStats');
const clearCacheBtn = document.getElementById('clearCacheBtn');
const selectorsMetaEl = document.getElementById('selectorsMeta');
const refreshSelectorsBtn = document.getElementById('refreshSelectorsBtn');
const toastEl = document.getElementById('toast');

let currentLang = resolveLanguage('auto', chrome.i18n?.getUILanguage?.() || navigator.language);
let currentEpicTitles = [];
let lastSteamLibrary = null;
let lastEpicLibrary = null;
let lastSelectorsMeta = null;
let lastCacheCount = 0;
let toastTimer = null;

function t(key) {
  return POPUP_I18N[currentLang]?.[key] ?? POPUP_I18N['zh-TW'][key] ?? key;
}

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2200);
}

function applyStaticTranslations() {
  document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-Hant';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (typeof val === 'string') el.textContent = val;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    const val = t(key);
    if (typeof val === 'string') el.setAttribute('placeholder', val);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    const val = t(key);
    if (typeof val === 'string') el.setAttribute('title', val);
  });
}

function populateRegions(selectedCode) {
  const prev = selectedCode || countrySelect.value || 'TW';
  countrySelect.innerHTML = '';
  for (const r of SUPPORTED_REGIONS) {
    const opt = document.createElement('option');
    opt.value = r.code;
    opt.textContent = currentLang === 'en' ? r.labelEn : r.label;
    countrySelect.appendChild(opt);
  }
  countrySelect.value = prev;
}

function formatTimeShort(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleTimeString(currentLang === 'en' ? 'en-US' : 'zh-TW', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function renderLibraryStatus(library) {
  lastSteamLibrary = library;
  if (!library) {
    steamStatusBadge.textContent = t('unknown');
    steamStatusBadge.className = 'status-badge status-neutral';
    steamStatusDetail.textContent = t('steamNotSyncedYet');
    return;
  }

  if (library.loggedIn) {
    steamStatusBadge.textContent = t('connected');
    steamStatusBadge.className = 'status-badge status-ok';
    const sourceLabel =
      library.source === 'both'
        ? t('srcBoth')
        : library.source === 'web_api'
          ? t('srcWebApi')
          : t('srcSteamSession');
    steamStatusDetail.textContent = t('steamDetailText')(
      sourceLabel,
      library.ownedCount.toLocaleString(),
      library.wishlistCount.toLocaleString(),
      formatTimeShort(library.fetchedAt)
    );
    steamLoginBtn.style.display = 'none';
  } else {
    steamStatusBadge.textContent = t('notLoggedInSteam');
    steamStatusBadge.className = 'status-badge status-warn';
    steamStatusDetail.textContent = library.error || t('steamLoginPrompt');
    steamLoginBtn.style.display = 'inline-flex';
  }
}

function updateEpicSearchPreview() {
  if (!epicSearchResult) return;
  const q = (epicSearchInput?.value || '').trim().toLowerCase();
  if (!q) {
    epicSearchResult.textContent =
      currentEpicTitles.length > 0 ? t('epicSearchHint')(currentEpicTitles.length) : '';
    return;
  }
  const matches = currentEpicTitles.filter((title) => title.toLowerCase().includes(q));
  if (matches.length === 0) {
    epicSearchResult.textContent = t('epicSearchNotFound')(currentEpicTitles.length, q);
  } else {
    const sep = currentLang === 'en' ? ', ' : '、';
    const preview = matches.slice(0, 6).join(sep);
    epicSearchResult.textContent = t('epicSearchFound')(matches.length, preview, matches.length > 6);
  }
}

function renderEpicStatus(epicLibrary) {
  lastEpicLibrary = epicLibrary;
  currentEpicTitles = Array.isArray(epicLibrary?.titles) ? epicLibrary.titles : [];
  updateEpicSearchPreview();

  if (!epicStatusBadge || !epicStatusDetail) return;
  if (!epicLibrary || (!epicLibrary.connected && !epicLibrary.error)) {
    epicStatusBadge.textContent = t('notSynced');
    epicStatusBadge.className = 'status-badge status-neutral';
    epicStatusDetail.textContent = t('epicDefaultHint');
    return;
  }

  if (epicLibrary.connected && epicLibrary.count > 0 && !epicLibrary.error) {
    epicStatusBadge.textContent = t('synced');
    epicStatusBadge.className = 'status-badge status-ok';
    const srcMap = {
      browser_session: t('srcEpicSession'),
      manual: t('srcManual'),
      both: t('srcEpicBoth'),
    };
    epicStatusDetail.textContent = t('epicDetailText')(
      srcMap[epicLibrary.source] || 'Epic',
      epicLibrary.count.toLocaleString(),
      epicLibrary.pagesFetched || 0,
      formatTimeShort(epicLibrary.fetchedAt)
    );
  } else if (epicLibrary.error) {
    epicStatusBadge.textContent =
      epicLibrary.count > 0 ? t('epicLoadedCount')(epicLibrary.count) : t('needEpicLogin');
    epicStatusBadge.className = 'status-badge status-warn';
    epicStatusDetail.textContent = epicLibrary.error;
  } else {
    epicStatusBadge.textContent = t('zeroGames');
    epicStatusBadge.className = 'status-badge status-neutral';
    epicStatusDetail.textContent = t('epicNoGamesFound');
  }

  if (epicManualInput && Array.isArray(epicLibrary.manualTitles)) {
    epicManualInput.value = epicLibrary.manualTitles.join('\n');
  }
}

function renderSelectorsMeta(meta) {
  lastSelectorsMeta = meta;
  if (!selectorsMetaEl) return;
  if (!meta) {
    selectorsMetaEl.textContent = t('rulesBuiltin');
    return;
  }
  const srcText = meta.source === 'remote' ? t('rulesRemote') : t('rulesBuiltin');
  selectorsMetaEl.textContent = t('rulesMetaText')(srcText, meta.updatedAt || 'default');
}

function renderCacheStats(count) {
  lastCacheCount = count;
  cacheStatsEl.textContent = t('cacheCountText')(count);
}

async function refreshCacheStats() {
  const stats = await chrome.runtime.sendMessage({ type: 'GET_CACHE_STATS' });
  renderCacheStats(stats?.gameCacheCount ?? 0);
}

function rerenderAllDynamicUi() {
  applyStaticTranslations();
  populateRegions(countrySelect.value);
  renderLibraryStatus(lastSteamLibrary);
  renderEpicStatus(lastEpicLibrary);
  renderSelectorsMeta(lastSelectorsMeta);
  renderCacheStats(lastCacheCount);
}

async function savePartialSettings(payload, refreshLibrary = false) {
  return chrome.runtime.sendMessage({
    type: 'SAVE_SETTINGS',
    payload,
    refreshLibrary,
  });
}

async function initPopup() {
  const res = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
  const settings = res?.settings || {};

  currentLang = resolveLanguage(
    settings.language || 'auto',
    chrome.i18n?.getUILanguage?.() || navigator.language
  );

  applyStaticTranslations();
  populateRegions(settings.countryCode || 'TW');

  enabledToggle.checked = settings.enabled !== false;
  languageSelect.value = settings.language || 'auto';
  dimOwnedToggle.checked = settings.dimOwned !== false;
  showSummaryToggle.checked = settings.showSummaryBar !== false;
  steamApiKeyInput.value = settings.steamApiKey || '';
  steamId64Input.value = settings.steamId64 || '';

  renderLibraryStatus(res?.library);
  renderEpicStatus(res?.epicLibrary);
  renderSelectorsMeta(res?.selectorsMeta);
  await refreshCacheStats();
}

enabledToggle.addEventListener('change', async () => {
  await savePartialSettings({ enabled: enabledToggle.checked });
  showToast(enabledToggle.checked ? t('toastEnabled') : t('toastPaused'));
});

countrySelect.addEventListener('change', async () => {
  await savePartialSettings({ countryCode: countrySelect.value });
  showToast(t('toastRegionChanged')(countrySelect.value));
});

languageSelect.addEventListener('change', async () => {
  const settingVal = languageSelect.value;
  currentLang = resolveLanguage(settingVal, chrome.i18n?.getUILanguage?.() || navigator.language);
  await savePartialSettings({ language: settingVal });
  rerenderAllDynamicUi();
  showToast(t('toastLangChanged'));
});

dimOwnedToggle.addEventListener('change', async () => {
  await savePartialSettings({ dimOwned: dimOwnedToggle.checked });
});

showSummaryToggle.addEventListener('change', async () => {
  await savePartialSettings({ showSummaryBar: showSummaryToggle.checked });
});

syncSteamBtn.addEventListener('click', async () => {
  syncSteamBtn.disabled = true;
  syncSteamBtn.textContent = t('syncing');
  try {
    const res = await chrome.runtime.sendMessage({
      type: 'GET_STEAM_LIBRARY',
      forceRefresh: true,
    });
    renderLibraryStatus(res?.library);
    showToast(
      res?.library?.loggedIn
        ? t('toastSteamSynced')(res.library.ownedCount)
        : t('toastSteamNotLoggedIn')
    );
  } finally {
    syncSteamBtn.disabled = false;
    syncSteamBtn.textContent = t('syncSteamBtn');
  }
});

saveApiBtn.addEventListener('click', async () => {
  const steamApiKey = steamApiKeyInput.value.trim();
  const steamId64 = steamId64Input.value.trim();

  if (steamId64 && !/^\d{17}$/.test(steamId64)) {
    showToast(t('toastInvalidSteamId'));
    return;
  }

  saveApiBtn.disabled = true;
  saveApiBtn.textContent = t('savingAndSyncing');
  try {
    await savePartialSettings({ steamApiKey, steamId64 }, true);
    const res = await chrome.runtime.sendMessage({
      type: 'GET_STEAM_LIBRARY',
      forceRefresh: false,
    });
    renderLibraryStatus(res?.library);
    showToast(t('toastSavedSynced'));
  } finally {
    saveApiBtn.disabled = false;
    saveApiBtn.textContent = t('saveAndSyncBtn');
  }
});

epicSearchInput?.addEventListener('input', () => {
  updateEpicSearchPreview();
});

syncEpicBtn?.addEventListener('click', async () => {
  syncEpicBtn.disabled = true;
  syncEpicBtn.textContent = t('syncingEpic');
  try {
    const res = await chrome.runtime.sendMessage({ type: 'SYNC_EPIC_LIBRARY' });
    renderEpicStatus(res?.epicLibrary);
    showToast(
      res?.epicLibrary?.connected && !res?.epicLibrary?.error
        ? t('toastEpicSynced')(res.epicLibrary.count)
        : t('toastEpicNeedLogin')
    );
  } finally {
    syncEpicBtn.disabled = false;
    syncEpicBtn.textContent = t('syncEpicBtn');
  }
});

saveEpicManualBtn?.addEventListener('click', async () => {
  const lines = (epicManualInput?.value || '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  saveEpicManualBtn.disabled = true;
  try {
    const res = await chrome.runtime.sendMessage({
      type: 'SAVE_EPIC_MANUAL_TITLES',
      titles: lines,
    });
    renderEpicStatus(res?.epicLibrary);
    showToast(t('toastEpicManualSaved')(res?.epicLibrary?.count ?? 0));
  } finally {
    saveEpicManualBtn.disabled = false;
  }
});

clearEpicBtn?.addEventListener('click', async () => {
  clearEpicBtn.disabled = true;
  try {
    const res = await chrome.runtime.sendMessage({ type: 'CLEAR_EPIC_LIBRARY' });
    if (epicManualInput) epicManualInput.value = '';
    renderEpicStatus(res?.epicLibrary);
    showToast(t('toastEpicCleared'));
  } finally {
    clearEpicBtn.disabled = false;
  }
});

clearCacheBtn.addEventListener('click', async () => {
  clearCacheBtn.disabled = true;
  try {
    const res = await chrome.runtime.sendMessage({ type: 'CLEAR_CACHE' });
    await refreshCacheStats();
    showToast(t('toastCacheCleared')(res?.cleared ?? 0));
  } finally {
    clearCacheBtn.disabled = false;
  }
});

refreshSelectorsBtn?.addEventListener('click', async () => {
  refreshSelectorsBtn.disabled = true;
  refreshSelectorsBtn.textContent = t('updating');
  try {
    const res = await chrome.runtime.sendMessage({ type: 'REFRESH_SELECTORS' });
    renderSelectorsMeta(res?.selectorsMeta);
    showToast(
      res?.selectorsMeta?.source === 'remote'
        ? t('toastRulesUpdated')(res.selectorsMeta.updatedAt)
        : t('toastRulesFallback')
    );
  } finally {
    refreshSelectorsBtn.disabled = false;
    refreshSelectorsBtn.textContent = t('refreshRulesBtn');
  }
});

initPopup().catch((err) => {
  steamStatusDetail.textContent = t('loadFailed')(err?.message || err);
});
