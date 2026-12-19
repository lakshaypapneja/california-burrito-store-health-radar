# California Burrito — Store Health Radar (130-Outlet 90-Day Audit)

An independent public-data **90-day store health & CX audit** across **all 130 active California Burrito India outlets** (6 regions, 11 cities, 7 states, **92,447 lifetime Google Maps reviews**) paired with **1,993 newest 90-day chronological Google Maps reviews** (since `2026-09-20`, 130/130 stores covered, avg 15.3/store) pulled via Apify (`compass/google-maps-reviews-scraper`, `reviewsSort="newest"`, `personalData=false`).

Zero build step, zero backend, zero synthetic data — hosted on GitHub Pages.

**Live Dashboard:** https://lakshaypapneja.github.io/california-burrito-store-health-radar/

> **Disclaimer:** Independent public-data audit built by Lakshay Papneja (`lakshaypapneja6@gmail.com`). Not affiliated with, sponsored by, or endorsed by Burrito Restaurants Pvt. Ltd. (California Burrito). Zero reviewer names, user IDs, profile URLs, avatars, or personal identifiers are stored.

## Core Finding — "ITPL Whitefield (3.13★) & Brookefield (3.07★) Are Bleeding in the Last 90 Days — While Bengaluru Runs 17.8% Severe 1–2★ Reviews" (`2026-12-19`)

- **Monday-Morning Outliers Hiding Behind Lifetime Ratings:** Several high-volume outlets are slipping sharply in the last 90 days despite healthy lifetime scores:
  - **ITPL Whitefield (Bengaluru):** **3.13★** over the last 90 days (**7/15 = 47%** severe 1–2★) behind a **4.2★ lifetime rating** (1,422 reviews).
  - **Brookefield (Bengaluru):** **3.07★** over the last 90 days (**6/15 = 40%** 1–2★) behind a **4.3★ lifetime rating** (340 reviews).
  - **Embassy Tech Village (Bengaluru):** **3.50★** over the last 90 days (**5/14 = 36%** 1–2★) on top of an already broken **3.8★ lifetime rating** (786 reviews).
  - **Ashoka Mall (Hyderabad, 3.40★ 90d vs 4.4★ life)**, **Kamala Nagar (Delhi NCR, 3.47★ 90d vs 4.3★ life)**, **Kanakpura (Bengaluru, 3.47★ 90d vs 4.5★ life)**, and **Porur (Chennai, 3.50★ 90d vs 4.4★ life)**.
- **Defensible 90-Day Regional Spread (0.37★–0.68★):** Over the last 90 days, **Bengaluru averages 4.15★ (n=791, 17.8% severe 1–2★)** — trailing **Delhi NCR (4.52★, n=450, 10.7% 1–2★)** by **0.37★**, **Pune (4.57★, n=120, 8.3% 1–2★)** by **0.42★**, and **Mumbai (4.83★, n=30, 3.3% 1–2★)** by **0.68★**. On lifetime ratings, Bengaluru holds **all 5 sub-4.2★ stores** while all 78 expansion outlets have zero.
- **42.8% of Severe 1–2★ Complaints Go Unanswered:** Across 269 severe 1–2★ reviews in the last 90 days, management replied to **154 (57.2%)** — leaving **115 severe complaints completely unanswered** (including 63/141 in Bengaluru and 8/10 in Pune).
- **Service Failure + Margin Trade-Off (n=236 Written 90-Day 1–3★ Complaints, 77.1% Tagged):**
  1. **Staff Attitude & Service Speed:** `n=103` (**43.6%** of written 1–3★; 94 severe 1–2★) — a store-floor service problem
  2. **Portion Skimping & Value:** `n=49` (**20.8%**; 45 severe 1–2★) — a deliberate margin/scooping trade-off
  3. **Packaging & Delivery Friction:** `n=36` (**15.3%**; 34 severe 1–2★)
  4. **Freshness, Taste & Prep Quality:** `n=31` (**13.1%**; 29 severe 1–2★)
  5. **Hygiene & Veg/Non-Veg Mix-Up:** `n=25` (**10.6%**; 23 severe 1–2★)
  6. **Missing / Wrong Items & Toppings:** `n=14` (**5.9%**; 14 severe 1–2★)
  7. **Seating, Ambience & Campus Access:** `n=10` (**4.2%**; 8 severe 1–2★)
- **54.6% Low-Effort 5★ Noise:** Out of 1,993 newest 90-day reviews, **661 5★ reviews are blank** and **428 are ≤5 words** (1,089 total = **54.6%**), masking the **13.5% severe 1–2★ rate**.
- **Methodological Rigor (Visible in Dashboard & README):** Newest-first per-store caps (`maxReviews=15` for 115 stores, `20` for 15 probe stores; avg 15.3/store) mean weekly trendlines are intentionally excluded to avoid cap-compression artefacts, and theme shares are aggregated to **Region & Format** rather than per-store percentages.

## Data Pipeline

```bash
node --env-file=.env scripts/1-scrape-stores.mjs
node --env-file=.env scripts/2-scrape-apify-90d.mjs
node scripts/3-tag-and-compute.mjs
node scripts/4-verify-privacy-and-data.mjs
```
