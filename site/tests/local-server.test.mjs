import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  createLocalCheckoutServer,
  parseEnvContent,
} from "../scripts/local-checkout-server.mjs";
import {
  getAllowedOrigin,
  scrubEventSourceUrl,
} from "../api/meta-capi.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(SITE_ROOT, "dist");

function signStripeWebhook(rawBody, secret, timestamp = Math.floor(Date.now() / 1000)) {
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
  return `t=${timestamp},v1=${sig}`;
}

describe("scripts/local-checkout-server.mjs", () => {
  let instance = null;

  afterEach(async () => {
    if (instance) {
      await instance.close();
      instance = null;
    }
  });

  it("parses .env lines safely without leaking or corrupting values", () => {
    const parsed = parseEnvContent([
      "# comment line",
      "",
      "STRIPE_SECRET_KEY=sk_test_replace_me",
      'SITE_URL="http://127.0.0.1:4321"',
      "export MCF_DISPATCH_MODE='dry_run'",
      "BAD KEY=ignored",
    ].join("\n"));

    assert.deepEqual(parsed, {
      STRIPE_SECRET_KEY: "sk_test_replace_me",
      SITE_URL: "http://127.0.0.1:4321",
      MCF_DISPATCH_MODE: "dry_run",
    });
  });

  it("refuses to start when sk_live_ is combined with CHECKOUT_DRY_RUN=true", async () => {
    await assert.rejects(
      () =>
        createLocalCheckoutServer({
          distDir: DIST_DIR,
          host: "127.0.0.1",
          port: 0,
          env: {
            STRIPE_SECRET_KEY: "sk_live_forbidden_local_combo",
            CHECKOUT_DRY_RUN: "true",
          },
        }),
      /sk_live_/
    );
  });

  it("serves static HTML routes and full /api/* checkout, portal, meta-capi, and webhook endpoints", async () => {
    const webhookSecret = "whsec_local_server_test_secret";
    instance = await createLocalCheckoutServer({
      distDir: DIST_DIR,
      host: "127.0.0.1",
      port: 0,
      env: {
        STRIPE_SECRET_KEY: "sk_test_replace_me",
        CHECKOUT_DRY_RUN: "",
        VERCEL_ENV: "",
        STRIPE_WEBHOOK_SECRET: webhookSecret,
        MCF_DISPATCH_MODE: "dry_run",
        SP_API_LIVE_ENABLED: "false",
        META_PIXEL_ID: "",
        META_CAPI_ACCESS_TOKEN: "",
      },
    });

    assert.equal(instance.mode, "dry_run");

    // 1. Static HTML serving
    const homeResp = await fetch(`${instance.url}/`);
    assert.equal(homeResp.status, 200);
    assert.match(homeResp.headers.get("content-type") || "", /text\/html/);
    const homeHtml = await homeResp.text();
    assert.match(homeHtml, /Pure Prana/i);

    const glowResp = await fetch(`${instance.url}/daily-glow-ritual/`);
    assert.equal(glowResp.status, 200);
    assert.match(glowResp.headers.get("content-type") || "", /text\/html/);
    const glowHtml = await glowResp.text();
    assert.match(glowHtml, /Balance, Glow|Daily Glow/i);

    // 2. POST /api/create-checkout-session (dry_run default)
    const createResp = await fetch(`${instance.url}/api/create-checkout-session`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: instance.url,
      },
      body: JSON.stringify({
        plan: "glow_trio_sub",
        event_id: "evt_local_srv_1",
      }),
    });
    assert.equal(createResp.status, 200);
    const created = await createResp.json();
    assert.equal(created.dry_run, true);
    assert.equal(created.plan, "glow_trio_sub");
    assert.match(created.id, /^cs_dryrun_/);
    assert.ok(created.url.startsWith(`${instance.url}/daily-glow-ritual/thank-you/`));

    // 3. GET /api/checkout-session (verified dry-run summary)
    const verifyResp = await fetch(
      `${instance.url}/api/checkout-session?session_id=${encodeURIComponent(
        created.id
      )}&plan=glow_trio_sub`,
      { headers: { Origin: instance.url } }
    );
    assert.equal(verifyResp.status, 200);
    const summary = await verifyResp.json();
    assert.equal(summary.ok, true);
    assert.equal(summary.mode, "preview");
    assert.equal(summary.amount_cents, 6900);
    assert.match(summary.mcf_order_id, /^PP-[0-9A-F]{24}$/);

    // 4. POST /api/create-portal-session (dry-run portal redirect)
    const portalResp = await fetch(`${instance.url}/api/create-portal-session`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: instance.url,
      },
      body: JSON.stringify({ session_id: created.id }),
    });
    assert.equal(portalResp.status, 200);
    const portal = await portalResp.json();
    assert.equal(portal.ok, true);
    assert.equal(portal.dry_run, true);
    assert.ok(portal.url.includes("/manage-subscription/"));

    // 5. POST /api/meta-capi (returns 200, never 404)
    const capiResp = await fetch(`${instance.url}/api/meta-capi`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: instance.url,
      },
      body: JSON.stringify({
        event_name: "ViewContent",
        event_id: "evt_capi_local_1",
        source_url: `${instance.url}/daily-glow-ritual/?plan=glow_trio_sub`,
        custom_data: {
          value: 69,
          content_ids: ["pp-ritual-glow-trio-sub"],
        },
      }),
    });
    assert.equal(capiResp.status, 200);
    const capiBody = await capiResp.json();
    assert.equal(capiBody.skipped, true);
    assert.equal(capiBody.reason, "META_CAPI_NOT_CONFIGURED");

    // 6. POST /api/stripe-webhook raw-body HMAC validation
    const webhookBody = JSON.stringify({
      id: "evt_wh_local_1",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_wh_local_1",
          payment_status: "paid",
          amount_total: 6900,
          currency: "usd",
          metadata: { plan: "glow_trio_sub", sku: "pp-ritual-glow-trio-sub" },
          customer_details: { email: "buyer@example.com", name: "Local Test" },
          shipping_details: {
            name: "Local Test",
            address: {
              line1: "100 Main St",
              city: "Spokane",
              state: "WA",
              postal_code: "99201",
              country: "US",
            },
          },
        },
      },
    });

    // Invalid signature -> 400
    const badWhResp = await fetch(`${instance.url}/api/stripe-webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Stripe-Signature": signStripeWebhook(`${webhookBody} `, webhookSecret),
      },
      body: webhookBody,
    });
    assert.equal(badWhResp.status, 400);

    // Valid signature -> 200 dry_run MCF build
    const goodWhResp = await fetch(`${instance.url}/api/stripe-webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Stripe-Signature": signStripeWebhook(webhookBody, webhookSecret),
      },
      body: webhookBody,
    });
    assert.equal(goodWhResp.status, 200);
    const whResult = await goodWhResp.json();
    assert.equal(whResult.received, true);
    assert.equal(whResult.mode, "dry_run");
    assert.match(whResult.order_id, /^PP-[0-9A-F]{24}$/);

    // 7. Unknown /api/* route -> 404 JSON
    const missingApiResp = await fetch(`${instance.url}/api/does-not-exist`);
    assert.equal(missingApiResp.status, 404);
    assert.match(missingApiResp.headers.get("content-type") || "", /application\/json/);

    // 8. Static 404 page
    const missingPageResp = await fetch(`${instance.url}/nonexistent-route-xyz/`);
    assert.equal(missingPageResp.status, 404);
  });

  it("serves /healthz and scopes Cloud Run CORS origins safely via K_SERVICE", async () => {
    instance = await createLocalCheckoutServer({
      distDir: DIST_DIR,
      host: "127.0.0.1",
      port: 0,
      env: {
        STRIPE_SECRET_KEY: "sk_test_replace_me",
        CHECKOUT_DRY_RUN: "",
        VERCEL_ENV: "",
      },
    });

    const healthResp = await fetch(`${instance.url}/healthz`);
    assert.equal(healthResp.status, 200);
    const health = await healthResp.json();
    assert.deepEqual(health, {
      ok: true,
      service: "pure-prana-d2c",
      mode: "dry_run",
      has_dist: true,
    });

    const cloudRunOrigin = "https://pure-prana-preview.cloud.run";
    const sourceUrl = `${cloudRunOrigin}/r/glow-shelf/?utm_source=meta`;
    assert.equal(scrubEventSourceUrl(sourceUrl), sourceUrl);

    const prevKService = process.env.K_SERVICE;
    try {
      delete process.env.K_SERVICE;
      assert.equal(getAllowedOrigin(cloudRunOrigin), null);

      process.env.K_SERVICE = "pure-prana-preview";
      assert.equal(getAllowedOrigin(cloudRunOrigin), cloudRunOrigin);
    } finally {
      if (prevKService === undefined) delete process.env.K_SERVICE;
      else process.env.K_SERVICE = prevKService;
    }
  });
});
