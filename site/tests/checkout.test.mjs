import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  MCF_CATALOG,
  RITUAL_PLANS,
  LEGACY_PLAN_ALIASES,
  ALLOWED_CONTENT_IDS,
  resolvePlan,
  getPlanBySku,
} from "../api/_ritual-plans.js";
import createCheckoutHandler, {
  buildStripeCheckoutParams,
} from "../api/create-checkout-session.js";
import checkoutSessionHandler from "../api/checkout-session.js";
import createPortalHandler from "../api/create-portal-session.js";
import { containsFlaggedHealthTerm } from "../api/meta-capi.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = path.resolve(__dirname, "..");

function createMockReq({
  method = "POST",
  url = "/",
  headers = {},
  body = undefined,
  query = undefined,
} = {}) {
  const normalizedHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    normalizedHeaders[k.toLowerCase()] = v;
  }
  const parsedUrl = new URL(url, "https://gopureprana.com");
  const derivedQuery = query ?? Object.fromEntries(parsedUrl.searchParams.entries());
  return {
    method,
    url,
    query: derivedQuery,
    headers: normalizedHeaders,
    body,
    socket: { remoteAddress: "127.0.0.1" },
  };
}

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    headers,
    body: undefined,
    ended: false,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
    },
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(payload) {
      res.body = payload;
      res.ended = true;
      return res;
    },
    end(payload) {
      if (payload !== undefined) res.body = payload;
      res.ended = true;
      return res;
    },
  };
  return res;
}

const EXPECTED_PLANS = [
  {
    id: "glow_trio_sub",
    ritual: "glow",
    pageSlug: "daily-glow-ritual",
    mode: "subscription",
    unitAmount: 6900,
    capsules: 180,
    sku: "pp-ritual-glow-trio-sub",
    mcfSkus: ["0P-20F7-2VCK", "R1-KPGB-IGHZ", "Pure Prana - Brain - 001."],
  },
  {
    id: "glow_trio_once",
    ritual: "glow",
    pageSlug: "daily-glow-ritual",
    mode: "payment",
    unitAmount: 7900,
    capsules: 180,
    sku: "pp-ritual-glow-trio-once",
    mcfSkus: ["0P-20F7-2VCK", "R1-KPGB-IGHZ", "Pure Prana - Brain - 001."],
  },
  {
    id: "glow_duo_sub",
    ritual: "glow",
    pageSlug: "daily-glow-ritual",
    mode: "subscription",
    unitAmount: 4900,
    capsules: 120,
    sku: "pp-ritual-glow-duo-sub",
    mcfSkus: ["0P-20F7-2VCK", "R1-KPGB-IGHZ"],
  },
  {
    id: "glow_duo_once",
    ritual: "glow",
    pageSlug: "daily-glow-ritual",
    mode: "payment",
    unitAmount: 5500,
    capsules: 120,
    sku: "pp-ritual-glow-duo-once",
    mcfSkus: ["0P-20F7-2VCK", "R1-KPGB-IGHZ"],
  },
  {
    id: "plant_trio_sub",
    ritual: "plant",
    pageSlug: "plant-glow-ritual",
    mode: "subscription",
    unitAmount: 6500,
    capsules: 180,
    sku: "pp-ritual-plant-trio-sub",
    mcfSkus: ["R1-KPGB-IGHZ", "Pure Prana - Brain - 001.", "RT-X4TF-1OB4"],
  },
  {
    id: "plant_trio_once",
    ritual: "plant",
    pageSlug: "plant-glow-ritual",
    mode: "payment",
    unitAmount: 7500,
    capsules: 180,
    sku: "pp-ritual-plant-trio-once",
    mcfSkus: ["R1-KPGB-IGHZ", "Pure Prana - Brain - 001.", "RT-X4TF-1OB4"],
  },
  {
    id: "plant_duo_sub",
    ritual: "plant",
    pageSlug: "plant-glow-ritual",
    mode: "subscription",
    unitAmount: 4500,
    capsules: 120,
    sku: "pp-ritual-plant-duo-sub",
    mcfSkus: ["R1-KPGB-IGHZ", "RT-X4TF-1OB4"],
  },
  {
    id: "plant_duo_once",
    ritual: "plant",
    pageSlug: "plant-glow-ritual",
    mode: "payment",
    unitAmount: 5200,
    capsules: 120,
    sku: "pp-ritual-plant-duo-once",
    mcfSkus: ["R1-KPGB-IGHZ", "RT-X4TF-1OB4"],
  },
  {
    id: "longevity_trio_sub",
    ritual: "longevity",
    pageSlug: "daily-longevity-ritual",
    mode: "subscription",
    unitAmount: 6200,
    capsules: 180,
    sku: "pp-ritual-longevity-trio-sub",
    mcfSkus: ["Pure Prana - Brain - 001.", "LX-90D4-R5SW", "RT-X4TF-1OB4"],
  },
  {
    id: "longevity_trio_once",
    ritual: "longevity",
    pageSlug: "daily-longevity-ritual",
    mode: "payment",
    unitAmount: 7200,
    capsules: 180,
    sku: "pp-ritual-longevity-trio-once",
    mcfSkus: ["Pure Prana - Brain - 001.", "LX-90D4-R5SW", "RT-X4TF-1OB4"],
  },
  {
    id: "longevity_duo_sub",
    ritual: "longevity",
    pageSlug: "daily-longevity-ritual",
    mode: "subscription",
    unitAmount: 4500,
    capsules: 120,
    sku: "pp-ritual-longevity-duo-sub",
    mcfSkus: ["Pure Prana - Brain - 001.", "LX-90D4-R5SW"],
  },
  {
    id: "longevity_duo_once",
    ritual: "longevity",
    pageSlug: "daily-longevity-ritual",
    mode: "payment",
    unitAmount: 5200,
    capsules: 120,
    sku: "pp-ritual-longevity-duo-once",
    mcfSkus: ["Pure Prana - Brain - 001.", "LX-90D4-R5SW"],
  },
];

describe("api/_ritual-plans.js", () => {
  it("exposes all 12 canonical plans with exact prices, capsules, and MCF SKUs", () => {
    assert.equal(Object.keys(RITUAL_PLANS).length, 12);

    for (const expected of EXPECTED_PLANS) {
      const plan = RITUAL_PLANS[expected.id];
      assert.ok(plan, `Missing canonical plan ${expected.id}`);
      assert.equal(plan.ritual, expected.ritual);
      assert.equal(plan.pageSlug, expected.pageSlug);
      assert.equal(plan.mode, expected.mode);
      assert.equal(plan.unitAmount, expected.unitAmount);
      assert.equal(plan.capsules, expected.capsules);
      assert.equal(plan.sku, expected.sku);
      assert.deepEqual([...plan.mcfSkus], expected.mcfSkus);
      assert.equal(plan.mcfItems.length, expected.mcfSkus.length);
      for (const sku of expected.mcfSkus) {
        assert.ok(MCF_CATALOG[sku], `Missing MCF_CATALOG entry for ${sku}`);
      }
      assert.ok(ALLOWED_CONTENT_IDS.has(plan.sku));
      assert.equal(getPlanBySku(plan.sku).id, plan.id);
      assert.equal(containsFlaggedHealthTerm(plan.productName), false);
      assert.equal(containsFlaggedHealthTerm(plan.description), false);
      assert.equal(containsFlaggedHealthTerm(plan.sku), false);
    }
  });

  it("resolves all 4 legacy aliases and rejects unknown plans", () => {
    assert.equal(Object.keys(LEGACY_PLAN_ALIASES).length, 4);
    for (const [alias, canonicalId] of Object.entries(LEGACY_PLAN_ALIASES)) {
      const resolved = resolvePlan(alias);
      assert.equal(resolved?.id, canonicalId);
    }
    assert.equal(getPlanBySku("pp-ritual-trio-sub")?.id, "glow_trio_sub");
    assert.equal(getPlanBySku("pp-ritual-duo-once")?.id, "glow_duo_once");
    assert.equal(resolvePlan("nonexistent_plan"), null);
    assert.equal(resolvePlan(null), null);
  });
});

describe("Checkout & Portal APIs", () => {
  let savedEnv;
  let originalFetch;

  beforeEach(() => {
    savedEnv = { ...process.env };
    originalFetch = globalThis.fetch;
    delete process.env.VERCEL_ENV;
    delete process.env.STRIPE_SECRET_KEY;
    delete process.env.CHECKOUT_DRY_RUN;
    delete process.env.STRIPE_AUTOMATIC_TAX;
    delete process.env.SITE_URL;
    for (const key of Object.keys(process.env)) {
      if (key.startsWith("STRIPE_PAYMENT_LINK_") || key.startsWith("STRIPE_PRICE_RITUAL_")) {
        delete process.env[key];
      }
    }
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    for (const key of Object.keys(process.env)) {
      if (!(key in savedEnv)) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, savedEnv);
  });

  describe("api/create-checkout-session.js", () => {
    it("builds compliant Stripe params for all 12 canonical plans and 4 aliases", () => {
      for (const expected of EXPECTED_PLANS) {
        const { params, plan, metadata } = buildStripeCheckoutParams(
          {
            plan: expected.id,
            utm: { utm_source: "meta", utm_campaign: "glow_launch_q1" },
            fbp: "fb.1.1700000000.12345",
            source_url: `https://gopureprana.com/${expected.pageSlug}/?plan=${expected.id}`,
          },
          { baseUrl: "https://gopureprana.com", env: {} }
        );

        assert.equal(plan.id, expected.id);
        assert.equal(params.get("mode"), expected.mode);
        assert.equal(
          params.get("line_items[0][price_data][unit_amount]"),
          String(expected.unitAmount)
        );
        assert.equal(params.get("automatic_tax[enabled]"), "true");
        assert.equal(params.get("shipping_address_collection[allowed_countries][0]"), "US");
        assert.equal(params.get("phone_number_collection[enabled]"), "true");

        for (const key of params.keys()) {
          assert.equal(
            key.startsWith("payment_method_types"),
            false,
            `Unexpected payment_method_types key: ${key}`
          );
        }

        if (expected.mode === "subscription") {
          assert.equal(params.get("line_items[0][price_data][recurring][interval]"), "day");
          assert.equal(params.get("line_items[0][price_data][recurring][interval_count]"), "60");
          assert.equal(params.get("subscription_data[metadata][sku]"), expected.sku);
          assert.equal(params.get("subscription_data[metadata][plan]"), expected.id);
          assert.equal(params.has("customer_creation"), false);
        } else {
          assert.equal(params.get("customer_creation"), "always");
          assert.equal(params.get("payment_intent_data[metadata][sku]"), expected.sku);
        }

        assert.equal(containsFlaggedHealthTerm(metadata.source_url), false);
      }

      for (const [alias, canonicalId] of Object.entries(LEGACY_PLAN_ALIASES)) {
        const { plan } = buildStripeCheckoutParams({ plan: alias });
        assert.equal(plan.id, canonicalId);
      }
    });

    it("scrubs flagged health terms from metadata and supports STRIPE_AUTOMATIC_TAX=false", () => {
      const { params, metadata } = buildStripeCheckoutParams(
        {
          plan: "glow_trio_sub",
          utm: { utm_campaign: "pcos_relief_ad", utm_source: "meta" },
          source_url: "https://gopureprana.com/hormone-cure/?pms=1&utm_source=meta",
        },
        { env: { STRIPE_AUTOMATIC_TAX: "false" } }
      );
      assert.equal(params.get("automatic_tax[enabled]"), "false");
      assert.equal(metadata.utm_campaign, "");
      assert.equal(params.has("metadata[utm_campaign]"), false);
      assert.equal(metadata.utm_source, "meta");
      assert.equal(containsFlaggedHealthTerm(metadata.source_url), false);
    });

    it("returns 200 dry_run response in non-prod when CHECKOUT_DRY_RUN=true without calling Stripe", async () => {
      process.env.CHECKOUT_DRY_RUN = "true";
      let fetchCalls = 0;
      globalThis.fetch = async () => {
        fetchCalls += 1;
        throw new Error("Stripe should not be called in dry-run mode");
      };

      const req = createMockReq({
        method: "POST",
        headers: { origin: "http://127.0.0.1:4321" },
        body: { plan: "plant_trio_sub" },
      });
      const res = createMockRes();
      await createCheckoutHandler(req, res);

      assert.equal(fetchCalls, 0);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.dry_run, true);
      assert.equal(res.body.plan, "plant_trio_sub");
      assert.equal(res.body.sku, "pp-ritual-plant-trio-sub");
      assert.match(res.body.id, /^cs_dryrun_/);
      assert.ok(res.body.url.includes("session_id=cs_dryrun_"));
      assert.ok(res.body.url.includes("plan=plant_trio_sub"));
    });

    it("blocks dry-run when VERCEL_ENV=production or STRIPE_SECRET_KEY=sk_live_*", async () => {
      process.env.VERCEL_ENV = "production";
      process.env.CHECKOUT_DRY_RUN = "true";
      let fetchCalls = 0;
      globalThis.fetch = async () => {
        fetchCalls += 1;
        return new Response("{}", { status: 200 });
      };

      const prodReq = createMockReq({
        method: "POST",
        headers: { origin: "https://gopureprana.com" },
        body: { plan: "glow_trio_sub", dry_run: true },
      });
      const prodRes = createMockRes();
      await createCheckoutHandler(prodReq, prodRes);

      assert.equal(fetchCalls, 0);
      assert.notEqual(prodRes.statusCode, 200);
      assert.notEqual(prodRes.body?.dry_run, true);

      delete process.env.VERCEL_ENV;
      process.env.STRIPE_SECRET_KEY = "sk_live_mock_lock_key_000";
      process.env.CHECKOUT_DRY_RUN = "true";

      globalThis.fetch = async (url) => {
        fetchCalls += 1;
        assert.equal(url, "https://api.stripe.com/v1/checkout/sessions");
        return new Response(
          JSON.stringify({ id: "cs_live_mock", url: "https://checkout.stripe.com/c/pay/cs_live_mock" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      };

      const liveReq = createMockReq({
        method: "POST",
        headers: { origin: "https://gopureprana.com" },
        body: { plan: "glow_trio_sub", dry_run: true },
      });
      const liveRes = createMockRes();
      await createCheckoutHandler(liveReq, liveRes);

      assert.equal(fetchCalls, 1);
      assert.equal(liveRes.statusCode, 200);
      assert.notEqual(liveRes.body?.dry_run, true);
      assert.equal(liveRes.body.id, "cs_live_mock");
    });

    it("falls back safely to STRIPE_PAYMENT_LINK_<PLAN> preserving existing query params", async () => {
      process.env.STRIPE_SECRET_KEY = "sk_test_replace_me";
      process.env.STRIPE_PAYMENT_LINK_GLOW_TRIO_SUB =
        "https://buy.stripe.com/test_ritual?prefilled_promo_code=SAVE10";

      let fetchCalls = 0;
      globalThis.fetch = async () => {
        fetchCalls += 1;
        throw new Error("Stripe API should not be called during payment link fallback");
      };

      const req = createMockReq({
        method: "POST",
        headers: { origin: "https://gopureprana.com" },
        body: { plan: "glow_trio_sub", event_id: "evt_pl_123" },
      });
      const res = createMockRes();
      await createCheckoutHandler(req, res);

      assert.equal(fetchCalls, 0);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.fallback, "payment_link");
      const parsed = new URL(res.body.url);
      assert.equal(parsed.origin, "https://buy.stripe.com");
      assert.equal(parsed.searchParams.get("prefilled_promo_code"), "SAVE10");
      assert.equal(parsed.searchParams.get("client_reference_id"), "evt_pl_123");
    });

    it("calls Stripe /v1/checkout/sessions with mocked fetch and enforces 503/403/405 guards", async () => {
      // 405 on GET
      const getRes = createMockRes();
      await createCheckoutHandler(createMockReq({ method: "GET" }), getRes);
      assert.equal(getRes.statusCode, 405);

      // 403 on disallowed origin
      const badOriginRes = createMockRes();
      await createCheckoutHandler(
        createMockReq({
          method: "POST",
          headers: { origin: "https://evil.example.com" },
          body: { plan: "glow_trio_sub" },
        }),
        badOriginRes
      );
      assert.equal(badOriginRes.statusCode, 403);

      // 503 when key is missing or placeholder without fallback
      process.env.STRIPE_SECRET_KEY = "sk_test_replace_me";
      const unconfiguredRes = createMockRes();
      await createCheckoutHandler(
        createMockReq({
          method: "POST",
          headers: { origin: "https://gopureprana.com" },
          body: { plan: "longevity_trio_sub" },
        }),
        unconfiguredRes
      );
      assert.equal(unconfiguredRes.statusCode, 503);
      assert.equal(unconfiguredRes.body.code, "STRIPE_NOT_CONFIGURED");

      // 200 with mocked Stripe fetch
      process.env.STRIPE_SECRET_KEY = "sk_test_valid_mock_001";
      let capturedFetch = null;
      globalThis.fetch = async (url, init) => {
        capturedFetch = { url, init };
        return new Response(
          JSON.stringify({
            id: "cs_test_session_999",
            url: "https://checkout.stripe.com/c/pay/cs_test_session_999",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      };

      const okRes = createMockRes();
      await createCheckoutHandler(
        createMockReq({
          method: "POST",
          headers: { origin: "https://gopureprana.com" },
          body: { plan: "longevity_trio_sub", event_id: "pp_evt_999" },
        }),
        okRes
      );

      assert.equal(okRes.statusCode, 200);
      assert.equal(capturedFetch.url, "https://api.stripe.com/v1/checkout/sessions");
      assert.equal(capturedFetch.init.headers.Authorization, "Bearer sk_test_valid_mock_001");
      assert.deepEqual(okRes.body, {
        id: "cs_test_session_999",
        url: "https://checkout.stripe.com/c/pay/cs_test_session_999",
        plan: "longevity_trio_sub",
        sku: "pp-ritual-longevity-trio-sub",
        event_id: "pp_evt_999",
      });
    });
  });

  describe("api/checkout-session.js", () => {
    it("returns 200 preview summary in non-prod and blocks preview IDs in production/sk_live", async () => {
      const req = createMockReq({
        method: "GET",
        url: "/api/checkout-session?session_id=cs_preview_abc123&plan=plant_trio_sub",
        headers: { origin: "http://127.0.0.1:4321" },
      });
      const res = createMockRes();
      await checkoutSessionHandler(req, res);

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.ok, true);
      assert.equal(res.body.mode, "preview");
      assert.equal(res.body.plan, "plant_trio_sub");
      assert.equal(res.body.amount_cents, 6500);
      assert.match(res.body.mcf_order_id, /^PP-[0-9A-F]{24}$/);

      // Production lock
      process.env.VERCEL_ENV = "production";
      const prodRes = createMockRes();
      await checkoutSessionHandler(
        createMockReq({
          method: "GET",
          url: "/api/checkout-session?session_id=cs_dryrun_abc123&plan=glow_trio_sub",
        }),
        prodRes
      );
      assert.ok([400, 403].includes(prodRes.statusCode));
      assert.notEqual(prodRes.body?.ok, true);

      // sk_live lock
      delete process.env.VERCEL_ENV;
      process.env.STRIPE_SECRET_KEY = "sk_live_mock_123";
      const liveRes = createMockRes();
      await checkoutSessionHandler(
        createMockReq({
          method: "GET",
          url: "/api/checkout-session?session_id=cs_preview_abc123&plan=glow_trio_sub",
        }),
        liveRes
      );
      assert.ok([400, 403].includes(liveRes.statusCode));
      assert.notEqual(liveRes.body?.ok, true);
    });

    it("rejects invalid session_id with 400 and masks PII on cs_test_* lookups", async () => {
      const badRes = createMockRes();
      await checkoutSessionHandler(
        createMockReq({
          method: "GET",
          url: "/api/checkout-session?session_id=invalid_id_123",
        }),
        badRes
      );
      assert.equal(badRes.statusCode, 400);

      process.env.STRIPE_SECRET_KEY = "sk_test_valid_mock_002";
      let calledUrl = "";
      globalThis.fetch = async (url) => {
        calledUrl = url;
        return new Response(
          JSON.stringify({
            id: "cs_test_order_777",
            livemode: false,
            status: "complete",
            payment_status: "paid",
            amount_total: 6900,
            currency: "usd",
            subscription: "sub_test_777",
            metadata: {
              plan: "glow_trio_sub",
              sku: "pp-ritual-glow-trio-sub",
            },
            customer_details: {
              email: "alice.customer@example.com",
              name: "Alice SecretName",
              phone: "+15095550101",
              address: {
                line1: "742 Evergreen Terrace",
                city: "Spokane",
                state: "WA",
                postal_code: "99201",
                country: "US",
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      };

      const okRes = createMockRes();
      await checkoutSessionHandler(
        createMockReq({
          method: "GET",
          url: "/api/checkout-session?session_id=cs_test_order_777",
        }),
        okRes
      );

      assert.equal(okRes.statusCode, 200);
      assert.ok(calledUrl.includes("/v1/checkout/sessions/cs_test_order_777"));
      const serialized = JSON.stringify(okRes.body);
      assert.equal(serialized.includes("alice.customer@example.com"), false);
      assert.equal(serialized.includes("742 Evergreen Terrace"), false);
      assert.equal(serialized.includes("+15095550101"), false);
      assert.match(okRes.body.customer_email_masked, /^a\*+@example\.com$/i);
      assert.equal(okRes.body.plan, "glow_trio_sub");
      assert.equal(okRes.body.amount_cents, 6900);
      assert.equal(okRes.body.has_subscription, true);
    });
  });

  describe("api/create-portal-session.js", () => {
    it("rejects email-only or missing session_id with 400 without calling Stripe", async () => {
      process.env.STRIPE_SECRET_KEY = "sk_test_valid_mock_003";
      let fetchCalls = 0;
      globalThis.fetch = async () => {
        fetchCalls += 1;
        throw new Error("Must never query customers by email");
      };

      const res = createMockRes();
      await createPortalHandler(
        createMockReq({
          method: "POST",
          headers: { origin: "https://gopureprana.com" },
          body: { email: "victim@example.com" },
        }),
        res
      );

      assert.equal(fetchCalls, 0);
      assert.equal(res.statusCode, 400);
    });

    it("rejects email mismatch with 403 and creates Billing Portal session with locked return_url", async () => {
      process.env.STRIPE_SECRET_KEY = "sk_test_valid_mock_003";
      const stripeCalls = [];
      globalThis.fetch = async (url, init) => {
        stripeCalls.push({ url, init });
        if (url.includes("/v1/checkout/sessions/")) {
          return new Response(
            JSON.stringify({
              id: "cs_test_portal_123",
              customer: "cus_portal_123",
              customer_details: { email: "buyer@example.com" },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        if (url === "https://api.stripe.com/v1/billing_portal/sessions") {
          return new Response(
            JSON.stringify({
              id: "bps_test_123",
              url: "https://billing.stripe.com/p/session/test_portal_123",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        throw new Error(`Unexpected URL: ${url}`);
      };

      // Mismatched email -> 403, never creates portal session
      const mismatchRes = createMockRes();
      await createPortalHandler(
        createMockReq({
          method: "POST",
          headers: { origin: "https://gopureprana.com" },
          body: { session_id: "cs_test_portal_123", email: "attacker@example.com" },
        }),
        mismatchRes
      );
      assert.equal(mismatchRes.statusCode, 403);
      assert.equal(stripeCalls.length, 1);

      // Valid session_id + case-insensitive email match -> 200 + locked return_url
      stripeCalls.length = 0;
      const okRes = createMockRes();
      await createPortalHandler(
        createMockReq({
          method: "POST",
          headers: { origin: "https://gopureprana.com" },
          body: {
            session_id: "cs_test_portal_123",
            email: "BUYER@example.com",
            return_url: "https://evil.phish/redirect",
          },
        }),
        okRes
      );

      assert.equal(okRes.statusCode, 200);
      assert.equal(okRes.body.url, "https://billing.stripe.com/p/session/test_portal_123");
      assert.equal(stripeCalls.length, 2);
      const portalBody = new URLSearchParams(stripeCalls[1].init.body);
      assert.equal(portalBody.get("customer"), "cus_portal_123");
      assert.equal(portalBody.get("return_url"), "https://gopureprana.com/manage-subscription/");
    });

    it("supports dry-run in non-prod and blocks dry-run in production/sk_live", async () => {
      const dryRes = createMockRes();
      await createPortalHandler(
        createMockReq({
          method: "POST",
          headers: { origin: "http://127.0.0.1:4321" },
          body: { session_id: "cs_preview_portal_1" },
        }),
        dryRes
      );
      assert.equal(dryRes.statusCode, 200);
      assert.equal(dryRes.body.dry_run, true);
      assert.ok(dryRes.body.url.includes("/manage-subscription/"));

      process.env.VERCEL_ENV = "production";
      const prodRes = createMockRes();
      await createPortalHandler(
        createMockReq({
          method: "POST",
          headers: { origin: "https://gopureprana.com" },
          body: { session_id: "cs_dryrun_portal_1" },
        }),
        prodRes
      );
      assert.ok([400, 403].includes(prodRes.statusCode));
      assert.notEqual(prodRes.body?.dry_run, true);
    });
  });

  describe("scripts/setup-checkout.mjs --check", () => {
    it("exits 0 for safe test/dry-run config and non-zero if sk_live_ + CHECKOUT_DRY_RUN=true", () => {
      const scriptPath = path.join(SITE_ROOT, "scripts/setup-checkout.mjs");
      assert.ok(fs.existsSync(scriptPath), `Missing ${scriptPath}`);

      const safeRun = spawnSync(process.execPath, [scriptPath, "--check"], {
        cwd: SITE_ROOT,
        encoding: "utf8",
        env: {
          ...process.env,
          STRIPE_SECRET_KEY: "sk_test_replace_me",
          CHECKOUT_DRY_RUN: "false",
          MCF_DISPATCH_MODE: "dry_run",
          SP_API_LIVE_ENABLED: "false",
        },
      });
      assert.equal(safeRun.status, 0, safeRun.stderr || safeRun.stdout);

      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pp-setup-check-"));
      try {
        fs.writeFileSync(
          path.join(tmpDir, ".env"),
          [
            "STRIPE_SECRET_KEY=sk_live_forbidden_combo",
            "CHECKOUT_DRY_RUN=true",
            "MCF_DISPATCH_MODE=dry_run",
            "SP_API_LIVE_ENABLED=false",
          ].join("\n"),
          "utf8"
        );

        const unsafeRun = spawnSync(process.execPath, [scriptPath, "--check"], {
          cwd: tmpDir,
          encoding: "utf8",
          env: {
            ...process.env,
            STRIPE_SECRET_KEY: "sk_live_forbidden_combo",
            CHECKOUT_DRY_RUN: "true",
            MCF_DISPATCH_MODE: "dry_run",
            SP_API_LIVE_ENABLED: "false",
          },
        });
        assert.notEqual(unsafeRun.status, 0);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });
  });
});
