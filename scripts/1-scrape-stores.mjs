#!/usr/bin/env node
/**
 * 1-scrape-stores.mjs
 * Collects 100% of official California Burrito India outlets from
 * https://californiaburrito.in/getLocation.php across all 6 regions
 * (Bengaluru, Delhi NCR, Hyderabad, Chennai, Pune, Mumbai) and enriches every
 * outlet with live Google Places API (New) rating, review count, Place ID,
 * Google Maps URI, and operational status.
 *
 * Usage:
 *   node --env-file=.env scripts/1-scrape-stores.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');
const SNAPSHOTS_DIR = path.join(DATA_DIR, 'snapshots');
fs.mkdirSync(SNAPSHOTS_DIR, { recursive: true });

const SNAPSHOT_DATE = process.env.SNAPSHOT_DATE || new Date().toISOString().slice(0, 10);
const GOOGLE_KEY = (process.env.GOOGLE_PLACES_API_KEY || '').trim();
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const REGIONS = [
  { slug: 'bengaluru', label: 'Bengaluru', prefix: 'BLR', defaultCity: 'Bengaluru', defaultState: 'Karnataka' },
  { slug: 'delhi-ncr', label: 'Delhi NCR', prefix: 'NCR', defaultCity: 'New Delhi', defaultState: 'Delhi' },
  { slug: 'hyderabad', label: 'Hyderabad', prefix: 'HYD', defaultCity: 'Hyderabad', defaultState: 'Telangana' },
  { slug: 'chennai', label: 'Chennai', prefix: 'MAA', defaultCity: 'Chennai', defaultState: 'Tamil Nadu' },
  { slug: 'pune', label: 'Pune', prefix: 'PNQ', defaultCity: 'Pune', defaultState: 'Maharashtra' },
  { slug: 'mumbai', label: 'Mumbai', prefix: 'BOM', defaultCity: 'Mumbai', defaultState: 'Maharashtra' },
];

function cleanText(s) {
  return String(s || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchWithRetry(url, opts = {}, retries = 3) {
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        ...opts,
        headers: { 'User-Agent': UA, ...(opts.headers || {}) },
        signal: AbortSignal.timeout(20000),
      });
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 800 * (i + 1)));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr || new Error(`Failed to fetch ${url}`);
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, () => worker()));
  return results;
}

function parseEmbedCoords(gmap) {
  if (!gmap) return { lat: null, lng: null };
  const lngM = String(gmap).match(/!2d(-?\d+\.\d+)/);
  const latM = String(gmap).match(/!3d(-?\d+\.\d+)/);
  return {
    lat: latM ? Number(latM[1]) : null,
    lng: lngM ? Number(lngM[1]) : null,
  };
}

function inferCityAndState(regionObj, storeName, address) {
  const hay = `${storeName} ${address}`.toLowerCase();
  if (regionObj.slug === 'delhi-ncr') {
    if (/\bgurugram\b|\bgurgaon\b|\bcyber\s*hub\b|\bcyber\s*city\b|\bambience\b|\bardee\b|\bgolf\s*course\b|\bsohna\b|\bmg\s*road.*haryana|\bharyana\b|\b122\d{3}\b/.test(hay)) {
      return { city: 'Gurugram', state: 'Haryana' };
    }
    if (/\bgreater\s*noida\b/.test(hay)) {
      return { city: 'Greater Noida', state: 'Uttar Pradesh' };
    }
    if (/\bnoida\b|\b2013\d{2}\b|\bsector\s*(?:18|62|63|104|125|126|132|135|142|144)\b/.test(hay)) {
      return { city: 'Noida', state: 'Uttar Pradesh' };
    }
    if (/\bfaridabad\b|\b121\d{3}\b/.test(hay)) {
      return { city: 'Faridabad', state: 'Haryana' };
    }
    if (/\bghaziabad\b|\bindirapuram\b|\b2010\d{2}\b/.test(hay)) {
      return { city: 'Ghaziabad', state: 'Uttar Pradesh' };
    }
    return { city: 'New Delhi', state: 'Delhi' };
  }
  if (regionObj.slug === 'mumbai') {
    if (/\bthane\b|\b4006\d{2}\b/.test(hay)) return { city: 'Thane', state: 'Maharashtra' };
    if (/\bnavi\s*mumbai\b/.test(hay)) return { city: 'Navi Mumbai', state: 'Maharashtra' };
    return { city: 'Mumbai', state: 'Maharashtra' };
  }
  return { city: regionObj.defaultCity, state: regionObj.defaultState };
}

function inferFormat(storeName, address) {
  const hay = `${storeName} ${address}`.toLowerCase();
  if (/\b(campus|tech\s*park|it\s*park|business\s*park|sez|cafeteria|goldman|amazon|google|microsoft|infosys|wipro|cisco|oracle|sap\s*labs|manyata|ecospace|ecoworld|bagmane|embassy\s*(?:tech|golf|manyata)|prestige\s*tech|cessna|rmz\s*(?:ecospace|ecoworld|infinity|millenia)|mindspace|raheja|dlf\s*cyber|tidel|ascendas|candor|unitech|worldmark|global\s*village|salarpuria|helios|divyasree|knowledge\s*city|waverock|hitec|cyber\s*towers|office)\b/.test(hay)) {
    return 'Tech Park / Campus';
  }
  if (/\b(mall|food\s*court|airport|aerohub|terminal|galleria|orion|phoenix|forum|mantri|vega\s*city|nexus|inorbit|ambience|dlf\s*avenue|select\s*city|pacific|promenade|elante|lulu|vr\s*bengaluru|vr\s*chennai|express\s*avenue|sharath\s*city|gvk|next\s*galleria|ardee|world\s*street|airia|m3m|logix|spectrum|gardens\s*galleria|elpro|seasons|amanora|pavillion)\b/.test(hay)) {
    return 'Mall / Food Court';
  }
  return 'High Street / Standalone';
}

function shortOutletName(storeName) {
  return cleanText(storeName)
    .replace(/^California\s+Burrito\s*(?:Mexican\s*(?:Grill|Kitchen))?\s*(?:@|-|,)?\s*/i, '')
    .trim() || cleanText(storeName);
}

async function searchPlaces(query, lat, lng) {
  if (!GOOGLE_KEY) return [];
  const body = {
    textQuery: query,
    maxResultCount: 5,
    languageCode: 'en',
    regionCode: 'IN',
  };
  if (lat != null && lng != null && Math.abs(lat) > 5 && Math.abs(lng) > 60) {
    body.locationBias = {
      circle: {
        center: { latitude: lat, longitude: lng },
        radius: 3000.0,
      },
    };
  }
  const res = await fetchWithRetry('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': GOOGLE_KEY,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.businessStatus,places.googleMapsUri,places.location',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) return [];
  const json = await res.json();
  return json.places || [];
}

function haversineKm(lat1, lng1, lat2, lng2) {
  if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return 999;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function pickBestPlace(places, store) {
  const cbMatches = places.filter((p) => /california\s*burrito/i.test(p.displayName?.text || ''));
  if (!cbMatches.length) return null;
  if (store.embed_lat != null && store.embed_lng != null) {
    cbMatches.sort((a, b) => {
      const da = haversineKm(store.embed_lat, store.embed_lng, a.location?.latitude, a.location?.longitude);
      const db = haversineKm(store.embed_lat, store.embed_lng, b.location?.latitude, b.location?.longitude);
      return da - db;
    });
    const nearest = cbMatches[0];
    const dist = haversineKm(store.embed_lat, store.embed_lng, nearest.location?.latitude, nearest.location?.longitude);
    if (dist <= 8) return nearest;
  }
  return cbMatches[0];
}

async function enrichStore(store) {
  const shortName = store.short_name;
  const queries = [
    `California Burrito ${shortName} ${store.city}`,
    `${store.name} ${store.city}`,
    `California Burrito ${store.address.slice(0, 70)}`,
  ];
  for (const q of queries) {
    const places = await searchPlaces(q, store.embed_lat, store.embed_lng);
    const match = pickBestPlace(places, store);
    if (match) {
      return {
        ...store,
        place_id: match.id || null,
        google_name: match.displayName?.text || null,
        google_rating: typeof match.rating === 'number' ? match.rating : null,
        google_review_count: typeof match.userRatingCount === 'number' ? match.userRatingCount : 0,
        google_maps_url: match.googleMapsUri || store.official_map_url || null,
        business_status: match.businessStatus || 'OPERATIONAL',
        lat: match.location?.latitude ?? store.embed_lat,
        lng: match.location?.longitude ?? store.embed_lng,
      };
    }
  }
  return {
    ...store,
    place_id: null,
    google_name: null,
    google_rating: null,
    google_review_count: 0,
    google_maps_url: store.official_map_url || null,
    business_status: 'UNMATCHED',
    lat: store.embed_lat,
    lng: store.embed_lng,
  };
}

async function main() {
  if (!GOOGLE_KEY) {
    console.error('Error: GOOGLE_PLACES_API_KEY required in .env');
    process.exit(1);
  }

  console.log('[1-scrape-stores] Fetching official California Burrito store feeds across 6 regions...');
  const rawStores = [];
  for (const reg of REGIONS) {
    const url = `https://californiaburrito.in/getLocation.php?city=${encodeURIComponent(reg.slug)}`;
    const res = await fetchWithRetry(url);
    const json = await res.json();
    const list = (json.stores || []).filter((s) => cleanText(s.address || s.sadd || s.saddress) !== '');
    console.log(`  - ${reg.label}: ${list.length} official outlets`);
    let seq = 0;
    for (const s of list) {
      seq++;
      const name = cleanText(s.storeName || s.name);
      const address = cleanText(s.address || s.sadd || s.saddress);
      const coords = parseEmbedCoords(s.gmap);
      const { city, state } = inferCityAndState(reg, name, address);
      const format = inferFormat(name, address);
      rawStores.push({
        store_code: `CB-${reg.prefix}-${String(seq).padStart(3, '0')}`,
        slug: cleanText(s.slug),
        name,
        short_name: shortOutletName(name),
        region: reg.label,
        city,
        state,
        format,
        address,
        official_map_url: cleanText(s.mapUrl || s.get_dir_map) || null,
        embed_lat: coords.lat,
        embed_lng: coords.lng,
      });
    }
  }

  console.log(`\n[1-scrape-stores] Enriching ${rawStores.length} outlets via Google Places API (New)...`);
  const enriched = await runPool(rawStores, 8, async (store) => enrichStore(store));

  // Deduplicate by place_id (if two official entries resolve to the exact same Google Maps listing)
  const seenPlaceIds = new Map();
  const activeStores = [];
  const closedStores = [];
  const unmatchedStores = [];
  const duplicateStores = [];

  for (const s of enriched) {
    const { embed_lat, embed_lng, official_map_url, ...cleanStore } = s;
    if (cleanStore.business_status === 'CLOSED_PERMANENTLY') {
      closedStores.push(cleanStore);
      continue;
    }
    if (!cleanStore.place_id) {
      unmatchedStores.push(cleanStore);
      continue;
    }
    if (seenPlaceIds.has(cleanStore.place_id)) {
      duplicateStores.push({ ...cleanStore, duplicate_of: seenPlaceIds.get(cleanStore.place_id) });
      continue;
    }
    seenPlaceIds.set(cleanStore.place_id, cleanStore.store_code);
    activeStores.push(cleanStore);
  }

  // Sort deterministically by region, city, store_code
  activeStores.sort((a, b) => a.region.localeCompare(b.region) || a.city.localeCompare(b.city) || a.store_code.localeCompare(b.store_code));

  const ratedStores = activeStores.filter((s) => typeof s.google_rating === 'number');
  const totalReviews = ratedStores.reduce((acc, s) => acc + (s.google_review_count || 0), 0);
  const weightedSum = ratedStores.reduce((acc, s) => acc + s.google_rating * (s.google_review_count || 0), 0);
  const weightedMean = totalReviews ? Number((weightedSum / totalReviews).toFixed(3)) : null;

  const byRegion = {};
  for (const s of activeStores) {
    byRegion[s.region] = (byRegion[s.region] || 0) + 1;
  }
  const byFormat = {};
  for (const s of activeStores) {
    byFormat[s.format] = (byFormat[s.format] || 0) + 1;
  }

  const payload = {
    meta: {
      snapshot_date: SNAPSHOT_DATE,
      pulled_at: new Date().toISOString(),
      source: 'Official californiaburrito.in/getLocation.php + Google Places API (New)',
      official_listed_count: rawStores.length,
      active_matched_stores: activeStores.length,
      rated_stores: ratedStores.length,
      closed_permanently_count: closedStores.length,
      unmatched_count: unmatchedStores.length,
      duplicate_place_id_count: duplicateStores.length,
      total_lifetime_reviews: totalReviews,
      weighted_lifetime_rating: weightedMean,
      by_region: byRegion,
      by_format: byFormat,
    },
    stores: activeStores,
    excluded: {
      closed_permanently: closedStores,
      unmatched: unmatchedStores,
      duplicates: duplicateStores,
    },
  };

  fs.writeFileSync(path.join(SNAPSHOTS_DIR, `stores-${SNAPSHOT_DATE}.json`), JSON.stringify(payload, null, 2));
  fs.writeFileSync(path.join(DATA_DIR, 'stores-latest.json'), JSON.stringify(payload, null, 2));

  console.log('\n[1-scrape-stores] Done!');
  console.log(`  - Official listed: ${rawStores.length}`);
  console.log(`  - Active matched stores: ${activeStores.length} (${ratedStores.length} rated)`);
  console.log(`  - Excluded: ${closedStores.length} permanently closed, ${duplicateStores.length} duplicate place_id, ${unmatchedStores.length} unmatched`);
  console.log(`  - Lifetime reviews: ${totalReviews.toLocaleString()} | Weighted rating: ${weightedMean}★`);
  console.log('  - By region:', byRegion);
  console.log('  - By format:', byFormat);
  if (unmatchedStores.length) {
    console.log('  - Unmatched outlets:', unmatchedStores.map((u) => `${u.store_code} (${u.name})`));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
