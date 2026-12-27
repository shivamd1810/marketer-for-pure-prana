# Pure Prana — Meta Ads Operations Runbook & Creative-to-Landing SOP

> [!CAUTION]
> **STRICT LAUNCH GATE (ZERO LIVE SPEND BY DEFAULT):** This runbook is an operational blueprint. Every campaign row in [`meta_ads_stage1_import.csv`](./meta_ads_stage1_import.csv) is locked to `Campaign Status=PAUSED`. **Zero live Meta Ads spend, zero API calls, zero live deploys, and zero git pushes** occur until Shivam gives explicit approval after every pre-launch check below passes.

**Related sources of truth:**
- [`meta_ads_stage1_import.csv`](./meta_ads_stage1_import.csv) — 9 Stage 1 PAUSED ad rows (1-to-1 mapped to `/r/*` landing pages)
- [`MULTI_USE_CASE_TEST_MATRIX.md`](./MULTI_USE_CASE_TEST_MATRIX.md) — Extended 18-hook bank (backup creatives `G04–G06`, `P04–P06`, `L04–L06`)
- [`SAFE_VS_BANNED_WORDS.md`](./SAFE_VS_BANNED_WORDS.md) — DSHEA / FTC / Meta policy scrub list
- [`../CHECKOUT_COMPARISON.md`](../CHECKOUT_COMPARISON.md) — Verified unit economics, MCF `BLANK_BOX` costs, and Stripe checkout rationale

---

## 1. Locked Brand, Compliance & Pricing Guardrails

Apply to every ad, caption, video script, audio track, thumbnail, headline, filename, UTM, and pixel payload:

- **Brand Positioning:** Plant-Based Botanicals — **"Targeted Plant-Based Formulas. Every milligram on the label."**
- **Prohibited Brand Phrases:** **ZERO** `"Traditional Ayurveda"`, `"Crafted in Ayurveda"`, `"birthplace of Ayurveda"`, or `"Pure Prana Ayurvedic"`.
- **Medical / Drug Words:** **ZERO** `"medicine"`, `"cure"`, `"treat"`, `"heal"`, `"prevent"`, `"diagnose"` (outside the verbatim FDA DSHEA disclaimer).
- **Origin & Manufacturing:** Bold **`CRAFTED IN INDIA`** (imported finished and sealed for Himalayan Farms LLC, Spokane, WA). Never `"Made in USA"`, `"California facility"`, or unverified `"GMP-certified"`.
- **Pricing Display Rule:** Strictly **per capsule** (`$0.34–$0.41 / cap` on 60-day Sub tiers), **never** per day.
- **COA Policy (Email-Only):** Zero hosted COA PDFs or expiry dates on the site or in ads. Direct shoppers to email `hello@gopureprana.com` with the lot number on their bottle base.
- **Honest Packaging Footnote:** Whenever showing the deep-emerald collector's box in ads or thumbnails, include the footnote: *"Initial direct test orders ship in protective unbranded packaging."*
- **Zero Fabricated Proof / AI Avatars:** Zero fake reviews/star counts/customer counts, zero fake countdowns or scarcity, zero before/after body or skin splits, **zero synthetic AI avatars** (real humans + real sealed bottles only).
- **Strict Label Truth (All 5 SKUs):**
  - `B0DZ23LJGJ` (*Hormonal Balance*, lot `R25640`): **`Shatavari 300 mg` (10:1) + `Ashwagandha 150 mg` (20:1) ONLY.** Zero Tribulus, Ashoka, Lodhra, Guduchi, Chasteberry, Maca, DIM, or Black Cohosh.
  - `B0G3KDYKY4` (*Glutathione & Vegan Collagen Builder*, v2 lot `PPGC60-01`): `L-Glutathione (reduced) 500 mg`, `Prana Collagen Builder 500 mg` (pea protein isolate, brown rice protein, amla fruit, bamboo shoot, guava leaf, moringa leaf), `Biotin 2,500 mcg`, `Gotu Kola 200 mg`, `Hyaluronic Acid 120 mg`, `Vitamin C 180 mg`. Zero animal-derived collagen. Disclose `1–2 caps/day` (`30` full 2-cap servings; `60` days at 1 cap/day).
  - `B0G3P9BXHK` (*Bacopa (Brahmi) & Ashwagandha*): `Brahmi 250 mg`, `Shankhpushpi 250 mg`, `Jatamansi 250 mg`, `Ashwagandha 250 mg`, `Black Pepper 10 mg`. **NO gotu kola.**
  - `B0G3KFMQ42` (*Arjuna & Hawthorn*): 8 extracts (`Arjuna stem bark 400 mg`, `Beet Root 150 mg`, `Grape Seed 150 mg`, `Olive Leaf 100 mg`, `Hawthorn leaves & flowers 100 mg`, `Garlic 50 mg`, `Ginger 50 mg`, `Black Pepper 10 mg`). **NO CoQ10, omega-3, or blood-pressure / heart-disease claims.**
  - `B0G3KPT191` (*Elderberry & Giloy*): **9 botanicals** (*never* `"10 herbs"`): `Elderberry 150 mg`, `Giloy 150 mg`, `Neem 150 mg`, `Ashwagandha 150 mg`, `Tulsi 100 mg`, `Turmeric 100 mg`, `Ginger 100 mg`, `Cinnamon 100 mg`, `Black Pepper 10 mg`. **NO cold, flu, COVID, virus, infection, or inflammation claims.**
  - **Combined Ashwagandha Disclosure:** Always disclose **`400 mg/day`** in all three 3-bottle Trio boxes (`150 + 250 mg` on Glow; `250 + 150 mg` on Plant & Longevity). Duo totals: `150 mg/day` (Glow, Plant) and `250 mg/day` (Longevity).
- **Use-Case-Specific Scrubbing:**
  - **Use Case 2 (`plant-*`):** **ZERO hormone words** anywhere (`hormone*`, `shatavari`, `pms`, `cycle`).
  - **Use Case 3 (`longevity-*`):** Gender-neutral `35–65`, **ZERO** hormone words, blood-pressure / heart-disease / cholesterol / artery words, or cold / flu / COVID / inflammation words.
- **Verbatim FDA DSHEA Disclaimer** (must end every Primary Text, paired with `*` after every structure/function claim):
  > `*These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.`
- **Amazon Trademark Rule:** Plain text `"Amazon"` only in price comparisons (never use the Amazon smile/arrow logo).

---

## 2. Pre-Launch Event Tracking, CAPI & EMQ Verification

Run this entire checklist **before unpausing a single campaign**.

### 2.1 Code & Readiness Preflight
1. Run `npm --prefix website/site run readiness` and verify `PUBLIC_META_PIXEL_ID`, `META_CAPI_ACCESS_TOKEN`, `PUBLIC_GA4_MEASUREMENT_ID`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `MCF_DISPATCH_MODE` status.
2. Confirm `website/site/api/stripe-webhook.js` fires server-side CAPI on `checkout.session.completed` with SHA-256 hashed match parameters (`em`, `ph`, `fn`, `ln`, `ct`, `st`, `zp`, `country`), unhashed `fbp`/`fbc`, `client_ip_address`, `client_user_agent`, and `event_id` matching the browser event.
3. Confirm **zero health terms** appear in URLs, event names, `content_name`, `content_category`, or Stripe Checkout metadata (`content_category: "Daily Botanicals"`, neutral plan keys `glow_trio_sub`, `plant_trio_sub`, `longevity_trio_sub`, etc.).

### 2.2 Live Tracking Debugger (`?debug_tracking=1`)
Open a representative URL in both desktop Chrome and iOS Safari / mobile Chrome:
```text
https://gopureprana.com/r/glow-shelf/?utm_source=meta&utm_medium=paid_social&utm_campaign=pp_glow60_s1_d7&utm_content=g01_glow_shelf_vid&utm_term=broad_us_f25_55_glow&fbclid=TEST_FBCLID_123&debug_tracking=1
```
Verify every line in the on-screen Tracking Debugger panel:
- [ ] Captured & persisted (`localStorage` + `sessionStorage`, 30-day TTL): `utm_source=meta`, `utm_medium=paid_social`, `utm_campaign=pp_glow60_s1_d7`, `utm_content=g01_glow_shelf_vid`, `utm_term=broad_us_f25_55_glow`, `campaign_variant=glow-shelf`.
- [ ] First-party `_fbc` cookie/storage string generated in format `fb.1.<timestamp_ms>.TEST_FBCLID_123` (and `_fbp` populated when `PUBLIC_META_PIXEL_ID` is live).
- [ ] `PageView` and `ViewContent` fire with shared `event_id` across GA4 (`gtag`), browser Pixel (`fbq`), and `POST /api/meta-capi`.
- [ ] Selecting Trio/Duo or Sub/Once fires `Ritual_Selected`; clicking CTA fires `InitiateCheckout` with identical `event_id` and passes UTMs + `fbp` + `fbc` + `campaign_variant` into `POST /api/create-checkout-session`.
- [ ] On `/daily-glow-ritual/thank-you/?session_id=cs_test_...`, browser `Purchase` / GA4 `purchase` fires **once per `session_id`** (deduplicated against server-side CAPI `event_id`).
- [ ] Also smoke-test `/r/plant-capsules/?debug_tracking=1` (zero hormone words) and `/r/longevity-duo/?debug_tracking=1` (2-Bottle Duo `$45` pre-selected).
- [ ] Confirm `0` console errors and `0` 404s.

### 2.3 Meta Events Manager: `Purchase` vs. `Ritual_Confirmed` Fallback & `EMQ >= 6.0`
1. Open **Meta Events Manager -> Data Sources -> `[Pure Prana Pixel]` -> Settings & Diagnostics**.
2. Inspect for any **"Core Setup" / "Health & Wellness"** domain restriction banner.
3. Send a Stripe Test Mode checkout through the webhook and inspect the **Test Events** tab:
   - Confirm **Deduplicated** badge appears (browser + server events share identical `event_id`, counting `1` conversion, not `2`).
   - Confirm **Event Match Quality (EMQ) >= `6.0`** (target **`6.5–8.0`**) on `Purchase` / `Ritual_Confirmed` and **`>= 6.0`** on `InitiateCheckout`.
     - If EMQ `< 6.0`, inspect why `em`, `ph`, `fn`, `ln`, `zp`, `fbp`, or `fbc` is missing in the Stripe webhook payload before spending Dollar 1.
4. Select the exact optimization track:

| Events Manager Status | Primary Optimization Event | Fallback Event | Notes |
|---|---|---|---|
| **No Health & Wellness / Core Setup restriction** | **`Purchase`** *(default in CSV)* | `InitiateCheckout` *(temporary only if 0 purchases on low spend; never permanent)* | Best long-term Meta delivery signal |
| **Core Setup restriction active (blocks standard lower-funnel events)** | **`Ritual_Confirmed`** *(Custom Conversion mapped to server-side CAPI event)* | **`Ritual_Selected`** *(checkout intent)* | Verify Meta lets the ad set optimize on the Custom Conversion without pausing delivery. **NEVER** optimize for Link Clicks or Landing Page Views. |

5. Confirm **GA4 outbound `amazon_click`** tracking stays active (without overwriting inbound `utm_source=meta` attribution) so Meta-to-Amazon leakage is visible in Halo reporting.

---

## 3. Campaign Architecture: Stage 1 (ABO) -> Stage 2 (Winner Consolidation)

Hard cumulative ceiling across Stage 1 + Stage 2: **`$1,200–$1,500` Account Spending Limit**.

### 3.1 Why Stage 1 Uses 3 Separate ABO Campaigns (Not CBO)
With zero pixel history and 3 distinct audiences/use cases, CBO concentrates `75%+` of spend into whichever creative wins the cheapest early CPM — starving the other two use cases before they generate statistically usable checkout intent. **Stage 1 gives each use case its own fixed ABO campaign and spend limit.**

| Campaign Name | Use Case & Audience | Active Ads | Daily Budget | Campaign Spend Limit | Projected 7-Day Spend |
|---|---|---:|---:|---:|---:|
| **`pp_glow60_s1_d7`** | Balance, Glow & Calm · Broad US, Women `25–55+` | `3` (`G01`, `G02`, `G03`) | `$40/day` | **`$300`** *(target `$250–$300`)* | `$280` |
| **`pp_plant60_s1_d7`** | Vegan Beauty & Daily Defense · Broad US, Women `25–55+` *(ZERO hormone words)* | `3` (`P01`, `P02`, `P03`) | `$40/day` | **`$300`** *(target `$250–$300`)* | `$280` |
| **`pp_longevity60_s1_d7`** | Calm Focus & Daily Longevity · Broad US, **All Genders `35–65`** | `3` (`L01`, `L02`, `L03`) | `$32/day` | **`$250`** *(target `$200–$250`)* | `$224` |
| **Stage 1 Total** | **Days 1–7 Discovery** | **`9` ads** | **`$112/day`** | **`$850` max** *(floor `$600`)* | **`$784`** |

**Stage 1 Settings (All 3 Campaigns):**
- **Campaign Status on Import:** `PAUSED`
- **Objective:** `Sales` -> Website conversions
- **Budget Type:** Ad Set Budget (ABO — Advantage+ Campaign Budget **OFF**)
- **Bid Strategy:** `Highest volume` (no Cost Cap with zero pixel history)
- **Attribution Setting:** `7-day click, 1-day view`
- **Optimization Event:** `Purchase` (or `Ritual_Confirmed` if Diagnostics shows Core Setup restriction — **never** Link Clicks / LPV)
- **Location:** `United States` (People living in this location)
- **Detailed Targeting:** Broad (empty — let hooks and dedicated `/r/*` pages self-select)
- **Placements:** Feed (IG/FB), Reels (IG/FB), Stories (IG/FB). **Exclude Audience Network.**
- **Exclusions:** 180-day direct purchasers (`Purchase` / `Ritual_Confirmed` + SHA-256 hashed buyer email list if available).
- **Advantage+ Creative Enhancements:** **ALL OFF** — disable auto text rewrites, auto music overlays on voiced videos, image expansions, and carousel slide reordering (prevents Meta from injecting non-compliant claims or hiding footnotes).
- **Initial Launch Discipline:** Start with all 3 ads live inside each ABO ad set (`~$10.67–$13.33/ad/day`). Hold extended backup hooks (`G04–G06`, `P04–P06`, `L04–L06` from [`MULTI_USE_CASE_TEST_MATRIX.md`](./MULTI_USE_CASE_TEST_MATRIX.md)) ready for Day 4 swaps.

### 3.2 Stage 2 — Winner Consolidation (Days 8–14, `$600+`, Hard Cap `$1,200–$1,500`)
- **Pause the 2 losing Stage 1 campaigns completely** after Day 7 scoring.
- **Launch 1 consolidated campaign** on the **#1 winning use case ONLY**:
  - Campaign Name: `pp_<winner>_s2_d14` (e.g., `pp_plant60_s2_d14`)
  - **Budget:** `$85–$90/day` × 7 days (`$595–$630`), with Campaign Spending Limit set to **`min(650, 1500 - Stage_1_actual_spend)`** so cumulative spend **never exceeds `$1,500`**.
  - **Ad Set A (Prospecting — `80%–100%` of budget):** Winning demographic, excluding 180d purchasers + Stage 1 converters, excluding Audience Network. Run **4–5 ads**:
    - Top 2 Stage 1 winning hooks
    - 2–3 fresh **Trio vs. Duo** price/offer variants from the backup bank (`*04`, `*05`, `*06`)
  - **Ad Set B (Optional Warm RTG — max `$15/day` cap):** Activate **ONLY if** warm pool hits `>= 1,000` 50%+ video viewers **OR** `>= 250–300` `/r/*` visitors. Include 30d site visitors + 50%+ video viewers + IG/FB engagers; exclude 180d purchasers.
- **Unit Economics Reference (Pre-Ad Contribution Margin per [`CHECKOUT_COMPARISON.md`](../CHECKOUT_COMPARISON.md)):**
  - `glow_trio_sub` (`$69`, `$0.38/cap`): `$39.51–$41.38` (`57.3%–60.0%`) · `glow_duo_sub` (`$49`, `$0.41/cap`): `$29.35–$30.09`
  - `plant_trio_sub` (`$65`, `$0.36/cap`): `$36.25–$37.47` (`55.8%–57.6%`) · `plant_duo_sub` (`$45`, `$0.38/cap`): `$25.44–$26.18`
  - `longevity_trio_sub` (`$62`, `$0.34/cap`): `$34.01–$35.22` (`54.9%–56.8%`) · `longevity_duo_sub` (`$45`, `$0.38/cap`): `$26.09–$26.83`
  - *(Target Sub share >= 50%; One-Time tiers carry ~$7–$10 higher first-order contribution margin.)*

---

## 4. Complete 1-to-1 Creative-to-Landing URL & Neutral UTM Map

Every ad points directly to its dedicated `noindex` landing page (`/r/*`) configured in `website/site/src/data/campaigns.ts` with matching headline, proof strip, and pre-selected box/tier.

**Universal Meta URL Parameters field** (paste verbatim into every ad — keep Website URL clean):
```text
utm_source=meta&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&utm_term={{adset.name}}
```

| # | Campaign (`utm_campaign`) | Ad Set (`utm_term`) | Hook ID | Ad Name (`utm_content`) | Format | Pre-Selected Offer | Dedicated Landing Page URL |
|---:|---|---|---|---|---|---|---|
| 1 | `pp_glow60_s1_d7` | `broad_us_f25_55_glow` | `G01` | `g01_glow_shelf_vid` | `9:16 video` | Trio Sub `$69` (`$0.38/cap`) | `https://gopureprana.com/r/glow-shelf/` |
| 2 | `pp_glow60_s1_d7` | `broad_us_f25_55_glow` | `G02` | `g02_glow_label_vid` | `9:16 video` | Trio Sub `$69` (`$0.38/cap`) | `https://gopureprana.com/r/glow-label/` |
| 3 | `pp_glow60_s1_d7` | `broad_us_f25_55_glow` | `G03` | `g03_glow_duo_stat` | `4:5 static` | Duo Sub `$49` (`$0.41/cap`) | `https://gopureprana.com/r/glow-duo/` |
| 4 | `pp_plant60_s1_d7` | `broad_us_f25_55_plant` | `P01` | `p01_plant_capsules_vid` | `9:16 video` | Trio Sub `$65` (`$0.36/cap`) | `https://gopureprana.com/r/plant-capsules/` |
| 5 | `pp_plant60_s1_d7` | `broad_us_f25_55_plant` | `P02` | `p02_plant_label_stat` | `4:5 static` | Trio Sub `$65` (`$0.36/cap`) | `https://gopureprana.com/r/plant-label/` |
| 6 | `pp_plant60_s1_d7` | `broad_us_f25_55_plant` | `P03` | `p03_plant_duo_vid` | `9:16 video` | Duo Sub `$45` (`$0.38/cap`) | `https://gopureprana.com/r/plant-duo/` |
| 7 | `pp_longevity60_s1_d7` | `broad_us_all35_65_longevity` | `L01` | `l01_longevity_focus_vid` | `9:16 video` | Trio Sub `$62` (`$0.34/cap`) | `https://gopureprana.com/r/longevity-focus/` |
| 8 | `pp_longevity60_s1_d7` | `broad_us_all35_65_longevity` | `L02` | `l02_longevity_origin_car` | `1:1 carousel` | Trio Sub `$62` (`$0.34/cap`) | `https://gopureprana.com/r/longevity-origin/` |
| 9 | `pp_longevity60_s1_d7` | `broad_us_all35_65_longevity` | `L03` | `l03_longevity_duo_stat` | `4:5 static` | Duo Sub `$45` (`$0.38/cap`) | `https://gopureprana.com/r/longevity-duo/` |

> **Format Mix Across Stage 1:** `5` × `9:16 video`, `3` × `4:5 static`, `1` × `1:1 carousel` (with locked slide order on `L02`). Note: `L02` carousel filenames must stay neutral (`pp_l02_origin_s1_1x1.png` ... `pp_l02_origin_s5_1x1.png`).

---

## 5. Filming & Asset Production Checklist (Shivam / Real Creators Only)

> **Hard Production Rules:** Real humans + actual sealed Pure Prana bottles ONLY. **Zero synthetic AI avatars / AI voices. Zero before/after skin, hair, or body splits.**

### Shared Production Specs
- [ ] **Lighting & Audio:** Natural window light, clean quiet room, crisp voiceover (lapel mic or iPhone `12–18 in` away). No stock music overpowering speech.
- [ ] **Safe Zones:** Keep all burned-in text inside Meta's center safe zone (`9:16` Reels/Stories: leave top `14%`, bottom `35%`, and side `6%` clear of critical text/prices).
- [ ] **Exact Sealed Bottles Only:** Verify physical lot labels on camera:
  - `B0DZ23LJGJ` lot `R25640` (*Hormonal Balance*): do NOT show or read unverified legacy herbs (Tribulus/Ashoka/Lodhra/Guduchi).
  - `B0G3KDYKY4` v2 lot `PPGC60-01` (*Glutathione & Vegan Collagen Builder*): confirm v2 label facing lens.
  - `B0G3KPT191` (*Elderberry & Giloy*): cover/crop any legacy graphic saying `"10 herbs"` — printed Supplement Facts shows **9 botanicals**.
- [ ] **Packaging Honesty:** If filming or designing the deep-emerald collector's box mockup, overlay small legible footer text: `Initial direct test orders ship in protective unbranded packaging.`
- [ ] **Neutral Filenames:** Rename exports cleanly (`pp_g01_glow_shelf_9x16.mp4`, `pp_p02_plant_label_4x5.png`, etc.) — zero health words in filenames or SRT files.
- [ ] **On-Screen Compliance:** Show `CRAFTED IN INDIA`, per-capsule price (`$0.34–$0.41/cap`), and `*` after any structure/function claim. For `4:5` statics, include footer: `*FDA disclaimer in caption & site.`
- [ ] **SRT & Audio Lint:** Transcribe every spoken video to `.srt` and run the banned-word check (Section 7) before uploading to Meta.

### Per-Asset Shot List (All 9 Stage 1 Creatives)
- [ ] **`G01` (`pp_g01_glow_shelf_9x16.mp4`, 20–30s):** Real woman (25–50) clears 5–6 cluttered bottles off counter, lines up 3 sealed bottles (`Hormonal Balance`, `Glutathione & Vegan Collagen Builder`, `Bacopa`), turns briefly to label totals, ends on `$69 Trio · $0.38/cap · Crafted in India`.
- [ ] **`G02` (`pp_g02_glow_label_9x16.mp4`, 20–30s):** Shivam on camera holding sealed bottles close to lens, pointing out `Shatavari 300 mg + Ashwagandha 150 mg` (lot `R25640`), `400 mg/day` combined Ashwagandha math, and `CRAFTED IN INDIA` origin statement + email-only COA card.
- [ ] **`G03` (`pp_g03_glow_duo_stat_4x5.png`):** Clean cream/emerald editorial flat-lay of 2 bottles (`Hormonal Balance` + `Glutathione & Vegan Collagen Builder`): `$49 Duo Sub · $0.41/cap vs. $59.90 Amazon (plain text) · Save $10.90`.
- [ ] **`P01` (`pp_p01_plant_capsules_9x16.mp4`, 20–30s):** Real creator pushes aside a messy scoop/powder jar + sugar gummy jar, sets down 3 plant capsules + 3 sealed bottles (`Vegan Collagen Builder`, `Bacopa`, `Elderberry & Giloy`). **Zero hormone words in audio or captions.**
- [ ] **`P02` (`pp_p02_plant_label_stat_4x5.png`):** Dark-emerald ingredient breakdown card highlighting `L-Glutathione 500 mg` + all 6 plants inside `Prana Collagen Builder 500 mg` + `Biotin 2,500 mcg`, `Gotu Kola 200 mg`, `HA 120 mg`, `Vit C 180 mg`, plus Trio price `$65 ($0.36/cap)`. **Zero hormone words.**
- [ ] **`P03` (`pp_p03_plant_duo_vid_9x16.mp4`, 20–30s):** Morning sunlight desk shot with ceramic tray: 2 bottles (`Vegan Collagen Builder` + `Elderberry & Giloy` — explicitly `"9 botanicals"`), glass of water, crisp cap open ASMR, ends on `$45 Duo Sub · $0.38/cap`. **Zero hormone words.**
- [ ] **`L01` (`pp_l01_longevity_focus_vid_9x16.mp4`, 20–30s):** Real adult (`35–65`, gender-neutral) pushes away afternoon iced coffee, sets down `Bacopa`, `Arjuna & Hawthorn`, and `Elderberry & Giloy` with water. End card: `Zero caffeine · $62 Trio Sub ($0.34/cap)`. **Zero hormone, BP, or cold/flu words.**
- [ ] **`L02` (`pp_l02_longevity_origin_car_s1..s5_1x1.png`, 5 locked slides):**
  - `S1`: `18 Unique Botanicals. Crafted in India. · $62 Trio Sub ($0.34/cap)`
  - `S2`: `Bacopa (Brahmi) & Ashwagandha — 5 extracts (no gotu kola)`
  - `S3`: `Arjuna & Hawthorn — 8 extracts (Arjuna bark 400 mg + 7 botanicals)`
  - `S4`: `Elderberry & Giloy — 9 botanicals (never 10)`
  - `S5`: `400 mg/day Ashwagandha disclosed · All 3 finish Day 60 · COA via hello@gopureprana.com · Save $17.85 vs. Amazon`
- [ ] **`L03` (`pp_l03_longevity_duo_stat_4x5.png`):** Clean wood/slate flat-lay of 2 bottles (`Bacopa` + `Arjuna & Hawthorn`): `2-Bottle Focus & Vitality Starter · $45 Duo Sub ($0.38/cap) vs. $54.90 Amazon · 250 mg/day Ashwagandha · Crafted in India`.

---

## 6. Day 1 / Day 4 / Day 7 / Day 14 Kill, Swap, Scale & Halo Read Rules

**Always reconcile conversions against Stripe-verified orders (`metadata.utm_*`), NEVER Meta-reported CPA alone.**

### Day 1 — Delivery & Integrity Smoke Check (`~$0–$112` spent)
- [ ] Confirm all `9` ads approved and `Active` (zero policy warnings or Core Setup alerts).
- [ ] Confirm Events Manager receives `ViewContent` / `Ritual_Selected` / `InitiateCheckout` with live `event_id` deduplication matching GA4 within `~15–20%` and `EMQ >= 6.0`.
- [ ] Spot-check **mobile in-app browser** (IG/FB) on `/r/glow-shelf/`, `/r/plant-capsules/`, and `/r/longevity-duo/`: sticky buy bar renders cleanly, Stripe Checkout loads Apple Pay / Google Pay / Link without redirect errors.
- [ ] Capture **2-week read-only Amazon SQP & ASIN baseline** before Day 1 ends (sessions, ordered units, Unit Session %, branded query volume for all 5 SKUs; **zero Scale Insights writes**).

### Day 4 — Mid-Stage-1 Hook Kill / Swap Check (`~$350–$450` spent)
Evaluate individual ads **only once an ad spends `>= $60` (or `>= 1,500` impressions)**:

| Metric | ❌ Kill / Swap Hook | ⚠️ Watch / Check Funnel Step | ✅ Keep / Winner Signal |
|---|---|---|---|
| **Outbound CTR** *(Link Clicks / Impr.)* | **`< 1.5%`** *(hard kill `< 1.0%` after `$75`)* | `1.5% – 1.9%` | **`>= 2.0%`** |
| **CPC** *(Outbound Link Click)* | **`> $1.80`** *(hard kill `> $2.50`)* | `$1.30 – $1.80` | **`<= $1.30`** |
| **Hook Rate** *(3s Plays / Impr., videos)* | `< 22%` | `22% – 29%` | **`>= 30%`** |
| **LPV Rate** *(LPV / Outbound Clicks)* | `< 65%` *(STOP — fix page speed first!)* | `65% – 74%` | `>= 75%` |
| **Checkout-Intent Rate** *(`IC` / LPV)* | `< 2.5%` *(with `0` IC after `$150`)* | `2.5% – 4.9%` | `>= 5.0%` |

- **Swap action:** Pause any ❌ ad and swap in the matching backup creative from [`MULTI_USE_CASE_TEST_MATRIX.md`](./MULTI_USE_CASE_TEST_MATRIX.md) (`G04–G06`, `P04–P06`, or `L04–L06`), keeping `3` active ads max per Stage 1 ad set.

### Day 7 — Winner Selection & Stage 2 Gate (`$600–$850` spent)
Score each of the 3 campaigns (`0–100 pts`) using **Stripe-verified** orders + Meta diagnostics:
1. **Verified Purchases / CPA (`40 pts`):** Lowest Stripe-verified CPA (bonus for `>= 2` purchases or `<= $55` CPA).
2. **Checkout-Intent Efficiency (`25 pts`):** Lowest cost per `InitiateCheckout` / `Ritual_Selected` and highest `IC / LPV %`.
3. **Creative Pull (`20 pts`):** Outbound CTR (`>= 1.5%` floor, `>= 2.0%` bonus), CPC (`<= $1.80`), Hook Rate (`>= 30%`).
4. **Policy Safety & Early Halo (`15 pts`):** Zero ad rejections/flags + earliest GA4 `amazon_click` or branded SQP lift.

- **Advance Rule:** Promote **EXACTLY 1** winning use case to Stage 2 (`pp_<winner>_s2_d14`). **Pause the other 2 campaigns.**
- **Safety Valve (Hard Pause):** If **all 3 campaigns** show Outbound CTR `< 1.2%`, CPC `> $2.20`, and **`0` `InitiateCheckout` events** after Stage 1, **STOP before Stage 2**. Diagnose page speed, landing-page copy, or offer pricing before spending the remaining `$600`.

### Day 14 — Final Read & Decision Matrix (`$1,200–$1,500` cumulative cap)

| Outcome | Quantitative Trigger (Stripe + Meta + SQP) | Action |
|---|---|---|
| **PASS (Direct)** | **`CPA <= $40–$50`** AND **`CVR >= 2.5%`** (verified orders / LPVs) | **Greenlight scaling** winning use case + Trio/Duo SKU; evaluate Shopify vs. staying on Astro + Stripe. |
| **PASS (Halo-Adjusted)** | Direct CPA **`$50–$65`** AND **verified incremental Amazon SQP / unit lift** pushes **Blended CPA `<= $50`** | Controlled extension strictly on winning use case + winning Trio/Duo offer. |
| **HOLD / ITERATE** | Direct CPA `$50–$70`, healthy CTR (`>= 1.8%`) & IC rate (`>= 5%`), weak final checkout | Fix the **single** checkout/offer bottleneck (pricing, Sub default, or shipping copy) before approving any new spend. |
| **KILL / PIVOT** | **`CPA > $70`** after cumulative `$1,200–$1,500` spend | **Pause Meta immediately.** Shift acquisition budget to real-creator TikTok seeding. |

### Amazon SQP Halo Read Protocol (Read-Only Only — Zero Scale Insights Writes)
Compare **2-week pre-launch baseline** vs. **Week 1 (Days 1–7)**, **Week 2 (Days 8–14)**, and **Week 3 lag window (Days 15–21)**:
1. **Branded SQP Volume & Share:** `pure prana`, `pure prana shatavari`, `pure prana hormonal balance`, `pure prana vegan collagen`, `pure prana glutathione`, `pure prana bacopa`, `pure prana arjuna`, `pure prana elderberry`.
2. **ASIN-Level Sessions, Ordered Units & Unit Session %** for all 5 SKUs (watch `B0DZ23LJGJ` and `B0G3KDYKY4` closely; track `B0G3KDYKY4` v2 inventory — remember ~22 v1 `PP-06` units may sit in commingled FBA stock).
3. **GA4 `amazon_click` events** where session `utm_source=meta` (measures shoppers bouncing from `/r/*` to buy on Amazon Prime).
4. **Strict Halo Math:** Count **only incremental net profit** above the 2-week baseline (`incremental units × (Amazon price - COGS - referral/FBA fee)`), **subtracting any concurrent Amazon PPC spend spikes**.

---

## 7. Pre-Import CSV & Compliance Verification Procedure

Before uploading [`meta_ads_stage1_import.csv`](./meta_ads_stage1_import.csv) to Meta Ads Manager:
1. Verify CSV RFC-4180 integrity: `9` ad rows, `20` columns matching header, every `Campaign Status === "PAUSED"`, every `Landing Page URL` matches an existing `website/site/dist/r/<slug>/index.html` route, and every `URL Parameters` equals the neutral template verbatim.
2. Verify zero banned/disease/unverified words outside the verbatim FDA DSHEA disclaimer, **zero** `"Traditional Ayurveda"` / `"Crafted in Ayurveda"` / `"birthplace of Ayurveda"` / `"Pure Prana Ayurvedic"`, **zero** hormone words on `plant-*` and `longevity-*`, **zero** `$/day` pricing, **zero** hosted COA PDFs.
3. Verify every Primary Text contains `CRAFTED IN INDIA`, per-capsule pricing (`$0.34–$0.41/cap`), `hello@gopureprana.com`, `400 mg/day` Ashwagandha disclosure on Trio rows, and the verbatim FDA DSHEA disclaimer.
4. Confirm Account Spending Limit (`$1,500`) + Campaign Spending Limits (`$300` / `$300` / `$250`) **before** unpausing any campaign.
5. **Inventory Stop:** Track direct bundles sold + Amazon velocity; pause Meta if `B0G3KDYKY4` cover drops toward reorder threshold (35–45 direct bundle test cap).
