# California Burrito — Store Health Radar (130-Outlet 90-Day Audit)

An independent public-data **90-day store health & CX audit** across **all 130 active California Burrito India outlets** (6 regions, 11 cities, 7 states, **92,447 lifetime Google Maps reviews**) paired with **1,993 newest 90-day chronological Google Maps reviews** (since `2026-09-20`, 130/130 stores covered, **capped at 15 newest reviews per store** and 20/store on 15 probe stores) pulled via Apify (`compass/google-maps-reviews-scraper`, `reviewsSort="newest"`, `personalData=false`).

Zero build step, zero backend, zero synthetic data — hosted on GitHub Pages.

**Live Dashboard:** https://lakshaypapneja.github.io/california-burrito-store-health-radar/

> **Disclaimer:** Independent public-data audit built by Lakshay Papneja (`lakshaypapneja6@gmail.com`). Not affiliated with, sponsored by, or endorsed by Burrito Restaurants Pvt. Ltd. (California Burrito). Zero reviewer names, user IDs, profile URLs, avatars, or personal identifiers are stored.

## Core Finding — "42.8% of Severe 1–2★ Reviews (115 of 269) Got Zero Management Reply — While Bengaluru Runs 17.8% Severe Complaints" (`2026-12-19`)

- **Cap-Independent CX Gap & Regional Reply Breakdown:** Across **269 severe 1–2★ reviews** in the last 90 days, management replied to **154 (57.2%)** — leaving **115 severe complaints (42.8%) completely unanswered**. Underneath that fleet figure, **Pune replies to just `2/10 = 20.0%`** across 8 outlets and 120 reviews (4 of 6 complaining Pune outlets at 0%), compared to **55.3%–71.9%** in every other region above 100 reviews (Chennai `71.9%`, Delhi NCR `60.4%`, Hyderabad `59.5%`, Bengaluru `55.3%`; excluding Mumbai's 2 outlets / 1 complaint at `0/1`). Neither figure depends on the 15-review per-store scrape cap.
- **Defensible 90-Day Regional Spread (`0.37★` on Well-Sampled Hubs):** Over the last 90 days, **Bengaluru averages 4.15★ (`52` outlets, `n=791`, `17.8%` severe 1–2★)** — trailing **Delhi NCR (4.52★, `29` outlets, `n=450`, `10.7%` 1–2★)** by **0.37★**, alongside **Pune (4.57★, `8` outlets, `n=120`, `8.3%`)** and **Mumbai (4.83★, `2` outlets, `n=30`)**. On lifetime ratings (92,447 reviews), Bengaluru holds **all 5 sub-4.2★ stores** while all 78 expansion outlets have zero.
- **Reproducible Tier Cut-Offs (All 17 Critical Outlets Shown in Watchlist):**
  - `Insufficient Recent Data`: `n < 10` recent 90-day reviews (`2` outlets: Pritech Park `n=1`, Goldman Sachs Campus `n=6`).
  - `Critical` (`n ≥ 10`, `17` outlets — all 17 shown in the Watchlist with zero truncation): `Lifetime ★ < 4.2` **OR** `90d Avg ≤ 3.60★` **OR** `90d 1–2★ Share ≥ 33.0%` *(note: Luxor Food Court, Bagmane Capital qualifies on `Lifetime 4.1★ < 4.2` alone despite only `1/15` recent 1–2★ reviews)*.
  - `Watch` (`n ≥ 10`, `31` outlets): `Lifetime ★ ≤ 4.3` **OR** `90d Avg ≤ 4.00★` **OR** `90d 1–2★ Share ≥ 20.0%`.
  - `Healthy` (`n ≥ 10`, `80` outlets): all remaining outlets.
- **Service Failure + Margin Trade-Off (`n=236` Written 90-Day 1–3★ Complaints, 77.1% Tagged):**
  1. **Staff Attitude & Service Speed:** `n=103` (**43.6%** of written 1–3★; 94 severe 1–2★) — a store-floor service problem
  2. **Portion Skimping & Value:** `n=49` (**20.8%**; 45 severe 1–2★) — a deliberate margin/scooping trade-off
  3. **Packaging & Delivery Friction:** `n=36` (**15.3%**; 34 severe 1–2★)
  4. **Freshness, Taste & Prep Quality:** `n=31` (**13.1%**; 29 severe 1–2★)
  5. **Hygiene & Veg/Non-Veg Mix-Up:** `n=25` (**10.6%**; 23 severe 1–2★)
  6. **Missing / Wrong Items & Toppings:** `n=14` (**5.9%**; 14 severe 1–2★)
  7. **Seating, Ambience & Campus Access:** `n=10` (**4.2%**; 8 severe 1–2★)
- **Inspection Watchlist (Two-Leg Signal, Prompt to Look — Not a Verdict):** Because each store's 90-day pull is **capped at 15 newest reviews** (20 on 15 probe stores), one review moves a store's 90-day average by ~0.2★. The dashboard's Watchlist pairs **Lifetime ★ (full review count)** with **90-Day Δ vs. Lifetime** — surfacing well-sampled lifetime laggards like **Embassy Tech Village (3.8★ across 786 lifetime reviews; 3.50★ on `n=14` 90d)** alongside outlets showing steep 90-day drops such as **ITPL Whitefield (4.2★ across 1,422 life reviews; 3.13★ on `n=15`, `-1.07★` Δ)** and **Brookefield (4.3★ across 340 life reviews; 3.07★ on `n=15`, `-1.23★` Δ)** — explicitly framed as a prompt to inspect rather than a final single-sample verdict.
- **54.6% of All Reviews Are Low-Effort 5★ Noise:** Out of 1,993 newest 90-day reviews, **661 5★ reviews are blank** and **428 are ≤5 words** (1,089 total = **54.6% of all reviews**), masking the **13.5% severe 1–2★ rate**.
- **Methodological Rigor (Visible in Dashboard & README):** Newest-first per-store scraping is **capped at 15/store** (20 on 15 probe stores) — not natural quarterly review volume. Weekly trendlines are intentionally excluded to avoid cap-compression artefacts, and theme shares are aggregated to **Region & Format** rather than per-store percentages.

## Data Pipeline

```bash
node --env-file=.env scripts/1-scrape-stores.mjs
node --env-file=.env scripts/2-scrape-apify-90d.mjs
node scripts/3-tag-and-compute.mjs
node scripts/4-verify-privacy-and-data.mjs
```
