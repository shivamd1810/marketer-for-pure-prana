# Stripe Checkout + Amazon MCF + Meta CAPI Setup (Gate 5)

> [!CAUTION]
> **Test Mode Only until Shivam's explicit in-chat approval.** No live Stripe keys, no live charges, no Vercel production deploy, no Meta spend, and `MCF_DISPATCH_MODE` stays `dry_run` until Gate 5 passes end-to-end.

---

## Architecture Overview

```mermaid
flowchart LR
  LP["/daily-glow-ritual<br/>(Astro)"] -->|POST plan + UTMs + fbp/fbc| CS["api/create-checkout-session.js"]
  LP -.->|keepalive neutral events| CAPI["api/meta-capi.js"]
  CS -->|REST API + dynamic methods| Stripe["Stripe Checkout<br/>($69/60d or $79 once)"]
  Stripe -->|Redirect| TY["/daily-glow-ritual/thank-you<br/>(noindex)"]
  Stripe -->|Signed Webhook<br/>checkout.session.completed / invoice.paid| WH["api/stripe-webhook.js"]
  WH -->|dry_run payload + BLANK_BOX| Sheet["ORDER_WEBHOOK_URL<br/>(Sheets / Slack for Seller Central)"]
  WH -->|SHA-256 PII + event_id dedup| CAPI
  CAPI -->|v21.0 Graph API| Meta["Meta Events Manager"]
```

### Files Wired (Card #5)
- `website/site/api/create-checkout-session.js` — server-side plan/price validation (`sub60` `$69/60d` or `onetime` `$79`), dynamic payment methods, US shipping, phone, promo codes, `automatic_tax`, neutral metadata copied to `subscription_data` for 60-day renewals.
- `website/site/api/stripe-webhook.js` — raw-body HMAC-SHA256 signature verification (`5-min` tolerance, `timingSafeEqual`), handles order #1 (`checkout.session.completed`) and 60-day renewals (`invoice.paid` where `billing_reason === "subscription_cycle"`), builds ready-to-submit Amazon MCF (`2020-07-01`) JSON with `BLANK_BOX`, fires server-side Meta CAPI conversion.
- `website/site/api/meta-capi.js` — shared helper + browser endpoint with neutral event allowlist, health-term URL/parameter scrubber, and SHA-256 PII hashing.
- `website/site/src/pages/daily-glow-ritual/index.astro` — captures UTMs + `fbclid` (`_fbc`) + `_fbp`, posts to Stripe Checkout endpoint, fires non-blocking `ViewContent`, `Ritual_Selected`, `Ritual_Checkout_Intent`.
- `website/site/src/pages/daily-glow-ritual/thank-you.astro` — `noindex` confirmation page (excluded from sitemap in `astro.config.mjs`).
- `website/site/.env.example` — documents all env vars (zero secrets).

---

## Step 1: Stripe Test Mode Keys & Dynamic Payment Methods

1. Open **Stripe Dashboard → toggle Test Mode ON**.
2. Copy **Secret key** (`sk_test_...`) into Vercel Preview env / local `.env` as `STRIPE_SECRET_KEY`.
3. **Dynamic Payment Methods:** Go to **Settings → Payments → Payment methods** and enable **Cards**, **Apple Pay**, **Google Pay**, and **Link** in Test Mode.
   - `api/create-checkout-session.js` intentionally omits `payment_method_types`, so Stripe Checkout automatically renders every enabled method for the shopper's device.
4. *(Optional)* Pre-create two Stripe Prices in Test Mode:
   - `60-Day Daily Ritual Box (3-Pack)` — `$69.00` recurring every `60 days` → set `STRIPE_PRICE_RITUAL_SUB60=price_...`
   - `60-Day Daily Ritual Box (3-Pack)` — `$79.00` one-time → set `STRIPE_PRICE_RITUAL_ONETIME=price_...`
   - If left blank, `create-checkout-session.js` automatically uses inline `price_data` with the exact same neutral names and prices.
5. **Compliance rule:** Never put words like `hormone`, `pms`, `disease`, `anxiety`, or `collagen deficiency` inside Stripe Product names, descriptions, or metadata.

---

## Step 2: Stripe Tax Configuration

- Keep `STRIPE_AUTOMATIC_TAX=false` in Test Mode until you configure **origin address** (Himalayan Farms LLC, Spokane, WA) and **tax registration / nexus** in **Stripe Dashboard → Settings → Tax**.
- Once configured and tested with a WA test address, set `STRIPE_AUTOMATIC_TAX=true` (or omit the variable, since `true` is the default in `create-checkout-session.js`).

---

## Step 3: Stripe Customer Portal (60-Day Pause / Skip / Cancel)

Our bundle page and thank-you page promise customers it is easy to **pause, skip, or cancel anytime before renewal**.
1. In **Stripe Dashboard → Settings → Billing → Customer portal** (Test Mode first, then mirror to Live before Gate 6):
   - Enable **Cancel subscription** (at end of current period or immediately — pick one and match copy).
   - Enable **Pause subscription** (if desired, or handle pauses via support email `hello@gopureprana.com`).
   - Enable **Update payment method** and **View invoice history**.
2. Set business support email to `hello@gopureprana.com` and verify the mailbox is actively monitored.
3. Save the **Customer Portal login link** (or generate one-click links per customer inside Stripe) so anyone emailing `hello@gopureprana.com` gets an instant self-serve link.

---

## Step 4: Webhook Setup & Local CLI Test

1. Install Stripe CLI (`brew install stripe/stripe-cli/stripe`) and authenticate (`stripe login`).
2. Start local forwarding against your local Vercel dev server (`vercel dev`):
   ```bash
   stripe listen --forward-to http://localhost:3000/api/stripe-webhook
   ```
3. Copy the printed `whsec_...` value into local `.env` as `STRIPE_WEBHOOK_SECRET`.
4. Trigger test events from a second terminal:
   ```bash
   stripe trigger checkout.session.completed
   stripe trigger invoice.paid
   ```
   - Confirm `invoice.paid` with `billing_reason: "subscription_create"` is **ignored** (prevents double-shipping Order #1!).
   - Confirm `checkout.session.completed` logs `MCF_ORDER_DRY_RUN` with `sellerFulfillmentOrderId` starting with `PP-` (`<= 40` chars), `BLANK_BOX` constraint, `1× 0P-20F7-2VCK`, and `2× R1-KPGB-IGHZ`.
5. For Vercel Preview / Production later, create a Dashboard Webhook endpoint pointing to:
   `https://<domain>/api/stripe-webhook`
   Subscribed strictly to:
   - `checkout.session.completed`
   - `invoice.paid`

---

## Step 5: Amazon MCF Dry-Run Workflow (35–45 Bundle Test Cap)

`MCF_DISPATCH_MODE` defaults strictly to **`dry_run`**. Even if accidentally changed to `live`, `SP_API_LIVE_ENABLED` stays `false` and the handler returns `503` instead of dropping an order.

For the first **35–45 test orders**:
1. Point `ORDER_WEBHOOK_URL` to a Google Apps Script webhook (same pattern as `GOOGLE_SHEETS_WEBHOOK_URL`) or a private Slack incoming webhook.
2. Each verified paid order posts `{ seller_fulfillment_order_id, plan, sku, amount_usd, shipping_address, attribution, mcf_payload }`.
3. Create the fulfillment order manually in **Amazon Seller Central → Inventory → Create Fulfillment Order**:
   - **Order ID:** copy `seller_fulfillment_order_id` (`PP-...`)
   - **Shipping Speed:** `Standard`
   - **Packaging:** check **Ship in blank box (unbranded packaging)** — matches `featureConstraints: [{ featureName: "BLANK_BOX", featureFulfillmentPolicy: "Required" }]`
   - **SKUs & Quantities:**
     - `1× 0P-20F7-2VCK` (`B0DZ23LJGJ`, Hormonal Balance)
     - `2× R1-KPGB-IGHZ` (`B0G3KDYKY4`, Glutathione & Vegan Collagen Builder)
4. Record the **actual multi-unit MCF shipping + pick/pack fee** and **actual Stripe fee** (`2.9% + $0.30`) in your unit economics sheet so Gate 6 CPA math is real, not estimated.
5. **Track cumulative bundle count:** pause the ad test immediately once **`45` bundles** (`90` Vegan Collagen units) are sold.

> [!WARNING]
> **Check FBA Lot Mix Before Shipping MCF Orders:** Per `AGENTS.md` and `creatives/CAMPAIGN_SETUP.md`, approximately **`~22` v1 units (`lot PP-06`)** of **Glutathione & Vegan Collagen Builder (`B0G3KDYKY4` / `R1-KPGB-IGHZ`)** may still sit in commingled FBA inventory alongside v2 `lot PPGC60-01`. Confirm acceptable risk or isolate those v1 units before fulfilling D2C MCF orders so customers receive the expected bottle/label.

---

## Step 6: Meta Events Manager & CAPI Verification

1. Open **Meta Events Manager → Data Sources → `[Pure Prana Pixel]` → Settings**:
   - Copy **Dataset / Pixel ID** → `META_PIXEL_ID`
   - Generate **Conversions API Access Token** → `META_CAPI_ACCESS_TOKEN`
2. Open **Test Events** tab, copy the test code → `META_CAPI_TEST_EVENT_CODE` *(remove before live ad spend!)*.
3. Check **Diagnostics** for any **Health & Wellness / Core Setup** classification banner:
   - **No restriction:** leave `META_CAPI_PURCHASE_EVENT=Purchase`.
   - **Restricted:** set `META_CAPI_PURCHASE_EVENT=Ritual_Confirmed` and map a Custom Conversion in Events Manager (per `creatives/CAMPAIGN_SETUP.md`).
4. Confirm in **Test Events**:
   - Browser `ViewContent`, `Ritual_Selected`, `Ritual_Checkout_Intent` arrive via `/api/meta-capi` with neutral parameters only (`pp-ritual-60d*`, `"60-Day Daily Ritual Box (3-Pack)"`, `"Daily Botanicals"`).
   - Server webhook `Purchase` (or `Ritual_Confirmed`) arrives with matching `event_id` and SHA-256 hashed `em`, `ph`, `fn`, `ln`, `ct`, `st`, `zp`, `country`, plus `fbp`/`fbc`.
   - **Target Event Match Quality (EMQ):** **`≥ 6.0`** (aim for `6.5–8.0` with email + phone + US shipping address + `fbp`/`fbc`).
5. **Double-check hygiene:** Zero health/hormone/disease terms in `event_source_url`, `content_name`, `content_category`, or UTMs.

---

## Step 7: End-to-End Test Mode Checklist (Before Gate 6)

- [ ] Desktop + mobile test order for **`$69` 60-Day Sub** using Stripe test card `4242 4242 4242 4242` (future expiry, any CVC, US shipping address, phone number).
- [ ] Desktop test order for **`$79` One-Time** using `4242...`.
- [ ] Redirect lands on `/daily-glow-ritual/thank-you/?session_id=cs_test_...&plan=sub60` with `noindex` meta tag and correct plan label.
- [ ] Cancel flow redirects back to `/daily-glow-ritual/?canceled=1` with calm notice.
- [ ] Webhook verifies raw signature (`400` on tampered payload, `200` on valid event).
- [ ] `invoice.paid` with `billing_reason: "subscription_create"` is ignored; `subscription_cycle` emits renewal MCF + CAPI event with unique `event_id`.
- [ ] `ORDER_WEBHOOK_URL` receives exact `1× 0P-20F7-2VCK` + `2× R1-KPGB-IGHZ` + `BLANK_BOX` + UTM attribution.
- [ ] Meta Test Events shows `Purchase` / `Ritual_Confirmed` deduplicated cleanly with `EMQ ≥ 6.0`.
- [ ] Actual MCF multi-unit fee & Stripe fee plugged into `creatives/CAMPAIGN_SETUP.md` unit economics.
- [ ] `~22` v1 `PP-06` Collagen units verified/decided before fulfilling MCF orders.
- [ ] **Shivam's explicit in-chat approval** received before: Vercel deploy, `git push`, switching Stripe to Live (`sk_live_...`), or spending on Meta Ads.
