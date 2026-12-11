#!/usr/bin/env node
/**
 * Automated health check for Humble Bundle DOM structure & Steam Store APIs.
 * Run via: node scripts/health-check.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  formatHistogramReviews,
  formatSteamPrice,
  formatStoreBrowseReviews,
  parseChoiceMonthlyPriceFromText,
  parseChoiceProductsFromText,
  parsePriceText,
  pickBestSteamMatch,
  validateAndMergeSelectorConfig,
} from '../src/shared.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const failures = [];

function ok(msg) {
  console.log(`✅ ${msg}`);
}

function fail(msg) {
  console.error(`❌ ${msg}`);
  failures.push(msg);
}

async function checkSelectorsFile() {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'selectors.json'), 'utf8'));
  const merged = validateAndMergeSelectorConfig(raw);
  if (!merged.modernBundle.card.length || !merged.pricing.activeTierRadio.length) {
    fail('selectors.json is missing required modernBundle/pricing selectors');
    return null;
  }
  ok(`selectors.json validated (updatedAt=${merged.updatedAt})`);
  return merged;
}

async function checkHumbleBundleDom() {
  try {
    const listRes = await fetch('https://www.humblebundle.com/bundles', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    });
    if (!listRes.ok) {
      fail(`Failed to fetch Humble bundles listing: HTTP ${listRes.status}`);
      return;
    }
    const listHtml = await listRes.text();
    const gameBundleMatches = Array.from(
      new Set(
        Array.from(listHtml.matchAll(/\/games\/([a-z0-9][a-z0-9-]{2,80})/gi)).map((m) => m[1])
      )
    );

    if (gameBundleMatches.length === 0) {
      fail('Could not find any active /games/<slug> bundle links on humblebundle.com/bundles');
      return;
    }

    // Try up to 3 candidate game bundles in case one is a redirect or special promo
    let checked = false;
    for (const slug of gameBundleMatches.slice(0, 3)) {
      const url = `https://www.humblebundle.com/games/${slug}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
      });
      if (!res.ok) continue;
      const html = await res.text();

      const modernCards = Array.from(html.matchAll(/data-testid="bundle-item-card"/g));
      const legacyCards = Array.from(html.matchAll(/class="[^"]*tier-item-view[^"]*"/g));
      const titles = Array.from(
        html.matchAll(/data-testid="product-thumbnail"[\s\S]{0,600}?alt="([^"]{2,120})"/g)
      ).map((m) => m[1]);
      const tierPrices = Array.from(
        html.matchAll(/role="radio"[^>]*aria-label="([^"]*for\s+[^"]+)"/gi)
      )
        .map((m) => parsePriceText(m[1]))
        .filter(Boolean);

      if (modernCards.length >= 2 && titles.length >= 2) {
        ok(
          `Humble Bundle DOM healthy (${url}): ${modernCards.length} modern cards, ${titles.length} titles, ${tierPrices.length} tier prices`
        );
        if (tierPrices.length === 0) {
          fail(`Humble Bundle tier price selector matched 0 prices on ${url}`);
        }
        checked = true;
        break;
      }

      if (legacyCards.length >= 2) {
        ok(`Humble Bundle legacy DOM detected (${url}): ${legacyCards.length} cards`);
        checked = true;
        break;
      }
    }

    if (!checked) {
      fail(
        `None of the sampled Humble game bundles (${gameBundleMatches.slice(0, 3).join(', ')}) matched selectors.json card selectors!`
      );
    }
  } catch (err) {
    fail(`Humble Bundle DOM check threw error: ${err.message}`);
  }
}

async function checkSteamApis() {
  // 1. storesearch
  try {
    const searchUrl =
      'https://store.steampowered.com/api/storesearch/?term=Hollow%20Knight&l=english&cc=TW';
    const searchRes = await fetch(searchUrl, { headers: { 'User-Agent': UA } });
    if (!searchRes.ok) {
      fail(`Steam storesearch HTTP ${searchRes.status}`);
    } else {
      const searchJson = await searchRes.json();
      const match = pickBestSteamMatch('Hollow Knight', searchJson?.items || []);
      if (match?.id === 367520) {
        ok(`Steam storesearch healthy (matched Hollow Knight -> appId ${match.id})`);
      } else {
        fail(`Steam storesearch unexpected match for Hollow Knight: ${JSON.stringify(match)}`);
      }
    }
  } catch (err) {
    fail(`Steam storesearch failed: ${err.message}`);
  }

  // 2. IStoreBrowseService (primary price + reviews)
  try {
    const payload = {
      ids: [{ appid: 367520 }],
      context: { language: 'tchinese', country_code: 'TW' },
      data_request: { include_reviews: true },
    };
    const browseUrl =
      'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' +
      encodeURIComponent(JSON.stringify(payload));
    const browseRes = await fetch(browseUrl, { headers: { 'User-Agent': UA } });
    if (!browseRes.ok) {
      fail(`Steam IStoreBrowseService HTTP ${browseRes.status}`);
    } else {
      const browseJson = await browseRes.json();
      const item = browseJson?.response?.store_items?.[0];
      const price = formatSteamPrice({ storeItem: item, countryCode: 'TW' });
      const review = formatStoreBrowseReviews(item?.reviews);
      if (price.available && review.available && review.percent > 50) {
        ok(
          `Steam IStoreBrowseService healthy (Hollow Knight: ${price.finalFormatted}, ${review.percent}% ${review.labelZh}, ${review.compactCount})`
        );
      } else {
        fail(
          `Steam IStoreBrowseService missing price or review: price=${JSON.stringify(price)} review=${JSON.stringify(review)}`
        );
      }
    }
  } catch (err) {
    fail(`Steam IStoreBrowseService failed: ${err.message}`);
  }

  // 3. appreviewhistogram (fallback reviews)
  try {
    const histRes = await fetch(
      'https://store.steampowered.com/appreviewhistogram/367520?l=english',
      { headers: { 'User-Agent': UA } }
    );
    if (!histRes.ok) {
      fail(`Steam appreviewhistogram HTTP ${histRes.status}`);
    } else {
      const histJson = await histRes.json();
      const review = formatHistogramReviews(histJson);
      if (review.available && review.totalReviews > 1000) {
        ok(`Steam appreviewhistogram fallback healthy (${review.percent}%, ${review.compactCount})`);
      } else {
        fail(`Steam appreviewhistogram returned invalid review summary: ${JSON.stringify(review)}`);
      }
    }
  } catch (err) {
    fail(`Steam appreviewhistogram failed: ${err.message}`);
  }
}

async function checkHumbleChoiceDom() {
  try {
    const res = await fetch('https://www.humblebundle.com/membership', {
      headers: { 'User-Agent': UA, Accept: 'text/html' },
    });
    if (!res.ok) {
      fail(`Failed to fetch Humble Choice page: HTTP ${res.status}`);
      return;
    }
    const html = await res.text();
    const products = parseChoiceProductsFromText(html);
    const monthlyPrice = parseChoiceMonthlyPriceFromText(html);
    const hasCarousel = html.includes('aria-label="Media carousel"') || html.includes('data-media-index=');
    if (products.length >= 4 && hasCarousel) {
      ok(
        `Humble Choice DOM healthy (/membership): ${products.length} games parsed, monthly price=${monthlyPrice ? `${monthlyPrice.amount} ${monthlyPrice.currency}` : 'DOM fallback'}`
      );
    } else {
      fail(
        `Humble Choice DOM structure mismatch: parsed ${products.length} products, hasCarousel=${hasCarousel}`
      );
    }
  } catch (err) {
    fail(`Humble Choice DOM check threw error: ${err.message}`);
  }
}

await checkSelectorsFile();
await checkHumbleBundleDom();
await checkHumbleChoiceDom();
await checkSteamApis();

if (failures.length > 0) {
  console.error(`\nHealth check failed with ${failures.length} error(s).`);
  process.exit(1);
}

console.log('\nAll Humble Bundle DOM & Steam API checks passed!');
