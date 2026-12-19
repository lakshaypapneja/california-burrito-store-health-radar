#!/usr/bin/env node
/**
 * 2-fetch-places-reviews.mjs
 * Fetches Google Places API (New) reviews (up to 5 featured reviews per store)
 * across 100% of active California Burrito India stores (130 stores).
 *
 * Privacy:
 *  - Strips all reviewer-identifying fields (authorAttribution, displayName,
 *    uri, photoUri) immediately upon ingestion. Zero reviewer PII is saved.
 *
 * Usage:
 *   node --env-file=.env scripts/2-fetch-places-reviews.mjs
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');
const SNAPSHOTS_DIR = path.join(DATA_DIR, 'snapshots');
fs.mkdirSync(SNAPSHOTS_DIR, { recursive: true });

const SNAPSHOT_DATE = process.env.SNAPSHOT_DATE || new Date().toISOString().slice(0, 10);
const GOOGLE_KEY = (process.env.GOOGLE_PLACES_API_KEY || '').trim();

function makeReviewHash(storeCode, publishTime, rating, text) {
  const h = crypto.createHash('sha256');
  h.update(`${storeCode}|${publishTime || ''}|${rating ?? ''}|${(text || '').slice(0, 120)}`);
  return h.digest('hex').slice(0, 16);
}

async function fetchWithRetry(url, opts = {}, retries = 3) {
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(20000) });
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 700 * (i + 1)));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 700 * (i + 1)));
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

async function fetchStoreReviews(store) {
  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(store.place_id)}`;
  const res = await fetchWithRetry(url, {
    headers: {
      'X-Goog-Api-Key': GOOGLE_KEY,
      'X-Goog-FieldMask': 'id,reviews',
    },
  });
  if (!res.ok) {
    return { store_code: store.store_code, ok: false, status: res.status, reviews: [] };
  }
  const data = await res.json();
  const rawReviews = Array.isArray(data.reviews) ? data.reviews : [];
  const clean = rawReviews
    .filter((r) => typeof r.rating === 'number')
    .map((r) => {
      const text = String(r.text?.text || r.originalText?.text || '').replace(/\s+/g, ' ').trim();
      const publishedAt = r.publishTime || null;
      const rating = r.rating;
      return {
        review_hash: makeReviewHash(store.store_code, publishedAt, rating, text),
        store_code: store.store_code,
        place_id: store.place_id,
        rating,
        published_at: publishedAt,
        text,
        language: r.text?.languageCode || r.originalText?.languageCode || 'en',
        source: 'google_places_v1_featured',
      };
    });
  return { store_code: store.store_code, ok: true, status: 200, reviews: clean };
}

async function main() {
  if (!GOOGLE_KEY) {
    console.error('Error: GOOGLE_PLACES_API_KEY required in .env');
    process.exit(1);
  }

  const storesPayload = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'stores-latest.json'), 'utf8'));
  const stores = (storesPayload.stores || []).filter((s) => s.place_id);

  console.log(`[2-fetch-places-reviews] Fetching Google Places v1 featured reviews across ${stores.length} stores...`);
  const results = await runPool(stores, 10, fetchStoreReviews);

  const seen = new Set();
  const allReviews = [];
  let okStores = 0;
  let storesWithReviews = 0;
  for (const r of results) {
    if (r.ok) okStores++;
    if (r.reviews.length > 0) storesWithReviews++;
    for (const rev of r.reviews) {
      if (!seen.has(rev.review_hash)) {
        seen.add(rev.review_hash);
        allReviews.push(rev);
      }
    }
  }

  const low12 = allReviews.filter((r) => r.rating <= 2).length;
  const low13 = allReviews.filter((r) => r.rating <= 3).length;
  const withText = allReviews.filter((r) => r.text.length >= 15).length;

  const payload = {
    meta: {
      snapshot_date: SNAPSHOT_DATE,
      pulled_at: new Date().toISOString(),
      source: 'Google Places API (New) v1 featured reviews (up to 5/store, zero reviewer PII)',
      target_stores: stores.length,
      fetched_stores: okStores,
      stores_with_reviews: storesWithReviews,
      total_reviews: allReviews.length,
      reviews_with_text: withText,
      low12_count: low12,
      low13_count: low13,
    },
    reviews: allReviews,
  };

  fs.writeFileSync(path.join(SNAPSHOTS_DIR, `reviews-places-${SNAPSHOT_DATE}.json`), JSON.stringify(payload));
  fs.writeFileSync(path.join(DATA_DIR, 'reviews-latest.json'), JSON.stringify(payload));

  console.log(`\n[2-fetch-places-reviews] Done!`);
  console.log(`  - Stores fetched: ${okStores}/${stores.length} (${storesWithReviews} with >=1 review)`);
  console.log(`  - Total unique reviews: ${allReviews.length} (${withText} with >=15 chars text)`);
  console.log(`  - Low-star diagnostic corpus: ${low13} reviews <=3★ (${low12} reviews 1–2★)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
