import { SUPPORTED_REGIONS } from './shared.js';

const enabledToggle = document.getElementById('enabledToggle');
const countrySelect = document.getElementById('countrySelect');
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
let currentEpicTitles = [];
const cacheStatsEl = document.getElementById('cacheStats');
const clearCacheBtn = document.getElementById('clearCacheBtn');
const selectorsMetaEl = document.getElementById('selectorsMeta');
const refreshSelectorsBtn = document.getElementById('refreshSelectorsBtn');
const toastEl = document.getElementById('toast');

let toastTimer = null;

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2200);
}

function populateRegions() {
  countrySelect.innerHTML = '';
  for (const r of SUPPORTED_REGIONS) {
    const opt = document.createElement('option');
    opt.value = r.code;
    opt.textContent = r.label;
    countrySelect.appendChild(opt);
  }
}

function renderLibraryStatus(library) {
  if (!library) {
    steamStatusBadge.textContent = '未知';
    steamStatusBadge.className = 'status-badge status-neutral';
    steamStatusDetail.textContent = '尚未同步 Steam 遊戲庫。';
    return;
  }

  if (library.loggedIn) {
    steamStatusBadge.textContent = '已連線';
    steamStatusBadge.className = 'status-badge status-ok';
    const sourceLabel =
      library.source === 'both'
        ? '瀏覽器 + Web API'
        : library.source === 'web_api'
          ? 'Steam Web API'
          : 'Steam 瀏覽器登入';
    const timeStr = library.fetchedAt
      ? new Date(library.fetchedAt).toLocaleTimeString('zh-TW', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';
    steamStatusDetail.textContent = `來源：${sourceLabel} • 已擁有 ${library.ownedCount.toLocaleString()} 款、願望清單 ${library.wishlistCount.toLocaleString()} 款${timeStr ? `（${timeStr} 更新）` : ''}`;
    steamLoginBtn.style.display = 'none';
  } else {
    steamStatusBadge.textContent = '未登入 Steam';
    steamStatusBadge.className = 'status-badge status-warn';
    steamStatusDetail.textContent =
      library.error ||
      '請在 Chrome 登入 store.steampowered.com 後點擊「重新同步」，或在下方填寫 Steam Web API。';
    steamLoginBtn.style.display = 'inline-flex';
  }
}

async function refreshCacheStats() {
  const stats = await chrome.runtime.sendMessage({ type: 'GET_CACHE_STATS' });
  const count = stats?.gameCacheCount ?? 0;
  cacheStatsEl.textContent = `目前已快取 ${count} 款遊戲資料（6 小時自動更新）`;
}

async function savePartialSettings(payload, refreshLibrary = false) {
  const res = await chrome.runtime.sendMessage({
    type: 'SAVE_SETTINGS',
    payload,
    refreshLibrary,
  });
  return res;
}

function updateEpicSearchPreview() {
  if (!epicSearchResult) return;
  const q = (epicSearchInput?.value || '').trim().toLowerCase();
  if (!q) {
    epicSearchResult.textContent =
      currentEpicTitles.length > 0 ? `目前清單共 ${currentEpicTitles.length} 款，輸入關鍵字可查詢。` : '';
    return;
  }
  const matches = currentEpicTitles.filter((t) => t.toLowerCase().includes(q));
  if (matches.length === 0) {
    epicSearchResult.textContent = `在 ${currentEpicTitles.length} 款 Epic 遊戲中找不到包含「${q}」的項目。`;
  } else {
    const preview = matches.slice(0, 6).join('、');
    epicSearchResult.textContent = `找到 ${matches.length} 筆：${preview}${matches.length > 6 ? ' ...' : ''}`;
  }
}

function renderEpicStatus(epicLibrary) {
  currentEpicTitles = Array.isArray(epicLibrary?.titles) ? epicLibrary.titles : [];
  updateEpicSearchPreview();

  if (!epicStatusBadge || !epicStatusDetail) return;
  if (!epicLibrary || (!epicLibrary.connected && !epicLibrary.error)) {
    epicStatusBadge.textContent = '未同步';
    epicStatusBadge.className = 'status-badge status-neutral';
    epicStatusDetail.textContent =
      '可同步 Epic 帳號領取/購買紀錄，避免重複買到已在 Epic 免費領過的遊戲。';
    return;
  }

  if (epicLibrary.connected && epicLibrary.count > 0 && !epicLibrary.error) {
    epicStatusBadge.textContent = '已同步';
    epicStatusBadge.className = 'status-badge status-ok';
    const srcMap = {
      browser_session: 'Epic 瀏覽器登入',
      manual: '手動匯入',
      both: '自動同步 + 手動匯入',
    };
    const pagesInfo = epicLibrary.pagesFetched ? `（掃描 ${epicLibrary.pagesFetched} 頁）` : '';
    const timeStr = epicLibrary.fetchedAt
      ? new Date(epicLibrary.fetchedAt).toLocaleTimeString('zh-TW', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';
    epicStatusDetail.textContent = `來源：${srcMap[epicLibrary.source] || 'Epic'} • 共 ${epicLibrary.count.toLocaleString()} 款${pagesInfo}${timeStr ? ` • ${timeStr}` : ''}`;
  } else if (epicLibrary.error) {
    epicStatusBadge.textContent = epicLibrary.count > 0 ? `已載入 ${epicLibrary.count}` : '需登入 Epic';
    epicStatusBadge.className = 'status-badge status-warn';
    epicStatusDetail.textContent = epicLibrary.error;
  } else {
    epicStatusBadge.textContent = '0 款遊戲';
    epicStatusBadge.className = 'status-badge status-neutral';
    epicStatusDetail.textContent = '已完成同步，但在交易紀錄中未找到遊戲項目。';
  }

  if (epicManualInput && Array.isArray(epicLibrary.manualTitles)) {
    epicManualInput.value = epicLibrary.manualTitles.join('\n');
  }
}

function renderSelectorsMeta(meta) {
  if (!selectorsMetaEl) return;
  if (!meta) {
    selectorsMetaEl.textContent = '使用內建預設規則';
    return;
  }
  const srcText = meta.source === 'remote' ? 'GitHub 雲端規則' : '內建預設規則';
  selectorsMetaEl.textContent = `${srcText}（版本 ${meta.updatedAt || '預設'}）`;
}

async function initPopup() {
  populateRegions();

  const res = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
  const settings = res?.settings || {};

  enabledToggle.checked = settings.enabled !== false;
  countrySelect.value = settings.countryCode || 'TW';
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
  showToast(enabledToggle.checked ? '已啟用擴充功能' : '已暫停擴充功能');
});

countrySelect.addEventListener('change', async () => {
  await savePartialSettings({ countryCode: countrySelect.value });
  showToast(`已切換 Steam 地區為 ${countrySelect.value}`);
});

dimOwnedToggle.addEventListener('change', async () => {
  await savePartialSettings({ dimOwned: dimOwnedToggle.checked });
});

showSummaryToggle.addEventListener('change', async () => {
  await savePartialSettings({ showSummaryBar: showSummaryToggle.checked });
});

syncSteamBtn.addEventListener('click', async () => {
  syncSteamBtn.disabled = true;
  syncSteamBtn.textContent = '同步中...';
  try {
    const res = await chrome.runtime.sendMessage({
      type: 'GET_STEAM_LIBRARY',
      forceRefresh: true,
    });
    renderLibraryStatus(res?.library);
    showToast(
      res?.library?.loggedIn
        ? `同步成功！共 ${res.library.ownedCount} 款遊戲`
        : '尚未偵測到 Steam 登入狀態'
    );
  } finally {
    syncSteamBtn.disabled = false;
    syncSteamBtn.textContent = '重新同步遊戲庫';
  }
});

saveApiBtn.addEventListener('click', async () => {
  const steamApiKey = steamApiKeyInput.value.trim();
  const steamId64 = steamId64Input.value.trim();

  if (steamId64 && !/^\d{17}$/.test(steamId64)) {
    showToast('SteamID64 必須為 17 位數字');
    return;
  }

  saveApiBtn.disabled = true;
  saveApiBtn.textContent = '儲存並同步中...';
  try {
    await savePartialSettings({ steamApiKey, steamId64 }, true);
    const res = await chrome.runtime.sendMessage({
      type: 'GET_STEAM_LIBRARY',
      forceRefresh: false,
    });
    renderLibraryStatus(res?.library);
    showToast('設定已儲存並同步');
  } finally {
    saveApiBtn.disabled = false;
    saveApiBtn.textContent = '儲存並同步';
  }
});

epicSearchInput?.addEventListener('input', () => {
  updateEpicSearchPreview();
});

syncEpicBtn?.addEventListener('click', async () => {
  syncEpicBtn.disabled = true;
  syncEpicBtn.textContent = '同步中（可能需數秒）...';
  try {
    const res = await chrome.runtime.sendMessage({ type: 'SYNC_EPIC_LIBRARY' });
    renderEpicStatus(res?.epicLibrary);
    showToast(
      res?.epicLibrary?.connected && !res?.epicLibrary?.error
        ? `Epic 同步成功！共 ${res.epicLibrary.count} 款遊戲`
        : '請先開啟 Epic 交易頁登入後再重試'
    );
  } finally {
    syncEpicBtn.disabled = false;
    syncEpicBtn.textContent = '同步 Epic 遊戲庫';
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
    showToast(`已儲存手動清單（Epic 共 ${res?.epicLibrary?.count ?? 0} 款）`);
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
    showToast('已清除 Epic 遊戲庫快取');
  } finally {
    clearEpicBtn.disabled = false;
  }
});

clearCacheBtn.addEventListener('click', async () => {
  clearCacheBtn.disabled = true;
  try {
    const res = await chrome.runtime.sendMessage({ type: 'CLEAR_CACHE' });
    await refreshCacheStats();
    showToast(`已清除 ${res?.cleared ?? 0} 筆快取`);
  } finally {
    clearCacheBtn.disabled = false;
  }
});

refreshSelectorsBtn?.addEventListener('click', async () => {
  refreshSelectorsBtn.disabled = true;
  refreshSelectorsBtn.textContent = '更新中...';
  try {
    const res = await chrome.runtime.sendMessage({ type: 'REFRESH_SELECTORS' });
    renderSelectorsMeta(res?.selectorsMeta);
    showToast(
      res?.selectorsMeta?.source === 'remote'
        ? `已同步最新規則 (${res.selectorsMeta.updatedAt})`
        : '暫時無法連線 GitHub，維持現有規則'
    );
  } finally {
    refreshSelectorsBtn.disabled = false;
    refreshSelectorsBtn.textContent = '更新規則';
  }
});

initPopup().catch((err) => {
  steamStatusDetail.textContent = `載入設定失敗：${err?.message || err}`;
});
