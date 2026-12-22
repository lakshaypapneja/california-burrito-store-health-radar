#!/usr/bin/env node
/**
 * 3-tag-and-compute.mjs
 * Deterministic operational theme tagging and metric computation for
 * California Burrito India Store Health Radar (90-Day Newest Review Audit).
 *
 * Inputs:
 *   - data/stores-latest.json (130 active matched stores, 92,447 lifetime reviews)
 *   - data/reviews-90d-latest.json (1,993 newest 90-day Google Maps reviews via Apify, 130/130 stores)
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
    id: 'staff_service',
    label: 'Staff Attitude & Service Speed',
    shortLabel: 'Staff & Service',
    color: '#F59E0B',
    description: 'Rude, arrogant or uninterested counter staff, slow queues, billing friction, or pushy feedback requests.',
    regex: /\b(staff|employee|cashier|manager|server|counter\s*(?:guy|girl|person|boy|staff)|attendant|rude|arrogant|unprofessional|uninterested|attitude|behaviour|behavior|impolite|disrespectful|ignored|ignoring|slow\s*(?:service|staff|queue)|wait(?:ed|ing)?\s*(?:for\s*)?(?:\d+|long|forever|too\s*long)|delay(?:ed)?|poor\s*service|worst\s*service|terrible\s*service|bad\s*service|pathetic\s*service|horrible\s*service|customer\s*service|service\s*(?:was|is)\s*(?:very\s*)?(?:slow|bad|poor|worst|terrible|pathetic|horrible|awful)|compulsory\s*feedback|forced\s*(?:to\s*give\s*)?(?:feedback|rating|5\s*star)|billing\s*(?:issue|error|problem)|overcharged|refund|denied\s*refund|untrained|inexperienced|careless)\b/i,
  },
  {
    id: 'portion_value',
    label: 'Portion Skimping & Value',
    shortLabel: 'Portions & Value',
    color: '#D97706',
    description: 'Shrinking scoops, half-empty bowls/burritos, stingy toppings/protein, or poor value for the price.',
    regex: /\b(portion|quantity|quantit(?:y|ies)|skimp(?:y|ing|ed)?|less\s*(?:quantity|portion|filling|chicken|paneer|rice|beans|cheese|sauce|salsa|guac|guacamole|food|topping|toppings)|very\s*less|barely\s*any|hardly\s*any|shrunk|shrinking|reducing|reduced\s*(?:portion|quantity|size)|small(?:er)?\s*(?:portion|size|bowl|burrito|scoop)|tiny\s*(?:portion|piece|pieces|scoop|amount)|half\s*(?:empty|full|filled)|overpriced|expensive|not\s*worth|value\s*for\s*money|waste\s*of\s*money|rip\s*off|costly|price\s*(?:hike|increased|high)|stingy|miserly|few\s*pieces|one\s*or\s*two\s*(?:small\s*)?pieces|not\s*filling)\b/i,
  },
  {
    id: 'food_quality_freshness',
    label: 'Freshness, Taste & Prep Quality',
    shortLabel: 'Freshness & Taste',
    color: '#E31F2D',
    description: 'Stale/spoiled rice, beans or corn, watered-down sauces, undercooked/dry protein, cold or bland food.',
    regex: /\b(stale|spoiled|rotten|sour|smell(?:ed|s|ing)?\s*bad|foul|expired|not\s*fresh|unfresh|cold\s*(?:food|burrito|bowl|rice|taco|chicken|paneer)|lukewarm|undercooked|raw\s*(?:chicken|rice|beans|meat|paneer)|overcooked|burnt|dry\s*(?:as|chicken|rice|bowl|burrito|paneer)|soggy|watery|watered\s*down|bland|tasteless|too\s*salty|oversalted|too\s*spicy|quality\s*(?:has\s*)?(?:dropped|gone\s*down|downhill|degraded|deteriorated|worst|poor|bad|terrible|pathetic)|worst\s*(?:taste|food|burrito|bowl|taco)|terrible\s*(?:taste|food)|bad\s*(?:taste|food|quality)|taste\s*(?:was|is)\s*(?:bad|worst|horrible|awful|shit|terrible|pathetic|off|weird)|unpalatable|inedible|not\s*cooked|hard\s*rice|mushy|oily|greasy|cold\s*and)\b/i,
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
    id: 'delivery_packaging',
    label: 'Packaging & Delivery Friction',
    shortLabel: 'Packaging & Delivery',
    color: '#14B8A6',
    description: 'Leaking/spilled bowls, torn or poorly wrapped burritos, damaged packaging, or Swiggy/Zomato order issues.',
    regex: /\b(swiggy|zomato|delivery|deliver(?:ed|ing)|packaging|packed|package|spill(?:ed|ing)?|leak(?:ed|ing|age)?|torn|fell\s*apart|falling\s*apart|poorly\s*wrapped|badly\s*wrapped|wrap\s*(?:came|was)\s*(?:loose|open|torn)|messy\s*(?:wrap|packing|packaging)|foil|container|box\s*(?:was\s*)?(?:broken|damaged|crushed|open)|takeaway|take\s*away|parcel)\b/i,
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
    id: 'ambience_access',
    label: 'Seating, Ambience & Campus Access',
    shortLabel: 'Ambience & Access',
    color: '#64748B',
    description: 'Cramped/dirty seating, AC/ventilation issues, noise, parking, or restricted corporate campus access.',
    regex: /\b(seating|seats?\b|tables?\s*(?:were|are)?\s*(?:dirty|unclean|not\s*cleaned|full)|ac\s*(?:not\s*working|off|wasn'?t)|air\s*condition|hot\s*inside|stuffy|mosquitoes|flies\s*(?:around|inside)|ambience|ambiance|atmosphere|crowded|cramped|noisy|loud\s*music|parking|only\s*employees|restricted\s*(?:access|entry)|can\s*only\s*employees|not\s*open\s*(?:to|for)\s*(?:public|outsiders)|hard\s*to\s*find|couldn'?t\s*find|location\s*(?:is\s*)?wrong|closed\s*early)\b/i,
  },
];

const KEYWORD_EXTRACTORS = [
  { label: 'staff / rude', regex: /\b(rude|arrogant|unprofessional|uninterested|attitude|behaviour|behavior|impolite|disrespectful|ignored|ignoring|careless|untrained|staff)\b/i },
  { label: 'slow service / wait', regex: /\b(slow\s*(?:service|staff|queue)|wait(?:ed|ing)?\s*(?:for\s*)?(?:\d+|long|forever|too\s*long)|delay(?:ed)?|poor\s*service|worst\s*service|terrible\s*service|bad\s*service|pathetic\s*service|horrible\s*service)\b/i },
  { label: 'less quantity / portion', regex: /\b(portion|quantity|skimp(?:y|ing|ed)?|less\s*(?:quantity|portion|filling|chicken|paneer|rice|beans|cheese|sauce|salsa|guac|food|topping)|very\s*less|barely\s*any|shrunk|shrinking|small(?:er)?\s*(?:portion|size|bowl|burrito)|half\s*(?:empty|full|filled)|tiny\s*(?:portion|piece|pieces)|not\s*filling)\b/i },
  { label: 'overpriced / value', regex: /\b(overpriced|expensive|not\s*worth|value\s*for\s*money|waste\s*of\s*money|rip\s*off|costly|price\s*(?:hike|increased|high))\b/i },
  { label: 'stale / spoiled', regex: /\b(stale|spoiled|rotten|sour|smell(?:ed|s|ing)?\s*bad|foul|expired|not\s*fresh|unfresh)\b/i },
  { label: 'cold / soggy / dry', regex: /\b(cold\s*(?:food|burrito|bowl|rice|taco|chicken|paneer|and)|lukewarm|soggy|watery|watered\s*down|dry\s*(?:as|chicken|rice|bowl|burrito|paneer)|undercooked|raw\s*(?:chicken|rice|beans|meat|paneer)|overcooked|burnt|hard\s*rice|mushy)\b/i },
  { label: 'bad taste / bland', regex: /\b(bland|tasteless|too\s*salty|oversalted|too\s*spicy|worst\s*(?:taste|food)|terrible\s*(?:taste|food)|bad\s*(?:taste|food)|taste\s*(?:was|is)\s*(?:bad|worst|horrible|awful|shit|terrible|pathetic|off|weird)|inedible)\b/i },
  { label: 'hygiene / dirty / pest', regex: /\b(hygiene|unhygienic|dirty|filthy|unclean|flies|fly\b|cockroach|insect|bug\b|worm|hair\b|plastic\s*(?:piece|found|in)|stone\b|sand\b|food\s*poisoning|stomach\s*(?:upset|ache|pain)|fell\s*sick|without\s*gloves|bare\s*hands|mosquito|pest)\b/i },
  { label: 'veg / non-veg mix-up', regex: /\b(non[\s-]*veg\s*(?:in|mixed|served|given|piece|pieces)|chicken\s*(?:in|piece|pieces).{0,40}\bveg|\bveg(?:etarian)?\b.{0,50}\b(?:chicken|non[\s-]*veg|meat)|cross[\s-]*contaminat)\b/i },
  { label: 'missing / wrong item', regex: /\b(missing|missed|forgot|forgotten|wrong\s*(?:order|item|burrito|bowl|taco|salad|topping|sauce|delivery)|incorrect\s*(?:order|item)|mixed\s*up|messed\s*up\s*(?:my|the)\s*order|didn'?t\s*(?:add|put|give|include|send)|no\s*(?:sour\s*cream|salsa|guac|cheese|sauce|cutlery|spoon)|without\s*(?:sour\s*cream|salsa|guac|cheese|sauce|cutlery|spoon))\b/i },
  { label: 'swiggy / zomato / delivery', regex: /\b(swiggy|zomato|delivery|deliver(?:ed|ing)|takeaway|take\s*away|parcel)\b/i },
  { label: 'packaging / spill / torn', regex: /\b(packaging|packed|package|spill(?:ed|ing)?|leak(?:ed|ing|age)?|torn|fell\s*apart|falling\s*apart|poorly\s*wrapped|badly\s*wrapped|messy\s*(?:wrap|packing|packaging)|container|box\s*(?:was\s*)?(?:broken|damaged|crushed|open))\b/i },
  { label: 'billing / refund', regex: /\b(billing\s*(?:issue|error|problem)|overcharged|refund|denied\s*refund|compulsory\s*feedback|forced\s*(?:to\s*give\s*)?(?:feedback|rating))\b/i },
  { label: 'seating / AC / ambience', regex: /\b(seating|tables?\s*(?:were|are)?\s*(?:dirty|unclean|full)|ac\s*(?:not\s*working|off|wasn'?t)|air\s*condition|hot\s*inside|stuffy|ambience|ambiance|crowded|cramped|noisy|parking)\b/i },
];

function extractKeywords(text) {
  if (!text || text.trim().length < 10) return [];
  const found = [];
  for (const kw of KEYWORD_EXTRACTORS) {
    if (kw.regex.test(text)) found.push(kw.label);
  }
  return found;
}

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
  if (!text || text.trim().length < 10) return [];
  const hits = [];
  for (const t of THEMES) {
    if (t.regex.test(text)) hits.push(t.id);
  }
  return hits;
}

function main() {
  const storesPayload = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'stores-latest.json'), 'utf8'));
  const reviewsPayload = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'reviews-90d-latest.json'), 'utf8'));

  const stores = storesPayload.stores || [];
  const reviews = reviewsPayload.reviews || [];
  const storeByCode = new Map(stores.map((s) => [s.store_code, s]));

  const reviewsByStore = new Map();
  for (const r of reviews) {
    if (!storeByCode.has(r.store_code)) continue;
    if (!reviewsByStore.has(r.store_code)) reviewsByStore.set(r.store_code, []);
    reviewsByStore.get(r.store_code).push(r);
  }

  const themeCounts = Object.fromEntries(THEMES.map((t) => [t.id, 0]));
  const themeSevereCounts = Object.fromEntries(THEMES.map((t) => [t.id, 0]));
  const keywordCounts = {};
  const themeByRegion = {};
  const themeByFormat = {};

  const evidenceFeed = [];
  let low13Count = 0;
  let low12Count = 0;
  let substantiveLow13 = 0;
  let taggedLow13 = 0;
  let replyAll = 0;
  let reply12 = 0;
  let reply13 = 0;
  let reply5 = 0;
  let blank5 = 0;
  let short5 = 0;
  let total5 = 0;

  const starCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  for (const r of reviews) {
    const store = storeByCode.get(r.store_code);
    if (!store) continue;
    const star = Math.max(1, Math.min(5, Math.round(r.rating)));
    starCounts[star]++;
    const txt = (r.text || '').trim();

    if (r.has_owner_reply) replyAll++;

    if (star === 5) {
      total5++;
      if (r.has_owner_reply) reply5++;
      if (!txt) blank5++;
      else if (txt.split(/\s+/).length <= 5) short5++;
    }

    if (r.rating <= 3) {
      low13Count++;
      if (r.has_owner_reply) reply13++;
      if (r.rating <= 2) {
        low12Count++;
        if (r.has_owner_reply) reply12++;
      }

      const isSubstantive = txt.length >= 15;
      if (isSubstantive) substantiveLow13++;
      const tags = tagReview(txt);
      const keywords = extractKeywords(txt);
      if (tags.length > 0) taggedLow13++;
      for (const kw of keywords) {
        keywordCounts[kw] = (keywordCounts[kw] || 0) + 1;
      }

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
        published_at: r.published_at ? String(r.published_at).slice(0, 10) : null,
        text: txt,
        has_owner_reply: Boolean(r.has_owner_reply),
        tags,
        google_maps_url: store.google_maps_url,
      });
    }
  }

  evidenceFeed.sort((a, b) => (b.published_at || '').localeCompare(a.published_at || '') || a.rating - b.rating);

  const enrichedStores = stores.map((s) => {
    const sRevs = reviewsByStore.get(s.store_code) || [];
    const sLow13 = sRevs.filter((r) => r.rating <= 3);
    const sLow12 = sRevs.filter((r) => r.rating <= 2);
    const sRep12 = sLow12.filter((r) => r.has_owner_reply).length;
    const r90Avg = sRevs.length ? round(sRevs.reduce((a, r) => a + r.rating, 0) / sRevs.length, 2) : null;
    const r90Delta = r90Avg != null && s.google_rating != null ? round(r90Avg - s.google_rating, 2) : null;
    const r90Low12Pct = sRevs.length ? round((sLow12.length / sRevs.length) * 100, 1) : 0;

    const sTags = {};
    const sKeywords = {};
    for (const r of sLow13) {
      for (const tid of tagReview(r.text)) {
        sTags[tid] = (sTags[tid] || 0) + 1;
      }
      for (const kw of extractKeywords(r.text)) {
        sKeywords[kw] = (sKeywords[kw] || 0) + 1;
      }
    }
    const topThemes = Object.entries(sTags)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, count]) => ({ id, count }));
    const topKeywords = Object.entries(sKeywords)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([keyword, count]) => ({ keyword, count }));

    // Risk tier combining lifetime rating + 90-day chronological performance
    // Require n >= 10 recent reviews before flagging Critical/Watch/Healthy;
    // lower-volume outlets go into 'Insufficient Recent Data' so a 1-review or 6-review store never enters Critical.
    let riskTier = 'Insufficient Recent Data';
    if (sRevs.length >= 10) {
      riskTier = 'Healthy';
      if (
        s.google_rating < 4.2 ||
        (r90Avg != null && r90Avg <= 3.6) ||
        r90Low12Pct >= 33
      ) {
        riskTier = 'Critical';
      } else if (
        s.google_rating <= 4.3 ||
        (r90Avg != null && r90Avg <= 4.0) ||
        r90Low12Pct >= 20
      ) {
        riskTier = 'Watch';
      }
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
      r90_count: sRevs.length,
      r90_avg_rating: r90Avg,
      r90_delta: r90Delta,
      r90_low13_count: sLow13.length,
      r90_low12_count: sLow12.length,
      r90_low12_pct: r90Low12Pct,
      r90_reply12_count: sRep12,
      r90_reply12_pct: sLow12.length ? round((sRep12 / sLow12.length) * 100, 1) : null,
      top_themes: topThemes,
      top_keywords: topKeywords,
      risk_tier: riskTier,
    };
  });

  enrichedStores.sort((a, b) => (a.r90_avg_rating ?? 5) - (b.r90_avg_rating ?? 5) || a.google_rating - b.google_rating);

  // Regional summary
  const regionMap = new Map();
  for (const s of enrichedStores) {
    if (!regionMap.has(s.region)) regionMap.set(s.region, []);
    regionMap.get(s.region).push(s);
  }
  const regionalBreakdown = [...regionMap.entries()]
    .map(([region, list]) => {
      const totalRevs = list.reduce((a, x) => a + x.google_review_count, 0);
      const weightedLife = totalRevs ? list.reduce((a, x) => a + x.google_rating * x.google_review_count, 0) / totalRevs : null;
      const regRevs = list.flatMap((x) => reviewsByStore.get(x.store_code) || []);
      const r90Avg = regRevs.length ? regRevs.reduce((a, r) => a + r.rating, 0) / regRevs.length : null;
      const r90Low12 = regRevs.filter((r) => r.rating <= 2);
      const r90Low13 = regRevs.filter((r) => r.rating <= 3);
      const r90Rep12 = r90Low12.filter((r) => r.has_owner_reply).length;
      return {
        region,
        store_count: list.length,
        lifetime_reviews: totalRevs,
        weighted_rating: round(weightedLife, 2),
        median_rating: median(list.map((x) => x.google_rating)),
        stores_below_42: list.filter((x) => x.google_rating < 4.2).length,
        stores_below_40: list.filter((x) => x.google_rating < 4.0).length,
        critical_stores: list.filter((x) => x.risk_tier === 'Critical').length,
        r90_reviews: regRevs.length,
        r90_avg_rating: round(r90Avg, 2),
        r90_low12: r90Low12.length,
        r90_low12_pct: regRevs.length ? round((r90Low12.length / regRevs.length) * 100, 1) : 0,
        r90_low13: r90Low13.length,
        r90_reply12_count: r90Rep12,
        r90_reply12_pct: r90Low12.length ? round((r90Rep12 / r90Low12.length) * 100, 1) : null,
        themes: themeByRegion[region] || Object.fromEntries(THEMES.map((t) => [t.id, 0])),
      };
    })
    .sort((a, b) => a.r90_avg_rating - b.r90_avg_rating);

  // Format summary
  const formatMap = new Map();
  for (const s of enrichedStores) {
    if (!formatMap.has(s.format)) formatMap.set(s.format, []);
    formatMap.get(s.format).push(s);
  }
  const formatBreakdown = [...formatMap.entries()]
    .map(([format, list]) => {
      const totalRevs = list.reduce((a, x) => a + x.google_review_count, 0);
      const weightedLife = totalRevs ? list.reduce((a, x) => a + x.google_rating * x.google_review_count, 0) / totalRevs : null;
      const fmtRevs = list.flatMap((x) => reviewsByStore.get(x.store_code) || []);
      const r90Avg = fmtRevs.length ? fmtRevs.reduce((a, r) => a + r.rating, 0) / fmtRevs.length : null;
      const r90Low12 = fmtRevs.filter((r) => r.rating <= 2);
      const r90Low13 = fmtRevs.filter((r) => r.rating <= 3);
      return {
        format,
        store_count: list.length,
        lifetime_reviews: totalRevs,
        weighted_rating: round(weightedLife, 2),
        stores_below_42: list.filter((x) => x.google_rating < 4.2).length,
        critical_stores: list.filter((x) => x.risk_tier === 'Critical').length,
        r90_reviews: fmtRevs.length,
        r90_avg_rating: round(r90Avg, 2),
        r90_low12: r90Low12.length,
        r90_low12_pct: fmtRevs.length ? round((r90Low12.length / fmtRevs.length) * 100, 1) : 0,
        r90_low13: r90Low13.length,
        themes: themeByFormat[format] || Object.fromEntries(THEMES.map((t) => [t.id, 0])),
      };
    })
    .sort((a, b) => a.r90_avg_rating - b.r90_avg_rating);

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

  const themeSummary = THEMES.map((t) => ({
    id: t.id,
    label: t.label,
    short_label: t.shortLabel,
    color: t.color,
    description: t.description,
    count_13: themeCounts[t.id],
    pct_of_substantive: substantiveLow13 ? round((themeCounts[t.id] / substantiveLow13) * 100, 1) : 0,
    pct_of_low13: low13Count ? round((themeCounts[t.id] / low13Count) * 100, 1) : 0,
    count_12: themeSevereCounts[t.id],
  })).sort((a, b) => b.count_13 - a.count_13);

  const totalLifetimeReviews = enrichedStores.reduce((a, x) => a + x.google_review_count, 0);
  const weightedLifetimeRating = round(
    enrichedStores.reduce((a, x) => a + x.google_rating * x.google_review_count, 0) / totalLifetimeReviews,
    2
  );
  const r90AvgOverall = reviews.length ? round(reviews.reduce((a, r) => a + r.rating, 0) / reviews.length, 2) : null;

  // Priority watchlist: ALL Critical stores (no silent slice) ranked on a two-leg composite
  // (lifetime rating + 90-day delta vs lifetime) so no outlet is ordered on a single review.
  const priorityWatchlist = enrichedStores
    .filter((s) => s.risk_tier === 'Critical')
    .sort((a, b) => {
      const scoreA = (a.google_rating - 4.5) * 1.4 + Math.min(0, a.r90_delta ?? 0) * 0.8;
      const scoreB = (b.google_rating - 4.5) * 1.4 + Math.min(0, b.r90_delta ?? 0) * 0.8;
      return scoreA - scoreB || b.google_review_count - a.google_review_count;
    });

  const citiesCount = new Set(enrichedStores.map((s) => s.city)).size;
  const statesCount = new Set(enrichedStores.map((s) => s.state)).size;
  const regionsCount = new Set(enrichedStores.map((s) => s.region)).size;

  const dashboard = {
    meta: {
      brand: 'California Burrito',
      legal_entity: 'Burrito Restaurants Pvt. Ltd.',
      snapshot_date: storesPayload.meta.snapshot_date,
      cutoff_date: reviewsPayload.meta.cutoff_date,
      generated_at: new Date().toISOString(),
      official_listed_stores: storesPayload.meta.official_listed_count,
      total_active_stores: enrichedStores.length,
      excluded_closed: storesPayload.meta.closed_permanently_count,
      excluded_duplicates: storesPayload.meta.duplicate_place_id_count,
      regions_count: regionsCount,
      cities_count: citiesCount,
      states_count: statesCount,
      total_lifetime_reviews: totalLifetimeReviews,
      total_90d_reviews: reviews.length,
      r90_stores_covered: reviewsPayload.meta.completed_stores,
      avg_90d_reviews_per_store: reviewsPayload.meta.avg_reviews_per_completed_store,
      data_sources: [
        'Official californiaburrito.in/getLocation.php store locator (6 regions)',
        'Google Places API (New) v1 — live lifetime ratings & review counts (130/130 stores)',
        'Apify compass/google-maps-reviews-scraper — newest 90-day chronological reviews (130/130 stores, personalData=false)',
      ],
    },
    kpis: {
      weighted_lifetime_rating: weightedLifetimeRating,
      median_store_rating: median(enrichedStores.map((s) => s.google_rating)),
      r90_avg_rating: r90AvgOverall,
      stores_below_42: enrichedStores.filter((s) => s.google_rating < 4.2).length,
      stores_below_40: enrichedStores.filter((s) => s.google_rating < 4.0).length,
      critical_stores_count: enrichedStores.filter((s) => s.risk_tier === 'Critical').length,
      watch_stores_count: enrichedStores.filter((s) => s.risk_tier === 'Watch').length,
      healthy_stores_count: enrichedStores.filter((s) => s.risk_tier === 'Healthy').length,
      insufficient_data_stores_count: enrichedStores.filter((s) => s.risk_tier === 'Insufficient Recent Data').length,
      r90_low13_count: low13Count,
      r90_low12_count: low12Count,
      r90_low13_pct: reviews.length ? round((low13Count / reviews.length) * 100, 1) : 0,
      r90_low12_pct: reviews.length ? round((low12Count / reviews.length) * 100, 1) : 0,
      r90_substantive_complaints: substantiveLow13,
      r90_tagged_complaints: taggedLow13,
      r90_theme_coverage_pct: substantiveLow13 ? round((taggedLow13 / substantiveLow13) * 100, 1) : 0,
      r90_reply_all_pct: reviews.length ? round((replyAll / reviews.length) * 100, 1) : 0,
      r90_reply_12_count: reply12,
      r90_reply_12_pct: low12Count ? round((reply12 / low12Count) * 100, 1) : 0,
      r90_reply_13_pct: low13Count ? round((reply13 / low13Count) * 100, 1) : 0,
      r90_reply_5_pct: total5 ? round((reply5 / total5) * 100, 1) : 0,
      r90_five_star_count: total5,
      r90_blank_5_count: blank5,
      r90_short_5_count: short5,
      r90_low_effort_5_pct: reviews.length ? round(((blank5 + short5) / reviews.length) * 100, 1) : 0,
      star_distribution_90d: [1, 2, 3, 4, 5].map((star) => ({ star, count: starCounts[star] })),
      store_rating_buckets: ratingBuckets,
    },
    regional_breakdown: regionalBreakdown,
    format_breakdown: formatBreakdown,
    themes: themeSummary,
    top_keywords_fleet: Object.entries(keywordCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([keyword, count]) => ({
        keyword,
        count,
        pct_of_substantive: substantiveLow13 ? round((count / substantiveLow13) * 100, 1) : 0,
      })),
    priority_watchlist: priorityWatchlist,
    stores: enrichedStores,
    evidence_feed: evidenceFeed,
  };

  fs.writeFileSync(path.join(DATA_DIR, 'dashboard-data.json'), JSON.stringify(dashboard, null, 2));

  console.log('[3-tag-and-compute] Done!');
  console.log(`  - Fleet: ${dashboard.meta.total_active_stores} active stores | ${totalLifetimeReviews.toLocaleString()} lifetime (${weightedLifetimeRating}★) | ${reviews.length} newest 90d (${r90AvgOverall}★)`);
  console.log(`  - 90d severe 1–2★: ${low12Count} (${dashboard.kpis.r90_low12_pct}%) | Owner reply on 1–2★: ${reply12}/${low12Count} (${dashboard.kpis.r90_reply_12_pct}%)`);
  console.log(`  - 90d substantive 1–3★: ${substantiveLow13} (${taggedLow13} tagged = ${dashboard.kpis.r90_theme_coverage_pct}% coverage)`);
  console.log(`  - Risk tiers: ${dashboard.kpis.critical_stores_count} Critical, ${dashboard.kpis.watch_stores_count} Watch, ${dashboard.kpis.healthy_stores_count} Healthy, ${dashboard.kpis.insufficient_data_stores_count} Insufficient Recent Data (n<10)`);
  console.log('\n  Top operational themes (on n=' + substantiveLow13 + ' substantive 90d 1–3★ reviews):');
  for (const t of themeSummary) {
    console.log(`    - ${t.label.padEnd(36)} n=${String(t.count_13).padStart(3)} (${t.pct_of_substantive}% of written 1–3★) | severe 1–2★: ${t.count_12}`);
  }
}

main();
