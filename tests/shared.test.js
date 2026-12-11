import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import fs from 'node:fs';
import {
  DEFAULT_SELECTOR_CONFIG,
  buildEpicTitleIndex,
  buildSearchQueries,
  convertCurrency,
  detectDefaultCountryCode,
  evaluateBundleValue,
  extractEpicTitleKeys,
  extractSteamAppIdFromUrl,
  formatCompactCount,
  formatHistogramReviews,
  formatHistoricalLow,
  formatMetacritic,
  formatReviewSummary,
  formatSteamPrice,
  formatStoreBrowseReviews,
  isNonGameItem,
  matchEpicOwnership,
  normalizeTitle,
  parseChoiceMonthlyPriceFromText,
  parseChoiceProductsFromText,
  parseEpicOrdersResponse,
  parsePriceText,
  parseSteamSearchResultsHtml,
  pickBestSteamMatch,
  resolveLanguage,
  validateAndMergeSelectorConfig,
} from '../src/shared.js';

describe('isNonGameItem', () => {
  it('filters out coupons and Humble perks', () => {
    assert.equal(isNonGameItem('50% off Control Ultimate Edition Coupon'), true);
    assert.equal(isNonGameItem('1 Month of Humble Choice'), true);
    assert.equal(isNonGameItem('$5 Store Credit'), true);
  });

  it('keeps legitimate game titles', () => {
    assert.equal(isNonGameItem('Hollow Knight'), false);
    assert.equal(isNonGameItem('Cyberpunk 2077: Phantom Liberty'), false);
    assert.equal(isNonGameItem('100% Orange Juice'), false);
  });
});

describe('normalizeTitle & buildSearchQueries', () => {
  it('normalizes trademark symbols, platform tags, and punctuation', () => {
    assert.equal(normalizeTitle('Hollow Knight™ (Steam)'), 'hollow knight');
    assert.equal(normalizeTitle('Ori & the Blind Forest®'), 'ori and the blind forest');
  });

  it('generates fallback queries stripping edition suffixes and dash separators', () => {
    const queries = buildSearchQueries('Borderlands 3: Super Deluxe Edition (Steam)');
    assert.equal(queries[0], 'Borderlands 3: Super Deluxe Edition');
    assert.ok(queries.includes('Borderlands 3'));

    const grendizerQueries = buildSearchQueries('UFO ROBOT GRENDIZER - The Feast of the Wolves');
    assert.ok(grendizerQueries.includes('UFO ROBOT GRENDIZER The Feast of the Wolves'));
    assert.ok(grendizerQueries.includes('UFO ROBOT GRENDIZER'));
  });
});

describe('pickBestSteamMatch', () => {
  it('matches ASCII hyphen title against Steam en-dash title while avoiding soundtrack/DLC', () => {
    const items = [
      { id: 2696630, type: 'app', name: 'UFO ROBOT GRENDIZER – The Feast of the Wolves - Soundtrack' },
      { id: 2438721, type: 'app', name: 'UFO ROBOT GRENDIZER - The Feast of the Wolves - Digital Deluxe Upgrade' },
      { id: 2295970, type: 'app', name: 'UFO ROBOT GRENDIZER – The Feast of the Wolves' },
    ];
    const match = pickBestSteamMatch('UFO ROBOT GRENDIZER - The Feast of the Wolves', items);
    assert.equal(match?.id, 2295970);
  });

  it('avoids matching soundtracks when searching for the base game', () => {
    const items = [
      { id: 598190, type: 'app', name: 'Hollow Knight - Official Soundtrack' },
      { id: 367520, type: 'app', name: 'Hollow Knight' },
    ];
    const match = pickBestSteamMatch('Hollow Knight', items);
    assert.equal(match?.id, 367520);
  });

  it('distinguishes sequel numbers accurately', () => {
    const items = [
      { id: 49520, type: 'app', name: 'Borderlands 2' },
      { id: 397540, type: 'app', name: 'Borderlands 3' },
    ];
    const match = pickBestSteamMatch('Borderlands 3: Super Deluxe Edition', items);
    assert.equal(match?.id, 397540);
  });

  it('matches bilingual and localized CJK Steam titles accurately', () => {
    const palworldMatch = pickBestSteamMatch('Palworld', [
      { id: 1623730, type: 'app', name: 'Palworld / 幻獸帕魯' },
    ]);
    assert.equal(palworldMatch?.id, 1623730);

    const oblivionMatch = pickBestSteamMatch('Oblivion Override', [
      { id: 1952370, type: 'app', name: '湮滅線 (Oblivion Override)' },
    ]);
    assert.equal(oblivionMatch?.id, 1952370);

    const vRisingLocalized = pickBestSteamMatch(
      'V Rising',
      [
        { id: 1604030, type: 'app', name: '夜族崛起' },
        { id: 1999270, type: 'app', name: 'V Rising Soundtrack' },
        { id: 3604340, type: 'app', name: 'V Rising - Eternal Dominance Pack' },
      ],
      { allowLocalizedTopMatch: true }
    );
    assert.equal(vRisingLocalized?.id, 1604030);
  });

  it('parses Steam /search/results HTML rows for CJK and English fallback search', () => {
    const html = `
      <a href="https://store.steampowered.com/app/1604030/" data-ds-appid="1604030" class="search_result_row">
        <div class="search_name"><span class="title">夜族崛起</span></div>
      </a>
      <a href="https://store.steampowered.com/app/2933130/" data-ds-appid="2933130" class="search_result_row">
        <div class="search_name"><span class="title">The Lord of the Rings: Return to Moria&trade;</span></div>
      </a>
    `;
    const items = parseSteamSearchResultsHtml(html);
    assert.equal(items.length, 2);
    assert.deepEqual(items[0], { id: 1604030, type: 'app', name: '夜族崛起' });
    assert.equal(items[1].name, 'The Lord of the Rings: Return to Moria™');

    const matchZh = pickBestSteamMatch('夜族崛起', items, { allowLocalizedTopMatch: true });
    assert.equal(matchZh?.id, 1604030);
  });

  it('returns null when results are unrelated', () => {
    const items = [
      { id: 730, type: 'app', name: 'Counter-Strike 2' },
      { id: 570, type: 'app', name: 'Dota 2' },
    ];
    const match = pickBestSteamMatch('Stardew Valley', items);
    assert.equal(match, null);
  });
});

describe('formatSteamPrice', () => {
  it('formats discounted appdetails price_overview', () => {
    const price = formatSteamPrice({
      appDetails: {
        is_free: false,
        price_overview: {
          currency: 'TWD',
          initial: 48800,
          final: 24400,
          discount_percent: 50,
          initial_formatted: 'NT$ 488',
          final_formatted: 'NT$ 244',
        },
      },
      countryCode: 'TW',
    });
    assert.equal(price.available, true);
    assert.equal(price.discountPercent, 50);
    assert.equal(price.finalFormatted, 'NT$ 244');
    assert.equal(price.initialFormatted, 'NT$ 488');
    assert.equal(price.finalMinor, 24400);
  });

  it('handles free-to-play titles', () => {
    const price = formatSteamPrice({
      appDetails: { is_free: true },
      countryCode: 'TW',
    });
    assert.equal(price.isFree, true);
    assert.equal(price.finalFormatted, '免費遊玩');
    assert.equal(price.finalMinor, 0);
  });

  it('formats IStoreBrowseService best_purchase_option prices cleanly', () => {
    const price = formatSteamPrice({
      storeItem: {
        best_purchase_option: {
          final_price_in_cents: '40800',
          original_price_in_cents: '81600',
          discount_pct: 50,
          formatted_final_price: 'NT$ 408.00',
          formatted_original_price: 'NT$ 816.00',
        },
      },
      countryCode: 'TW',
    });
    assert.equal(price.available, true);
    assert.equal(price.finalFormatted, 'NT$ 408');
    assert.equal(price.initialFormatted, 'NT$ 816');
    assert.equal(price.discountPercent, 50);
    assert.equal(price.finalMinor, 40800);
  });

  it('falls back to storesearch price when appdetails is unavailable', () => {
    const price = formatSteamPrice({
      searchPrice: { currency: 'USD', initial: 2999, final: 1499 },
      countryCode: 'US',
    });
    assert.equal(price.available, true);
    assert.equal(price.discountPercent, 50);
    assert.equal(price.finalFormatted, '$ 14.99');
    assert.equal(price.initialFormatted, '$ 29.99');
  });
});

describe('formatReviewSummary', () => {
  it('computes percentage, zh label, tier, and compact count', () => {
    const review = formatReviewSummary({
      review_score_desc: 'Overwhelmingly Positive',
      total_positive: 97000,
      total_negative: 3000,
      total_reviews: 100000,
    });
    assert.equal(review.available, true);
    assert.equal(review.percent, 97);
    assert.equal(review.labelZh, '壓倒性好評');
    assert.equal(review.tier, 'overwhelming');
    assert.equal(review.compactCount, '100K');
  });

  it('handles mixed reviews', () => {
    const review = formatReviewSummary({
      review_score_desc: 'Mixed',
      total_positive: 580,
      total_negative: 420,
      total_reviews: 1000,
    });
    assert.equal(review.percent, 58);
    assert.equal(review.labelZh, '褒貶不一');
    assert.equal(review.tier, 'mixed');
    assert.equal(review.compactCount, '1K');
  });

  it('handles games without reviews', () => {
    const review = formatReviewSummary({ total_reviews: 0, total_positive: 0, total_negative: 0 });
    assert.equal(review.available, false);
    assert.equal(review.labelZh, '暫無評價');
    assert.equal(review.tier, 'none');
  });

  it('formats IStoreBrowseService summary_filtered reviews', () => {
    const review = formatStoreBrowseReviews({
      summary_filtered: {
        review_count: 3740,
        percent_positive: 85,
        review_score: 8,
        review_score_label: '極度好評',
      },
    });
    assert.equal(review.available, true);
    assert.equal(review.percent, 85);
    assert.equal(review.labelZh, '極度好評');
    assert.equal(review.compactCount, '3.7K');
    assert.equal(review.tier, 'overwhelming');
  });

  it('computes fallback reviews from appreviewhistogram rollups', () => {
    const review = formatHistogramReviews({
      success: 1,
      results: {
        rollups: [
          { recommendations_up: 80, recommendations_down: 20 },
          { recommendations_up: 90, recommendations_down: 10 },
        ],
      },
    });
    assert.equal(review.available, true);
    assert.equal(review.percent, 85);
    assert.equal(review.totalReviews, 200);
    assert.equal(review.totalPositive, 170);
    assert.equal(review.totalNegative, 30);
  });

  it('formats Metacritic scores with high/medium/low tiers and storesearch fallback', () => {
    const high = formatMetacritic({
      metacriticData: { score: 87, url: 'https://www.metacritic.com/game/pc/hollow-knight' },
      title: 'Hollow Knight',
    });
    assert.equal(high.available, true);
    assert.equal(high.score, 87);
    assert.equal(high.tier, 'high');
    assert.equal(high.url, 'https://www.metacritic.com/game/pc/hollow-knight');

    const med = formatMetacritic({ searchMetascore: '68', title: 'Sample Game' });
    assert.equal(med.available, true);
    assert.equal(med.score, 68);
    assert.equal(med.tier, 'medium');
    assert.ok(med.url.includes('metacritic.com/search/Sample%20Game'));

    const low = formatMetacritic({ searchMetascore: '42', title: 'Bad Game' });
    assert.equal(low.tier, 'low');

    const none = formatMetacritic({ searchMetascore: '' });
    assert.equal(none.available, false);
    assert.equal(none.tier, 'none');
  });
});

describe('helpers', () => {
  it('extracts Steam AppID from store/community URLs', () => {
    assert.equal(extractSteamAppIdFromUrl('https://store.steampowered.com/app/367520/Hollow_Knight/'), 367520);
    assert.equal(extractSteamAppIdFromUrl('https://steamcommunity.com/app/1245620'), 1245620);
    assert.equal(extractSteamAppIdFromUrl('https://www.humblebundle.com/games/foo'), null);
  });

  it('formats compact counts cleanly', () => {
    assert.equal(formatCompactCount(850), '850');
    assert.equal(formatCompactCount(1250), '1.3K');
    assert.equal(formatCompactCount(45200), '45K');
    assert.equal(formatCompactCount(1450000), '1.5M');
  });
});

describe('bundle value evaluation', () => {
  it('parses Humble tier price strings across currencies', () => {
    assert.deepEqual(parsePriceText('9 items for $14.00'), { amount: 14, currency: 'USD' });
    assert.deepEqual(parsePriceText('NT$ 450'), { amount: 450, currency: 'TWD' });
    assert.deepEqual(parsePriceText('€12.50'), { amount: 12.5, currency: 'EUR' });
    assert.deepEqual(parsePriceText('¥2,100'), { amount: 2100, currency: 'JPY' });
  });

  it('converts currencies accurately using exchange rates', () => {
    const twd = convertCurrency(14, 'USD', 'TWD', { USD: 1, TWD: 32 });
    assert.equal(twd, 448);
    assert.equal(convertCurrency(500, 'TWD', 'TWD'), 500);
  });

  it('returns none when no games are selected', () => {
    const res = evaluateBundleValue({ selectedCount: 0, bundleCostMinor: 45500, currency: 'TWD' });
    assert.equal(res.verdict, 'none');
  });

  it('returns great when selected Steam value >= 2.2x bundle cost', () => {
    const res = evaluateBundleValue({
      selectedCount: 3,
      pricedSelectedCount: 3,
      selectedSteamMinor: 133400, // NT$ 1,334
      bundleCostMinor: 45500, // NT$ 455
      selectedAvgReview: 88,
      currency: 'TWD',
    });
    assert.equal(res.verdict, 'great');
    assert.equal(res.effectiveDiscountPct, 66);
    assert.equal(res.warning, null);
  });

  it('returns good when selected Steam value is 1.35x - 2.19x bundle cost', () => {
    const res = evaluateBundleValue({
      selectedCount: 2,
      pricedSelectedCount: 2,
      selectedSteamMinor: 72000,
      bundleCostMinor: 45500,
      selectedAvgReview: 82,
      currency: 'TWD',
    });
    assert.equal(res.verdict, 'good');
  });

  it('returns fair when savings are modest (1.0x - 1.34x)', () => {
    const res = evaluateBundleValue({
      selectedCount: 1,
      pricedSelectedCount: 1,
      selectedSteamMinor: 50000,
      bundleCostMinor: 45500,
      selectedAvgReview: 75,
      currency: 'TWD',
    });
    assert.equal(res.verdict, 'fair');
  });

  it('returns poor when bundle costs more than buying selected games on Steam, with warnings', () => {
    const res = evaluateBundleValue({
      selectedCount: 1,
      pricedSelectedCount: 1,
      selectedOwnedCount: 1,
      selectedSteamMinor: 30800,
      bundleCostMinor: 45500,
      selectedAvgReview: 55,
      currency: 'TWD',
    });
    assert.equal(res.verdict, 'poor');
    assert.ok(res.warning.includes('偏低'));
    assert.ok(res.warning.includes('已擁有'));
  });

  it('normalizes Steam historical low from Augmented Steam / ITAD data', () => {
    const hist = formatHistoricalLow({
      itadEntry: {
        lowest: {
          price: { amount: 76, amountInt: 7600, currency: 'TWD' },
          cut: 50,
          timestamp: '2026-05-02T19:21:49+02:00',
        },
        urls: { history: 'https://isthereanydeal.com/game/a-short-hike/history/' },
      },
      currentPrice: { available: true, finalMinor: 15200, currency: 'TWD', discountPercent: 0 },
      countryCode: 'TW',
    });
    assert.equal(hist.available, true);
    assert.equal(hist.minor, 7600);
    assert.equal(hist.formatted, 'NT$ 76');
    assert.equal(hist.cut, 50);
    assert.equal(hist.isCurrentAtLowest, false);
  });

  it('evaluates bundle value against Steam historical low prices accurately', () => {
    // Even cheaper than Steam historical low sum by >= 1.35x -> great
    const greatLow = evaluateBundleValue({
      selectedCount: 3,
      pricedSelectedCount: 3,
      selectedSteamMinor: 130000,
      selectedHistoricalLowMinor: 68000,
      historicalLowCount: 3,
      bundleCostMinor: 45500,
      currency: 'TWD',
    });
    assert.equal(greatLow.verdict, 'great');
    assert.equal(greatLow.hasHistoricalLow, true);
    assert.equal(greatLow.lowDiscountPct, 33);

    // Cheaper than Steam historical low sum (1.0x - 1.34x) -> good
    const goodLow = evaluateBundleValue({
      selectedCount: 2,
      pricedSelectedCount: 2,
      selectedSteamMinor: 90000,
      selectedHistoricalLowMinor: 52000,
      historicalLowCount: 2,
      bundleCostMinor: 45500,
      currency: 'TWD',
    });
    assert.equal(goodLow.verdict, 'good');

    // Cheaper than current price, but MORE expensive than waiting for Steam historical low -> fair
    const fairLow = evaluateBundleValue({
      selectedCount: 2,
      pricedSelectedCount: 2,
      selectedSteamMinor: 90000,
      selectedHistoricalLowMinor: 38000,
      historicalLowCount: 2,
      bundleCostMinor: 45500,
      currency: 'TWD',
    });
    assert.equal(fairLow.verdict, 'fair');
    assert.ok(fairLow.headline.includes('史低'));
  });
});

describe('remote selector config validation', () => {
  it('validates repo selectors.json cleanly', () => {
    const raw = JSON.parse(fs.readFileSync(new URL('../selectors.json', import.meta.url), 'utf8'));
    const merged = validateAndMergeSelectorConfig(raw);
    assert.deepEqual(merged.modernBundle.card, raw.modernBundle.card);
    assert.deepEqual(merged.pricing.activeTierRadio, raw.pricing.activeTierRadio);
  });

  it('falls back safely when remote config is malformed or partial', () => {
    const mergedNull = validateAndMergeSelectorConfig(null);
    assert.deepEqual(mergedNull, DEFAULT_SELECTOR_CONFIG);

    const mergedPartial = validateAndMergeSelectorConfig({
      updatedAt: '2027-01-01',
      modernBundle: {
        card: ['[data-testid="new-card"]', 123, ''],
      },
    });
    assert.equal(mergedPartial.updatedAt, '2027-01-01');
    assert.deepEqual(mergedPartial.modernBundle.card, ['[data-testid="new-card"]']);
    assert.deepEqual(mergedPartial.modernBundle.titleImg, DEFAULT_SELECTOR_CONFIG.modernBundle.titleImg);
    assert.deepEqual(mergedPartial.pricing, DEFAULT_SELECTOR_CONFIG.pricing);
  });
});

describe('Epic Games ownership matching', () => {
  it('parses ajaxGetOrderHistory orders and skips refunded or canceled orders', () => {
    const parsed = parseEpicOrdersResponse({
      orders: [
        {
          orderStatus: 'COMPLETED',
          items: [{ description: 'Control' }, { description: 'Borderlands 3: Standard Edition' }],
        },
        {
          orderStatus: 'REFUNDED',
          items: [{ description: 'Refunded Game' }],
        },
      ],
      nextPageToken: 'tok_abc',
    });
    assert.deepEqual(parsed.titles, ['Control', 'Borderlands 3: Standard Edition']);
    assert.equal(parsed.nextPageToken, 'tok_abc');
  });

  it('matches exact and edition-variant Epic titles without false-matching DLCs', () => {
    const index = buildEpicTitleIndex([
      'Control',
      'Borderlands 3: Standard Edition',
      'A Short Hike Base Game',
      'Trailmakers',
    ]);

    assert.equal(matchEpicOwnership({ title: 'Control Ultimate Edition' }, index).ownedOnEpic, true);
    assert.equal(matchEpicOwnership({ title: 'Borderlands 3' }, index).ownedOnEpic, true);
    assert.equal(matchEpicOwnership({ title: 'A Short Hike' }, index).ownedOnEpic, true);
    assert.equal(matchEpicOwnership({ title: 'Trailmakers' }, index).ownedOnEpic, true);
    // DLC expansion must NOT false-match base game "Trailmakers"
    assert.equal(
      matchEpicOwnership({ title: 'Trailmakers: Airborne Expansion' }, index).ownedOnEpic,
      false
    );
    assert.equal(extractEpicTitleKeys('Control Ultimate Edition').includes('control'), true);
  });
});

describe('i18n language & region defaults', () => {
  it('resolves language preference from explicit setting or browser locale', () => {
    assert.equal(resolveLanguage('en', 'zh-TW'), 'en');
    assert.equal(resolveLanguage('zh-TW', 'en-US'), 'zh-TW');
    assert.equal(resolveLanguage('auto', 'zh-TW'), 'zh-TW');
    assert.equal(resolveLanguage('auto', 'zh-HK'), 'zh-TW');
    assert.equal(resolveLanguage('auto', 'en-US'), 'en');
    assert.equal(resolveLanguage('auto', 'ja-JP'), 'en');
  });

  it('detects smart default Steam country code from browser locale', () => {
    assert.equal(detectDefaultCountryCode('zh-TW'), 'TW');
    assert.equal(detectDefaultCountryCode('zh-HK'), 'HK');
    assert.equal(detectDefaultCountryCode('zh-CN'), 'CN');
    assert.equal(detectDefaultCountryCode('en-US'), 'US');
    assert.equal(detectDefaultCountryCode('en-GB'), 'GB');
    assert.equal(detectDefaultCountryCode('ja-JP'), 'JP');
    assert.equal(detectDefaultCountryCode('de-DE'), 'DE');
    assert.equal(detectDefaultCountryCode(''), 'US');
  });

  it('populates both labelZh and labelEn for Steam review summaries', () => {
    const rev1 = formatReviewSummary({
      review_score_desc: 'Overwhelmingly Positive',
      total_positive: 970,
      total_negative: 30,
      total_reviews: 1000,
    });
    assert.equal(rev1.labelZh, '壓倒性好評');
    assert.equal(rev1.labelEn, 'Overwhelmingly Positive');

    const rev2 = formatStoreBrowseReviews({
      summary_filtered: {
        review_count: 3740,
        percent_positive: 85,
        review_score: 8,
        review_score_label: '極度好評',
      },
    });
    assert.equal(rev2.labelZh, '極度好評');
    assert.equal(rev2.labelEn, 'Very Positive');
  });
});

describe('Humble Choice RSC parser', () => {
  it('parses subscriptionProducts while skipping non-game subscriptions and preserving slideIndex', () => {
    const sampleRsc =
      '\\"subscriptionProducts\\":[{\\"id\\":\\"doom_choice\\",\\"thumbnail\\":\\"https://hb-prd.imgix.net/product-media/aaa111.png\\",\\"title\\":\\"DOOM The Dark Ages\\",\\"displayPrice\\":{\\"currentPrice\\":{\\"currencyCode\\":\\"USD\\",\\"centAmount\\":4999}},\\"deliveryMethods\\":[\\"blizzard\\"]},{\\"id\\":\\"neva_choice\\",\\"thumbnail\\":\\"https://hb-prd.imgix.net/product-media/bbb222.jpg\\",\\"title\\":\\"Neva\\",\\"displayPrice\\":{\\"currentPrice\\":{\\"currencyCode\\":\\"USD\\",\\"centAmount\\":1998.9999}},\\"deliveryMethods\\":[\\"steam\\"]},{\\"id\\":\\"ign_sub\\",\\"thumbnail\\":\\"https://hb-prd.imgix.net/product-media/ccc333.jpg\\",\\"title\\":\\"IGN Plus Subscription\\",\\"displayPrice\\":{\\"currentPrice\\":{\\"currencyCode\\":\\"USD\\",\\"centAmount\\":499}},\\"deliveryMethods\\":[\\"external_key\\"]}],\\"price\\":\\"$$14.99\\"';

    const products = parseChoiceProductsFromText(sampleRsc);
    assert.equal(products.length, 2);
    assert.equal(products[0].title, 'DOOM The Dark Ages');
    assert.equal(products[0].mediaHash, 'aaa111.png');
    assert.equal(products[0].retailCentAmount, 4999);
    assert.deepEqual(products[0].deliveryMethods, ['blizzard']);
    assert.equal(products[0].slideIndex, 0);

    assert.equal(products[1].title, 'Neva');
    assert.equal(products[1].retailCentAmount, 1999);
    assert.deepEqual(products[1].deliveryMethods, ['steam']);
    assert.equal(products[1].slideIndex, 1);

    const monthlyPrice = parseChoiceMonthlyPriceFromText(sampleRsc);
    assert.deepEqual(monthlyPrice, { amount: 14.99, currency: 'USD', label: 'Humble Choice' });
  });
});
