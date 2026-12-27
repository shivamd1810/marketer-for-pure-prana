import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

import stripeWebhookHandler, {
  verifyStripeSignature,
  makeDeterministicMcfOrderId,
  buildMcfOrderPayload,
  extractOrderFromStripeEvent,
} from "../api/stripe-webhook.js";
import metaCapiHandler, {
  hashSha256,
  normalizePhoneForMeta,
  containsFlaggedHealthTerm,
  sanitizeEventId,
  scrubEventSourceUrl,
  scrubCustomData,
  buildUserData,
  sendMetaCapiEvent,
} from "../api/meta-capi.js";
import { RITUAL_PLANS } from "../api/_ritual-plans.js";

function signPayload(rawBody, secret, timestamp = Math.floor(Date.now() / 1000)) {
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
  return `t=${timestamp},v1=${sig}`;
}

function createMockReq({ method = "POST", headers = {}, body = undefined } = {}) {
  const normalizedHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    normalizedHeaders[k.toLowerCase()] = v;
  }
  return {
    method,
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

describe("api/stripe-webhook.js", () => {
  let savedEnv;
  let originalFetch;

  beforeEach(() => {
    savedEnv = { ...process.env };
    originalFetch = globalThis.fetch;
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret_12345";
    process.env.MCF_DISPATCH_MODE = "dry_run";
    process.env.SP_API_LIVE_ENABLED = "false";
    delete process.env.ORDER_WEBHOOK_URL;
    delete process.env.META_PIXEL_ID;
    delete process.env.META_CAPI_ACCESS_TOKEN;
    delete process.env.META_CAPI_PURCHASE_EVENT;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    for (const key of Object.keys(process.env)) {
      if (!(key in savedEnv)) delete process.env[key];
    }
    Object.assign(process.env, savedEnv);
  });

  it("verifies HMAC-SHA256 signature and rejects tampered body or expired timestamp", () => {
    const secret = "whsec_unit_verify";
    const now = 1700000500;
    const raw = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
    const header = signPayload(raw, secret, now);

    assert.deepEqual(verifyStripeSignature(raw, header, secret, 300, now), {
      valid: true,
      timestamp: now,
    });
    assert.equal(
      verifyStripeSignature(`${raw} `, header, secret, 300, now).reason,
      "signature_mismatch"
    );
    assert.equal(
      verifyStripeSignature(raw, header, secret, 300, now + 301).reason,
      "timestamp_outside_tolerance"
    );
    assert.equal(
      verifyStripeSignature(raw, "invalid", secret, 300, now).reason,
      "invalid_signature_header"
    );
  });

  it("rejects GET with 405, tampered body with 400, and expired timestamp with 400", async () => {
    const getRes = createMockRes();
    await stripeWebhookHandler(createMockReq({ method: "GET" }), getRes);
    assert.equal(getRes.statusCode, 405);

    const payload = JSON.stringify({ id: "evt_bad", type: "checkout.session.completed" });
    const validSig = signPayload(payload, process.env.STRIPE_WEBHOOK_SECRET);
    const tamperedRes = createMockRes();
    await stripeWebhookHandler(
      createMockReq({
        method: "POST",
        headers: { "stripe-signature": validSig },
        body: Buffer.from(`${payload} tampered`, "utf8"),
      }),
      tamperedRes
    );
    assert.equal(tamperedRes.statusCode, 400);

    const expiredTs = Math.floor(Date.now() / 1000) - 600;
    const expiredSig = signPayload(payload, process.env.STRIPE_WEBHOOK_SECRET, expiredTs);
    const expiredRes = createMockRes();
    await stripeWebhookHandler(
      createMockReq({
        method: "POST",
        headers: { "stripe-signature": expiredSig },
        body: Buffer.from(payload, "utf8"),
      }),
      expiredRes
    );
    assert.equal(expiredRes.statusCode, 400);
  });

  it("processes checkout.session.completed across all 3 ritual boxes with BLANK_BOX and exact MCF SKUs", async () => {
    const boxCases = [
      {
        plan: "glow_trio_sub",
        sessionId: "cs_test_glow_1",
        amountTotal: 6900,
        expectedSkus: ["0P-20F7-2VCK", "R1-KPGB-IGHZ", "Pure Prana - Brain - 001."],
      },
      {
        plan: "plant_trio_sub",
        sessionId: "cs_test_plant_1",
        amountTotal: 6500,
        expectedSkus: ["R1-KPGB-IGHZ", "Pure Prana - Brain - 001.", "RT-X4TF-1OB4"],
      },
      {
        plan: "longevity_trio_sub",
        sessionId: "cs_test_long_1",
        amountTotal: 6200,
        expectedSkus: ["Pure Prana - Brain - 001.", "LX-90D4-R5SW", "RT-X4TF-1OB4"],
      },
    ];

    const forwardedPayloads = [];
    process.env.ORDER_WEBHOOK_URL = "https://hooks.example.test/mcf";
    globalThis.fetch = async (url, init) => {
      assert.equal(url, "https://hooks.example.test/mcf");
      forwardedPayloads.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    for (const tc of boxCases) {
      const eventObj = {
        id: `evt_${tc.sessionId}`,
        type: "checkout.session.completed",
        data: {
          object: {
            id: tc.sessionId,
            created: 1700001000,
            payment_status: "paid",
            amount_total: tc.amountTotal,
            currency: "usd",
            client_reference_id: `ref_${tc.sessionId}`,
            metadata: {
              plan: tc.plan,
              sku: RITUAL_PLANS[tc.plan].sku,
              event_id: `evt_browser_${tc.sessionId}`,
            },
            customer_details: {
              email: "buyer@example.com",
              name: "Maya Buyer",
              phone: "+15095550142",
            },
            collected_information: {
              shipping_details: {
                name: "Maya Buyer",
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
        },
      };

      const raw = JSON.stringify(eventObj);
      const sig = signPayload(raw, process.env.STRIPE_WEBHOOK_SECRET);
      const res = createMockRes();
      await stripeWebhookHandler(
        createMockReq({
          method: "POST",
          headers: { "stripe-signature": sig },
          body: Buffer.from(raw, "utf8"),
        }),
        res
      );

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.received, true);
      assert.equal(res.body.mode, "dry_run");
      assert.equal(res.body.order_kind, "initial_order");
      assert.equal(res.body.order_webhook, "sent");
      assert.equal(res.body.order_id, makeDeterministicMcfOrderId(tc.sessionId));
    }

    assert.equal(forwardedPayloads.length, 3);
    for (let i = 0; i < boxCases.length; i += 1) {
      const mcf = forwardedPayloads[i].mcf_payload;
      assert.ok(mcf.sellerFulfillmentOrderId.length <= 40);
      assert.deepEqual(mcf.featureConstraints, [
        { featureName: "BLANK_BOX", featureFulfillmentPolicy: "Required" },
      ]);
      assert.deepEqual(
        mcf.items.map((item) => item.sellerSku),
        boxCases[i].expectedSkus
      );
    }

    // Also verify buildMcfOrderPayload across all 12 plans
    for (const plan of Object.values(RITUAL_PLANS)) {
      const extracted = extractOrderFromStripeEvent({
        id: `evt_${plan.id}`,
        type: "checkout.session.completed",
        data: {
          object: {
            id: `cs_${plan.id}`,
            payment_status: "paid",
            amount_total: plan.unitAmount,
            currency: "usd",
            metadata: { plan: plan.id, sku: plan.sku },
            customer_details: { email: "test@example.com", name: "Test Buyer" },
            shipping_details: {
              name: "Test Buyer",
              address: { line1: "1 A St", city: "Austin", state: "TX", postal_code: "78701", country: "US" },
            },
          },
        },
      });
      const mcf = buildMcfOrderPayload(extracted);
      assert.deepEqual(
        mcf.items.map((item) => item.sellerSku),
        [...plan.mcfSkus]
      );
      assert.equal(mcf.featureConstraints[0].featureName, "BLANK_BOX");
    }
  });

  it("ignores invoice.paid subscription_create and dispatches subscription_cycle renewals with unique event_id", async () => {
    let fetchCalls = 0;
    const graphPayloads = [];
    process.env.META_PIXEL_ID = "1234567890";
    process.env.META_CAPI_ACCESS_TOKEN = "meta_test_token";

    globalThis.fetch = async (url, init) => {
      fetchCalls += 1;
      graphPayloads.push({ url, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ events_received: 1, fbtrace_id: "trace_1" }), {
        status: 200,
      });
    };

    const createInvoice = {
      id: "evt_inv_create",
      type: "invoice.paid",
      data: {
        object: {
          id: "in_create_001",
          billing_reason: "subscription_create",
          amount_paid: 6900,
          currency: "usd",
          customer_email: "sub@example.com",
        },
      },
    };
    const rawCreate = JSON.stringify(createInvoice);
    const createRes = createMockRes();
    await stripeWebhookHandler(
      createMockReq({
        method: "POST",
        headers: { "stripe-signature": signPayload(rawCreate, process.env.STRIPE_WEBHOOK_SECRET) },
        body: Buffer.from(rawCreate, "utf8"),
      }),
      createRes
    );
    assert.equal(createRes.statusCode, 200);
    assert.equal(createRes.body.ignored, true);
    assert.equal(fetchCalls, 0);

    const cycleInvoice = {
      id: "evt_inv_cycle",
      type: "invoice.paid",
      data: {
        object: {
          id: "in_cycle_60d_002",
          created: 1705185000,
          billing_reason: "subscription_cycle",
          amount_paid: 6500,
          currency: "usd",
          customer_email: "sub@example.com",
          customer_phone: "5095550199",
          customer_name: "Priya Renewal",
          customer_address: {
            line1: "200 Oak Ave",
            city: "Seattle",
            state: "WA",
            postal_code: "98101",
            country: "US",
          },
          parent: {
            subscription_details: {
              metadata: {
                plan: "plant_trio_sub",
                sku: "pp-ritual-plant-trio-sub",
                event_id: "initial_checkout_evt_should_not_reuse",
                source_url: "https://gopureprana.com/plant-glow-ritual/",
              },
            },
          },
        },
      },
    };

    const rawCycle = JSON.stringify(cycleInvoice);
    const cycleRes = createMockRes();
    await stripeWebhookHandler(
      createMockReq({
        method: "POST",
        headers: { "stripe-signature": signPayload(rawCycle, process.env.STRIPE_WEBHOOK_SECRET) },
        body: Buffer.from(rawCycle, "utf8"),
      }),
      cycleRes
    );

    assert.equal(cycleRes.statusCode, 200);
    assert.equal(cycleRes.body.order_kind, "subscription_renewal");
    assert.equal(cycleRes.body.order_id, makeDeterministicMcfOrderId("in_cycle_60d_002"));
    assert.equal(fetchCalls, 1);
    assert.equal(graphPayloads[0].body.data[0].event_id, "in_cycle_60d_002");
    assert.equal(graphPayloads[0].body.data[0].event_name, "Purchase");
    assert.equal(graphPayloads[0].body.data[0].custom_data.value, 65);
  });

  it("enforces MCF_DISPATCH_MODE=live safety lock with 503", async () => {
    process.env.MCF_DISPATCH_MODE = "live";
    process.env.SP_API_LIVE_ENABLED = "false";

    const raw = JSON.stringify({
      id: "evt_live_lock",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_live_lock",
          payment_status: "paid",
          amount_total: 6900,
          currency: "usd",
          metadata: { plan: "glow_trio_sub" },
          customer_details: { email: "test@example.com", name: "Test" },
          shipping_details: {
            name: "Test",
            address: { line1: "1 Main", city: "Spokane", state: "WA", postal_code: "99201", country: "US" },
          },
        },
      },
    });
    const res = createMockRes();
    await stripeWebhookHandler(
      createMockReq({
        method: "POST",
        headers: { "stripe-signature": signPayload(raw, process.env.STRIPE_WEBHOOK_SECRET) },
        body: Buffer.from(raw, "utf8"),
      }),
      res
    );

    assert.equal(res.statusCode, 503);
  });
});

describe("api/meta-capi.js", () => {
  let savedEnv;
  let originalFetch;

  beforeEach(() => {
    savedEnv = { ...process.env };
    originalFetch = globalThis.fetch;
    delete process.env.META_PIXEL_ID;
    delete process.env.META_CAPI_ACCESS_TOKEN;
    delete process.env.META_CAPI_TEST_EVENT_CODE;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    for (const key of Object.keys(process.env)) {
      if (!(key in savedEnv)) delete process.env[key];
    }
    Object.assign(process.env, savedEnv);
  });

  it("rejects Purchase and Ritual_Confirmed from the browser endpoint with 400", async () => {
    for (const serverOnlyEvent of ["Purchase", "Ritual_Confirmed", "Lead", ""]) {
      const res = createMockRes();
      await metaCapiHandler(
        createMockReq({
          method: "POST",
          headers: { origin: "https://gopureprana.com" },
          body: { event_name: serverOnlyEvent },
        }),
        res
      );
      assert.equal(res.statusCode, 400);
    }
  });

  it("scrubs FLAGGED_HEALTH_TERM_RE from event_source_url and custom_data", () => {
    const scrubbedUrl = scrubEventSourceUrl(
      "https://gopureprana.com/hormone-pcos-relief/?utm_source=meta&utm_campaign=perimenopause_ad&plan=glow_trio_sub&secret_token=abc"
    );
    assert.equal(scrubbedUrl, "https://gopureprana.com/daily-glow-ritual/?utm_source=meta&plan=glow_trio_sub");

    const cleanCustom = scrubCustomData({
      value: 69,
      currency: "usd",
      content_ids: ["pp-ritual-glow-trio-sub", "pcos-pack"],
      content_name: "PCOS & Anxiety Relief Cure",
      content_category: "Hormone Therapy",
    });
    assert.deepEqual(cleanCustom.content_ids, ["pp-ritual-glow-trio-sub"]);
    assert.equal(cleanCustom.content_name, "Daily Botanical Ritual Box");
    assert.equal(cleanCustom.content_category, "Daily Botanicals");
  });

  it("hashes PII with SHA-256 and normalizes 10-digit US phones", () => {
    const expectedPhone = crypto.createHash("sha256").update("15095550199").digest("hex");
    assert.equal(normalizePhoneForMeta("(509) 555-0199"), expectedPhone);
    assert.equal(normalizePhoneForMeta("+1-509-555-0199"), expectedPhone);

    const userData = buildUserData({
      email: "  Alice@Example.COM ",
      phone: "(509) 555-0199",
      first_name: "Alice",
      last_name: "Smith",
      city: "New York",
      state: "WA",
      zip: "99201-1234",
      country: "US",
      fbp: "fb.1.1700000000.999",
      fbc: "invalid_cookie",
    });

    assert.deepEqual(userData.em, [hashSha256("alice@example.com")]);
    assert.deepEqual(userData.ph, [expectedPhone]);
    assert.deepEqual(userData.fn, [hashSha256("alice")]);
    assert.deepEqual(userData.ln, [hashSha256("smith")]);
    assert.deepEqual(userData.ct, [hashSha256("newyork")]);
    assert.deepEqual(userData.st, [hashSha256("wa")]);
    assert.deepEqual(userData.zp, [hashSha256("992011234")]);
    assert.deepEqual(userData.country, [hashSha256("us")]);
    assert.equal(userData.fbp, "fb.1.1700000000.999");
    assert.equal(userData.fbc, undefined);
  });

  it("forwards allowed browser event to mocked Graph API and supports server Purchase events", async () => {
    process.env.META_PIXEL_ID = "987654321";
    process.env.META_CAPI_ACCESS_TOKEN = "token_test_abc";
    process.env.META_CAPI_TEST_EVENT_CODE = "TEST12345";

    const requests = [];
    globalThis.fetch = async (url, init) => {
      requests.push({ url, body: JSON.parse(init.body) });
      return new Response(
        JSON.stringify({ events_received: 1, fbtrace_id: "fbtrace_ok" }),
        { status: 200 }
      );
    };

    const res = createMockRes();
    await metaCapiHandler(
      createMockReq({
        method: "POST",
        headers: {
          origin: "https://gopureprana.com",
          "user-agent": "PurePranaTest/1.0",
          "x-forwarded-for": "203.0.113.9",
        },
        body: {
          event_name: "Ritual_Selected",
          event_id: "evt_sel_1",
          source_url: "https://gopureprana.com/daily-glow-ritual/?utm_campaign=pms_ad&plan=glow_trio_sub",
          fbp: "fb.1.1700000000.123",
          custom_data: {
            value: 69,
            content_ids: ["pp-ritual-glow-trio-sub"],
            content_name: "Balance & Glow Ritual Box",
          },
        },
      }),
      res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, "https://graph.facebook.com/v21.0/987654321/events");
    assert.equal(requests[0].body.test_event_code, "TEST12345");
    assert.equal(
      requests[0].body.data[0].event_source_url,
      "https://gopureprana.com/daily-glow-ritual/?plan=glow_trio_sub"
    );
    assert.equal(requests[0].body.data[0].user_data.client_ip_address, "203.0.113.9");

    const srvResult = await sendMetaCapiEvent(
      {
        event_name: "Purchase",
        event_id: "srv_pur_1",
        custom_data: { value: 69, content_ids: ["pp-ritual-glow-trio-sub"] },
      },
      { allowServerEvents: true }
    );
    assert.equal(srvResult.ok, true);
    assert.equal(requests.length, 2);
    assert.equal(requests[1].body.data[0].event_name, "Purchase");
  });

  it("decodes percent-encoded health terms and pins allowed event_source_url origins", () => {
    // Single and double percent-encoded path & query health terms
    assert.equal(
      scrubEventSourceUrl(
        "https://gopureprana.com/%70%63%6f%73-support/?utm_source=meta&utm_campaign=%68%6f%72%6d%6f%6e%65_ad&plan=glow_trio_sub"
      ),
      "https://gopureprana.com/daily-glow-ritual/?utm_source=meta&plan=glow_trio_sub"
    );
    assert.equal(
      scrubEventSourceUrl(
        "https://www.gopureprana.com/%2570%2563%256f%2573/?utm_term=%2561nxiety2026&plan=plant_trio_sub"
      ),
      "https://www.gopureprana.com/daily-glow-ritual/?plan=plant_trio_sub"
    );
    // Malformed percent sequence alongside encoded health term
    assert.equal(
      scrubEventSourceUrl("https://gopureprana.com/%ZZ/%70cos/?utm_source=meta"),
      "https://gopureprana.com/daily-glow-ritual/?utm_source=meta"
    );

    // Allowed origins preserved
    assert.equal(
      scrubEventSourceUrl("http://localhost:4321/daily-glow-ritual/?plan=glow_trio_sub"),
      "http://localhost:4321/daily-glow-ritual/?plan=glow_trio_sub"
    );
    assert.equal(
      scrubEventSourceUrl("http://127.0.0.1:4321/plant-glow-ritual/?plan=plant_trio_sub"),
      "http://127.0.0.1:4321/plant-glow-ritual/?plan=plant_trio_sub"
    );
    assert.equal(
      scrubEventSourceUrl(
        "https://pure-prana-preview-abc123.vercel.app/daily-longevity-ritual/?plan=longevity_trio_sub"
      ),
      "https://pure-prana-preview-abc123.vercel.app/daily-longevity-ritual/?plan=longevity_trio_sub"
    );

    // Untrusted origins, deceptive subdomains, protocol-relative, and non-https previews fall back safely
    for (const badUrl of [
      "https://evil.example.com/daily-glow-ritual/?plan=glow_trio_sub",
      "https://gopureprana.com.evil.com/daily-glow-ritual/",
      "https://pure-prana.vercel.app.evil.com/daily-glow-ritual/",
      "https://vercel.app/daily-glow-ritual/",
      "http://pure-prana-preview.vercel.app/daily-glow-ritual/",
      "//evil.example.com/daily-glow-ritual/",
      "javascript:alert(1)",
      "https://gopureprana.com@evil.example.com/daily-glow-ritual/",
    ]) {
      assert.equal(scrubEventSourceUrl(badUrl), "https://gopureprana.com/", `Failed for ${badUrl}`);
    }
  });

  it("catches digit-suffixed and digit-joined health term variants", () => {
    for (const term of [
      "pcos2",
      "hormone_1",
      "anxiety2026",
      "menopause99",
      "2pcos",
      "pms2026",
      "thyroid12",
      "stress9",
    ]) {
      assert.equal(containsFlaggedHealthTerm(term), true, `Expected flagged: ${term}`);
    }

    assert.equal(
      scrubEventSourceUrl(
        "https://gopureprana.com/pcos2/?utm_source=meta&utm_campaign=anxiety2026&utm_content=menopause99&plan=glow_trio_sub"
      ),
      "https://gopureprana.com/daily-glow-ritual/?utm_source=meta&plan=glow_trio_sub"
    );

    const scrubbed = scrubCustomData({
      content_name: "Hormone_1 Blend",
      content_category: "PCOS2 Support",
      content_ids: ["pp-ritual-glow-trio-sub"],
    });
    assert.equal(scrubbed.content_name, "Daily Botanical Ritual Box");
    assert.equal(scrubbed.content_category, "Daily Botanicals");

    // Neutral values remain allowed
    for (const safe of [
      "glow_trio_sub",
      "pp-ritual-glow-trio-sub",
      "meta_q2_2026",
      "Balance & Glow Ritual Box",
      "0P-20F7-2VCK",
    ]) {
      assert.equal(containsFlaggedHealthTerm(safe), false, `Unexpected flag: ${safe}`);
    }
  });

  it("sanitizes unsafe characters and caps length on event_id", async () => {
    assert.equal(sanitizeEventId("evt_sel_1.2026:ok-id"), "evt_sel_1.2026:ok-id");
    assert.equal(sanitizeEventId("  evt<script>alert(1)</script>\r\n "), "evt-script-alert-1-script");
    assert.equal(sanitizeEventId("evt with spaces & $ymbols!"), "evt-with-spaces-ymbols");
    assert.equal(sanitizeEventId("$$$!!!"), "");
    assert.equal(sanitizeEventId("a".repeat(200)).length, 128);

    process.env.META_PIXEL_ID = "987654321";
    process.env.META_CAPI_ACCESS_TOKEN = "token_test_abc";

    const sent = [];
    globalThis.fetch = async (_url, init) => {
      sent.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
    };

    const longUnsafeId = `evt<bad>/${"x".repeat(160)}`;
    const result = await sendMetaCapiEvent(
      {
        event_name: "ViewContent",
        event_id: longUnsafeId,
        event_source_url: "https://evil.example.com/pcos2/",
        custom_data: { content_ids: ["pp-ritual-glow-trio-sub"] },
      },
      { allowServerEvents: true }
    );
    assert.equal(result.ok, true);
    assert.equal(sent.length, 1);
    const payloadEvent = sent[0].data[0];
    assert.match(payloadEvent.event_id, /^[A-Za-z0-9._:-]+$/);
    assert.ok(payloadEvent.event_id.length <= 128);
    assert.equal(payloadEvent.event_source_url, "https://gopureprana.com/");

    // All-unsafe event_id is omitted cleanly
    await sendMetaCapiEvent(
      {
        event_name: "ViewContent",
        event_id: "   <>{}!@#$   ",
        custom_data: { content_ids: ["pp-ritual-glow-trio-sub"] },
      },
      { allowServerEvents: true }
    );
    assert.equal("event_id" in sent[1].data[0], false);
  });
});
