// Vercel serverless function (GET only): verifies a Stripe Checkout Session
// (or non-production preview session) and returns a sanitized, display-safe
// order summary without exposing raw customer PII.

import { getAllowedOrigin } from "./meta-capi.js";
import { RITUAL_PLANS, resolvePlan, getPlanBySku } from "./_ritual-plans.js";
import {
  isDryRunAllowed,
  isStripeKeyConfigured,
} from "./create-checkout-session.js";
import { makeDeterministicMcfOrderId } from "./stripe-webhook.js";

const SESSION_ID_RE = /^cs_(test|live|dryrun|preview)_[a-zA-Z0-9_-]+$/;

function getQueryParams(req) {
  const out = {};
  if (typeof req.url === "string" && req.url) {
    try {
      const parsed = new URL(req.url, "http://localhost");
      for (const [key, value] of parsed.searchParams.entries()) {
        out[key] = value;
      }
    } catch {
      // Ignore malformed URLs
    }
  }
  if (req.query && typeof req.query === "object") {
    for (const [key, value] of Object.entries(req.query)) {
      if (typeof value === "string") {
        out[key] = value;
      } else if (Array.isArray(value) && typeof value[0] === "string") {
        out[key] = value[0];
      }
    }
  }
  return out;
}

export function maskEmail(rawEmail) {
  if (typeof rawEmail !== "string") return null;
  const trimmed = rawEmail.trim();
  const atIdx = trimmed.indexOf("@");
  if (atIdx <= 0 || atIdx === trimmed.length - 1) return null;
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  return `${local[0]}***@${domain}`;
}

function formatAmount(amountCents, currency = "usd") {
  const normalizedCurrency = String(currency || "usd").toLowerCase();
  const dollars = (Number(amountCents || 0) / 100).toFixed(2);
  if (normalizedCurrency === "usd") return `$${dollars}`;
  return `${dollars} ${normalizedCurrency.toUpperCase()}`;
}

export default async function handler(req, res) {
  const origin = req.headers?.origin;
  const allowedOrigin = getAllowedOrigin(origin);

  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    if (origin && !allowedOrigin) {
      return res.status(403).json({ error: "Origin not allowed" });
    }
    return res.status(204).end();
  }

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET, OPTIONS");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (origin && !allowedOrigin) {
    return res.status(403).json({ error: "Origin not allowed" });
  }

  const query = getQueryParams(req);
  const sessionId = typeof query.session_id === "string" ? query.session_id.trim() : "";

  if (!sessionId || !SESSION_ID_RE.test(sessionId)) {
    return res.status(400).json({
      error: "Valid session_id query parameter is required.",
      code: "INVALID_SESSION_ID",
    });
  }

  if (sessionId.startsWith("cs_dryrun_") || sessionId.startsWith("cs_preview_")) {
    if (!isDryRunAllowed(process.env)) {
      return res.status(403).json({
        error: "Preview session IDs are disabled in production.",
        code: "PREVIEW_DISABLED",
      });
    }

    const resolvedPlan = resolvePlan(query.plan) || RITUAL_PLANS.glow_trio_sub;
    return res.status(200).json({
      ok: true,
      mode: "preview",
      session_id: sessionId,
      status: "complete",
      payment_status: "paid",
      plan: resolvedPlan.id,
      ritual: resolvedPlan.ritual,
      sku: resolvedPlan.sku,
      product_name: resolvedPlan.productName,
      amount_cents: resolvedPlan.unitAmount,
      amount_formatted: formatAmount(resolvedPlan.unitAmount, resolvedPlan.currency),
      currency: resolvedPlan.currency,
      customer_email_masked: null,
      has_subscription: resolvedPlan.mode === "subscription",
      recurring_interval:
        resolvedPlan.mode === "subscription" ? "Every 60 days" : null,
      shipping_label: "Free Standard US Shipping (3–5 business days)",
      mcf_order_id: makeDeterministicMcfOrderId(sessionId),
    });
  }

  const stripeSecretKey = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!isStripeKeyConfigured(stripeSecretKey)) {
    return res.status(503).json({
      error: "Stripe not configured.",
      code: "STRIPE_NOT_CONFIGURED",
    });
  }

  try {
    const stripeResp = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(
        sessionId
      )}?expand[]=line_items`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${stripeSecretKey}`,
        },
      }
    );

    const session = await stripeResp.json().catch(() => ({}));
    if (!stripeResp.ok || !session?.id) {
      return res.status(stripeResp.status === 404 ? 404 : 502).json({
        error: "Could not verify checkout session.",
        code: stripeResp.status === 404 ? "SESSION_NOT_FOUND" : "STRIPE_API_ERROR",
      });
    }

    const metadata = session.metadata || {};
    const resolvedPlan =
      resolvePlan(metadata.plan) ||
      getPlanBySku(metadata.sku) ||
      resolvePlan(query.plan) ||
      null;

    const currency = String(
      session.currency || resolvedPlan?.currency || "usd"
    ).toLowerCase();
    const amountCents =
      typeof session.amount_total === "number"
        ? session.amount_total
        : resolvedPlan?.unitAmount ?? 0;

    const lineItemName =
      session.line_items?.data?.[0]?.description ||
      session.line_items?.data?.[0]?.price?.product?.name ||
      "";

    const hasSubscription =
      Boolean(session.subscription) || session.mode === "subscription";

    return res.status(200).json({
      ok: true,
      mode: session.livemode ? "live" : "test",
      session_id: session.id,
      status: session.status || "complete",
      payment_status: session.payment_status || "unpaid",
      plan: resolvedPlan?.id || metadata.plan || null,
      ritual: resolvedPlan?.ritual || metadata.ritual || null,
      sku: resolvedPlan?.sku || metadata.sku || null,
      product_name:
        resolvedPlan?.productName || lineItemName || "Daily Botanical Ritual Box",
      amount_cents: amountCents,
      amount_formatted: formatAmount(amountCents, currency),
      currency,
      customer_email_masked: maskEmail(
        session.customer_details?.email || session.customer_email || ""
      ),
      has_subscription: hasSubscription,
      recurring_interval: hasSubscription ? "Every 60 days" : null,
      shipping_label: "Free Standard US Shipping (3–5 business days)",
      mcf_order_id: makeDeterministicMcfOrderId(session.id),
    });
  } catch (err) {
    console.error("CHECKOUT_SESSION_VERIFY_ERROR:", err?.message || err);
    return res.status(500).json({ error: "Server error" });
  }
}
