# Pure Prana D2C — Go-Live Launch Sheet (`gopureprana.com`)

**Bottom line:** Code, tests, and compliance checks are ready locally on `feat/womens-ritual-bundle`, but do not launch ads or deploy to production yet. Complete the physical FBA lot checks, Stripe Test Mode walkthrough, tracking env vars, and DNS fixes below first, then review the `git diff` and give an explicit in-chat yes before pushing or deploying.

**Repo & Branch:** `website/` (git root) · `website/site/` (Astro app) · branch `feat/womens-ritual-bundle`  
**Hard Rule:** Zero `git push`, zero `vercel --prod`, zero `sk_live_...`, zero live Meta spend, zero outbound emails, and zero Scale Insights writes until you explicitly approve each step in chat.

---

## 1. Physical Inventory & Label Checks (Before Any Fulfillment)

Do these two physical checks before routing a single live D2C order to Amazon MCF.

- [ ] **Photograph a physical `B0DZ23LJGJ` (`Hormonal Balance`, SKU `0P-20F7-2VCK`, lot `R25640`) bottle:**
  - Open a Seller Central bin check or pull a physical bottle and photograph the **front panel, Supplement Facts panel, and lot/expiry stamp**.
  - **Why it matters:** The old Rits label PDF lists 6 herbs with math errors, while Wave 1 Amazon renders show 5 herbs. Keep all website and ad copy strictly at **`Shatavari 300 mg + Ashwagandha 150 mg`** only, with zero `"GMP-certified facility"` claim (Rits WHO-GMP expired `2026-07-02`).
  - **COA note:** Zero COAs exist for `R25640` today. Per locked policy, COAs are **email-only** via **`hello@gopureprana.com`** upon request with the bottle's lot number — **zero hosted COA PDFs, certificates, or expiry dates on `/labs/`**.

- [ ] **Check and isolate `~22` v1 `lot PP-06` units of `B0G3KDYKY4` (`Glutathione & Vegan Collagen Builder`, SKU `R1-KPGB-IGHZ`):**
  - Open **Seller Central → Inventory Planning** and check units aged **`271–365+` days** (that aged cohort is v1 `lot PP-06`).
  - **Why it matters:** `PP-06` is the old formula (contains Turmeric, Black Pepper, no Biotin, no Gotu Kola, and its DN Lab COA failed multiple checks) vs current v2 **`lot PPGC60-01`** (`EXP 07/2028`, 2 caps/day, 30 servings). Remove or quarantine v1 units before fulfilling D2C MCF orders so buyers get the right bottle.

- [ ] **Confirm FBA billable packaged weight in Seller Central Fee Preview:**
  - Verify whether each bottle bills at **`≤ 4 oz`** or **`> 4–8 oz`** (`Large Standard` + `3.5%` surcharge) so your actual MCF cost (`~$13.66–$14.75` for 3-unit Trio, `~$9.20–$9.85` for 2-unit Duo) is locked before ads run.

> **Important SKU Spec Update (Supersedes v1 `STRIPE_MCF_CAPI_SETUP.md`):**  
> Ignore the older v1 note in `STRIPE_MCF_CAPI_SETUP.md` that sent `2× R1-KPGB-IGHZ`. The live server source of truth is the **12-plan `website/site/api/_ritual-plans.js`**, which ships **`1×` of each SKU** per bundle across all 3 Ritual Boxes:
> - **Use Case 1 (`/daily-glow-ritual/`):** Trio (`glow_trio_sub` `$69`, `glow_trio_once` `$79`) = `1× 0P-20F7-2VCK` + `1× R1-KPGB-IGHZ` + `1× Pure Prana - Brain - 001.`; Duo (`glow_duo_sub` `$49`, `glow_duo_once` `$55`) = `1× 0P-20F7-2VCK` + `1× R1-KPGB-IGHZ`.
> - **Use Case 2 (`/plant-glow-ritual/`):** Trio (`plant_trio_sub` `$65`, `plant_trio_once` `$75`) = `1× R1-KPGB-IGHZ` + `1× Pure Prana - Brain - 001.` + `1× RT-X4TF-1OB4`; Duo (`plant_duo_sub` `$45`, `plant_duo_once` `$52`) = `1× R1-KPGB-IGHZ` + `1× RT-X4TF-1OB4`.
> - **Use Case 3 (`/daily-longevity-ritual/`):** Trio (`longevity_trio_sub` `$62`, `longevity_trio_once` `$72`) = `1× Pure Prana - Brain - 001.` + `1× LX-90D4-R5SW` + `1× RT-X4TF-1OB4`; Duo (`longevity_duo_sub` `$45`, `longevity_duo_once` `$52`) = `1× Pure Prana - Brain - 001.` + `1× LX-90D4-R5SW`.

---

## 2. Stripe Test Mode → Live Mode & Customer Portal

Run Stripe in **Test Mode first** using the local CLI wizard, verify every webhook and portal flow end-to-end, and switch to Live keys only after explicit sign-off.

- [ ] **Run the interactive CLI setup wizard (writes `website/site/.env`, never committed):**
  ```bash
  cd /Users/shivamd1810gmail.com/ShivamOS/projects/pure-prana-d2c/website/site
  node scripts/setup-checkout.mjs
  ```
  Validate anytime without modifying files:
  ```bash
  cd /Users/shivamd1810gmail.com/ShivamOS/projects/pure-prana-d2c/website/site
  node scripts/setup-checkout.mjs --check
  ```

- [ ] **Enable dynamic payment methods in Stripe Dashboard (Test Mode, then mirror in Live Mode):**
  - Go to **Stripe Dashboard → Settings → Payments → Payment methods** and enable **Cards**, **Apple Pay**, **Google Pay**, and **Link**.
  - `api/create-checkout-session.js` omits `payment_method_types` on purpose so Stripe shows every enabled method for the buyer's device automatically.
  - Keep Stripe product/price names neutral (never use `hormone`, `pms`, `anxiety`, or disease terms).

- [ ] **Configure `STRIPE_AUTOMATIC_TAX` (Spokane, WA origin & nexus):**
  - Keep `STRIPE_AUTOMATIC_TAX=false` in Test Mode until you finish **Stripe Dashboard → Settings → Tax** with **Himalayan Farms LLC (Spokane, WA)** as the origin address and your tax registration / nexus settings.
  - Test one checkout with a WA shipping address, then set `STRIPE_AUTOMATIC_TAX=true` (or omit it, since `true` is default when unset).

- [ ] **Configure Stripe Customer Portal & `PUBLIC_STRIPE_PORTAL_LOGIN_URL`:**
  - In **Stripe Dashboard → Settings → Billing → Customer portal** (Test Mode first, then Live):
    - Enable **Pause subscription**, **Update payment method**, **View invoice history** (skip/billing history), and **Cancel subscription** (match your site copy on whether cancellation is immediate or at period end).
    - Set support email to **`hello@gopureprana.com`** and confirm that inbox is monitored.
  - Enable Stripe's hosted Customer Portal login link (OTP email login) and paste that `https://billing.stripe.com/p/login/...` URL into **`PUBLIC_STRIPE_PORTAL_LOGIN_URL`** (in `.env` and Vercel env vars) so returning email-only subscribers on `/manage-subscription/` can log in safely.

- [ ] **Verify Hard Production Guardrails before any live deploy:**

| Env Var | Vercel Preview (Test) | Vercel Production (Live Test Cap: 35–45 Orders) | Why |
|---|---|---|---|
| `CHECKOUT_DRY_RUN` | `false` (or `true` locally only) | **`false` or unset** | `isDryRunAllowed()` blocks dry-run if `VERCEL_ENV=production` or `sk_live_`, and `setup-checkout.mjs --check` fails if `CHECKOUT_DRY_RUN=true` in prod. |
| `MCF_DISPATCH_MODE` | `dry_run` | **`dry_run`** | Keeps SP-API manual during the 35–45 bundle test cap. |
| `SP_API_LIVE_ENABLED` | `false` | **`false`** | Secondary hard lock preventing automatic Seller Central dispatch. |
| `STRIPE_SECRET_KEY` | `sk_test_...` | `sk_live_...` *(after Test Mode passes)* | Never put `sk_live_...` in `.env.example` or git. |

- [ ] **Run local Stripe CLI webhook tests (requires `stripe` CLI installed and logged in):**
  ```bash
  # Terminal 1: forward Stripe events to local Vercel dev server (prints whsec_... for STRIPE_WEBHOOK_SECRET)
  stripe listen --forward-to http://localhost:3000/api/stripe-webhook

  # Terminal 2: trigger initial order & renewal webhook events
  stripe trigger checkout.session.completed
  stripe trigger invoice.paid
  ```
  - **Confirm:** `invoice.paid` with `billing_reason: "subscription_create"` is **ignored** (prevents double-shipping Order #1); `subscription_cycle` emits a renewal MCF + CAPI event.
  - **Dashboard webhook (Preview & Production later):** Point `https://<domain>/api/stripe-webhook` to `checkout.session.completed` and `invoice.paid` only, and save that endpoint's `whsec_...` as `STRIPE_WEBHOOK_SECRET` in Vercel.

---

## 3. Attribution, Analytics & Webhook Env Vars

Set these in **Vercel → Project Settings → Environment Variables** (Preview & Production as noted) and in `website/site/src/data/attribution.ts`.

| Variable / File | Action Required | Pass Check |
|---|---|---|
| `ORDER_WEBHOOK_URL` | Point to a Google Apps Script webhook or private Slack incoming webhook. | Test `checkout.session.completed` posts `{ seller_fulfillment_order_id, plan, sku, amount_usd, shipping_address, attribution, mcf_payload }` with `BLANK_BOX` and `1×` SKUs for manual Seller Central entry (`Standard` speed, `Ship in blank box`). |
| `GOOGLE_SHEETS_WEBHOOK_URL` | Verify set in Vercel (currently `/api/subscribe` returns `500 Storage not configured` if unset). | Submit 1 test email on `/wellness-guide/` → redirects to `/wellness-guide/thank-you/`, downloads `/wellness-guide.pdf`, and writes a row to your Sheet. |
| `PUBLIC_GA4_MEASUREMENT_ID` | Copy `G-...` from GA4 Admin → Data Streams → Web (`gopureprana.com`) into Vercel Preview & Production. | Real-time GA4 shows pageview on preview/prod. |
| `META_PIXEL_ID` & `META_CAPI_ACCESS_TOKEN` | Copy from **Meta Events Manager → Data Sources → Settings**. | Browser `ViewContent`, `Ritual_Selected`, `Ritual_Checkout_Intent` + server `Purchase` / `Ritual_Confirmed` arrive in Test Events with matching `event_id` and **EMQ `≥ 6.0`** (`6.5–8.0` target). |
| `META_CAPI_TEST_EVENT_CODE` | Use in Test Mode only. **Delete this var from Vercel Production before live ad spend.** | Confirmed absent in Production env vars before launching Meta ads. |
| `META_CAPI_PURCHASE_EVENT` | Check Events Manager **Diagnostics** for any **Health & Wellness / Core Setup** block. | Keep `Purchase` if unrestricted; switch to **`Ritual_Confirmed`** + map a Custom Conversion if restricted. |

- [ ] **Verify & activate Amazon Attribution (`maas=`) tags in `website/site/src/data/attribution.ts`:**
  - Confirm **Brand Referral Bonus** enrollment in Seller Central first.
  - Check these 6 candidate tags (from Jan 2026 `PurePrana/pure-prana-website` notes) in **Amazon Attribution** console (`advertising.amazon.com`) before trusting them, or generate fresh tags:

| ASIN / Key | Product | Candidate Tag in `attribution.ts` Comments | Action |
|---|---|---|---|
| `B0DZ23LJGJ` | Hormonal Balance (Shatavari) | `maas=maas_adg_84A44F397FEA8C72D117122508FB7E23_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or replace |
| `B0CWS4NCCF` | Power Blend (Safed Musli) | `maas=maas_adg_5A8C87AD130CE1AA2FA46560E3E26154_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or replace |
| `B0G3P9BXHK` | Bacopa (Brahmi) & Ashwagandha | `maas=maas_adg_92BD83EF5E1E72462C33FCA02B1F319C_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or replace |
| `B0G3KFMQ42` | Arjuna & Hawthorn | `maas=maas_adg_367A0A2862355C9133CF739634DE3E2F_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or replace |
| `B0G3KPT191` | Elderberry & Giloy | `maas=maas_adg_B7CBE5D63DDC64720D984B1F2490A59F_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or replace |
| `B0G3KDYKY4` | Glutathione & Vegan Collagen Builder | `maas=maas_adg_780E8627089B3C74D1C530B4C8CD5846_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or replace |
| `STORE` | Pure Prana Amazon Brand Store (`/about/`) | None yet (`STORE_ATTRIBUTION_TAG`) | [ ] Create & paste Brand Store tag |
| `B0G3KJRZKL` | Boswellia & Turmeric *(on HOLD)* | None yet (`case 19703269911`) | [ ] Create once listing hold clears |

  - Once pasted, rebuild (`npm run build`) and confirm the `[attribution] ... placeholder` console warning is gone.

---

## 4. DNS, Email Isolation & `vercel.json` Decisions

- [ ] **Fix `www.gopureprana.com` (`NXDOMAIN` today):**
  - Add `www.gopureprana.com` in **Vercel → Project Settings → Domains** (redirecting to `gopureprana.com`).
  - At your DNS registrar, add `CNAME` **`www` → `cname.vercel-dns.com`** (or the exact target Vercel displays).
  - Verify after propagation: `curl -I https://www.gopureprana.com` returns a clean redirect to `https://gopureprana.com/`.

- [ ] **Protect primary domain `gopureprana.com` (`hello@gopureprana.com`):**
  - **SPF (`TXT` on `@`):** Ensure **one** `v=spf1 ... ~all` record exists covering only your primary mailbox provider (e.g., `v=spf1 include:_spf.google.com ~all`). Never publish two `v=spf1` records.
  - **DKIM (`TXT` on `<selector>._domainkey`):** Enable and publish DKIM from your mailbox provider.
  - **DMARC (`TXT` on `_dmarc`):** Start in monitoring mode (`v=DMARC1; p=none; rua=mailto:hello@gopureprana.com; fo=1`) for 2–4 weeks before moving to `p=quarantine` / `p=reject`.

- [ ] **Isolate marketing / ESP emails onto `mail.gopureprana.com`:**
  - Never send newsletters or automated sequences from `gopureprana.com`.
  - Verify **`mail.gopureprana.com`** in your ESP (Buttondown, Kit/ConvertKit, Klaviyo, or Resend) and publish the ESP's **SPF / CNAME (return-path)**, **DKIM**, and optional **`_dmarc.mail.gopureprana.com`** records.
  - Warm up volume gradually and include CAN-SPAM unsubscribe links + physical address for **Himalayan Farms LLC (Spokane, WA)** (copy in `EMAIL_SEQUENCES.md` is scrubbed and ready).

- [ ] **Decide `website/site/vercel.json` `/lthanks` redirect (`307` vs `308`):**
  - Currently `vercel.json` redirects `/lthanks(/?)` on `(www.)?thepureprana.com` to `https://gopureprana.com/free-wellnessplan` with `"permanent": false` (**`307`**).
  - **Your call:** Keep **`307`** if product-insert QR targets might change later, OR change `"permanent": true` (**`308`**) once `/free-wellnessplan/` is permanently locked.

- [ ] **Post-deploy search console check:**
  - Confirm `https://gopureprana.com/robots.txt` allows search + AI search bots (`OAI-SearchBot`, `PerplexityBot`) and submit `https://gopureprana.com/sitemap-index.xml` in **Google Search Console** and **Bing Webmaster Tools**.

---

## 5. Pre-Deploy Verification, `git diff` Review & Exact Deploy Commands

Run these checks in order. Do **not** skip directly to push or production deploy.

### Step 5A — Local Verification Gate (Run Now, Safe Read-Only)
```bash
cd /Users/shivamd1810gmail.com/ShivamOS/projects/pure-prana-d2c/website/site
npm test && npm run qa:all && node scripts/setup-checkout.mjs --check
```
*(Optional extra check on serverless handlers: `node --check api/*.js`.)*

### Step 5B — Diff Review & Git Push (Hard Gate: Explicit In-Chat Yes Required Before `git push`)
```bash
cd /Users/shivamd1810gmail.com/ShivamOS/projects/pure-prana-d2c/website
git status -sb
git diff --stat
git diff
```
Check that `.env` is untracked/ignored, zero live secrets are staged, and all before/after desktop & mobile screenshots look right. Only **after** your explicit in-chat approval:
```bash
# Run ONLY after Shivam approves the diff in chat:
cd /Users/shivamd1810gmail.com/ShivamOS/projects/pure-prana-d2c/website
git push -u origin feat/womens-ritual-bundle
```

### Step 5C — Vercel Preview & Production Deploy (Hard Gate: Explicit In-Chat Yes Required Before `vercel --prod`)
```bash
# 1. Deploy Vercel Preview first and run Test Mode checkout + webhook + CAPI checks:
cd /Users/shivamd1810gmail.com/ShivamOS/projects/pure-prana-d2c/website/site
vercel

# 2. ONLY after Preview Test Mode passes, live Stripe keys + DNS are ready,
#    and Shivam explicitly approves in chat:
vercel --prod
```

### Step 5D — 14-Day Meta Test Stop-Loss & Scale Rules

| Rule | Limit / Target | Action |
|---|---|---|
| **Daily Ad Spend** | **`$50–$75 / day`** | Start across approved creatives; monitor LPV rate (`≥ 75%`) and CVR (`≥ 2.5%`). |
| **14-Day Hard Spend Cap** | **`$1,000–$1,500` max** | Hard stop at `$1,500` unless blended unit economics clearly pass. |
| **Inventory Test Cap** | **`35–45` bundles max** | Pause ads immediately at `45` bundles while `MCF_DISPATCH_MODE=dry_run` is active. |
| **Pass / Scale Gate** | **Blended CPA `≤ $40–$50`** *(or strong Amazon SQP branded-search halo)* | `glow_trio_sub` (`$69`) breaks even on Order #1 at `~$40`; `glow_trio_once` (`$79`) at `~$50`. Revisit Shopify Basic (`$39/mo`) only after passing here. |
| **Kill / Pivot Rule** | **CPA `> $65–$70` after `$1,000` spend** | Pause Meta spend immediately and pivot budget to **TikTok creator seeding**. |
