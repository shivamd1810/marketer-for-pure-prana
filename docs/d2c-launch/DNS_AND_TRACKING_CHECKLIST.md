# Pure Prana — DNS, Vercel & Tracking Checklist (Gate 1 Manual Actions)

Every item below requires live access to Vercel, your DNS provider, Amazon Seller Central / Attribution, GA4, or an ESP. Agents do **not** execute live DNS, deploy, env-var, or ad-account changes.

---

## 1. Domain & DNS (`gopureprana.com` + `www` + `thepureprana.com`)

- [ ] **Fix `www.gopureprana.com` (currently `NXDOMAIN`):**
  - Add `www.gopureprana.com` in Vercel → Project Settings → Domains (redirecting to apex `gopureprana.com`, or vice versa per your preference).
  - Add the exact DNS `CNAME` record Vercel gives you (typically `www` → `cname.vercel-dns.com`) at your DNS registrar.
  - Verify `curl -I https://www.gopureprana.com` returns a clean redirect to `https://gopureprana.com/`.
- [ ] **Confirm `thepureprana.com` & `www.thepureprana.com` redirects:**
  - `website/site/vercel.json` redirects `thepureprana.com` → `https://gopureprana.com/` (`308` permanent) and `/lthanks` → `https://gopureprana.com/free-wellnessplan` (`permanent: false`, currently `307`).
  - **Decision needed (Gate 1):** Keep `/lthanks` as temporary **`307`** (if QR/insert destination might change again) or switch to permanent **`308`** once the `/free-wellnessplan/` funnel is locked.

---

## 2. Email Authentication & Sending Subdomain Isolation

Do **not** send marketing/ESP broadcasts from your primary cold wholesale inbox domain (`hello@gopureprana.com`). Isolate marketing/ESP sends onto **`mail.gopureprana.com`**.

- [ ] **Root domain (`gopureprana.com`) — protect `hello@gopureprana.com`:**
  - **SPF (`TXT` on `@`):** Confirm a single `v=spf1 ... ~all` record exists covering only your primary mailbox provider (e.g., Google Workspace `include:_spf.google.com ~all`). Never have two `v=spf1` records.
  - **DKIM (`TXT` on `<selector>._domainkey`):** Enable and publish the DKIM key from your mailbox provider.
  - **DMARC (`TXT` on `_dmarc`):** Start in monitoring mode (`v=DMARC1; p=none; rua=mailto:hello@gopureprana.com; fo=1`) and tighten to `p=quarantine` / `p=reject` after checking reports for 2–4 weeks.
- [ ] **Marketing / ESP subdomain (`mail.gopureprana.com`):**
  - Choose and verify your ESP (Buttondown, Kit/ConvertKit, Klaviyo, or Resend) using **`mail.gopureprana.com`** as the sending domain.
  - Publish the exact **SPF / CNAME (return-path)**, **DKIM**, and optional **DMARC (`_dmarc.mail.gopureprana.com`)** records your ESP provides.
  - Warm up sending gradually and include CAN-SPAM unsubscribe links + physical address for Himalayan Farms LLC (Spokane, WA).

---

## 3. Amazon Attribution Tags (`website/site/src/data/attribution.ts`)

Currently every value in `ATTRIBUTION_TAGS` is a placeholder (`maas=ATTRIBUTION_TAG_<ASIN>`), which triggers a build warning and leaves outbound Amazon clicks unattributed (missing Brand Referral Bonus credit).

**Check these 6 existing tags found in comments of `src/data/attribution.ts` (from older `PurePrana/pure-prana-website` repo, Jan 2026) inside the Amazon Attribution console BEFORE trusting or activating them:**

| ASIN | Product | Existing Candidate Tag (Verify First!) | Status |
|------|---------|----------------------------------------|--------|
| `B0DZ23LJGJ` | Hormonal Balance (Shatavari) | `maas=maas_adg_84A44F397FEA8C72D117122508FB7E23_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or create fresh |
| `B0CWS4NCCF` | Power Blend (Safed Musli) | `maas=maas_adg_5A8C87AD130CE1AA2FA46560E3E26154_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or create fresh |
| `B0G3P9BXHK` | Bacopa (Brahmi) & Ashwagandha | `maas=maas_adg_92BD83EF5E1E72462C33FCA02B1F319C_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or create fresh |
| `B0G3KFMQ42` | Arjuna & Hawthorn | `maas=maas_adg_367A0A2862355C9133CF739634DE3E2F_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or create fresh |
| `B0G3KPT191` | Elderberry & Giloy | `maas=maas_adg_B7CBE5D63DDC64720D984B1F2490A59F_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or create fresh |
| `B0G3KDYKY4` | Glutathione & Vegan Collagen Builder | `maas=maas_adg_780E8627089B3C74D1C530B4C8CD5846_afap_abs&ref_=aa_maas&tag=maas` | [ ] Verify active or create fresh |
| `B0G3KJRZKL` | Boswellia & Turmeric *(on HOLD — not listed on site yet)* | None found | [ ] Create tag once listing hold (`case 19703269911`) clears |
| `STORE` | Pure Prana Amazon Brand Store (`/about/`) | None found | [ ] Create Brand Store Attribution tag |

- [ ] Confirm **Brand Referral Bonus** enrollment in Seller Central so attributed sales earn the referral-fee credit.
- [ ] Paste verified tags into `website/site/src/data/attribution.ts` and confirm the `[attribution]` build warning disappears.

---

## 4. Vercel Environment Variables & Email Capture

- [ ] **`PUBLIC_GA4_MEASUREMENT_ID`:** Create/open GA4 Web stream for `gopureprana.com`, copy the `G-XXXXXXXXXX` Measurement ID, and add it to **Vercel → Project Settings → Environment Variables** (Production & Preview).
- [ ] **`GOOGLE_SHEETS_WEBHOOK_URL` vs. Real ESP Hookup:**
  - `api/subscribe.js` currently fails loudly (`500 Storage not configured`) unless `GOOGLE_SHEETS_WEBHOOK_URL` is set in Vercel.
  - **Immediate step:** Verify `GOOGLE_SHEETS_WEBHOOK_URL` is set in Vercel and run one test submit from `/wellness-guide/` (verify redirect to `/wellness-guide/thank-you/` + `/wellness-guide.pdf` download + row written to Google Sheet).
  - **Next step (before automated emails):** Wire `/api/subscribe` directly to your chosen ESP API (sending from `mail.gopureprana.com`), or sync the Google Sheet via Make/Zapier until ESP integration is built. Note `EMAIL_SEQUENCES.md` has been scrubbed and is ready to load.
- [ ] **Trigger redeploy** ONLY after approving the diff and pushing to GitHub.

---

## 5. Amazon / Compliance Follow-Ups Flagged During Scrub

- [ ] **Verify `B0DZ23LJGJ` (`Hormonal Balance`) physical label** if a newer lot replaces FBA lot `R25640`. Site copy is now strictly scoped to `Shatavari 300 mg` and `Ashwagandha 150 mg` only, with unverified `"GMP-certified facility"` phrasing removed.
- [ ] **Verify any promo code (`WELCOME10` etc.)** in Seller Central before mentioning a discount in Email 1 (`EMAIL_SEQUENCES.md`).
- [ ] **Check `robots.txt` + `sitemap-index.xml` after deploy:** Confirm `https://gopureprana.com/robots.txt` explicitly allows `OAI-SearchBot` and `PerplexityBot` and points to `https://gopureprana.com/sitemap-index.xml`, then submit `sitemap-index.xml` in Google Search Console & Bing Webmaster Tools.
