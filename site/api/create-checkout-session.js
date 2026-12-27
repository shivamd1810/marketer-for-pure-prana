// Vercel serverless function (POST only): creates a Stripe Checkout Session
// using native fetch (zero SDK bloat) for all 12 Direct Ritual Box plans.
// Prices and SKUs are strictly server-defined in api/_ritual-plans.js —
// client price fields are ignored.

import crypto from "node:crypto";
import {
  getAllowedOrigin,
  sanitizeNeutralText,
  scrubEventSourceUrl,
} from "./meta-capi.js";
import { RITUAL_PLANS, resolvePlan } from "./_ritual-plans.js";

const DEFAULT_BASE_URL = "https://gopureprana.com";

export function isDryRunAllowed(env = process.env) {
  if (!env || typeof env !== "object") return false;
  if (String(env.VERCEL_ENV || "").trim().toLowerCase() === "production") {
    return false;
  }
  const stripeKey = String(env.STRIPE_SECRET_KEY || "").trim();
  if (stripeKey.startsWith("sk_live_")) {
    return false;
  }
  return true;
}

export function isStripeKeyConfigured(rawKey) {
  const key = String(rawKey || "").trim();
  if (!key) return false;
  if (key === "sk_test_replace_me" || key === "sk_live_replace_me") return false;
  if (key.includes("replace_me")) return false;
  return true;
}

export function getPlanConfig(planId) {
  return resolvePlan(planId);
}

export function buildStripeCheckoutParams(input, options = {}) {
  const plan = resolvePlan(input?.plan);
  if (!plan) {
    throw new Error("Invalid plan");
  }

  const baseUrl = (options.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, "");
  const env = options.env || process.env;
  const automaticTaxEnabled = env.STRIPE_AUTOMATIC_TAX !== "false";
  const envPriceId = (
    env[plan.envPriceKey] ||
    (plan.legacyEnvPriceKey ? env[plan.legacyEnvPriceKey] : "") ||
    ""
  ).trim();

  const utm = input?.utm && typeof input.utm === "object" ? input.utm : {};
  const eventId =
    sanitizeNeutralText(input?.event_id, "", 128) ||
    `pp_${crypto.randomUUID()}`;
  const defaultSourceUrl = `${baseUrl}/${plan.pageSlug}/`;
  const cleanSourceUrl = scrubEventSourceUrl(input?.source_url || defaultSourceUrl);

  const metadata = {
    plan: plan.id,
    ritual: plan.ritual,
    sku: plan.sku,
    bundle_cap_units: plan.bundleCapUnits,
    utm_source: sanitizeNeutralText(utm.utm_source, "", 100),
    utm_medium: sanitizeNeutralText(utm.utm_medium, "", 100),
    utm_campaign: sanitizeNeutralText(utm.utm_campaign, "", 120),
    utm_content: sanitizeNeutralText(utm.utm_content, "", 120),
    utm_term: sanitizeNeutralText(utm.utm_term, "", 120),
    fbp:
      typeof input?.fbp === "string" && /^fb\.\d+\.\d+\..+/.test(input.fbp.trim())
        ? input.fbp.trim().slice(0, 255)
        : "",
    fbc:
      typeof input?.fbc === "string" && /^fb\.\d+\.\d+\..+/.test(input.fbc.trim())
        ? input.fbc.trim().slice(0, 255)
        : "",
    event_id: eventId,
    source_url: cleanSourceUrl.slice(0, 480),
  };

  const params = new URLSearchParams();
  // Intentionally omit payment_method_types so Stripe Checkout automatically
  // renders Dashboard dynamic payment methods (Apple Pay, Google Pay, Link, Cards).
  params.set("mode", plan.mode);
  if (plan.mode === "payment") {
    // Ensure one-time buyers also receive a Stripe Customer record for portal/support lookup.
    params.set("customer_creation", "always");
  }
  params.set(
    "success_url",
    `${baseUrl}/daily-glow-ritual/thank-you/?session_id={CHECKOUT_SESSION_ID}&plan=${plan.id}`
  );
  params.set("cancel_url", `${baseUrl}/${plan.pageSlug}/?canceled=1`);
  params.set("client_reference_id", eventId);

  params.set("line_items[0][quantity]", "1");
  if (envPriceId) {
    params.set("line_items[0][price]", envPriceId);
  } else {
    params.set("line_items[0][price_data][currency]", plan.currency);
    params.set("line_items[0][price_data][unit_amount]", String(plan.unitAmount));
    params.set("line_items[0][price_data][product_data][name]", plan.productName);
    params.set("line_items[0][price_data][product_data][description]", plan.description);
    if (plan.mode === "subscription") {
      params.set(
        "line_items[0][price_data][recurring][interval]",
        plan.recurringInterval
      );
      params.set(
        "line_items[0][price_data][recurring][interval_count]",
        String(plan.recurringIntervalCount)
      );
    }
  }

  params.set("automatic_tax[enabled]", automaticTaxEnabled ? "true" : "false");
  params.set("shipping_address_collection[allowed_countries][0]", "US");
  params.set("phone_number_collection[enabled]", "true");
  params.set("allow_promotion_codes", "true");
  params.set("billing_address_collection", "auto");

  // Clear free shipping option shown directly in Checkout.
  params.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
  params.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", "0");
  params.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", "usd");
  params.set(
    "shipping_options[0][shipping_rate_data][display_name]",
    "Free Standard US Shipping"
  );
  params.set(
    "shipping_options[0][shipping_rate_data][delivery_estimate][minimum][unit]",
    "business_day"
  );
  params.set(
    "shipping_options[0][shipping_rate_data][delivery_estimate][minimum][value]",
    "3"
  );
  params.set(
    "shipping_options[0][shipping_rate_data][delivery_estimate][maximum][unit]",
    "business_day"
  );
  params.set(
    "shipping_options[0][shipping_rate_data][delivery_estimate][maximum][value]",
    "5"
  );

  for (const [key, val] of Object.entries(metadata)) {
    if (!val) continue;
    params.set(`metadata[${key}]`, val);
    // Copy neutral metadata onto subscription / payment_intent so 60-day renewal
    // invoice.paid webhooks retain plan, SKU, and attribution fields.
    if (plan.mode === "subscription") {
      params.set(`subscription_data[metadata][${key}]`, val);
    } else {
      params.set(`payment_intent_data[metadata][${key}]`, val);
    }
  }

  return { params, plan, metadata };
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === "string") {
    return req.body.trim() ? JSON.parse(req.body) : {};
  }
  if (Buffer.isBuffer(req.body)) {
    const str = req.body.toString("utf8");
    return str.trim() ? JSON.parse(str) : {};
  }
  if (typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString("utf8");
    return raw.trim() ? JSON.parse(raw) : {};
  }
  return {};
}

export default async function handler(req, res) {
  const origin = req.headers?.origin;
  const allowedOrigin = getAllowedOrigin(origin);

  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    if (origin && !allowedOrigin) {
      return res.status(403).json({ error: "Origin not allowed" });
    }
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (origin && !allowedOrigin) {
    return res.status(403).json({ error: "Origin not allowed" });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch {
    return res.status(400).json({ error: "Invalid JSON body" });
  }

  const plan = resolvePlan(body?.plan);
  if (!plan) {
    return res.status(400).json({
      error: "Invalid plan.",
      allowed: Object.keys(RITUAL_PLANS),
    });
  }

  const baseUrl =
    allowedOrigin ||
    (process.env.SITE_URL ? process.env.SITE_URL.replace(/\/$/, "") : DEFAULT_BASE_URL);

  try {
    const { params, metadata } = buildStripeCheckoutParams(body, { baseUrl });
    const dryRunAllowed = isDryRunAllowed(process.env);
    const envDryRun =
      String(process.env.CHECKOUT_DRY_RUN || "").trim().toLowerCase() === "true";
    const bodyDryRun =
      body?.dry_run === true && process.env.NODE_ENV !== "production";

    if (dryRunAllowed && (envDryRun || bodyDryRun)) {
      const safeSuffix =
        metadata.event_id.replace(/[^a-zA-Z0-9_-]/g, "_") || crypto.randomUUID();
      const dryRunSessionId = `cs_dryrun_${safeSuffix}`;
      return res.status(200).json({
        id: dryRunSessionId,
        url: `${baseUrl}/daily-glow-ritual/thank-you/?session_id=${encodeURIComponent(
          dryRunSessionId
        )}&plan=${encodeURIComponent(plan.id)}&preview=1`,
        plan: plan.id,
        sku: plan.sku,
        event_id: metadata.event_id,
        dry_run: true,
      });
    }

    const rawStripeKey = (process.env.STRIPE_SECRET_KEY || "").trim();
    const hasStripeKey = isStripeKeyConfigured(rawStripeKey);

    if (!hasStripeKey) {
      const paymentLinkEnvKey = `STRIPE_PAYMENT_LINK_${plan.id.toUpperCase()}`;
      const paymentLinkRaw = String(process.env[paymentLinkEnvKey] || "").trim();
      if (paymentLinkRaw && paymentLinkRaw.startsWith("https://buy.stripe.com/")) {
        try {
          const plUrl = new URL(paymentLinkRaw);
          plUrl.searchParams.set("client_reference_id", metadata.event_id);
          return res.status(200).json({
            id: "pl_fallback",
            url: plUrl.toString(),
            plan: plan.id,
            sku: plan.sku,
            event_id: metadata.event_id,
            fallback: "payment_link",
          });
        } catch {
          // Malformed Payment Link URL falls through to 503.
        }
      }

      console.error(
        "STRIPE_CHECKOUT_NOT_CONFIGURED: STRIPE_SECRET_KEY is not configured."
      );
      return res.status(503).json({
        error: "Checkout is not configured yet. Please check back soon.",
        code: "STRIPE_NOT_CONFIGURED",
      });
    }

    const stripeResp = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${rawStripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": `pp-cs-${metadata.event_id}-${plan.id}`,
      },
      body: params.toString(),
    });

    const data = await stripeResp.json().catch(() => ({}));
    if (!stripeResp.ok || !data?.url) {
      console.error(
        "STRIPE_CHECKOUT_FAILED:",
        stripeResp.status,
        JSON.stringify({
          plan: plan.id,
          type: data?.error?.type || "unknown",
          code: data?.error?.code || "unknown",
          message: data?.error?.message || "Failed to create Stripe Checkout Session",
        })
      );
      return res.status(502).json({
        error: "Could not start secure checkout right now. Please try again.",
        code: "STRIPE_API_ERROR",
      });
    }

    return res.status(200).json({
      id: data.id,
      url: data.url,
      plan: plan.id,
      sku: plan.sku,
      event_id: metadata.event_id,
    });
  } catch (err) {
    console.error("STRIPE_CHECKOUT_ERROR:", err?.message || err);
    return res.status(500).json({ error: "Server error" });
  }
}
