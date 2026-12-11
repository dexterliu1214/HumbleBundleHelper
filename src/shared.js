/**
 * Shared pure utilities for Humble Bundle Steam Helper.
 * Used by background service worker and unit tests.
 */

export const DEFAULT_SETTINGS = {
  enabled: true,
  language: 'auto', // 'auto' | 'zh-TW' | 'en'
  countryCode: 'TW',
  dimOwned: true,
  showSummaryBar: true,
  steamApiKey: '',
  steamId64: '',
  cacheTtlHours: 6,
};

export function resolveLanguage(settingLang = 'auto', browserLocale = '') {
  if (settingLang === 'zh-TW' || settingLang === 'en') {
    return settingLang;
  }
  const loc = String(browserLocale || '').toLowerCase();
  return loc.startsWith('zh') ? 'zh-TW' : 'en';
}

export function detectDefaultCountryCode(browserLocale = '') {
  const loc = String(browserLocale || '').toLowerCase();
  if (loc.startsWith('zh-hk') || loc.startsWith('zh-mo')) return 'HK';
  if (loc.startsWith('zh-cn') || loc.startsWith('zh-sg')) return 'CN';
  if (loc.startsWith('zh')) return 'TW';
  if (loc.startsWith('ja')) return 'JP';
  if (loc === 'en-gb') return 'GB';
  if (loc === 'en-ca' || loc === 'fr-ca') return 'CA';
  if (loc === 'en-au') return 'AU';
  if (/^(de|fr|es|it|nl|pt|pl|fi|sv|da|cs|el|hu|ro)\b/.test(loc)) return 'DE';
  return 'US';
}

export const SUPPORTED_REGIONS = [
  { code: 'TW', label: '台灣 (TWD / NT$)', labelEn: 'Taiwan (TWD / NT$)', currency: 'TWD', symbol: 'NT$' },
  { code: 'US', label: '美國 (USD / $)', labelEn: 'United States (USD / $)', currency: 'USD', symbol: '$' },
  { code: 'HK', label: '香港 (HKD / HK$)', labelEn: 'Hong Kong (HKD / HK$)', currency: 'HKD', symbol: 'HK$' },
  { code: 'JP', label: '日本 (JPY / ¥)', labelEn: 'Japan (JPY / ¥)', currency: 'JPY', symbol: '¥' },
  { code: 'CN', label: '中國 (CNY / ¥)', labelEn: 'China (CNY / ¥)', currency: 'CNY', symbol: '¥' },
  { code: 'GB', label: '英國 (GBP / £)', labelEn: 'United Kingdom (GBP / £)', currency: 'GBP', symbol: '£' },
  { code: 'DE', label: '歐盟 (EUR / €)', labelEn: 'Eurozone (EUR / €)', currency: 'EUR', symbol: '€' },
  { code: 'CA', label: '加拿大 (CAD / CDN$)', labelEn: 'Canada (CAD / CDN$)', currency: 'CAD', symbol: 'CDN$' },
  { code: 'AU', label: '澳洲 (AUD / A$)', labelEn: 'Australia (AUD / A$)', currency: 'AUD', symbol: 'A$' },
];

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND']);

const NON_GAME_PATTERNS = [
  /\b\d+%\s*off\b/i,
  /\bcoupon\b/i,
  /\bvoucher\b/i,
  /\bdiscount\b/i,
  /\bhumble\s+choice\b/i,
  /\bmonth(?:s)?\s+of\b/i,
  /\bsubscription\b/i,
  /\bcredit(?:s)?\b/i,
  /\bstore\s+credit\b/i,
  /\bcharity\b/i,
];

const EDITION_SUFFIX_REGEX =
  /(?:\s*[-:–—]\s*|\s+)(?:(?:the\s+)?(?:complete|definitive|deluxe|super\s+deluxe|ultimate|gold|platinum|goty|game\s+of\s+the\s+year|collector'?s|standard|special|enhanced|anniversary|royal|legendary|imperial|digital\s+deluxe|digital|premium|director'?s\s+cut|expanded|remastered|steam|base\s+game|free)\s*(?:edition|pack|collection|bundle|key|version)?)$/i;

const PLATFORM_TAG_REGEX =
  /\s*[\[(]\s*(?:steam|pc|mac|linux|windows|epic|gog|origin|uplay|ubisoft|drm[- ]?free|global|row|key|steam\s+key)\s*[\])]\s*/gi;

const SOUNDTRACK_OR_EXTRA_REGEX =
  /\b(soundtrack|ost|art\s*book|artbook|demo|playtest|dedicated\s+server|sdk|beta|trial|wallpaper|comic|bonus\s+content|season\s+pass|upgrade|skin\s+pack)\b/i;

const DLC_PACK_REGEX =
  /\b(pack|dlc|expansion|outfit|costume|supporter|cosmetic|bundle)\b/i;

const REVIEW_DESC_ZH_MAP = {
  'Overwhelmingly Positive': '壓倒性好評',
  'Very Positive': '極度好評',
  'Positive': '好評',
  'Mostly Positive': '大多好評',
  'Mixed': '褒貶不一',
  'Mostly Negative': '大多負評',
  'Negative': '負評',
  'Very Negative': '極度負評',
  'Overwhelmingly Negative': '壓倒性負評',
};

const REVIEW_DESC_EN_MAP = Object.fromEntries(
  Object.entries(REVIEW_DESC_ZH_MAP).map(([en, zh]) => [zh, en])
);

/**
 * Determine whether a Humble item title is clearly a coupon / non-game perk.
 */
export function isNonGameItem(title) {
  if (!title || typeof title !== 'string') return true;
  const trimmed = title.trim();
  if (trimmed.length < 2) return true;
  return NON_GAME_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * Clean display noise while preserving readable search query text.
 */
export function cleanSearchTitle(title) {
  if (!title || typeof title !== 'string') return '';
  return title
    .replace(/[™®©]/g, '')
    .replace(PLATFORM_TAG_REGEX, ' ')
    .replace(/\s*[-–—]\s*steam\s+key$/i, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalize a game title for fuzzy comparison.
 */
export function normalizeTitle(title) {
  if (!title || typeof title !== 'string') return '';
  return cleanSearchTitle(title)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Build prioritized search queries for a Humble Bundle game title.
 */
export function buildSearchQueries(rawTitle) {
  const queries = [];
  const add = (q) => {
    const cleaned = q.replace(/\s+/g, ' ').trim();
    if (cleaned.length >= 2 && !queries.some((x) => x.toLowerCase() === cleaned.toLowerCase())) {
      queries.push(cleaned);
    }
  };

  const base = cleanSearchTitle(rawTitle);
  add(base);

  // Strip separator punctuation (ASCII hyphen vs en-dash/colon mismatch on Steam storesearch)
  const punctuationSimplified = base
    .replace(/\s*[:–—/|]\s*/g, ' ')
    .replace(/\s+-\s+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  add(punctuationSimplified);

  // Strip parentheticals like "(2020)" or "(Base Game)"
  const withoutParens = base.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  add(withoutParens);

  // Strip edition suffixes repeatedly (e.g. "Game: Super Deluxe Edition")
  let strippedEdition = withoutParens;
  for (let i = 0; i < 2; i++) {
    const next = strippedEdition.replace(EDITION_SUFFIX_REGEX, '').trim();
    if (next === strippedEdition) break;
    strippedEdition = next;
  }
  add(strippedEdition);

  // Strip trailing "+ DLC" or "with ..."
  const withoutPlus = strippedEdition.replace(/\s*(?:\+|with\s+all|incl\.?|including)\b.*$/i, '').trim();
  add(withoutPlus);

  // Fully punctuation-free fallback (keeps alphanumeric & CJK words)
  const alnumOnly = withoutPlus.replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();
  add(alnumOnly);

  // Prefix before subtitle separator ("Game - Subtitle" or "Game: Subtitle") as candidate fetcher
  const subtitleSplit = withoutPlus.split(/\s*(?:[:–—]|\s+-\s+)\s*/);
  if (subtitleSplit.length > 1 && subtitleSplit[0].trim().length >= 4) {
    add(subtitleSplit[0].trim());
  }

  return queries;
}

/**
 * Extract Steam AppID from any Steam store/community URL if present.
 */
export function extractSteamAppIdFromUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/steampowered\.com\/app\/(\d+)/i) || url.match(/steamcommunity\.com\/app\/(\d+)/i);
  return match ? Number(match[1]) : null;
}

/**
 * Character bigram Dice similarity in [0, 1].
 */
export function diceSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) {
    return a === b ? 1 : 0;
  }

  const bigramsA = new Map();
  for (let i = 0; i < a.length - 1; i++) {
    const gram = a.slice(i, i + 2);
    bigramsA.set(gram, (bigramsA.get(gram) || 0) + 1);
  }

  let intersection = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const gram = b.slice(i, i + 2);
    const count = bigramsA.get(gram) || 0;
    if (count > 0) {
      bigramsA.set(gram, count - 1);
      intersection++;
    }
  }

  return (2 * intersection) / (a.length - 1 + (b.length - 1));
}

/**
 * Token Jaccard + coverage similarity in [0, 1].
 */
function tokenSimilarity(normQuery, normCandidate) {
  const qTokens = new Set(normQuery.split(' ').filter(Boolean));
  const cTokens = new Set(normCandidate.split(' ').filter(Boolean));
  if (qTokens.size === 0 || cTokens.size === 0) return 0;

  let overlap = 0;
  for (const t of qTokens) {
    if (cTokens.has(t)) overlap++;
  }
  const jaccard = overlap / (qTokens.size + cTokens.size - overlap);
  const queryCoverage = overlap / qTokens.size;
  return jaccard * 0.65 + queryCoverage * 0.35;
}

/**
 * Extract alternative candidate names when a Steam title mixes CJK and English,
 * e.g. "Palworld / 幻獸帕魯" -> ["palworld 幻獸帕魯", "palworld"]
 * or "湮滅線 (Oblivion Override)" -> ["湮滅線 oblivion override", "oblivion override"].
 */
function extractCandidateNormVariants(rawName) {
  const variants = [];
  const add = (s) => {
    const n = normalizeTitle(s);
    if (n && !variants.includes(n)) variants.push(n);
  };

  add(rawName);

  // Split bilingual slash titles like "Palworld / 幻獸帕魯"
  if (rawName.includes('/')) {
    for (const part of rawName.split('/')) {
      add(part);
    }
  }

  // Extract parenthetical English titles like "湮滅線 (Oblivion Override)"
  const parenMatches = rawName.matchAll(/\(([^)]+)\)/g);
  for (const m of parenMatches) {
    add(m[1]);
  }

  // Extract ASCII-only portion if mixed with CJK
  const hasCjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(rawName);
  const latinOnly = rawName.replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
  if (hasCjk && latinOnly.length >= 2) {
    add(latinOnly);
  }

  return variants;
}

/**
 * Pick the best Steam storesearch item for a given Humble Bundle game title.
 * Returns the matched item (with matchScore) or null if confidence is too low.
 */
export function pickBestSteamMatch(rawTitle, items, { allowLocalizedTopMatch = false } = {}) {
  if (!rawTitle || !Array.isArray(items) || items.length === 0) return null;

  const queries = buildSearchQueries(rawTitle);
  const normQueries = queries.map(normalizeTitle).filter(Boolean);
  if (normQueries.length === 0) return null;

  const queryWantsExtra = SOUNDTRACK_OR_EXTRA_REGEX.test(rawTitle);
  const queryWantsDlcPack = DLC_PACK_REGEX.test(rawTitle);
  const primaryQuery = normQueries[0];

  let bestItem = null;
  let bestScore = -1;

  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    if (!item || !item.id || !item.name) continue;

    const candidateVariants = extractCandidateNormVariants(item.name);
    if (candidateVariants.length === 0) continue;

    // Evaluate against all query & candidate variants
    let textScore = 0;
    for (let qi = 0; qi < normQueries.length; qi++) {
      const nq = normQueries[qi];
      const variantPenalty = qi === 0 ? 1.0 : 0.96 - qi * 0.02;

      for (const normName of candidateVariants) {
        if (normName === nq) {
          textScore = Math.max(textScore, 1.0 * variantPenalty);
          continue;
        }

        const dice = diceSimilarity(nq, normName);
        const tok = tokenSimilarity(nq, normName);
        let combined = dice * 0.5 + tok * 0.5;

        // Prefix / containment bonus for edition mismatches
        if (normName.startsWith(nq + ' ') || nq.startsWith(normName + ' ')) {
          combined = Math.max(combined, 0.86);
        }

        textScore = Math.max(textScore, combined * variantPenalty);
      }
    }

    let score = textScore;

    // Prefer actual apps over packages/bundles unless exact match
    if (item.type === 'app') {
      score += 0.04;
    }

    // Small boost for Steam's own top search ranking
    score += Math.max(0, (5 - index) * 0.008);

    // Heavily penalize soundtracks/demos/artbooks/DLC upgrades unless requested
    if (!queryWantsExtra && SOUNDTRACK_OR_EXTRA_REGEX.test(item.name)) {
      score -= 0.45;
    }

    // Penalize DLC packs/expansions when searching for a base game (e.g. "V Rising" vs "V Rising - Eternal Dominance Pack")
    if (!queryWantsDlcPack && DLC_PACK_REGEX.test(item.name)) {
      score -= 0.42;
    }

    // Number mismatch penalty (e.g. "Borderlands 2" vs "Borderlands 3")
    const qNums = primaryQuery.match(/\b\d+\b/g) || [];
    const primaryCand = candidateVariants[0];
    const cNums = primaryCand.match(/\b\d+\b/g) || [];
    if (qNums.length > 0 && cNums.length > 0 && qNums[qNums.length - 1] !== cNums[cNums.length - 1]) {
      score -= 0.25;
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  // Fallback for localized CJK/non-Latin Steam store titles (e.g. "V Rising" -> "夜族崛起")
  if ((!bestItem || bestScore < 0.58) && allowLocalizedTopMatch) {
    const queryIsLatin = /[a-z]/i.test(primaryQuery);
    if (queryIsLatin) {
      const topLocalized = items.find((item) => {
        if (!item || !item.id || !item.name || item.type !== 'app') return false;
        if (!queryWantsExtra && SOUNDTRACK_OR_EXTRA_REGEX.test(item.name)) return false;
        const hasNonLatin = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(item.name);
        const latinChars = (item.name.match(/[a-z]/gi) || []).length;
        return hasNonLatin && latinChars < 3;
      });
      if (topLocalized) {
        return {
          ...topLocalized,
          matchScore: 0.72,
          localizedFallback: true,
        };
      }
    }
  }

  // Minimum confidence threshold to avoid obviously wrong matches
  if (!bestItem || bestScore < 0.58) {
    return null;
  }

  return {
    ...bestItem,
    matchScore: Number(bestScore.toFixed(3)),
  };
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&trade;/gi, '™')
    .replace(/&reg;/gi, '®')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .trim();
}

/**
 * Parse Steam /search/results/?infinite=1 HTML rows into storesearch-compatible items.
 * Supports CJK/localized search terms and respects ignore_preferences=1.
 */
export function parseSteamSearchResultsHtml(html) {
  if (!html || typeof html !== 'string') return [];
  const items = [];
  const seenIds = new Set();

  // Match each search_result_row anchor with data-ds-appid and inner <span class="title">
  const rowRegex =
    /<a\b[^>]*data-ds-appid="(\d+)"[^>]*>[\s\S]*?<span\s+class="title">([\s\S]*?)<\/span>/gi;

  for (const m of html.matchAll(rowRegex)) {
    const id = Number(m[1]);
    if (!id || seenIds.has(id)) continue;
    const rawName = m[2].replace(/<[^>]+>/g, '');
    const name = decodeHtmlEntities(rawName);
    if (!name) continue;
    seenIds.add(id);
    items.push({ id, type: 'app', name });
    if (items.length >= 12) break;
  }

  return items;
}

/**
 * Format minor currency units (cents) as a readable currency string.
 */
export function formatMinorCurrency(amountMinor, currencyCode = 'TWD') {
  if (typeof amountMinor !== 'number' || Number.isNaN(amountMinor)) return '';
  const code = (currencyCode || 'TWD').toUpperCase();
  const region = SUPPORTED_REGIONS.find((r) => r.currency === code);
  const symbol = region ? region.symbol : `${code} `;
  const value = amountMinor / 100;

  if (ZERO_DECIMAL_CURRENCIES.has(code) || (code === 'TWD' && Math.abs(value - Math.round(value)) < 0.001)) {
    return `${symbol} ${Math.round(value).toLocaleString('en-US')}`;
  }
  return `${symbol} ${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Clean up trailing ".00" on TWD / JPY formatted prices from Steam StoreBrowse
 * (e.g. "NT$ 408.00" -> "NT$ 408") while keeping decimals for USD/EUR/etc.
 */
function cleanFormattedPrice(formatted, currencyCode) {
  if (!formatted || typeof formatted !== 'string') return '';
  const code = (currencyCode || '').toUpperCase();
  if (code === 'TWD' || ZERO_DECIMAL_CURRENCIES.has(code)) {
    return formatted.replace(/\.00\b/, '');
  }
  return formatted;
}

/**
 * Normalize Steam price information from IStoreBrowseService, appdetails, and/or storesearch.
 */
export function formatSteamPrice({
  storeItem = null,
  appDetails = null,
  searchPrice = null,
  countryCode = 'TW',
} = {}) {
  const region = SUPPORTED_REGIONS.find((r) => r.code === countryCode) || SUPPORTED_REGIONS[0];

  if (storeItem?.is_free || appDetails?.is_free) {
    return {
      isFree: true,
      available: true,
      currency: region.currency,
      initialMinor: 0,
      finalMinor: 0,
      discountPercent: 0,
      initialFormatted: '',
      finalFormatted: '免費遊玩',
    };
  }

  const purchase = storeItem?.best_purchase_option;
  if (purchase && purchase.final_price_in_cents !== undefined && purchase.final_price_in_cents !== null) {
    const finalMinor = Number(purchase.final_price_in_cents);
    if (!Number.isNaN(finalMinor)) {
      const initialMinor =
        purchase.original_price_in_cents !== undefined && purchase.original_price_in_cents !== null
          ? Number(purchase.original_price_in_cents)
          : finalMinor;
      const discountPercent =
        typeof purchase.discount_pct === 'number'
          ? purchase.discount_pct
          : initialMinor > finalMinor && initialMinor > 0
            ? Math.round(((initialMinor - finalMinor) / initialMinor) * 100)
            : 0;
      const currency = region.currency;
      const finalFormatted =
        finalMinor === 0
          ? '免費遊玩'
          : cleanFormattedPrice(purchase.formatted_final_price, currency) ||
            formatMinorCurrency(finalMinor, currency);
      const initialFormatted =
        discountPercent > 0
          ? cleanFormattedPrice(purchase.formatted_original_price, currency) ||
            formatMinorCurrency(initialMinor, currency)
          : '';

      return {
        isFree: finalMinor === 0,
        available: true,
        currency,
        initialMinor,
        finalMinor,
        discountPercent,
        initialFormatted,
        finalFormatted,
      };
    }
  }

  const overview = appDetails?.price_overview;
  if (overview && typeof overview.final === 'number') {
    const currency = overview.currency || region.currency;
    const discountPercent = Number(overview.discount_percent || 0);
    const finalFormatted = overview.final_formatted || formatMinorCurrency(overview.final, currency);
    const initialFormatted =
      discountPercent > 0
        ? overview.initial_formatted || formatMinorCurrency(overview.initial, currency)
        : '';

    return {
      isFree: overview.final === 0,
      available: true,
      currency,
      initialMinor: overview.initial ?? overview.final,
      finalMinor: overview.final,
      discountPercent,
      initialFormatted,
      finalFormatted: overview.final === 0 ? '免費遊玩' : finalFormatted,
    };
  }

  if (searchPrice && typeof searchPrice.final === 'number') {
    const currency = searchPrice.currency || region.currency;
    const initial = typeof searchPrice.initial === 'number' ? searchPrice.initial : searchPrice.final;
    const final = searchPrice.final;
    const discountPercent =
      typeof searchPrice.discount_percent === 'number'
        ? searchPrice.discount_percent
        : initial > final && initial > 0
          ? Math.round(((initial - final) / initial) * 100)
          : 0;

    return {
      isFree: final === 0,
      available: true,
      currency,
      initialMinor: initial,
      finalMinor: final,
      discountPercent,
      initialFormatted:
        discountPercent > 0
          ? searchPrice.initial_formatted || formatMinorCurrency(initial, currency)
          : '',
      finalFormatted:
        final === 0 ? '免費遊玩' : searchPrice.final_formatted || formatMinorCurrency(final, currency),
    };
  }

  return {
    isFree: false,
    available: false,
    currency: region.currency,
    initialMinor: null,
    finalMinor: null,
    discountPercent: 0,
    initialFormatted: '',
    finalFormatted: '無定價',
  };
}

/**
 * Format compact review count (e.g. 12450 -> "12.5K").
 */
export function formatCompactCount(count) {
  if (typeof count !== 'number' || count <= 0) return '0';
  if (count >= 1_000_000) {
    const val = Math.round((count / 100_000)) / 10;
    return `${val.toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (count >= 10_000) return `${Math.round(count / 1_000)}K`;
  if (count >= 1_000) {
    const val = Math.round((count / 100)) / 10;
    return `${val.toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(count);
}

/**
 * Normalize Steam appreviews query_summary into UI-friendly review stats.
 */
export function formatReviewSummary(querySummary) {
  if (!querySummary || typeof querySummary !== 'object') {
    return {
      available: false,
      percent: null,
      totalReviews: 0,
      totalPositive: 0,
      totalNegative: 0,
      labelZh: '暫無評價',
      labelEn: 'No user reviews',
      compactCount: '0',
      tier: 'none',
    };
  }

  const totalPositive = Number(querySummary.total_positive || 0);
  const totalNegative = Number(querySummary.total_negative || 0);
  const totalReviews = Number(querySummary.total_reviews || totalPositive + totalNegative);
  const descEn = querySummary.review_score_desc || '';

  if (totalReviews <= 0) {
    return {
      available: false,
      percent: null,
      totalReviews: 0,
      totalPositive: 0,
      totalNegative: 0,
      labelZh: '暫無評價',
      labelEn: descEn || 'No user reviews',
      compactCount: '0',
      tier: 'none',
    };
  }

  const percent = Math.round((totalPositive / totalReviews) * 100);
  let labelZh = REVIEW_DESC_ZH_MAP[descEn];
  if (!labelZh) {
    if (totalReviews < 10) {
      labelZh = `${totalReviews} 篇評論`;
    } else if (percent >= 95 && totalReviews >= 500) {
      labelZh = '壓倒性好評';
    } else if (percent >= 80) {
      labelZh = '極度好評';
    } else if (percent >= 70) {
      labelZh = '大多好評';
    } else if (percent >= 40) {
      labelZh = '褒貶不一';
    } else {
      labelZh = '大多負評';
    }
  }

  let labelEn = REVIEW_DESC_ZH_MAP[descEn] ? descEn : REVIEW_DESC_EN_MAP[labelZh];
  if (!labelEn) {
    if (totalReviews < 10) {
      labelEn = `${totalReviews} reviews`;
    } else if (percent >= 95 && totalReviews >= 500) {
      labelEn = 'Overwhelmingly Positive';
    } else if (percent >= 80) {
      labelEn = 'Very Positive';
    } else if (percent >= 70) {
      labelEn = 'Mostly Positive';
    } else if (percent >= 40) {
      labelEn = 'Mixed';
    } else {
      labelEn = 'Mostly Negative';
    }
  }

  let tier = 'none';
  if (totalReviews < 10) {
    tier = percent >= 70 ? 'positive' : percent >= 40 ? 'mixed' : 'negative';
  } else if (percent >= 85) {
    tier = 'overwhelming';
  } else if (percent >= 70) {
    tier = 'positive';
  } else if (percent >= 40) {
    tier = 'mixed';
  } else {
    tier = 'negative';
  }

  return {
    available: true,
    percent,
    totalReviews,
    totalPositive,
    totalNegative,
    labelZh,
    labelEn,
    compactCount: formatCompactCount(totalReviews),
    tier,
  };
}

/**
 * Normalize Steam IStoreBrowseService reviews object into UI-friendly review stats.
 */
export function formatStoreBrowseReviews(reviewsObj) {
  const summary = reviewsObj?.summary_filtered || reviewsObj?.summary_unfiltered || null;
  if (!summary || typeof summary !== 'object') {
    return formatReviewSummary(null);
  }

  const totalReviews = Number(summary.review_count || 0);
  if (totalReviews <= 0) {
    return formatReviewSummary(null);
  }

  const percent =
    typeof summary.percent_positive === 'number' ? Math.round(summary.percent_positive) : null;
  if (percent === null || Number.isNaN(percent)) {
    return formatReviewSummary(null);
  }

  const totalPositive = Math.round((totalReviews * percent) / 100);
  const totalNegative = Math.max(0, totalReviews - totalPositive);
  const rawLabel = (summary.review_score_label || '').trim();
  const labelZh =
    REVIEW_DESC_ZH_MAP[rawLabel] ||
    (rawLabel && /[\u4e00-\u9fff]/.test(rawLabel) ? rawLabel : null) ||
    (totalReviews < 10
      ? `${totalReviews} 篇評論`
      : percent >= 95 && totalReviews >= 500
        ? '壓倒性好評'
        : percent >= 80
          ? '極度好評'
          : percent >= 70
            ? '大多好評'
            : percent >= 40
              ? '褒貶不一'
              : '大多負評');

  const labelEn =
    REVIEW_DESC_EN_MAP[rawLabel] ||
    REVIEW_DESC_EN_MAP[labelZh] ||
    (REVIEW_DESC_ZH_MAP[rawLabel] ? rawLabel : null) ||
    (totalReviews < 10
      ? `${totalReviews} reviews`
      : percent >= 95 && totalReviews >= 500
        ? 'Overwhelmingly Positive'
        : percent >= 80
          ? 'Very Positive'
          : percent >= 70
            ? 'Mostly Positive'
            : percent >= 40
              ? 'Mixed'
              : 'Mostly Negative');

  let tier = 'none';
  if (totalReviews < 10) {
    tier = percent >= 70 ? 'positive' : percent >= 40 ? 'mixed' : 'negative';
  } else if (percent >= 85) {
    tier = 'overwhelming';
  } else if (percent >= 70) {
    tier = 'positive';
  } else if (percent >= 40) {
    tier = 'mixed';
  } else {
    tier = 'negative';
  }

  return {
    available: true,
    percent,
    totalReviews,
    totalPositive,
    totalNegative,
    labelZh,
    labelEn,
    compactCount: formatCompactCount(totalReviews),
    tier,
  };
}

export const SELECTORS_REMOTE_URL =
  'https://raw.githubusercontent.com/dexterliu1214/HumbleBundleHelper/main/selectors.json';

export const DEFAULT_SELECTOR_CONFIG = {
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

function sanitizeSelectorList(candidate, fallback) {
  if (!Array.isArray(candidate)) return [...fallback];
  const cleaned = candidate
    .filter((s) => typeof s === 'string')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 200);
  return cleaned.length > 0 ? cleaned : [...fallback];
}

/**
 * Validate remote selectors.json and safely merge over DEFAULT_SELECTOR_CONFIG.
 * Malformed or partial remote configs gracefully fall back per field.
 */
export function validateAndMergeSelectorConfig(remote) {
  const base = DEFAULT_SELECTOR_CONFIG;
  if (!remote || typeof remote !== 'object' || Array.isArray(remote)) {
    return structuredClone(base);
  }

  const mergeGroup = (groupKey) => {
    const baseGroup = base[groupKey];
    const remoteGroup =
      remote[groupKey] && typeof remote[groupKey] === 'object' ? remote[groupKey] : {};
    const merged = {};
    for (const field of Object.keys(baseGroup)) {
      merged[field] = sanitizeSelectorList(remoteGroup[field], baseGroup[field]);
    }
    return merged;
  };

  return {
    schemaVersion:
      typeof remote.schemaVersion === 'number' ? remote.schemaVersion : base.schemaVersion,
    updatedAt:
      typeof remote.updatedAt === 'string' && remote.updatedAt.trim()
        ? remote.updatedAt.trim()
        : base.updatedAt,
    modernBundle: mergeGroup('modernBundle'),
    legacyBundle: mergeGroup('legacyBundle'),
    choice: mergeGroup('choice'),
    store: mergeGroup('store'),
    pricing: mergeGroup('pricing'),
  };
}

export const FALLBACK_USD_RATES = {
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

/**
 * Parse a displayed currency string (e.g. "$14.00", "NT$ 450", "€12.50", "£10.99", "¥2,100")
 * into { amount, currency } or null.
 */
export function parsePriceText(text) {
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
      if (!Number.isNaN(amount) && amount >= 0) {
        return { amount, currency };
      }
    }
  }
  return null;
}

/**
 * Convert an amount from one currency to another using USD-based rates.
 */
export function convertCurrency(amount, fromCurrency, toCurrency, rates = FALLBACK_USD_RATES) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return null;
  const from = (fromCurrency || 'USD').toUpperCase();
  const to = (toCurrency || 'TWD').toUpperCase();
  if (from === to) return amount;

  const mergedRates = { ...FALLBACK_USD_RATES, ...(rates || {}) };
  const fromRate = mergedRates[from];
  const toRate = mergedRates[to];
  if (!fromRate || !toRate) return null;

  return (amount / fromRate) * toRate;
}

/**
 * Normalize Steam historical lowest price from Augmented Steam / ITAD prices/v2 response.
 */
export function formatHistoricalLow({
  itadEntry = null,
  currentPrice = null,
  countryCode = 'TW',
} = {}) {
  const region = SUPPORTED_REGIONS.find((r) => r.code === countryCode) || SUPPORTED_REGIONS[0];
  const lowest = itadEntry?.lowest || null;
  const amountInt =
    typeof lowest?.price?.amountInt === 'number'
      ? lowest.price.amountInt
      : typeof lowest?.price?.amount === 'number'
        ? Math.round(lowest.price.amount * 100)
        : null;

  if (amountInt === null || Number.isNaN(amountInt) || amountInt < 0) {
    return {
      available: false,
      minor: null,
      currency: currentPrice?.currency || region.currency,
      cut: 0,
      formatted: '',
      timestamp: null,
      historyUrl: itadEntry?.urls?.history || null,
      isCurrentAtLowest: false,
    };
  }

  const currency = (lowest?.price?.currency || currentPrice?.currency || region.currency).toUpperCase();
  let effectiveMinor = amountInt;
  let cut = Number(lowest?.cut || 0);

  // If current Steam sale price is even lower than cached ITAD historical low, use current price
  if (
    currentPrice?.available &&
    typeof currentPrice.finalMinor === 'number' &&
    currentPrice.currency?.toUpperCase() === currency &&
    currentPrice.finalMinor < effectiveMinor
  ) {
    effectiveMinor = currentPrice.finalMinor;
    cut = Math.max(cut, Number(currentPrice.discountPercent || 0));
  }

  const isCurrentAtLowest = Boolean(
    currentPrice?.available &&
      typeof currentPrice.finalMinor === 'number' &&
      currentPrice.finalMinor > 0 &&
      currentPrice.finalMinor <= effectiveMinor
  );

  return {
    available: true,
    minor: effectiveMinor,
    currency,
    cut,
    formatted: effectiveMinor === 0 ? '免費' : formatMinorCurrency(effectiveMinor, currency),
    timestamp: lowest?.timestamp || null,
    historyUrl: itadEntry?.urls?.history || null,
    isCurrentAtLowest,
  };
}

/**
 * Evaluate whether buying a bundle is worthwhile given selected games, Steam current prices,
 * Steam historical lowest prices, and bundle cost.
 * All monetary amounts are in minor units (cents, i.e. 100 = 1.00).
 */
export function evaluateBundleValue({
  selectedCount = 0,
  pricedSelectedCount = 0,
  selectedOwnedCount = 0,
  selectedSteamMinor = 0,
  selectedHistoricalLowMinor = null,
  historicalLowCount = 0,
  bundleCostMinor = null,
  selectedAvgReview = null,
  currency = 'TWD',
} = {}) {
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
      headline: '請輸入或選擇 Bundle 價格',
      reason: `已選 ${selectedCount} 款遊戲（Steam 現價合計 ${formatMinorCurrency(selectedSteamMinor, currency)}），填入方案價格即可算出划算度。`,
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
      headline: '等待所選遊戲 Steam 價格載入',
      reason: '目前所選遊戲尚未取得有效的 Steam 售價（或皆為免費遊戲）。',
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
  const savingsText = formatMinorCurrency(Math.abs(savingsMinor), currency);
  const perGameText = formatMinorCurrency(costPerGameMinor, currency);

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
    warnings.push(`所選遊戲平均好評率偏低（${selectedAvgReview}%）`);
  }
  if (selectedOwnedCount > 0) {
    warnings.push(`包含 ${selectedOwnedCount} 款你已擁有的遊戲`);
  }
  const warning = warnings.length > 0 ? warnings.join('；') : null;

  // 1. Worse than current Steam price -> always poor
  if (valueRatio < 1.0) {
    const lowExtra = hasHistoricalLow
      ? `（史低合計僅 ${formatMinorCurrency(selectedHistoricalLowMinor, currency)}）`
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

  // 2. Historical-low-aware verdict (most accurate benchmark!)
  if (hasHistoricalLow) {
    const lowTotalText = formatMinorCurrency(selectedHistoricalLowMinor, currency);
    const lowDiffText = formatMinorCurrency(Math.abs(lowSavingsMinor), currency);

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

    // Cheaper than current price, but waiting for Steam historical low would be cheaper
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

  // 3. Fallback verdict when historical low data isn't available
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

/**
 * Build normalized lookup keys for matching Epic Games library titles.
 * Strips edition suffixes (e.g. "Deluxe Edition", "Standard Edition") without collapsing DLCs onto base games.
 */
export function extractEpicTitleKeys(rawTitle) {
  if (!rawTitle || typeof rawTitle !== 'string') return [];
  const keys = [];
  const add = (str) => {
    const n = normalizeTitle(str);
    if (n && n.length >= 2 && !keys.includes(n)) {
      keys.push(n);
    }
  };

  const cleaned = cleanSearchTitle(rawTitle);
  add(cleaned);

  // Strip parenthetical tags like "(Base Game)" or "(PC)"
  const withoutParens = cleaned.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  add(withoutParens);

  // Strip edition suffixes ONLY if this is not a DLC/Soundtrack item
  if (!SOUNDTRACK_OR_EXTRA_REGEX.test(cleaned) && !DLC_PACK_REGEX.test(cleaned)) {
    let stripped = withoutParens;
    for (let i = 0; i < 2; i++) {
      const next = stripped.replace(EDITION_SUFFIX_REGEX, '').trim();
      if (next === stripped) break;
      stripped = next;
    }
    add(stripped);
  }

  return keys;
}

/**
 * Parse a single page response from Epic Games ajaxGetOrderHistory.
 */
export function parseEpicOrdersResponse(data) {
  if (!data || typeof data !== 'object') {
    return { titles: [], orderIds: [], nextPageToken: null, lastCreateDate: null, orderCount: 0 };
  }

  const orders = Array.isArray(data.orders) ? data.orders : [];
  const titles = [];
  const orderIds = [];

  for (const order of orders) {
    if (!order || typeof order !== 'object') continue;
    if (order.orderId || order.id) {
      orderIds.push(String(order.orderId || order.id));
    }
    const status = String(order.orderStatus || order.status || '').toUpperCase();
    if (status === 'REFUNDED' || status === 'CANCELED' || status === 'CANCELLED' || status === 'FAILED') {
      continue;
    }

    const items = Array.isArray(order.items)
      ? order.items
      : Array.isArray(order.lineItems)
        ? order.lineItems
        : [];
    for (const item of items) {
      const desc = (
        item?.description ||
        item?.offerName ||
        item?.title ||
        item?.name ||
        ''
      ).trim();
      if (!desc || desc.length < 2) continue;
      if (isNonGameItem(desc)) continue;
      titles.push(desc);
    }
  }

  const lastOrder = orders.length > 0 ? orders[orders.length - 1] : null;
  return {
    titles,
    orderIds,
    nextPageToken: data.nextPageToken || data.nextCursor || null,
    lastCreateDate: lastOrder?.createdAtMillis || lastOrder?.createDate || null,
    orderCount: orders.length,
  };
}

/**
 * Build a Map<normalizedKey, originalEpicTitle> from an array of Epic game titles.
 */
export function buildEpicTitleIndex(epicTitles) {
  const index = new Map();
  if (!Array.isArray(epicTitles)) return index;
  for (const raw of epicTitles) {
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const display = raw.trim();
    for (const key of extractEpicTitleKeys(display)) {
      if (!index.has(key)) {
        index.set(key, display);
      }
    }
  }
  return index;
}

/**
 * Check whether a game (given its Humble title and optional Steam title) is owned on Epic Games.
 */
export function matchEpicOwnership({ title = '', steamName = '' }, epicIndex) {
  if (!epicIndex || epicIndex.size === 0) {
    return { ownedOnEpic: false, epicMatchedTitle: null };
  }

  const candidateTitles = [title, steamName].filter(Boolean);
  for (const cand of candidateTitles) {
    for (const key of extractEpicTitleKeys(cand)) {
      if (epicIndex.has(key)) {
        return {
          ownedOnEpic: true,
          epicMatchedTitle: epicIndex.get(key),
        };
      }
    }
  }

  return { ownedOnEpic: false, epicMatchedTitle: null };
}

/**
 * Normalize Metacritic score from Steam appdetails (metacritic object) or storesearch (metascore string).
 */
export function formatMetacritic({
  metacriticData = null,
  appDetails = null,
  searchMetascore = null,
  title = '',
} = {}) {
  const mcObj = metacriticData || appDetails?.metacritic || null;
  let score = null;

  if (mcObj && mcObj.score !== undefined && mcObj.score !== null && mcObj.score !== '') {
    const n = Number(mcObj.score);
    if (!Number.isNaN(n) && n > 0 && n <= 100) {
      score = Math.round(n);
    }
  }

  if (score === null && searchMetascore !== undefined && searchMetascore !== null && searchMetascore !== '') {
    const n = Number(searchMetascore);
    if (!Number.isNaN(n) && n > 0 && n <= 100) {
      score = Math.round(n);
    }
  }

  if (score === null) {
    return {
      available: false,
      score: null,
      url: null,
      tier: 'none',
    };
  }

  const tier = score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low';
  const url =
    (typeof mcObj?.url === 'string' && mcObj.url.startsWith('http') ? mcObj.url : null) ||
    (title ? `https://www.metacritic.com/search/${encodeURIComponent(title)}/` : 'https://www.metacritic.com/');

  return {
    available: true,
    score,
    url,
    tier,
  };
}

/**
 * Fallback: compute review summary from Steam's appreviewhistogram rollups.
 */
export function formatHistogramReviews(histogramData) {
  const rollups = histogramData?.results?.rollups;
  if (!Array.isArray(rollups) || rollups.length === 0) {
    return formatReviewSummary(null);
  }

  let totalPositive = 0;
  let totalNegative = 0;
  for (const r of rollups) {
    totalPositive += Number(r?.recommendations_up || 0);
    totalNegative += Number(r?.recommendations_down || 0);
  }

  return formatReviewSummary({
    total_positive: totalPositive,
    total_negative: totalNegative,
    total_reviews: totalPositive + totalNegative,
  });
}

/**
 * Extract a balanced JSON array substring starting at the `[` at `startIdx`,
 * safely respecting string literals and backslash escapes.
 */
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

/**
 * Parse Humble Choice `subscriptionProducts` entries from Next.js RSC script/HTML text.
 * Preserves original `slideIndex` so cards can trigger the matching carousel slide.
 */
export function parseChoiceProductsFromText(rawText) {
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
            if (!title || isNonGameItem(title)) return;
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
        // Fall through to regex extractor below
      }
    }
  }

  // Fallback regex extraction if RSC JSON shape changes slightly
  const pairRegex =
    /"thumbnail":"(https?:\/\/[^"]*product-media\/([A-Za-z0-9._-]+))","title":"([^"]{2,160})"/g;
  let slideIdx = 0;
  const seen = new Set();
  for (const m of unescaped.matchAll(pairRegex)) {
    const thumbnail = m[1];
    const mediaHash = m[2];
    const title = m[3].trim();
    const currentSlide = slideIdx++;
    if (!title || isNonGameItem(title) || seen.has(mediaHash)) continue;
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

/**
 * Extract Humble Choice monthly price (e.g. "$14.99") from Next.js RSC script/HTML text.
 */
export function parseChoiceMonthlyPriceFromText(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const unescaped = rawText.replace(/\\\\"/g, '"').replace(/\\"/g, '"');

  // RSC encodes literal "$" in strings as "$$" (e.g. "price":"$$14.99")
  const rscPriceMatch = unescaped.match(/"price":"\$\$?([\d,]+(?:\.\d{1,2})?)"/);
  if (rscPriceMatch) {
    const amount = Number(rscPriceMatch[1].replace(/,/g, ''));
    if (!Number.isNaN(amount) && amount > 0 && amount < 100) {
      return { amount, currency: 'USD', label: 'Humble Choice' };
    }
  }

  const euroOrPound = unescaped.match(/"price":"([€£¥]\s*[\d,]+(?:\.\d{1,2})?)"/);
  if (euroOrPound) {
    const parsed = parsePriceText(euroOrPound[1]);
    if (parsed) return { ...parsed, label: 'Humble Choice' };
  }

  return null;
}
