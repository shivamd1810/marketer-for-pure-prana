# Continuous AEO & SEO Optimization Loop — Real-World GitHub Research

**Task Card:** `#8` (`t-pp-9qr6q-f0bd`) · **Step:** 1 (Research & Synthesis Only) · **Date:** 2026-12-24  
**Target Site:** `gopureprana.com` (Astro `^6.0.7` static site on Vercel, repo `shivamd1810/marketer-for-pure-prana`, ground-truth `reference/products.csv` + `src/data/products.ts`)  
**Risk Profile:** Health / dietary supplements (YMYL, FDA DSHEA, FTC substantiation, Amazon & Meta automated site scans)

---

## Executive Summary

Real-world open-source setups separate **deterministic guardrails** (run on every PR) from **slow, read-only monitoring** (weekly GSC + multi-run AI citation checks) and **human-approved content batches** (monthly PRs).

For a small YMYL supplement site, **auto-publishing AI content is the #1 way to get burned** — Google SpamBrain scaled-content penalties, hallucinated medical claims, and Meta/Amazon landing-page account suspensions. Meanwhile, much of the `llms.txt` hype is noise for consumer SEO: Google ignores it, and empirical studies (~300k domains) show zero statistical correlation with ChatGPT/Perplexity citations. Pure Prana **already has** the best `llms.txt` pattern (a zero-dependency build-time Astro endpoint at `src/pages/llms.txt.ts`).

**Recommended design:** **Option B — Deterministic CI Gate + Weekly Read-Only Signals + Monthly Human-Approved PR Batch.** Zero autonomous deploys, zero daily bot PR spam, zero SaaS bloat.

---

## 0. Baseline: What `gopureprana.com` Already Has (Don't Rebuild)

Auditing `website/site/` (read-only) shows several AEO/SEO fundamentals are already wired:

| Component | Status | Notes |
|---|---|---|
| **Astro + Sitemap** | Present | `astro ^6.0.7`, `@astrojs/sitemap ^3.7.1`, static output, `NOINDEX_PATHS` excluded from sitemap (`astro.config.mjs`). |
| **`/llms.txt`** | Present | Zero-dependency endpoint `src/pages/llms.txt.ts` generated at build time from `src/data/products.ts`, `src/data/brand.ts`, and `getCollection('blog')`. *(Heads-up for Gate 4: line 22 still says "Sold: only on Amazon in the United States".)* |
| **`robots.txt`** | Present | `public/robots.txt` allows search + AI crawlers (`Allow: /`, `Disallow: /api/`) and links `llms.txt` + `sitemap-index.xml`. |
| **Content Schema (Zod)** | Present | `src/content.config.ts` validates `title`, `description`, `publishDate`, `updatedDate`, `keywords`, `relatedProducts`, `summary`, `faq`, and `sources` (URL-validated). `5` blog posts live. |
| **CI Guardrails** | **Missing** | No `.github/workflows/` directory exists today — no automated Vale compliance lint, link check, JSON-LD check, or product-truth parity check runs on PRs. |
| **Monitoring Loop** | **Missing** | No automated Google Search Console (GSC) pull or AI-citation tracking script yet. |

---

## 1. Verified GitHub Repos & Practitioner Patterns

### 1A. Astro AEO/SEO, `llms.txt`, and JSON-LD Schema Validation

| Repository | What It Does | Takeaway for Pure Prana |
|---|---|---|
| [`AnswerDotAI/llms-txt`](https://github.com/AnswerDotAI/llms-txt) | Upstream spec & reference for `/llms.txt` and `/llms-full.txt`. | Pure Prana's built-in `src/pages/llms.txt.ts` already implements this with zero extra dependencies. |
| [`delucis/starlight-llms-txt`](https://github.com/delucis/starlight-llms-txt) | Astro Starlight plugin generating `llms.txt`, `llms-full.txt`, and `llms-small.txt`. | Good reference if migrating to Starlight docs later; unnecessary for Pure Prana's marketing site. |
| [`4hse/astro-llms-txt`](https://github.com/4hse/astro-llms-txt) | Build-time `llms.txt` generator plugin for Astro. | Unnecessary — custom `llms.txt.ts` is cleaner and pulls directly from verified label data. |
| [`RelayStack/astro-seo-toolkit`](https://github.com/RelayStack/astro-seo-toolkit) | Zero-dependency Astro toolkit covering `llms.txt`, JSON-LD, IndexNow, sitemaps, `robots.txt` (~9 stars). | Small community repo; inspect patterns (e.g., IndexNow), don't take a hard dependency on low-star packages. |
| [`zuandabaransyahputra/astro-geo`](https://github.com/zuandabaransyahputra/astro-geo) | Astro GEO integration generating `/llms.txt`, `/llms-full.txt`, and JSON-LD graphs (0 stars). | Skip as a dependency (0 stars / unbattle-tested); Pure Prana's custom endpoint is safer. |
| [`jonasmerlin/astro-seo`](https://github.com/jonasmerlin/astro-seo) | Mature Astro component for meta tags, Open Graph, and Twitter cards. | Optional helper if meta tags grow unwieldy; verify whether Astro 6 compatibility matches needs. |
| [`mitrovicsinisaa/schemaorg-rs`](https://github.com/mitrovicsinisaa/schemaorg-rs) | Fast offline Rust Schema.org + Google Rich Results validator (CLI, WASM, GitHub Action scanning `dist/**/*.html`). | **Strong CI candidate.** Validates built `dist/` JSON-LD offline (including `DietarySupplement`, `Product`, `Article`, `FAQPage`) and can emit SARIF warnings. |
| [`adobe/structured-data-validator`](https://github.com/adobe/structured-data-validator) | JS library validating structured data against Schema.org and Google Rich Results rules. | Good Node-native alternative if avoiding Rust/action dependencies; pair with a small script checking `script[type="application/ld+json"]` in `dist/`. |

**Critical Schema Reality Check (`FAQPage` & `DietarySupplement`):**
- **Google permanently retired `FAQPage` rich results on May 7, 2026** (even for gov/health sites) and stripped FAQ reporting from Search Console and Rich Results Test in June–August 2026. Keeping `FAQPage` JSON-LD is harmless (Google confirmed no penalty) and still gives LLMs clean Q&A chunk boundaries, so **don't delete existing FAQs — just stop expecting SERP dropdowns or building new workflows solely for FAQ rich results.**
- For supplement brands, Schema.org's `DietarySupplement` inherits from `Product`. Prioritize clean **`Product` / `DietarySupplement` schema**, verifiable `Organization`/`Person` author/reviewer markup, and accurate ingredient/origin fields over FAQ snippet gimmicks.

**`robots.txt` AI Crawler Split (Don't Conflate Training vs. Search):**
AI operators decouple **model-training crawlers** from **live search/citation crawlers**:

| User-Agent | Operator | Function | Blocking Removes You From AI Search? |
|---|---|---|---|
| `GPTBot` | OpenAI | Model training | **No** |
| `OAI-SearchBot` | OpenAI | ChatGPT Search retrieval & citations | **Yes** |
| `PerplexityBot` | Perplexity | Live search retrieval & citations | **Yes** |
| `ClaudeBot` | Anthropic | Model training | **No** (`Claude-SearchBot` / `Claude-User` handle search/fetch) |
| `Google-Extended` | Google | Gemini training & grounding token | **No** (Google Search & AI Overviews use `Googlebot`) |

Pure Prana currently uses `User-agent: * / Allow: /`, which welcomes both search and training bots. That maximizes discoverability for a small brand. If Shivam ever wants to protect original content from training later, block only `GPTBot`, `ClaudeBot`, and `Google-Extended` — **never** `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, or `Googlebot`. Also double-check Vercel/CDN WAF bot-protection settings, which can silently override `robots.txt`.

---

### 1B. Open-Source AI-Citation Trackers & GSC Automation

| Repository | What It Does | Tradeoffs / Reality Check |
|---|---|---|
| [`danishashko/geo-aeo-tracker`](https://github.com/danishashko/geo-aeo-tracker) | Local-first MIT Next.js + TS dashboard/CLI tracking mentions, citations, and competitors across ChatGPT, Perplexity, Gemini, Copilot, Google AI Mode, and Grok. Local storage by default, optional Supabase sync. | **Open-source ≠ free.** Requires paid API/scraper credits (e.g., Bright Data, OpenRouter) to run sweeps without rate limits or bot blocks. Best run weekly on a tight prompt set (15–30 buyer prompts). |
| [`ai-search-guru/getcito-worlds-first-open-source-aio-aeo-or-geo-tool`](https://github.com/ai-search-guru/getcito-worlds-first-open-source-aio-aeo-or-geo-tool) | Self-hosted AIO/AEO/GEO platform with scheduled prompts, sentiment, REST API, query fan-outs, content audits, and MCP server support. | Heavier platform footprint than a 5-post static supplement site needs right now; worth revisiting only at multi-brand or large-catalog scale. |
| [`Auriti-Labs/geo-optimizer-skill`](https://github.com/Auriti-Labs/geo-optimizer-skill) | CLI, Python lib, and MCP server (~1.5K stars) behind GeoReady (`geoready.dev`). Audits technical AI-readiness (`robots.txt`, `llms.txt`, JSON-LD, meta, citability) and outputs a 0–100 score. | **High signal, zero API-scraping cost.** Ideal for occasional/monthly technical audits inside an agent workflow, though it measures *readiness*, not live runtime citations. |
| [`AminForou/mcp-gsc`](https://github.com/AminForou/mcp-gsc) | Python MCP server (`mcp-search-console`) connecting GSC API directly to Claude Code / Cursor / Codex. Includes period-over-period diffs (up to 25k rows), `diagnose_traffic_drop`, and `cannibalization-check` patterns. | **Best fit for Pure Prana's agent-first workflow.** Zero dashboard to host; reuse its query/page grouping logic directly in a scheduled Python script or MCP call. |
| [`mamrrez/gsc-mcp-full`](https://github.com/mamrrez/gsc-mcp-full) | Extended Python GSC MCP server with built-in `find_cannibalization` and multi-granular reporting. | Good reference for cannibalization checks alongside `AminForou/mcp-gsc`. |

**GSC Automation Pattern (High-ROI Signals to Pull):**
- **Striking-distance queries:** avg position `4.0–20.0` with meaningful impressions (e.g., `> 50` over 28d) — optimize existing pages instead of creating duplicate new posts.
- **CTR gaps:** high impressions on page 1 (`pos 1–10`) with below-median CTR → test clearer titles/descriptions.
- **Declining queries:** period-over-period (last 28d vs prior 28d, offset by `-3 days`) drops in clicks, impressions, or position.
- **Cannibalization:** group by `query` across `[query, page]` dimensions; flag any query where `≥ 2` distinct URLs split significant impressions.

---

### 1C. PR-Only CI Guardrails (Compliance, Parity, Freshness, Links)

| Tool / Action | Role in Pure Prana CI | Key Configuration Notes |
|---|---|---|
| [`vale-cli/vale-action`](https://github.com/vale-cli/vale-action) *(migrated from `errata-ai/vale-action`)* | Prose & **regulatory compliance linter** on PRs; posts inline review comments (`reporter: github-pr-review`). | Pair with a custom `.github/styles/Config/BannedClaims.yml` (`extends: existence`, `level: error`) blocking FDA/DSHEA/Meta disease triggers (`cure`, `treat`, `prevent`, `diagnose`, `PCOS`, `perimenopause`, `anxiety`, `arthritis`, `blood pressure`, `FDA-approved`, `Made in the USA`, `gelatin capsule`, `GMP-certified` unless linked to cert). Add `.github/styles/vocab.txt` for safe contextual exceptions. |
| [`lycheeverse/lychee-action`](https://github.com/lycheeverse/lychee-action) | Fast Rust async broken-link checker across Markdown and built `dist/**/*.html`. | **Must handle Amazon/Cloudflare bot blocks** (see Pitfall #6 below) via `--exclude` / `lychee.toml`, `--max-concurrency 2–4`, `--retry 3`, and browser-like `user_agent`. |
| **Astro Content Collections + Zod** | Frontmatter contract validator (already in `src/content.config.ts`). | Extend CI to require `updatedDate` freshness warnings and validate `sources` resolve cleanly (PubMed/PMC/NIH ODS/NCCIH). |
| **Custom Product-Parity Test Script** | Deterministic Node/TS script (`scripts/check-product-parity.ts`) run post-build in CI. | Compare `reference/products.csv` ↔ `src/data/products.ts` ↔ rendered `dist/products/**/*.html` + `dist/llms.txt` for exact **ASIN, serving size, capsule count, mg amounts (`Shatavari 300 mg`, `Ashwagandha 150 mg`), origin (`Made in India`), and vegan capsule wording**. Catches silent drift and LLM hallucinations that regex alone misses. |
| [`actions/stale`](https://github.com/actions/stale) | Auto-closes unmerged bot PRs after e.g. `72h–7d` and deletes stale branches. | Prevents PR rot and merge-conflict buildup if any automated bot opens PRs. |

---

## 2. Production Pitfalls, Edge Cases & Failure Modes

Real practitioner postmortems surface **6 major traps** that kill naive AEO/SEO automation loops:

### Trap 1: Auto-Publishing AI YMYL / Supplement Blogs (Catastrophic Risk)
- **Google Scaled Content Abuse:** Since March 2024 and reinforced through 2025–2026 spam updates, SpamBrain wipes out domains that mass-produce thin, template-swapped AI health articles lacking original lab/product evidence or real expert review. Hybrid workflows survive; fully autonomous content mills get de-indexed near-100%.
- **FDA DSHEA + Amazon/Meta Site Scans:** Under DSHEA, a single prohibited disease claim turns a supplement into an "unapproved new drug." Worse, **Meta and Amazon scan destination landing pages, blogs, FAQs, and even customer reviews/UGC** — a compliant ad pointing to one non-compliant blog sentence triggers ad rejection, listing suppression, or full account suspension.
- **Mitigation:** Zero auto-publish. Every edit lands in a human-reviewed PR blocked by Vale banned-claim rules + product-parity checks + optional secondary LLM claim-risk review (flags implicit disease claims that regex misses).

### Trap 2: `llms.txt` Hype vs. Reality
- **What empirical data shows:** Large-scale studies (e.g., SE Ranking across ~300,000 domains) found **virtually zero correlation** between having `/llms.txt` and winning citations in ChatGPT, Claude, or Perplexity.
- **Platform reality:** Google explicitly ignores `llms.txt` for Search, Gemini, and AI Overviews. OpenAI and Perplexity have shown sporadic pings/testing, not official ranking reliance. Anthropic uses it mainly for developer docs. Where `llms.txt` genuinely shines is **AI coding agents** (Cursor, Claude Code), not B2C supplement SEO.
- **Mitigation:** Keep Pure Prana's zero-cost `src/pages/llms.txt.ts` updated (takes minutes because it auto-generates from `products.ts`), **but spend 0% of optimization budget chasing `llms.txt` hacks.** Invest instead in clean HTML, verified ingredient tables, primary PubMed/NIH citations, and real product/lab proof.

### Trap 3: AI-Citation Tracking Volatility & Single-Run Noise
- **Nondeterminism:** Live-GEO studies (e.g., arXiv:2611.01126) and multi-run benchmarks show citation link-set half-lives around **~1 day** — minor prompt/layout tweaks swing Top-1 citations by **20%+** with zero underlying SEO change.
- **Tiny cross-engine overlap:** Tracking studies (e.g., Profound) report only **~11% domain overlap** between ChatGPT (typically 3–8 curated citations/answer) and Perplexity (10–20+ citations/answer). Treating "AI search" as one blended score hides real gaps.
- **Mitigation:** **Never alert on a single prompt run.** Run a fixed panel of 15–25 commercial/informational prompts **3× per run** on a weekly or bi-weekly cadence, track **share-of-voice trends over 4+ weeks** per engine separately, and accept API costs as bounded (or run on-demand before monthly content reviews).

### Trap 4: Google Search Console API Traps
- **Data lag (2–4 days):** Querying "yesterday" returns empty or partial slices. Always set `endDate = today - 3 days`.
- **Row limits (25k/request, 50k/day ceiling):** Small sites like `gopureprana.com` won't hit this now, though crossing `[query, page, date]` accelerates truncation once the catalog grows. Always paginate with `startRow` loops and chunk by week/month.
- **Privacy / anonymity filtering:** GSC strips low-volume/sensitive queries from itemized API rows. Row sums **will not match** property-level totals (can under-report by 10–50% on long-tail sites). Reconcile against site-level totals so scripts don't invent fake "traffic drops."
- **Blended position & cannibalization masking:** GSC reports impression-weighted average position. Two pages alternating at `#2` and `#8` look like a calm `#5`. Always inspect `[query, page]` pairs directly, not query-only averages.

### Trap 5: Automated PR Fatigue & Infinite Bot Loops
- **Review paralysis:** Bots opening 10–15 micro-PRs per week ("meta tweak for post X") bury real code reviews. Unmerged PRs accumulate merge conflicts, CI noise, and get ignored.
- **Infinite loop footgun:** Bot pushes PR → CI lint fails → bot pushes fix commit or new PR → burns CI minutes and notifications forever.
- **Mitigation:**
  1. **Batch** all suggestions into **at most 1 PR per month** (or bi-weekly) labeled `bot:aeo-seo`.
  2. Guard workflows with `if: github.actor != 'github-actions[bot]'` (and your agent bot username) to prevent recursive triggers.
  3. Separate **read-only weekly report** (GitHub Issue or Slack/Markdown artifact — no PR!) from **actionable PRs**.
  4. Apply `actions/stale` to auto-close untouched bot PRs after 7 days.

### Trap 6: `lychee` False Positives on Amazon ASINs & Cloudflare
- **The bug:** GitHub Actions runners use Microsoft/cloud datacenter IPs. Amazon (`amazon.com/dp/B0...`) and Cloudflare-protected sites aggressively return **`403 Forbidden`**, **`503`**, or CAPTCHA challenges to datacenter bots even when links work perfectly for humans.
- **Mitigation:**
  - Exclude or treat `403/503` separately for `amazon.com` (and verify ASIN existence via Scale Insights / SP-API metadata instead of HTTP-scraping `amazon.com` from CI!).
  - Run `lychee` with `--max-concurrency 2 --retry 3` and keep strict `404` checks enabled for **internal links and PubMed/NIH/NCCIH primary source URLs**.

---

## 3. Architectural Options & Tradeoffs (Tailored to Pure Prana)

Context: `gopureprana.com` currently has `5` blog posts, a small SKU catalog, one operator (Shivam), and strict FDA/Meta/Amazon compliance gates.

| Dimension | Option A: Lean CI Only (No Loop) | **Option B: Guardrail CI + Weekly Signals + Monthly PR Batch (Recommended)** | Option C: Continuous Agent Loop (Weekly Auto-PRs + Self-Hosted Tracker) |
|---|---|---|---|
| **On every PR** | Vale compliance lint + Product-parity script + `schemaorg-rs` + `lychee` | Vale compliance lint + Product-parity script + `schemaorg-rs` + `lychee` | Same CI checks |
| **Monitoring** | Manual GSC web checks | Weekly GitHub Action / Antigravity Cloud job writes **read-only report** (GSC API striking-distance, CTR gaps, drops, cannibalization + optional 3×-sampled AI citation check) to an Issue/artifact | Self-hosted `getcito` or `geo-aeo-tracker` + daily Bright Data/OpenRouter sweeps + Supabase DB |
| **Content / SEO edits** | Ad-hoc human edits | **1 batched PR per month** drafted by Antigravity Cloud Agent against top 1–3 GSC/citation opportunities — human reviews diff & merges | Weekly automated PRs (or direct branch commits) for blog posts, meta rewrites, FAQ tweaks |
| **Setup effort** | ~2–4 hours | ~1–2 days | ~1–2 weeks + ongoing infra upkeep |
| **Monthly run cost** | `$0` | `$0–$15/mo` (GitHub Actions free tier + light API credits if tracking citations) | `$50–$200+/mo` (proxy/scraper APIs, Supabase, LLM calls, CI minutes) |
| **YMYL / Compliance risk** | Lowest | **Very Low** (human gate + deterministic CI + zero auto-publish) | Medium-High (PR fatigue causes rubber-stamping; higher drift/claim risk) |
| **PR fatigue** | None | **Minimal** (1 batched PR/month, separate from read-only reports) | High |
| **ROI for 5-post D2C brand** | Good safety net, zero compounding | **Highest ROI** — catches real SEO wins without drowning Shivam | Over-engineered until catalog/traffic is 10× larger |

### Recommended Architecture (Option B)

```mermaid
flowchart LR
  subgraph EveryPR["Every Pull Request (Deterministic CI — Blocks Merge)"]
    V["Vale Health/DSHEA Compliance Lint"]
    P["Product CSV ↔ TS ↔ dist/ Parity Check"]
    S["schemaorg-rs JSON-LD Validation"]
    L["lychee Link Check (exclude Amazon 403/503)"]
    Z["astro build (Zod Frontmatter Gate)"]
  end

  subgraph Weekly["Weekly Read-Only Signal Job (No PRs!)"]
    G["GSC API Pull (today-3d lag, 28d vs prior 28d)"]
    A["Optional: 15–20 Prompt Panel (3× run) via OpenRouter/Perplexity"]
    R["1 Summary Artifact / GitHub Issue (Striking Dist, Drops, Cannibalization)"]
    G --> R
    A --> R
  end

  subgraph Monthly["Monthly Human-Approved Batch"]
    C["Antigravity Cloud Agent reads report + products.csv"]
    PR["Single Batched PR (label: bot:aeo-seo, max 1–3 high-ROI edits)"]
    H["Shivam reviews diff + CI green → Merge → Vercel deploys"]
    C --> PR --> H
  end

  EveryPR -.gates.-> PR
  R --> C
```

**Why Option B wins for Pure Prana:**
1. **Fixes the real gap first:** `website/site/` currently has **zero** CI checks (`no .github/workflows/`). Adding Vale DSHEA linting, product-parity verification, `schemaorg-rs`, and `lychee` protects Meta/Amazon ad accounts immediately — even for manual edits on Wave 1–2 bundle work.
2. **Respects Gate & compliance discipline:** Every copy change passes both a deterministic CI gate (regex + parity + schema + Zod) and Shivam's eyes before touching `main` or Vercel.
3. **Eliminates PR fatigue & noise:** Weekly signals stay read-only; code/copy PRs are batched once a month (max 1–3 targeted updates to *existing* striking-distance pages rather than spamming new AI blog posts).
4. **Zero wasted `llms.txt` or `FAQPage` busywork:** Reuses Pure Prana's existing `llms.txt.ts` and focuses engineering time on product truth, real primary sources, and striking-distance queries.

**Optional Phase 2 Add-ons (Only After Option B Runs Cleanly for 60 Days):**
- Add a lightweight **LLM compliance reviewer step** (advisory PR comment only, never replacing deterministic Vale) to catch *implicit* disease claims that exact word lists miss.
- Add **`Auriti-Labs/geo-optimizer-skill`** as a quarterly technical audit checklist.
- Update `llms.txt.ts` line 22 after `/daily-glow-ritual` ships so AI assistants stop saying Pure Prana sells *only* on Amazon.

---

## 4. Open Decision for Gate 8

- **Option B (Recommended):** Ship the 4-check CI guardrail workflow first (Vale compliance, product parity, `schemaorg-rs`, `lychee`), plus a weekly read-only GSC report and a single monthly human-approved PR batch. Decide whether to include the small paid AI-citation prompt panel (`~$5–$15/mo` in API credits) in V1 or start GSC-only (`$0/mo`).
