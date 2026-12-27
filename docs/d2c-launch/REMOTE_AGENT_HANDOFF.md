# Pure Prana D2C — Remote Agents & Cloud Run Handoff Guide

**Bottom line:** Push branch `feat/womens-ritual-bundle` to GitHub, connect `shivamd1810/marketer-for-pure-prana` in **Antigravity Remote Agents** (`This Computer → Remote` or `antigravity.google.com`), and deploy **staging + Stripe Test Checkout** to **Google Cloud Run (`Antigravity Apps`, `.cloud.run`)** — while keeping production **`gopureprana.com`** on **Vercel**.

---

## 1. Exact Split: Cloud Run (Antigravity Apps) vs. Vercel

| Workload | Where It Runs | Why |
|---|---|---|
| **Public Staging & Checkout Preview** (`pure-prana-preview.cloud.run`) | **Google Cloud Run (`Antigravity Apps`)** | Free Starter Tier HTTPS URL in ~2 min (no credit card on eligible personal Google AI Pro/Ultra accounts). Tests real Stripe Test Mode webhooks, `/r/*` ad landing pages, mobile sticky buy bar, and `?debug_tracking=1` on real phones without touching Vercel. |
| **Private Order / MCF Ops Dashboard** (`pure-prana-ops.cloud.run`) | **Google Cloud Run + Firestore + Google Sign-In** | Replaces spreadsheets: receives every `POST /api/stripe-webhook` order (`ORDER_WEBHOOK_URL`), saves it to Cloud Firestore, and gives 1-click copy for Seller Central MCF TSV rows (`NEW → SUBMITTED_TO_MCF → SHIPPED`). |
| **Background Engineering & AEO/SEO Loops** | **Antigravity Remote Agents** | Runs tests, compliance checks, and new `/r/*` landing-page variants in the cloud even when your laptop is asleep. |
| **Production Storefront (`gopureprana.com`)** | **Vercel (stays on Vercel)** | `gopureprana.com` and `thepureprana.com` DNS/redirects and edge CDN are already pointed at Vercel, and Starter Tier only issues `.cloud.run` subdomains. |

---

## 2. Step-by-Step Move to Remote Agents

1. **Push this branch locally** *(only after reviewing `git diff` and giving explicit in-chat approval)*:
   ```bash
   git push -u origin feat/womens-ritual-bundle
   ```
   *(Does NOT touch `main` or live `gopureprana.com`.)*
2. **Switch to Remote Agents:**
   - Open the Antigravity App and switch **This Computer → Remote** (or open `https://antigravity.google.com` on desktop/mobile).
3. **Create a Remote Project:**
   - Attach GitHub repo **`shivamd1810/marketer-for-pure-prana`** (personal Google Account).
   - Select branch **`feat/womens-ritual-bundle`**.
   - All non-secret docs live right inside `docs/d2c-launch/` (this file, `CHECKOUT_COMPARISON.md`, `GO_LIVE_LAUNCH_SHEET.md`, `DNS_AND_TRACKING_CHECKLIST.md`, `LABEL_COA_MCF_REPORT.md`, `STRIPE_MCF_CAPI_SETUP.md`, `AEO_SEO_GITHUB_RESEARCH.md`, `META_ADS_RUNBOOK.md`, `meta_ads_stage1_import.csv`, `MULTI_USE_CASE_TEST_MATRIX.md`, `SAFE_VS_BANNED_WORDS.md`).
4. **Add Secrets via Environment Variables (NEVER commit secrets to git):**
   - For Stripe Test Mode preview on Cloud Run:
     - `STRIPE_SECRET_KEY=sk_test_...`
     - `STRIPE_WEBHOOK_SECRET=whsec_...`
     - `STRIPE_AUTOMATIC_TAX=false` *(until Spokane, WA tax origin is configured)*
     - `MCF_DISPATCH_MODE=dry_run` *(keep locked!)*
     - `SP_API_LIVE_ENABLED=false` *(keep locked!)*
     - `CHECKOUT_DRY_RUN=false` *(only once real `sk_test_...` is set; leave `true` or unset for dry-run preview)*

---

## 3. Copy-Paste Prompt #1 — Deploy Staging & Checkout to Cloud Run

Paste this straight into a **Remote Agents** conversation connected to `shivamd1810/marketer-for-pure-prana`:

```text
Check out branch `feat/womens-ritual-bundle` in `shivamd1810/marketer-for-pure-prana`.

Run the full build and verification gate first:
  cd site && npm ci && npm run build && npm test && npm run qa:all

Then deploy `site/` as a live web app via **Google Cloud: Antigravity Apps** (Cloud Run Starter Tier, subdomain target `pure-prana-preview`):
- Start command: `npm start` (runs `scripts/local-checkout-server.mjs`, which automatically detects `K_SERVICE`, binds `0.0.0.0:${PORT:-8080}`, serves `dist/` + all `/api/*` handlers, and answers `GET /healthz`).
- Keep `site/.gcloudignore` intact so `dist/` uploads cleanly while `.env`, `tests/`, `.git`, and `.vercel/` stay excluded.
- Keep `MCF_DISPATCH_MODE=dry_run` and `SP_API_LIVE_ENABLED=false` (zero live SP-API calls, zero live Stripe charges, zero live Meta spend).
- If `STRIPE_SECRET_KEY` is not yet configured in environment variables, let it run in safe `dry_run` preview mode; if `sk_test_...` is set, point `SITE_URL` to the returned `https://*.cloud.run` URL.

After deploying, verify and report back:
1. Live `https://<name>.cloud.run` URL
2. `GET /healthz` returns `200` with `ok: true`
3. `GET /`, `GET /r/glow-shelf/`, `GET /r/glow-duo/`, `GET /r/plant-capsules/` return `200`
4. `POST /api/create-checkout-session` with `{"plan":"glow_trio_sub"}` returns `200`
5. `POST /api/meta-capi` returns `200` (no 404s)
```

---

## 4. Copy-Paste Prompt #2 — Build Private Order / MCF Ops Dashboard

Once Prompt #1 is live, paste this in a new **Remote Agents** conversation to build your private order dashboard:

```text
Build and deploy a tiny private Order & Amazon MCF Ops Dashboard via **Google Cloud: Antigravity Apps** (Cloud Run Starter Tier, subdomain target `pure-prana-ops`):

1. Auth: Firebase Auth (Google Sign-In). Restrict dashboard UI access strictly to `purchase.himalayas@gmail.com` and `shivamd1810@gmail.com` (deny all other signed-in users via Firestore rules and server checks).
2. Database: Cloud Firestore collection `mcf_orders` (doc ID = `seller_fulfillment_order_id`, e.g., `PP-...` for idempotency).
3. Webhook receiver (`POST /webhook/order`):
   - Validate shared secret header `x-order-webhook-secret` against env var `ORDER_WEBHOOK_SECRET`.
   - Accept the exact JSON payload emitted by `site/api/stripe-webhook.js` (`seller_fulfillment_order_id`, `mode`, `order_kind`, `plan`, `ritual`, `sku`, `amount_usd`, `currency`, `shipping_address`, `attribution`, `seller_central_tsv`, `meta_capi`, `timestamp`).
   - Upsert into `mcf_orders` with default `status: "NEW"` (never overwrite an existing `SUBMITTED_TO_MCF` or `SHIPPED` status on retry).
4. Dashboard UI (clean, minimal, mobile-friendly):
   - Table showing Order ID, Date, Plan/SKU, Amount, City/State, UTM Campaign/Content, CAPI status, and Status dropdown (`NEW` -> `SUBMITTED_TO_MCF` -> `SHIPPED`).
   - 1-click **"Copy Seller Central TSV"** button on every row (plus **"Download NEW Orders TSV"** button) for 5-second manual MCF upload while `MCF_DISPATCH_MODE=dry_run`.
   - Read-only **"Live Meta/Stripe Mode Badge"** reminding that SP-API live dispatch stays locked until explicitly approved.
5. Verify `/healthz` returns `200`, unauthenticated UI is blocked, and a mocked signed `POST /webhook/order` creates a row cleanly. Report the live `https://*.cloud.run` URL and the exact `ORDER_WEBHOOK_URL` value to paste into Pure Prana's env vars.
```

---

## 5. Hard Safety & Brand Guardrails (MUST Hold in Every Remote Session)

- **ZERO** live Stripe charges (`sk_live_...`), **ZERO** live Meta Ads spend, **ZERO** live Amazon SP-API dispatch (`MCF_DISPATCH_MODE=dry_run`, `SP_API_LIVE_ENABLED=false`), **ZERO** `git push` to `main`, and **ZERO** `vercel --prod` without Shivam's explicit in-chat approval.
- **Scale Insights MCP** (if used locally) is strictly read-only.
- **Brand Positioning:** Plant-Based Botanicals (`Targeted Plant-Based Formulas. Every milligram on the label.`), bold `CRAFTED IN INDIA`, **per-capsule** pricing (`$0.34–$0.41 / cap` Sub tiers, never per day), **email-only COAs** (`hello@gopureprana.com` with lot number; zero hosted COA PDFs or expiry dates), honest unbranded packaging footnote on collector's box visuals.
- **Prohibited Language:** Zero `"Traditional Ayurveda"` / `"Crafted in Ayurveda"` / `"birthplace of Ayurveda"` in hero/boxes/heritage. Zero `"medicine"` or `"cure"` outside the verbatim 23-word FDA DSHEA disclaimer. Zero hormone words on `plant-*` and `longevity-*`.
- **Strict Label Truth:** `B0DZ23LJGJ` = `Shatavari 300 mg + Ashwagandha 150 mg` only; `B0G3KPT191` = `9 botanicals`; `B0G3P9BXHK` = no gotu kola; `B0G3KFMQ42` = no CoQ10/omega-3/blood-pressure claims; Trio boxes disclose `400 mg/day` combined Ashwagandha.
