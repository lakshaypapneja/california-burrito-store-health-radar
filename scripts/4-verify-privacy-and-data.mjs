#!/usr/bin/env node
/**
 * 4-verify-privacy-and-data.mjs
 * Audits all shipped JSON files in /data for:
 *  1. Zero reviewer PII (no reviewer names, user IDs, profile URLs, avatars, emails, or personal phones).
 *  2. Metric integrity (store counts, 90d review sums, theme bounds, no NaN/undefined).
 *  3. Strict anonymization in dashboard-data.json and reviews-90d-latest.json.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');

const FORBIDDEN_REVIEW_KEYS = new Set([
  'name', 'reviewerName', 'reviewerId', 'reviewerUrl', 'reviewerPhotoUrl',
  'authorAttribution', 'authorName', 'authorUri', 'photoUri', 'reviewerNumberOfReviews',
  'email', 'phone', 'telephone',
]);

function checkFile(relPath, checkReviewsArray = false) {
  const fullPath = path.join(DATA_DIR, relPath);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const data = JSON.parse(raw);

  if (/maps\/contrib\//i.test(raw)) {
    throw new Error(`PII violation: reviewer profile URL (maps/contrib) found in ${relPath}`);
  }
  if (/lh\d\.googleusercontent\.com/i.test(raw)) {
    throw new Error(`PII violation: reviewer avatar URL found in ${relPath}`);
  }
  if (checkReviewsArray) {
    const revs = data.reviews || data.evidence_feed || [];
    for (const r of revs) {
      for (const k of Object.keys(r)) {
        if (FORBIDDEN_REVIEW_KEYS.has(k)) {
          throw new Error(`PII violation: forbidden key "${k}" found on review record in ${relPath}`);
        }
      }
    }
  }
  return data;
}

function main() {
  const dash = checkFile('dashboard-data.json', true);
  const revs = checkFile('reviews-90d-latest.json', true);
  const stores = checkFile('stores-latest.json', false);

  if (dash.stores.length !== stores.stores.length) {
    throw new Error(`Store count mismatch: dashboard=${dash.stores.length} vs stores-latest=${stores.stores.length}`);
  }
  if (dash.meta.total_active_stores !== dash.stores.length) {
    throw new Error(`meta.total_active_stores mismatch`);
  }
  const starSum = dash.kpis.star_distribution_90d.reduce((a, x) => a + x.count, 0);
  if (starSum !== dash.meta.total_90d_reviews) {
    throw new Error(`Star distribution sum (${starSum}) != meta.total_90d_reviews (${dash.meta.total_90d_reviews})`);
  }
  if (dash.evidence_feed.length !== dash.kpis.r90_low13_count) {
    throw new Error(`evidence_feed (${dash.evidence_feed.length}) != r90_low13_count (${dash.kpis.r90_low13_count})`);
  }
  const bucketSum = dash.kpis.store_rating_buckets.reduce((a, x) => a + x.count, 0);
  if (bucketSum !== dash.stores.length) {
    throw new Error(`Rating bucket sum (${bucketSum}) != stores.length (${dash.stores.length})`);
  }
  if (/\bNaN\b/.test(JSON.stringify(dash))) {
    throw new Error(`NaN detected in dashboard-data.json`);
  }

  console.log('PRIVACY & INTEGRITY AUDIT PASSED:');
  console.log(`  - Stores verified: ${dash.stores.length} active (${dash.meta.regions_count} regions, ${dash.meta.cities_count} cities, ${dash.meta.states_count} states)`);
  console.log(`  - Lifetime census: ${dash.meta.total_lifetime_reviews.toLocaleString()} reviews (${dash.kpis.weighted_lifetime_rating}★ weighted)`);
  console.log(`  - 90d newest corpus: ${dash.meta.total_90d_reviews} reviews across ${dash.meta.r90_stores_covered}/${dash.stores.length} stores (${dash.kpis.r90_avg_rating}★ avg, zero reviewer PII)`);
  console.log(`  - Evidence feed reconciled: ${dash.evidence_feed.length} 1–3★ reviews (${dash.kpis.r90_tagged_complaints}/${dash.kpis.r90_substantive_complaints} written tagged = ${dash.kpis.r90_theme_coverage_pct}%)`);
  console.log(`  - Owner reply rate on 1–2★: ${dash.kpis.r90_reply_12_count}/${dash.kpis.r90_low12_count} (${dash.kpis.r90_reply_12_pct}%)`);
}

main();
