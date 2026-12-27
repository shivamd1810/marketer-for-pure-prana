#!/usr/bin/env node
// Local CLI simulator for Pure Prana Stripe -> HMAC Webhook -> Amazon MCF dry_run flow.
//
// Usage:
//   npm run test:mcf
//   node scripts/test-mcf-order.mjs --plan glow_trio_sub
//   node scripts/test-mcf-order.mjs --plan plant_duo_once

import crypto from "node:crypto";
import process from "node:process";

import stripeWebhookHandler, {
  buildMcfOrderPayload,
  extractOrderFromStripeEvent,
} from "../api/stripe-webhook.js";
import { RITUAL_PLANS, resolvePlan } from "../api/_ritual-plans.js";

function parseArgs(argv) {
  const args = { plan: "glow_trio_sub" };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--plan" && argv[i + 1]) {
      args.plan = argv[i + 1];
      i += 1;
    } else if (token.startsWith("--plan=")) {
      args.plan = token.slice(7);
    } else if (token === "--help" || token === "-h") {
      args.help = true;
    }
  }
  return args;
}

function signStripeBody(rawBody, secret, timestamp = Math.floor(Date.now() / 1000)) {
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
  return `t=${timestamp},v1=${sig}`;
}

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    headers,
    body: undefined,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(payload) {
      res.body = payload;
      return res;
    },
    end(payload) {
      if (payload !== undefined) res.body = payload;
      return res;
    },
  };
  return res;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log("Usage: node scripts/test-mcf-order.mjs [--plan <plan_id>]");
    console.log(`Available plans (${Object.keys(RITUAL_PLANS).length}): ${Object.keys(RITUAL_PLANS).join(", ")}`);
    process.exit(0);
  }

  const plan = resolvePlan(args.plan);
  if (!plan) {
    console.error(`Unknown plan "${args.plan}". Valid plans: ${Object.keys(RITUAL_PLANS).join(", ")}`);
    process.exit(1);
  }

  const ephemeralSecret = `whsec_sim_${crypto.randomBytes(12).toString("hex")}`;
  const sessionId = `cs_test_sim_${plan.id}_${Date.now()}`;
  const browserEventId = `pp_sim_evt_${plan.id}`;

  const stripeEvent = {
    id: `evt_sim_${plan.id}_${Date.now()}`,
    type: "checkout.session.completed",
    data: {
      object: {
        id: sessionId,
        created: Math.floor(Date.now() / 1000),
        payment_status: "paid",
        amount_total: plan.unitAmount,
        currency: plan.currency,
        client_reference_id: browserEventId,
        metadata: {
          plan: plan.id,
          sku: plan.sku,
          event_id: browserEventId,
          utm_source: "meta",
          utm_campaign: `pp_${plan.ritual}60_s1_d7`,
          source_url: `https://gopureprana.com/${plan.pageSlug}/`,
        },
        customer_details: {
          email: "simulator@example.com",
          name: "Test Simulator",
          phone: "+15095550100",
        },
        collected_information: {
          shipping_details: {
            name: "Test Simulator",
            address: {
              line1: "100 Sample Ave",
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

  const rawBody = JSON.stringify(stripeEvent);
  const sigHeader = signStripeBody(rawBody, ephemeralSecret);

  // Run strictly in isolated dry_run mode without external calls or mutating live env.
  const savedEnv = { ...process.env };
  process.env.STRIPE_WEBHOOK_SECRET = ephemeralSecret;
  process.env.MCF_DISPATCH_MODE = "dry_run";
  process.env.SP_API_LIVE_ENABLED = "false";
  delete process.env.ORDER_WEBHOOK_URL;
  delete process.env.META_PIXEL_ID;
  delete process.env.META_CAPI_ACCESS_TOKEN;

  const mockReq = {
    method: "POST",
    headers: { "stripe-signature": sigHeader, "content-type": "application/json" },
    body: Buffer.from(rawBody, "utf8"),
  };
  const mockRes = createMockRes();

  try {
    await stripeWebhookHandler(mockReq, mockRes);
  } finally {
    for (const k of Object.keys(process.env)) {
      if (!(k in savedEnv)) delete process.env[k];
    }
    Object.assign(process.env, savedEnv);
  }

  const extracted = extractOrderFromStripeEvent(stripeEvent);
  const mcfPayload = buildMcfOrderPayload(extracted);

  const checks = [
    ["HTTP 200", mockRes.statusCode === 200],
    ["received === true", mockRes.body?.received === true],
    ["mode === dry_run", mockRes.body?.mode === "dry_run"],
    ["dispatched === false", mockRes.body?.mcf_dispatched === false],
    ["PP-... order ID (<=40 chars)", /^PP-[0-9A-F]{24}$/.test(mockRes.body?.order_id || "")],
    ["BLANK_BOX Required", mcfPayload.featureConstraints?.some((c) => c.featureName === "BLANK_BOX" && c.featureFulfillmentPolicy === "Required")],
    [
      "Exact 1x MCF SKUs",
      JSON.stringify(mcfPayload.items.map((i) => `${i.quantity}x${i.sellerSku}`)) ===
        JSON.stringify(plan.mcfSkus.map((s) => `1x${s}`)),
    ],
    ["Seller Central TSV generated", typeof mockRes.body?.seller_central_tsv === "string" && mockRes.body.seller_central_tsv.split("\n").length === plan.mcfSkus.length + 1],
    ["Meta CAPI dedup event_id preserved", extracted.eventId === browserEventId],
  ];

  console.log("=== Pure Prana MCF Order Simulator (DRY RUN ONLY) ===");
  console.log(`  Plan:            ${plan.id} ($${(plan.unitAmount / 100).toFixed(2)}, ${plan.mode})`);
  console.log(`  SKU:             ${plan.sku}`);
  console.log(`  MCF Order ID:    ${mockRes.body?.order_id}`);
  console.log(`  CAPI Event ID:   ${extracted.eventId} (${mockRes.body?.meta_capi?.event_name})`);
  console.log(`  MCF Items:       ${mcfPayload.items.map((i) => `${i.quantity}x ${i.sellerSku}`).join(" + ")}`);
  console.log("");
  console.log("Checks:");
  let failed = 0;
  for (const [label, ok] of checks) {
    console.log(`  [${ok ? "PASS" : "FAIL"}] ${label}`);
    if (!ok) failed += 1;
  }

  console.log("\nSeller Central MCF TSV Preview:");
  console.log(mockRes.body?.seller_central_tsv || "(missing)");

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
