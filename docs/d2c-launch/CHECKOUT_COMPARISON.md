# Pure Prana D2C Checkout Architecture Comparison & Recommendation

**Bottom line:** Stay on **Upgraded Stripe Hosted Checkout (`$0/mo` SaaS)** with dynamic payment methods (Apple Pay, Google Pay, Link, Cards), Stripe Tax, Checkout Session verification (`/api/checkout-session`), session-verified Stripe Customer Portal (`/manage-subscription/`), and optional Payment Links fallback for the **`$1,200–$1,500` 14-day Meta test**.

Rebuilding on Shopify Basic (`$39/mo` + `$20–$99/mo` subscription app + MCF sync app) or Amazon Buy with Prime adds recurring SaaS fees, breaks or complicates our Meta CAPI neutral event/EMQ pipeline, and delays launch by days to weeks for zero conversion gain at our 35–45 bundle test cap.

---

## 1. Side-by-Side Comparison (Stage 1–2 Meta Test Fit)

| Criterion | **1. Upgraded Stripe Hosted Checkout (RECOMMENDED)** | 2. Stripe Embedded Checkout (`@stripe/stripe-js`) | 3. Amazon Buy with Prime | 4. Shopify Starter (`$5/mo`) / Shopify Basic (`$39/mo`) |
|---|---|---|---|---|
| **Monthly SaaS Cost** | **`$0/mo`** (Astro static + Vercel serverless) | `$0/mo` | `$0/mo` fixed (plus Prime/MCF per-order fees) | **`$5/mo`** (Starter — no custom storefront/bundle configurator) or **`$39/mo`** (Basic) + **`$20–$99/mo`** subscription app (Recharge/Appstle/Skio) + **`$0–$29/mo`** MCF sync app = **`$59–$167/mo`** |
| **Transaction & Billing Fees** | **`2.9% + $0.30`** card + **`0.5%–0.7%`** Stripe Billing on 60-day recurring renewals (`~$2.30` one-time / `~$2.78` sub on `$69`) | Same (`2.9% + $0.30` + `0.5%–0.7%` Billing) | ~`3%` payment processing + Prime service fee (`~2%–3%`, min `$1`) + MCF fulfillment (`$13.66–$14.75` 3-unit) | Basic: **`2.9% + $0.30`** (Shopify Payments) + `0%–1%` subscription app fee. Starter: **`5% + $0.30`** + no custom bundle builder |
| **60-Day Subscription Support** | **Native** (`mode=subscription`, `interval=day`, `interval_count=60`) + self-serve Stripe Customer Portal (`/manage-subscription/`) | Native via same Checkout Sessions API (`ui_mode=embedded`) | **Poor / Rigid** for custom 2-step Trio/Duo 60-day box subscriptions | Requires paid 3rd-party subscription app + Shopify Basic (`$39/mo`) |
| **Apple Pay / Google Pay / Link** | **Native 1-click** via dynamic payment methods (omit `payment_method_types` in `create-checkout-session.js`) | Native inside Checkout iframe (requires extra client domain verification + JS bundle) | Amazon Pay / Prime login only (excludes Apple Pay, Google Pay, Link) | Shop Pay / Apple Pay / Google Pay (Basic only) |
| **Tax Calculation** | **Native Stripe Tax** (`automatic_tax[enabled]=true`, controlled via `STRIPE_AUTOMATIC_TAX`) | Native Stripe Tax | Amazon Tax engine | Shopify Tax |
| **Amazon MCF `BLANK_BOX` & Meta CAPI EMQ Compatibility** | **100% intact:** `api/stripe-webhook.js` builds exact `BLANK_BOX` SP-API MCF JSON + hashes full PII (`em`, `ph`, `fn`, `ln`, `ct`, `st`, `zp`, `country`, `fbp`, `fbc`) with `event_id` dedup for **`EMQ 6.5–8.0`** and zero health terms in URL/metadata | Identical backend webhook, but adds client-side iframe JS + CORS/CSP complexity | **Breaks CAPI EMQ & Neutrality:** Checkout modals/redirects on Amazon domain drop `_fbp`/`_fbc` parity and risk attribution gaps on custom `Ritual_Confirmed` events | Requires Shopify Pixel + custom webhook/CAPI bridge to preserve `FLAGGED_HEALTH_TERM_RE` scrubbing and `BLANK_BOX` SKU mapping |
| **Mobile Conversion & Friction** | **Low friction:** Shopper configures Trio/Duo + Sub/Once on fast static Astro page (`<1s` LCP, `>=75%` LPV target), then 1-click redirect to Stripe Hosted Checkout with Apple Pay / Link / Google Pay | Marginally fewer redirects, **but** loads heavy `@stripe/stripe-js` on mobile landing pages, hurting LPV rate and risking iframe scroll/keyboard issues | High drop-off for non-Prime / Apple Pay mobile Meta shoppers; Prime branding competes with Pure Prana's luxury positioning | Requires rebuilding the 12-plan configurator, migrating DNS, and configuring apps before first click |
| **Time-to-Launch** | **Ready today (`< 1 hour` once test keys are plugged in via `scripts/setup-checkout.mjs`)** | `1–2 days` (UI refactor + CSP/mobile QA) | `3–7 days` (Prime catalog mapping + virtual bundle hurdles) | `1–2 weeks` (theme build, subscription/MCF apps, DNS cutover) |

---

## 2. Verified Unit Economics Across All 3 Ritual Boxes (Pre-Ad Contribution Margin)

All COGS and 3-unit/2-unit Amazon MCF numbers below are cross-checked against `LABEL_COA_MCF_REPORT.md`, `creatives/MULTI_USE_CASE_TEST_MATRIX.md`, `website/site/src/data/rituals.ts`, and `website/site/api/_ritual-plans.js`.

- **MCF Assumptions (US Standard 3-Day, Large Standard + 3.5% Fuel/Logistics Surcharge, `$0.00` `BLANK_BOX`):**
  - **3-Bottle Trio:** Non-peak `<=4 oz` = `$4.40 * 3 * 1.035 = $13.66`; Holiday Peak (`Oct 15–Jan 14`) `<=4 oz` = `$4.64 * 3 * 1.035 = $14.41`, `>4–8 oz` = `$4.75 * 3 * 1.035 = $14.75`.
  - **2-Bottle Duo:** ~`$9.20–$9.85` estimated 2-unit MCF + 3.5% surcharge (verify exact billable weight in Seller Central Fee Preview).
- **Stripe Processing Assumptions:**
  - Card processing: `2.9% + $0.30`.
  - Stripe Billing recurring fee (on 60-day subscription plans): `0.5%–0.7%` (Starter `0.5%` / Pay-as-you-go `0.7%`, e.g., `+$0.35–$0.48` on `$69`).

| Use Case & Landing Page | Plan (`api/_ritual-plans.js`) | Price | Caps (`$/cap`) | Amazon Ref (Savings) | Landed COGS | Est. MCF (incl. 3.5%) | Stripe Fee (Card + Billing) | Pre-Ad Contribution Margin | Margin % |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **1. Balance, Glow & Calm** (`/daily-glow-ritual`) | `glow_trio_sub` (60d Sub) | **`$69`** | `180` (`$0.38`) | `$89.85` (`-$20.85`) | `-$11.96` *(or `$11.31` base)* | `-$13.66` to `-$14.75` | `-$2.65` to `-$2.78` | **`$39.51 – $41.38`** | **`57.3% – 60.0%`** |
| `/daily-glow-ritual` | `glow_trio_once` (One-Time) | **`$79`** | `180` (`$0.44`) | `$89.85` (`-$10.85`) | `-$11.96` *(or `$11.31` base)* | `-$13.66` to `-$14.75` | `-$2.59` | **`$49.70 – $51.44`** | **`62.9% – 65.1%`** |
| `/daily-glow-ritual` | `glow_duo_sub` (60d Sub) | **`$49`** | `120` (`$0.41`) | `$59.90` (`-$10.90`) | `-$7.74` | `-$9.20` to `-$9.85` | `-$1.97` to `-$2.06` | **`$29.35 – $30.09`** | **`59.9% – 61.4%`** |
| `/daily-glow-ritual` | `glow_duo_once` (One-Time) | **`$55`** | `120` (`$0.46`) | `$59.90` (`-$4.90`) | `-$7.74` | `-$9.20` to `-$9.85` | `-$1.90` | **`$35.51 – $36.16`** | **`64.6% – 65.7%`** |
| **2. Vegan Beauty & Daily Defense** (`/plant-glow-ritual`) | `plant_trio_sub` (60d Sub) | **`$65`** | `180` (`$0.36`) | `$84.85` (`-$19.85`) | `-$11.36` | `-$13.66` to `-$14.75` | `-$2.51` to `-$2.64` | **`$36.25 – $37.47`** | **`55.8% – 57.6%`** |
| `/plant-glow-ritual` | `plant_trio_once` (One-Time) | **`$75`** | `180` (`$0.42`) | `$84.85` (`-$9.85`) | `-$11.36` | `-$13.66` to `-$14.75` | `-$2.48` | **`$46.41 – $47.50`** | **`61.9% – 63.3%`** |
| `/plant-glow-ritual` | `plant_duo_sub` (60d Sub) | **`$45`** | `120` (`$0.38`) | `$54.90` (`-$9.90`) | `-$7.79` | `-$9.20` to `-$9.85` | `-$1.83` to `-$1.92` | **`$25.44 – $26.18`** | **`56.5% – 58.2%`** |
| `/plant-glow-ritual` | `plant_duo_once` (One-Time) | **`$52`** | `120` (`$0.43`) | `$54.90` (`-$2.90`) | `-$7.79` | `-$9.20` to `-$9.85` | `-$1.81` | **`$32.55 – $33.20`** | **`62.6% – 63.8%`** |
| **3. Calm Focus & Daily Longevity** (`/daily-longevity-ritual`) | `longevity_trio_sub` (60d Sub) | **`$62`** | `180` (`$0.34`) | `$79.85` (`-$17.85`) | `-$10.71` | `-$13.66` to `-$14.75` | `-$2.41` to `-$2.53` | **`$34.01 – $35.22`** | **`54.9% – 56.8%`** |
| `/daily-longevity-ritual` | `longevity_trio_once` (One-Time) | **`$72`** | `180` (`$0.40`) | `$79.85` (`-$7.85`) | `-$10.71` | `-$13.66` to `-$14.75` | `-$2.39` | **`$44.15 – $45.24`** | **`61.3% – 62.8%`** |
| `/daily-longevity-ritual` | `longevity_duo_sub` (60d Sub) | **`$45`** | `120` (`$0.38`) | `$54.90` (`-$9.90`) | `-$7.14` | `-$9.20` to `-$9.85` | `-$1.83` to `-$1.92` | **`$26.09 – $26.83`** | **`58.0% – 59.6%`** |
| `/daily-longevity-ritual` | `longevity_duo_once` (One-Time) | **`$52`** | `120` (`$0.43`) | `$54.90` (`-$2.90`) | `-$7.14` | `-$9.20` to `-$9.85` | `-$1.81` | **`$33.20 – $33.85`** | **`63.8% – 65.1%`** |

*(Note: For `glow_trio_*`, `$11.96` reflects current estimated `B0G3KDYKY4` v2 `PPGC60-01` landed COGS `$4.22` + `$3.52` + `$4.22` in `LABEL_COA_MCF_REPORT.md` vs `$11.31` baseline in `MULTI_USE_CASE_TEST_MATRIX.md` — both yield `57%–65%` pre-ad contribution margin.)*

**What this means for the `$1,200–$1,500` Meta test:**
- Every `$59–$167/mo` Shopify + app overhead eats ~1.5–4.0 full bundle contribution margins every month before a single ad runs.
- Keeping `$0/mo` SaaS (Upgraded Stripe Hosted Checkout) keeps first-order break-even CPA at **`~$40` (`glow_trio_sub`) / `~$50` (`glow_trio_once`)**, leaving full margin available to fund Stage 1 (`$600–$900`) and Stage 2 (`$600+`) discovery.

---

## 3. Clear Recommendation & Upgrade Architecture Implemented

**Recommendation:** Keep **Astro static (`output: 'static'`) + Zero-Dependency Node Serverless (`native fetch`, `node:crypto`) + Upgraded Stripe Hosted Checkout**.

What is wired in `website/site/` right now:
1. **Upgraded `POST /api/create-checkout-session`:**
   - All 12 canonical plans + 4 legacy aliases (`api/_ritual-plans.js`).
   - Dynamic payment methods (Apple Pay, Google Pay, Link, Cards), `automatic_tax`, US shipping, phone, promo codes, `customer_creation=always` on one-time orders.
   - Optional `STRIPE_PAYMENT_LINK_<PLAN_ID_UPPER>` fallback via `new URL(paymentLink)` + `client_reference_id` when `STRIPE_SECRET_KEY` is unset/placeholder.
   - Production-hardened `isDryRunAllowed(env)` guard (strictly `false` whenever `VERCEL_ENV === "production"` or `sk_live_`).
2. **Order Verification (`GET /api/checkout-session`):**
   - Verifies `cs_test_*` / `cs_live_*` against Stripe Sessions API and returns a sanitized, display-safe summary (masked email, exact verified amount, deterministic `PP-...` MCF reference).
3. **Session-Verified Customer Portal (`POST /api/create-portal-session` + `/manage-subscription/`):**
   - Requires a verified `session_id` (zero unauthenticated email-only lookups) for 1-click Stripe Billing Portal sessions, plus a direct link to Stripe's native OTP login (`PUBLIC_STRIPE_PORTAL_LOGIN_URL`) and `hello@gopureprana.com` fallback.
4. **Local Preview Test Checkout & Interactive CLI Setup (`scripts/setup-checkout.mjs`):**
   - Localhost-only Preview Test Checkout drawer in `RitualBoxPage.astro` so Shivam can test the entire click-through locally without live keys, plus `node scripts/setup-checkout.mjs` (`--check` and interactive wizard).

**Revisit Trigger:** Only evaluate migrating to Shopify Basic (`$39/mo`) + subscription/MCF apps after Stage 2 proves blended CPA `<= $40–$50` and scale expands beyond the initial 35–45 bundle test cap (or if multi-item cart / upsell drawer complexity justifies the fixed SaaS spend).
