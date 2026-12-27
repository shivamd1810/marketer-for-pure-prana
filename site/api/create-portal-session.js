// Vercel serverless function (POST only): creates a Stripe Billing Portal
// session strictly from a verified Checkout Session ID (never from an
// unauthenticated email-only lookup).

import { getAllowedOrigin } from "./meta-capi.js";
import {
  isDryRunAllowed,
  isStripeKeyConfigured,
} from "./create-checkout-session.js";

const DEFAULT_BASE_URL = "https://gopureprana.com";
const SESSION_ID_RE = /^cs_(test|live|dryrun|preview)_[a-zA-Z0-9_-]+$/;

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

  // SECURITY: Never resolve or return a Billing Portal URL from an unauthenticated
  // email-only lookup. Require a verified Checkout Session ID.
  const sessionId =
    typeof body?.session_id === "string" ? body.session_id.trim() : "";

  if (!sessionId || !SESSION_ID_RE.test(sessionId)) {
    return res.status(400).json({
      error:
        "Verified checkout session_id is required. Use the Stripe Customer Portal login link or email hello@gopureprana.com.",
      code: "SESSION_ID_REQUIRED",
    });
  }

  const baseUrl =
    allowedOrigin ||
    (process.env.SITE_URL
      ? process.env.SITE_URL.replace(/\/$/, "")
      : DEFAULT_BASE_URL);
  const returnUrl = `${baseUrl}/manage-subscription/`;
  const dryRunAllowed = isDryRunAllowed(process.env);

  if (sessionId.startsWith("cs_dryrun_") || sessionId.startsWith("cs_preview_")) {
    if (!dryRunAllowed) {
      return res.status(403).json({
        error: "Preview session IDs are disabled in production.",
        code: "PREVIEW_DISABLED",
      });
    }
    return res.status(200).json({
      ok: true,
      dry_run: true,
      url: `${returnUrl}?portal_preview=1`,
      message:
        "Preview mode: in live/test Stripe, this opens your Stripe Customer Portal.",
    });
  }

  if (
    dryRunAllowed &&
    String(process.env.CHECKOUT_DRY_RUN || "").trim().toLowerCase() === "true"
  ) {
    return res.status(200).json({
      ok: true,
      dry_run: true,
      url: `${returnUrl}?portal_preview=1`,
      message:
        "Preview mode: in live/test Stripe, this opens your Stripe Customer Portal.",
    });
  }

  const stripeSecretKey = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!isStripeKeyConfigured(stripeSecretKey)) {
    return res.status(503).json({
      error: "Portal requires Stripe configuration.",
      code: "STRIPE_NOT_CONFIGURED",
    });
  }

  try {
    const sessionResp = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(
        sessionId
      )}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${stripeSecretKey}`,
        },
      }
    );

    const sessionData = await sessionResp.json().catch(() => ({}));
    if (!sessionResp.ok || !sessionData?.id) {
      return res.status(sessionResp.status === 404 ? 404 : 502).json({
        error: "Could not verify checkout session.",
        code:
          sessionResp.status === 404 ? "SESSION_NOT_FOUND" : "STRIPE_API_ERROR",
      });
    }

    const providedEmail =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (providedEmail) {
      const sessionEmail = String(
        sessionData.customer_details?.email || sessionData.customer_email || ""
      )
        .trim()
        .toLowerCase();
      if (!sessionEmail || providedEmail !== sessionEmail) {
        return res.status(403).json({
          error: "Email does not match checkout session.",
          code: "EMAIL_MISMATCH",
        });
      }
    }

    const customerId =
      typeof sessionData.customer === "string"
        ? sessionData.customer.trim()
        : typeof sessionData.customer?.id === "string"
          ? sessionData.customer.id.trim()
          : "";

    if (!customerId) {
      return res.status(400).json({
        error:
          "No customer portal record is attached to this session. Please email hello@gopureprana.com for assistance.",
        code: "CUSTOMER_NOT_FOUND",
      });
    }

    const portalParams = new URLSearchParams();
    portalParams.set("customer", customerId);
    portalParams.set("return_url", returnUrl);

    const portalResp = await fetch(
      "https://api.stripe.com/v1/billing_portal/sessions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeSecretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: portalParams.toString(),
      }
    );

    const portalData = await portalResp.json().catch(() => ({}));
    if (!portalResp.ok || !portalData?.url) {
      console.error(
        "STRIPE_PORTAL_FAILED:",
        portalResp.status,
        JSON.stringify({
          type: portalData?.error?.type || "unknown",
          code: portalData?.error?.code || "unknown",
          message: portalData?.error?.message || "Failed to create portal session",
        })
      );
      return res.status(502).json({
        error:
          "Could not open your subscription portal right now. Please try again or email hello@gopureprana.com.",
        code: "STRIPE_API_ERROR",
      });
    }

    return res.status(200).json({
      ok: true,
      url: portalData.url,
    });
  } catch (err) {
    console.error("PORTAL_SESSION_ERROR:", err?.message || err);
    return res.status(500).json({ error: "Server error" });
  }
}
