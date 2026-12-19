#!/usr/bin/env node
/**
 * 3-tag-and-compute.mjs
 * Deterministic operational theme tagging and metric computation for
 * California Burrito India Store Health Radar.
 *
 * Inputs:
 *   - data/stores-latest.json (130 active matched stores, 92,447 lifetime reviews)
 *   - data/reviews-latest.json (650 Google Places v1 featured reviews, 5/store)
 *
 * Output:
 *   - data/dashboard-data.json (strictly anonymized, zero reviewer PII)
 *
 * Usage:
 *   node scripts/3-tag-and-compute.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');

const THEMES = [
  {
    id: 'food_quality_freshness',
    label: 'Freshness, Taste & Prep Quality',
    shortLabel: 'Freshness & Taste',
    color: '#E31F2D',
    description: 'Stale/spoiled rice, beans or corn, watered-down sauces, undercooked/dry protein, cold or bland food.',
    regex: /\b(stale|spoiled|rotten|sour|smell(?:ed|s|ing)?\s*bad|foul|expired|not\s*fresh|unfresh|cold\s*(?:food|burrito|bowl|rice|taco|chicken|paneer)|lukewarm|undercooked|raw\s*(?:chicken|rice|beans|meat|paneer)|overcooked|burnt|dry\s*(?:as|chicken|rice|bowl|burrito|paneer)|soggy|watery|watered\s*down|bland|tasteless|too\s*salty|oversalted|too\s*spicy|quality\s*(?:has\s*)?(?:dropped|gone\s*down|downhill|degraded|deteriorated|worst|poor|bad|terrible|pathetic)|worst\s*(?:taste|food|burrito|bowl|taco)|terrible\s*(?:taste|food)|bad\s*(?:taste|food|quality)|taste\s*(?:was|is)\s*(?:bad|worst|horrible|awful|shit|terrible|pathetic|off|weird)|unpalatable|inedible|not\s*cooked|hard\s*rice|mushy|oily|greasy)\b/i,
  },
  {
    id: 'staff_service',
    label: 'Staff Attitude & Service Speed',
    shortLabel: 'Staff & Service',
    color: '#F59E0B',
    description: 'Rude, arrogant or uninterested counter staff, slow queues, billing friction, or pushy feedback requests.',
    regex: /\b(staff|employee|cashier|manager|server|counter\s*(?:guy|girl|person|boy|staff)|attendant|rude|arrogant|unprofessional|uninterested|attitude|behaviour|behavior|impolite|disrespectful|ignored|ignoring|slow\s*(?:service|staff|queue)|wait(?:ed|ing)?\s*(?:for\s*)?(?:\d+|long|forever|too\s*long)|delay(?:ed)?|poor\s*service|worst\s*service|terrible\s*service|bad\s*service|pathetic\s*service|horrible\s*service|customer\s*service|service\s*(?:was|is)\s*(?:very\s*)?(?:slow|bad|poor|worst|terrible|pathetic|horrible|awful)|compulsory\s*feedback|forced\s*(?:to\s*give\s*)?(?:feedback|rating|5\s*star)|billing\s*(?:issue|error|problem)|overcharged|refund|denied\s*refund)\b/i,
  },
  {
    id: 'portion_value',
    label: 'Portion Skimping & Value',
    shortLabel: 'Portions & Value',
    color: '#D97706',
    description: 'Shrinking scoops, half-empty bowls/burritos, stingy toppings/protein, or poor value for the price.',
    regex: /\b(portion|quantity|quantit(?:y|ies)|skimp(?:y|ing|ed)?|less\s*(?:quantity|portion|filling|chicken|paneer|rice|beans|cheese|sauce|salsa|guac|guacamole|food|topping|toppings)|very\s*less|barely\s*any|hardly\s*any|shrunk|shrinking|reducing|reduced\s*(?:portion|quantity|size)|small(?:er)?\s*(?:portion|size|bowl|burrito|scoop)|tiny\s*(?:portion|piece|pieces|scoop|amount)|half\s*(?:empty|full|filled)|overpriced|expensive|not\s*worth|value\s*for\s*money|waste\s*of\s*money|rip\s*off|costly|price\s*(?:hike|increased|high)|stingy|miserly|few\s*pieces|one\s*or\s*two\s*(?:small\s*)?pieces)\b/i,
  },
  {
    id: 'hygiene_contamination',
    label: 'Hygiene & Veg/Non-Veg Mix-Up',
    shortLabel: 'Hygiene & Veg Mix-Up',
    color: '#DC2626',
    description: 'Chicken/meat found in vegetarian orders, insects/hair/foreign objects, dirty counters, or stomach upset.',
    regex: /\b(hygiene|unhygienic|dirty|filthy|unclean|flies|fly\b|cockroach|insect|bug\b|worm|hair\b|plastic\s*(?:piece|found|in)|glass\s*piece|stone\b|sand\b|grit|contaminat|cross[\s-]*contaminat|non[\s-]*veg\s*(?:in|mixed|served|given|piece|pieces)|chicken\s*(?:in|piece|pieces).{0,40}\bveg|\bveg(?:etarian)?\b.{0,50}\b(?:chicken|non[\s-]*veg|meat)|food\s*poisoning|stomach\s*(?:upset|ache|pain|infection)|fell\s*sick|vomit|diarrhea|gloves|without\s*gloves|bare\s*hands|wash(?:ed|ing)?\s*(?:hands|lettuce|veggies)|housefly|mosquito|pest)\b/i,
  },
  {
    id: 'order_accuracy',
    label: 'Missing / Wrong Items & Toppings',
    shortLabel: 'Order Accuracy',
    color: '#8B5CF6',
    description: 'Missing salsa, sour cream, guacamole, cutlery, or wrong customizations/orders handed over.',
    regex: /\b(missing|missed|forgot|forgotten|wrong\s*(?:order|item|burrito|bowl|taco|salad|topping|sauce|delivery)|incorrect\s*(?:order|item)|mixed\s*up|messed\s*up\s*(?:my|the)\s*order|didn'?t\s*(?:add|put|give|include|send)|did\s*not\s*(?:add|put|give|include|send)|no\s*(?:sour\s*cream|salsa|guac|guacamole|cheese|lettuce|sauce|cutlery|spoon|fork|napkin|tissue)|without\s*(?:sour\s*cream|salsa|guac|cheese|sauce|cutlery|spoon)|customization|customisation|instructions?\s*(?:ignored|not\s*followed)|different\s*(?:order|item))\b/i,
  },
  {
    id: 'stockout_menu',
    label: 'Ingredient Stockouts & Menu Changes',
    shortLabel: 'Stockouts & Menu',
    color: '#0EA5E9',
    description: 'Out-of-stock avocados/guac, proteins, tortillas, or dissatisfaction with Taco Tuesday / menu changes.',
    regex: /\b(out\s*of\s*stock|not\s*available|unavailable|unavailability|no\s*stock|ran\s*out|finished|sold\s*out|nothing\s*(?:was\s*)?available|half\s*the\s*(?:menu|items)\s*(?:not\s*available|unavailable)|taco\s*tuesday|menu\s*(?:change|changes|changed|limited)|discontinued|removed\s*from\s*(?:the\s*)?menu|no\s*(?:avocado|guac|guacamole|nachos|tacos|paneer|tofu|mushroom|brown\s*rice|corn|jalapeno|sour\s*cream)\s*(?:available)?)\b/i,
  },
  {
    id: 'delivery_packaging',
    label: 'Packaging & Delivery Friction',
    shortLabel: 'Packaging & Delivery',
    color: '#14B8A6',
    description: 'Leaking/spilled bowls, torn or poorly wrapped burritos, damaged packaging, or Swiggy/Zomato order issues.',
    regex: /\b(swiggy|zomato|delivery|deliver(?:ed|ing)|packaging|packed|package|spill(?:ed|ing)?|leak(?:ed|ing|age)?|torn|fell\s*apart|falling\s*apart|poorly\s*wrapped|badly\s*wrapped|wrap\s*(?:came|was)\s*(?:loose|open|torn)|messy\s*(?:wrap|packing|packaging)|foil|container|box\s*(?:was\s*)?(?:broken|damaged|crushed|open)|takeaway|take\s*away|parcel)\b/i,
  },
  {
    id: 'ambience_access',
    label: 'Seating, Ambience & Campus Access',
    shortLabel: 'Ambience & Access',
    color: '#64748B',
    description: 'Cramped/dirty seating, AC/ventilation issues, noise, parking, or restricted corporate campus access.',
    regex: /\b(seating|seats?\b|tables?\s*(?:were|are)?\s*(?:dirty|unclean|not\s*cleaned|full)|ac\s*(?:not\s*working|off|wasn'?t)|air\s*condition|hot\s*inside|stuffy|mosquitoes|flies\s*(?:around|inside)|ambience|ambiance|atmosphere|crowded|cramped|noisy|loud\s*music|parking|only\s*employees|restricted\s*(?:access|entry)|can\s*only\s*employees|not\s*open\s*(?:to|for)\s*(?:public|outsiders)|hard\s*to\s*find|couldn'?t\s*find|location\s*(?:is\s*)?wrong|closed\s*early)\b/i,
  },
];

function median(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? Number(((s[mid - 1] + s[mid]) / 2).toFixed(2)) : Number(s[mid].toFixed(2));
}

function round(n, d = 2) {
  if (n == null || Number.isNaN(n)) return null;
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

function tagReview(text) {
  if (!text || text.length < 10) return [];
  const hits = [];
  for (const t of THEMES) {
    if (t.regex.test(text)) hits.push(t.id);
  }
  return hits;
}

function main() {
  const storesPayload = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'stores-latest.json'), 'utf8'));
  const reviewsPayload = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'reviews-latest.json'), 'utf8'));

  const stores = storesPayload.stores || [];
  const reviews = reviewsPayload.reviews || [];

  const storeByCode = new Map(stores.map((s) => [s.store_code, s]));

  // Group featured reviews by store
  const reviewsByStore = new Map();
  for (const r of reviews) {
    if (!storeByCode.has(r.store_code)) continue;
    if (!reviewsByStore.has(r.store_code)) reviewsByStore.set(r.store_code, []);
    reviewsByStore.get(r.store_code).push(r);
  }

  // Tag all low-star (1-3★) featured reviews
  const themeCounts = Object.fromEntries(THEMES.map((t) => [t.id, 0]));
  const themeSevereCounts = Object.fromEntries(THEMES.map((t) => [t.id, 0]));
  const themeByRegion = {};
  const themeByFormat = {};

  const evidenceFeed = [];
  let low13Count = 0;
  let low12Count = 0;
  let substantiveLow13 = 0;
  let taggedLow13 = 0;
  let recent12mLow13 = 0;

  const snapshotMs = Date.parse(`${storesPayload.meta.snapshot_date}T23:59:59Z`);
  const cutoff12mMs = snapshotMs - 365 * 24 * 60 * 60 * 1000;

  const starCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  for (const r of reviews) {
    const store = storeByCode.get(r.store_code);
    if (!store) continue;
    const star = Math.max(1, Math.min(5, Math.round(r.rating)));
    starCounts[star]++;

    if (r.rating <= 3) {
      low13Count++;
      if (r.rating <= 2) low12Count++;
      const isSubstantive = (r.text || '').trim().length >= 15;
      if (isSubstantive) substantiveLow13++;
      const tags = tagReview(r.text);
      if (tags.length > 0) taggedLow13++;

      const pubMs = r.published_at ? Date.parse(r.published_at) : NaN;
      if (!Number.isNaN(pubMs) && pubMs >= cutoff12mMs) recent12mLow13++;

      themeByRegion[store.region] ??= Object.fromEntries(THEMES.map((t) => [t.id, 0]));
      themeByFormat[store.format] ??= Object.fromEntries(THEMES.map((t) => [t.id, 0]));

      for (const tid of tags) {
        themeCounts[tid]++;
        if (r.rating <= 2) themeSevereCounts[tid]++;
        themeByRegion[store.region][tid]++;
        themeByFormat[store.format][tid]++;
      }

      evidenceFeed.push({
        review_hash: r.review_hash,
        store_code: r.store_code,
        store_name: store.short_name,
        region: store.region,
        city: store.city,
        format: store.format,
        store_rating: store.google_rating,
        rating: r.rating,
        published_at: r.published_at ? r.published_at.slice(0, 10) : null,
        text: r.text,
        tags,
        google_maps_url: store.google_maps_url,
      });
    }
  }

  // Sort evidence feed: newest first, then lowest rating
  evidenceFeed.sort((a, b) => (b.published_at || '').localeCompare(a.published_at || '') || a.rating - b.rating);

  // Build per-store enriched records
  const enrichedStores = stores.map((s) => {
    const sRevs = reviewsByStore.get(s.store_code) || [];
    const sLow13 = sRevs.filter((r) => r.rating <= 3);
    const sLow12 = sRevs.filter((r) => r.rating <= 2);
    const sTags = {};
    for (const r of sLow13) {
      for (const tid of tagReview(r.text)) {
        sTags[tid] = (sTags[tid] || 0) + 1;
      }
    }
    const topThemes = Object.entries(sTags)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, count]) => ({ id, count }));

    // Risk tier based on live Google rating + featured low-star density
    let riskTier = 'Healthy';
    if (s.google_rating < 4.2 || (s.google_rating <= 4.3 && sLow12.length >= 3)) {
      riskTier = 'Critical';
    } else if (s.google_rating <= 4.3 || sLow12.length >= 2) {
      riskTier = 'Watch';
    }

    return {
      store_code: s.store_code,
      name: s.name,
      short_name: s.short_name,
      region: s.region,
      city: s.city,
      state: s.state,
      format: s.format,
      address: s.address,
      lat: s.lat,
      lng: s.lng,
      google_rating: s.google_rating,
      google_review_count: s.google_review_count,
      google_maps_url: s.google_maps_url,
      featured_reviews_count: sRevs.length,
      featured_low13_count: sLow13.length,
      featured_low12_count: sLow12.length,
      top_themes: topThemes,
      risk_tier: riskTier,
    };
  });

  // Sort stores by rating ascending (worst first), then review count descending
  enrichedStores.sort((a, b) => a.google_rating - b.google_rating || b.google_review_count - a.google_review_count);

  // Regional summary
  const regionMap = new Map();
  for (const s of enrichedStores) {
    if (!regionMap.has(s.region)) regionMap.set(s.region, []);
    regionMap.get(s.region).push(s);
  }
  const regionalBreakdown = [...regionMap.entries()]
    .map(([region, list]) => {
      const totalRevs = list.reduce((a, x) => a + x.google_review_count, 0);
      const weighted = totalRevs ? list.reduce((a, x) => a + x.google_rating * x.google_review_count, 0) / totalRevs : null;
      const featTotal = list.reduce((a, x) => a + x.featured_reviews_count, 0);
      const featLow13 = list.reduce((a, x) => a + x.featured_low13_count, 0);
      const featLow12 = list.reduce((a, x) => a + x.featured_low12_count, 0);
      return {
        region,
        store_count: list.length,
        lifetime_reviews: totalRevs,
        weighted_rating: round(weighted, 2),
        median_rating: median(list.map((x) => x.google_rating)),
        stores_below_42: list.filter((x) => x.google_rating < 4.2).length,
        stores_below_40: list.filter((x) => x.google_rating < 4.0).length,
        critical_stores: list.filter((x) => x.risk_tier === 'Critical').length,
        watch_stores: list.filter((x) => x.risk_tier === 'Watch').length,
        featured_reviews: featTotal,
        featured_low13: featLow13,
        featured_low12: featLow12,
        featured_low13_pct: featTotal ? round((featLow13 / featTotal) * 100, 1) : 0,
        themes: themeByRegion[region] || Object.fromEntries(THEMES.map((t) => [t.id, 0])),
      };
    })
    .sort((a, b) => a.weighted_rating - b.weighted_rating);

  // City summary
  const cityMap = new Map();
  for (const s of enrichedStores) {
    if (!cityMap.has(s.city)) cityMap.set(s.city, []);
    cityMap.get(s.city).push(s);
  }
  const cityBreakdown = [...cityMap.entries()]
    .map(([city, list]) => {
      const totalRevs = list.reduce((a, x) => a + x.google_review_count, 0);
      const weighted = totalRevs ? list.reduce((a, x) => a + x.google_rating * x.google_review_count, 0) / totalRevs : null;
      return {
        city,
        region: list[0].region,
        state: list[0].state,
        store_count: list.length,
        lifetime_reviews: totalRevs,
        weighted_rating: round(weighted, 2),
        median_rating: median(list.map((x) => x.google_rating)),
        stores_below_42: list.filter((x) => x.google_rating < 4.2).length,
        critical_stores: list.filter((x) => x.risk_tier === 'Critical').length,
      };
    })
    .sort((a, b) => b.store_count - a.store_count || a.weighted_rating - b.weighted_rating);

  // Format summary
  const formatMap = new Map();
  for (const s of enrichedStores) {
    if (!formatMap.has(s.format)) formatMap.set(s.format, []);
    formatMap.get(s.format).push(s);
  }
  const formatBreakdown = [...formatMap.entries()]
    .map(([format, list]) => {
      const totalRevs = list.reduce((a, x) => a + x.google_review_count, 0);
      const weighted = totalRevs ? list.reduce((a, x) => a + x.google_rating * x.google_review_count, 0) / totalRevs : null;
      const featTotal = list.reduce((a, x) => a + x.featured_reviews_count, 0);
      const featLow13 = list.reduce((a, x) => a + x.featured_low13_count, 0);
      const featLow12 = list.reduce((a, x) => a + x.featured_low12_count, 0);
      return {
        format,
        store_count: list.length,
        lifetime_reviews: totalRevs,
        weighted_rating: round(weighted, 2),
        median_rating: median(list.map((x) => x.google_rating)),
        stores_below_42: list.filter((x) => x.google_rating < 4.2).length,
        stores_below_40: list.filter((x) => x.google_rating < 4.0).length,
        critical_stores: list.filter((x) => x.risk_tier === 'Critical').length,
        featured_reviews: featTotal,
        featured_low13: featLow13,
        featured_low12: featLow12,
        featured_low13_pct: featTotal ? round((featLow13 / featTotal) * 100, 1) : 0,
        themes: themeByFormat[format] || Object.fromEntries(THEMES.map((t) => [t.id, 0])),
      };
    })
    .sort((a, b) => a.weighted_rating - b.weighted_rating);

  // Store lifetime rating distribution histogram
  const ratingBuckets = [
    { label: '< 4.0★', min: 0, max: 3.99 },
    { label: '4.0–4.1★', min: 4.0, max: 4.19 },
    { label: '4.2–4.3★', min: 4.2, max: 4.39 },
    { label: '4.4–4.5★', min: 4.4, max: 4.59 },
    { label: '4.6–4.7★', min: 4.6, max: 4.79 },
    { label: '4.8–5.0★', min: 4.8, max: 5.01 },
  ].map((b) => ({
    label: b.label,
    count: enrichedStores.filter((s) => s.google_rating >= b.min && s.google_rating <= b.max).length,
  }));

  // Theme summary sorted by count
  const themeSummary = THEMES.map((t) => ({
    id: t.id,
    label: t.label,
    short_label: t.shortLabel,
    color: t.color,
    description: t.description,
    count_13: themeCounts[t.id],
    pct_of_low13: low13Count ? round((themeCounts[t.id] / low13Count) * 100, 1) : 0,
    count_12: themeSevereCounts[t.id],
  })).sort((a, b) => b.count_13 - a.count_13);

  const totalLifetimeReviews = enrichedStores.reduce((a, x) => a + x.google_review_count, 0);
  const weightedLifetimeRating = round(
    enrichedStores.reduce((a, x) => a + x.google_rating * x.google_review_count, 0) / totalLifetimeReviews,
    2
  );

  // Priority watchlist: Critical stores + top high-volume 4.2-4.3★ legacy stores
  const priorityWatchlist = enrichedStores
    .filter((s) => s.risk_tier === 'Critical' || (s.google_rating <= 4.3 && s.google_review_count >= 1500))
    .slice(0, 15);

  const citiesCount = new Set(enrichedStores.map((s) => s.city)).size;
  const statesCount = new Set(enrichedStores.map((s) => s.state)).size;
  const regionsCount = new Set(enrichedStores.map((s) => s.region)).size;

  const dashboard = {
    meta: {
      brand: 'California Burrito',
      legal_entity: 'Burrito Restaurants Pvt. Ltd.',
      snapshot_date: storesPayload.meta.snapshot_date,
      generated_at: new Date().toISOString(),
      official_listed_stores: storesPayload.meta.official_listed_count,
      total_active_stores: enrichedStores.length,
      excluded_closed: storesPayload.meta.closed_permanently_count,
      excluded_duplicates: storesPayload.meta.duplicate_place_id_count,
      regions_count: regionsCount,
      cities_count: citiesCount,
      states_count: statesCount,
      total_lifetime_reviews: totalLifetimeReviews,
      total_featured_reviews: reviews.length,
      featured_stores_covered: reviewsPayload.meta.stores_with_reviews,
      data_sources: [
        'Official californiaburrito.in/getLocation.php store locator (6 regions)',
        'Google Places API (New) v1 — live ratings, review counts & featured reviews (5/store)',
      ],
    },
    kpis: {
      weighted_lifetime_rating: weightedLifetimeRating,
      median_store_rating: median(enrichedStores.map((s) => s.google_rating)),
      stores_below_42: enrichedStores.filter((s) => s.google_rating < 4.2).length,
      stores_below_40: enrichedStores.filter((s) => s.google_rating < 4.0).length,
      critical_stores_count: enrichedStores.filter((s) => s.risk_tier === 'Critical').length,
      watch_stores_count: enrichedStores.filter((s) => s.risk_tier === 'Watch').length,
      healthy_stores_count: enrichedStores.filter((s) => s.risk_tier === 'Healthy').length,
      featured_low13_count: low13Count,
      featured_low12_count: low12Count,
      featured_low13_pct: reviews.length ? round((low13Count / reviews.length) * 100, 1) : 0,
      featured_low12_pct: reviews.length ? round((low12Count / reviews.length) * 100, 1) : 0,
      featured_substantive_low13: substantiveLow13,
      featured_tagged_low13: taggedLow13,
      featured_theme_coverage_pct: substantiveLow13 ? round((taggedLow13 / substantiveLow13) * 100, 1) : 0,
      recent_12m_low13_count: recent12mLow13,
      star_distribution_featured: [1, 2, 3, 4, 5].map((star) => ({ star, count: starCounts[star] })),
      store_rating_buckets: ratingBuckets,
    },
    regional_breakdown: regionalBreakdown,
    city_breakdown: cityBreakdown,
    format_breakdown: formatBreakdown,
    themes: themeSummary,
    priority_watchlist: priorityWatchlist,
    stores: enrichedStores,
    evidence_feed: evidenceFeed,
  };

  fs.writeFileSync(path.join(DATA_DIR, 'dashboard-data.json'), JSON.stringify(dashboard, null, 2));

  console.log('[3-tag-and-compute] Done!');
  console.log(`  - Fleet: ${dashboard.meta.total_active_stores} active stores | ${totalLifetimeReviews.toLocaleString()} lifetime reviews | ${weightedLifetimeRating}★ weighted (median ${dashboard.kpis.median_store_rating}★)`);
  console.log(`  - Risk tiers: ${dashboard.kpis.critical_stores_count} Critical, ${dashboard.kpis.watch_stores_count} Watch, ${dashboard.kpis.healthy_stores_count} Healthy`);
  console.log(`  - Featured corpus: ${reviews.length} reviews -> ${low13Count} (1–3★), ${low12Count} (1–2★) | ${taggedLow13}/${substantiveLow13} tagged (${dashboard.kpis.featured_theme_coverage_pct}% coverage)`);
  console.log('\n  Top operational themes (across 1–3★ featured reviews):');
  for (const t of themeSummary) {
    console.log(`    - ${t.label.padEnd(36)} n=${String(t.count_13).padStart(3)} (${t.pct_of_low13}%) | severe 1–2★: ${t.count_12}`);
  }
}

main();
