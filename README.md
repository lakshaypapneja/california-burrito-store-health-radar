# California Burrito — Store Health Radar (130-Outlet Census)

An independent public-data **store health & CX diagnostic audit** across **all 130 active California Burrito India outlets** (6 regions, 11 cities, 7 states, **92,447 lifetime Google Maps reviews**) paired with **650 Google Places API v1 featured reviews** (5 per store, 100% fleet coverage).

Zero build step, zero backend, zero synthetic data — hosted on GitHub Pages.

**Live Dashboard:** https://lakshaypapneja.github.io/california-burrito-store-health-radar/

> **Disclaimer:** Independent public-data audit built by Lakshay Papneja (`lakshaypapneja6@gmail.com`). Not affiliated with, sponsored by, or endorsed by Burrito Restaurants Pvt. Ltd. (California Burrito). Zero reviewer names, user IDs, profile URLs, avatars, or personal identifiers are stored.

## Core Finding — "Your 4.45★ Brand Rating Hides Home-Market & Tech-Park Drift" (`2026-12-19`)

- **Home-Market Fatigue (Bengaluru vs. Expansion):** California Burrito's **130 active outlets** hold a **4.45★ weighted lifetime rating** (median **4.5★**), but **Bengaluru (52 outlets, 51,695 reviews — 55.9% of all lifetime volume)** is the lowest-rated region at **4.39★** and holds **100% of all outlets below 4.2★ (5/5)** and **100% below 4.0★ (3/3)**. By contrast, newer expansion markets outperform with zero sub-4.2★ stores: **Mumbai (4.72★)**, **Delhi NCR (4.61★, 29 stores)**, **Pune (4.60★, 8 stores)**, **Hyderabad (4.51★, 22 stores)**, and **Chennai (4.45★, 17 stores)**.
- **Outlet Format Gap:** **Tech Park / Campus outlets (20 stores, 17,004 reviews)** average **4.38★** — trailing **High Street / Standalone (4.45★, 72 stores)** and **Mall / Food Court (4.53★, 38 stores, 0 below 4.2★)** by **0.15★**. Three of the five sub-4.2★ outlets are Bengaluru tech-park sites (`Embassy Tech Village` 3.8★ across 786 reviews, `Goldman Sachs Campus` 3.9★, `Luxor Food Court, Bagmane Capital` 4.1★).
- **Operational Failure Taxonomy (201 Low-Star Featured Reviews across 130 Stores, 86.6% Tagged):**
  1. **Staff Attitude & Service Speed:** `n=99` (49.3% of 1–3★ reviews; 84 severe 1–2★)
  2. **Portion Skimping & Value:** `n=69` (34.3%; 56 severe 1–2★)
  3. **Freshness, Taste & Prep Quality:** `n=42` (20.9%; 37 severe 1–2★)
  4. **Packaging & Delivery Friction:** `n=40` (19.9%; 36 severe 1–2★)
  5. **Hygiene & Veg/Non-Veg Mix-Up:** `n=33` (16.4%; 30 severe 1–2★)
  6. **Missing / Wrong Items & Toppings:** `n=22` (10.9%; 17 severe 1–2★)
  7. **Seating, Ambience & Campus Access:** `n=12` (6.0%; 8 severe 1–2★)
  8. **Ingredient Stockouts & Menu Changes:** `n=9` (4.5%; 6 severe 1–2★)
- **Methodological Transparency:** Store ratings and review counts reflect a 100% live census via Google Places API (New). Written review text uses Google Places v1 featured reviews (5/store across all 130 outlets), clearly labelled as featured diagnostic signal rather than a chronological random sample.

## Data Pipeline

```bash
node --env-file=.env scripts/1-scrape-stores.mjs
node --env-file=.env scripts/2-fetch-places-reviews.mjs
node scripts/3-tag-and-compute.mjs
node scripts/4-verify-privacy-and-data.mjs
```
