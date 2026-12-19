# California Burrito — Store Health Radar (130-Outlet Census)

An independent public-data **store health & CX diagnostic audit** across **all 130 active California Burrito India outlets** (6 regions, 11 cities, 7 states, **92,447 lifetime Google Maps reviews**) paired with **650 Google Places API v1 featured reviews** (5 per store, 100% fleet coverage).

Zero build step, zero backend, zero synthetic data — hosted on GitHub Pages.

**Live Dashboard:** https://lakshaypapneja.github.io/california-burrito-store-health-radar/

> **Disclaimer:** Independent public-data audit built by Lakshay Papneja (`lakshaypapneja6@gmail.com`). Not affiliated with, sponsored by, or endorsed by Burrito Restaurants Pvt. Ltd. (California Burrito). Zero reviewer names, user IDs, profile URLs, avatars, or personal identifiers are stored.

## Core Finding — "Embassy Tech Village Sits at 3.8★ (786 Reviews) — and Bengaluru Holds All 5 Sub-4.2★ Outlets" (`2026-12-19`)

- **Actionable Outlier & Single-City Concentration:** Across all **130 active outlets** (92,447 lifetime reviews, 4.45★ fleet weighted), **100% of sub-4.2★ outlets (5/5)** and **100% of sub-4.0★ outlets (3/3)** sit in **Bengaluru**, while all **78 expansion outlets** across Delhi NCR, Hyderabad, Chennai, Pune, and Mumbai have **zero stores below 4.2★**. The sharpest Monday-morning intervention target is **Embassy Tech Village (3.8★ across 786 reviews)**, alongside **Banashankari (3.8★, 118 reviews)**, **Goldman Sachs Campus (3.9★, 21 reviews)**, and **Luxor Food Court, Bagmane Capital (4.1★, 37 reviews)**.
- **Defensible Regional Spread (0.33★):** **Mumbai (4.72★, 2 stores)** and **Delhi NCR (4.61★, 29 stores)** sit **0.33★** and **0.22★** above **Bengaluru (4.39★, 52 stores)**—with **Pune (4.60★)**, **Hyderabad (4.51★)**, and **Chennai (4.45★)** all ahead of the HQ market. Three of the five sub-4.2★ stores are Bengaluru Tech Park / Campus outlets.
- **Service Failure + Margin Trade-Off (n=201 Low-Star Featured Reviews across 130 Stores, Avg 1.5/Store, 86.6% Tagged):**
  1. **Staff Attitude & Service Speed:** `n=99` (49.3% of 1–3★ reviews; 84 severe 1–2★) — a store-floor service execution problem
  2. **Portion Skimping & Value:** `n=69` (34.3%; 56 severe 1–2★) — a deliberate margin/scooping trade-off
  3. **Freshness, Taste & Prep Quality:** `n=42` (20.9%; 37 severe 1–2★)
  4. **Packaging & Delivery Friction:** `n=40` (19.9%; 36 severe 1–2★)
  5. **Hygiene & Veg/Non-Veg Mix-Up:** `n=33` (16.4%; 30 severe 1–2★)
  6. **Missing / Wrong Items & Toppings:** `n=22` (10.9%; 17 severe 1–2★)
  7. **Seating, Ambience & Campus Access:** `n=12` (6.0%; 8 severe 1–2★)
  8. **Ingredient Stockouts & Menu Changes:** `n=9` (4.5%; 6 severe 1–2★)
- **Methodological Transparency (Visible in Dashboard & README):** Store ratings and review counts reflect a 100% live census via Google Places API (New). Written review text uses Google Places v1 **relevance-ranked featured reviews** (5/store = 650 reviews; `n=201` low-star, averaging **1.5 low-star reviews per store**)—not a random or chronological 90-day scrape. Because per-store theme percentages on 1–2 reviews would be noise, theme breakdowns are aggregated strictly to **Region** and **Format**.

## Data Pipeline

```bash
node --env-file=.env scripts/1-scrape-stores.mjs
node --env-file=.env scripts/2-fetch-places-reviews.mjs
node scripts/3-tag-and-compute.mjs
node scripts/4-verify-privacy-and-data.mjs
```
