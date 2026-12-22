# California Burrito — Store Health Radar (130-Outlet 90-Day Audit)

An independent public-data **90-day store health & CX audit** across **all 130 active California Burrito India outlets** (6 regions, 11 cities, 7 states, **92,447 lifetime Google Maps reviews**) paired with **8,620 chronological 90-day Google Maps reviews** (since `2026-09-23`, 130/130 stores covered, avg **66.3/store** — **124/130 stores 100% uncapped**, 6 highest-volume stores capped at 150–300) pulled via Apify (`compass/google-maps-reviews-scraper`, `reviewsSort="newest"`, `personalData=false`).

Zero build step, zero backend, zero synthetic data — hosted on GitHub Pages.

**Live Dashboard:** https://lakshaypapneja.github.io/california-burrito-store-health-radar/

> **Disclaimer:** Independent public-data audit built by Lakshay Papneja (`lakshaypapneja6@gmail.com`). Not affiliated with, sponsored by, or endorsed by Burrito Restaurants Pvt. Ltd. (California Burrito). Zero reviewer names, user IDs, profile URLs, avatars, or personal identifiers are stored.

## Core Finding — "43.2% of Severe 1–2★ Reviews (377 of 873) Got Zero Management Reply — While Bengaluru Runs 14.5% Severe Complaints" (`2026-12-22`)

- **Fleet-Wide & Maharashtra Owner Reply Blind Spot:** Across **873 severe 1–2★ reviews** in the last 90 days, management replied to **496 (56.8%)** — leaving **377 severe complaints (43.2%) completely unanswered**. **Pune (`6/39 = 15.4%` across 585 reviews)** and **Mumbai (`0/14 = 0.0%` across 224 reviews)** trail **Bengaluru (`60.2%`), Hyderabad (`60.2%`), Delhi NCR (`59.0%`), and Chennai (`57.9%`)** by >42 percentage points.
- **0.42★ Regional Gap on Large Samples:** Over the last 90 days, **Bengaluru averages 4.29★ (`52` outlets, `n=3,361`, `14.5%` severe 1–2★)** — trailing **Delhi NCR (4.71★, `29` outlets, `n=2,281`, `6.1%` 1–2★)** by **0.42★**, with **2.4× the severe complaint rate**.
- **Reproducible Tier Cut-Offs (All 8 Critical Outlets Shown in Watchlist):**
  - `Insufficient Recent Data`: `n < 10` recent 90-day reviews (`3` outlets: Tharamani `n=9`, Goldman Sachs Campus `n=6`, Pritech Park `n=1`).
  - `Critical` (`n ≥ 10`, `8` outlets — all 8 shown in the Watchlist): `Lifetime ★ < 4.2` **OR** `90d Avg ≤ 3.60★` **OR** `90d 1–2★ Share ≥ 33.0%` — led by **Banashankari (`3.89★`, `n=121`, `0/28` replied)**, **Arekere Bannerghatta (`3.48★`, `n=73`, `-0.82★` Δ)**, **Ashoka Mall (`3.46★`, `n=28`, `-0.94★` Δ)**, **Inorbit Mall (`3.55★`, `n=22`)**, **Porur (`3.42★`, `n=19`)**, **Embassy Tech Village (`3.69★`, `n=13`, `3.8★` lifetime)**, **GSM Mall Miyapur (`3.64★`, `n=14`)**, and **Luxor Food Court, Bagmane Capital (`4.10★`, `n=20`)**.
  - `Watch` (`n ≥ 10`, `27` outlets): `Lifetime ★ ≤ 4.3` **OR** `90d Avg ≤ 4.00★` **OR** `90d 1–2★ Share ≥ 20.0%`.
  - `Healthy` (`n ≥ 10`, `92` outlets): all remaining outlets.
- **Service Failure + Margin Trade-Off (`n=746` Written 90-Day 1–3★ Complaints, 73.6% Tagged):**
  1. **Staff Attitude & Service Speed:** `n=285` (**38.2%**; 258 severe 1–2★) — top keywords: `staff / rude` (`n=206`), `slow service / wait` (`n=72`)
  2. **Portion Skimping & Value:** `n=146` (**19.6%**; 125 severe 1–2★) — top keywords: `less quantity / portion` (`n=124`), `overpriced / value` (`n=25`)
  3. **Packaging & Delivery Friction:** `n=118` (**15.8%**; 107 severe 1–2★) — top keyword: `swiggy / zomato / delivery` (`n=107`)
  4. **Freshness, Taste & Prep Quality:** `n=98` (**13.1%**; 91 severe 1–2★) — top keywords: `stale / spoiled` (`n=48`), `bad taste / bland` (`n=26`), `cold / soggy / dry` (`n=21`)
  5. **Hygiene & Veg/Non-Veg Mix-Up:** `n=76` (**10.2%**; 69 severe 1–2★) — top keyword: `hygiene / dirty / pest` (`n=56`)
  6. **Missing / Wrong Items & Toppings:** `n=45` (**6.0%**; 41 severe 1–2★)
  7. **Seating, Ambience & Campus Access:** `n=28` (**3.8%**; 19 severe 1–2★)
  8. **Ingredient Stockouts & Menu Changes:** `n=11` (**1.5%**; 11 severe 1–2★)

## Data Pipeline

```bash
node --env-file=.env scripts/1-scrape-stores.mjs
node --env-file=.env scripts/2-scrape-apify-90d.mjs
node scripts/3-tag-and-compute.mjs
node scripts/4-verify-privacy-and-data.mjs
```
