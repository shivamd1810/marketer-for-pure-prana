// Vercel serverless function (POST only): verified Stripe webhook handler.
// 1. Verifies raw request body with HMAC-SHA256 Stripe-Signature + 5-min tolerance.
// 2. Handles order #1 (checkout.session.completed) and 60-day renewals
//    (invoice.paid where billing_reason === "subscription_cycle").
// 3. Builds an Amazon MCF (fulfillmentOutbound/2020-07-01) payload with BLANK_BOX
//    using the canonical 12-plan registry in api/_ritual-plans.js.
//    Defaults strictly to MCF_DISPATCH_MODE="dry_run" (never auto-calls live SP-API).
// 4. Fires server-side Meta CAPI conversion with SHA-256 hashed PII + event_id dedup.

import crypto from "node:crypto";
import { dispatchMcfOrder } from "./_amazon-mcf.js";
import { sendMetaCapiEvent } from "./meta-capi.js";
import { RITUAL_PLANS, resolvePlan, getPlanBySku } from "./_ritual-plans.js";

// Disable Vercel's default body parser so raw request bytes stay intact for HMAC check.
export const config = {
  api: {
    bodyParser: false,
  },
};

export function resolveMcfItems(plan, sku) {
  const resolved = resolvePlan(plan) || getPlanBySku(sku);
  if (resolved) return resolved.mcfItems;
  return RITUAL_PLANS.glow_trio_sub.mcfItems;
}

const DEFAULT_TOLERANCE_SECONDS = 300; // 5 minutes
const ALLOWED_PURCHASE_EVENTS = new Set(["Purchase", "Ritual_Confirmed"]);

export function parseStripeSignatureHeader(header) {
  if (!header || typeof header !== "string") return null;
  let timestamp = null;
  const signatures = [];

  for (const part of header.split(",")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === "t" && /^\d+$/.test(val)) {
      timestamp = Number(val);
    } else if (key === "v1" && /^[0-9a-fA-F]+$/.test(val)) {
      signatures.push(val.toLowerCase());
    }
  }

  if (timestamp === null || signatures.length === 0) return null;
  return { timestamp, signatures };
}

export function verifyStripeSignature(
  rawBody,
  signatureHeader,
  secret,
  toleranceSeconds = DEFAULT_TOLERANCE_SECONDS,
  nowSeconds = Math.floor(Date.now() / 1000)
) {
  if (!secret || typeof secret !== "string") {
    return { valid: false, reason: "missing_secret" };
  }
  const parsed = parseStripeSignatureHeader(signatureHeader);
  if (!parsed) {
    return { valid: false, reason: "invalid_signature_header" };
  }
  if (Math.abs(nowSeconds - parsed.timestamp) > toleranceSeconds) {
    return { valid: false, reason: "timestamp_outside_tolerance" };
  }

  const bodyStr = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : String(rawBody ?? "");
  const signedPayload = `${parsed.timestamp}.${bodyStr}`;
  const expectedBuf = crypto
    .createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest();

  for (const sigHex of parsed.signatures) {
    const candidateBuf = Buffer.from(sigHex, "hex");
    if (candidateBuf.length !== expectedBuf.length) continue;
    if (crypto.timingSafeEqual(candidateBuf, expectedBuf)) {
      return { valid: true, timestamp: parsed.timestamp };
    }
  }

  return { valid: false, reason: "signature_mismatch" };
}

export function makeDeterministicMcfOrderId(sourceId) {
  const hash = crypto
    .createHash("sha256")
    .update(String(sourceId || "unknown"), "utf8")
    .digest("hex")
    .slice(0, 24)
    .toUpperCase();
  // Amazon SP-API sellerFulfillmentOrderId limit is 40 chars. "PP-" + 24 hex = 27 chars.
  return `PP-${hash}`;
}

export function splitFullName(fullName) {
  if (!fullName || typeof fullName !== "string") return { firstName: "", lastName: "" };
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

export function buildMcfOrderPayload(order) {
  const orderId = makeDeterministicMcfOrderId(order?.stripeObjectId || order?.eventId);
  const addr = order?.shippingAddress || {};

  const destinationAddress = {
    name: String(order?.shippingName || order?.customerName || "Pure Prana Customer").trim().slice(0, 50),
    addressLine1: String(addr.line1 || "").trim().slice(0, 180),
    city: String(addr.city || "").trim().slice(0, 30),
    stateOrRegion: String(addr.state || "").trim().slice(0, 20),
    postalCode: String(addr.postal_code || "").trim().slice(0, 30),
    countryCode: String(addr.country || "US").trim().toUpperCase().slice(0, 2),
  };

  if (addr.line2 && String(addr.line2).trim()) {
    destinationAddress.addressLine2 = String(addr.line2).trim().slice(0, 60);
  }
  if (order?.phone && String(order.phone).trim()) {
    destinationAddress.phone = String(order.phone).trim().slice(0, 20);
  }

  const orderDate = order?.createdAtIso || new Date().toISOString();
  const mcfItems = resolveMcfItems(order?.plan, order?.sku);

  return {
    sellerFulfillmentOrderId: orderId,
    displayableOrderId: orderId,
    displayableOrderDate: orderDate,
    displayableOrderComment:
      "Thank you for your Pure Prana Ritual Box order. Questions or COA requests: hello@gopureprana.com",
    shippingSpeedCategory: "Standard",
    fulfillmentAction: "Ship",
    featureConstraints: [
      {
        featureName: "BLANK_BOX",
        featureFulfillmentPolicy: "Required",
      },
    ],
    destinationAddress,
    items: mcfItems.map((item) => ({
      sellerSku: item.sellerSku,
      sellerFulfillmentOrderItemId: `${orderId}-${item.itemSuffix}`,
      quantity: item.quantity,
    })),
  };
}

export function extractOrderFromStripeEvent(event) {
  const type = event?.type;
  const obj = event?.data?.object;
  if (!type || !obj) {
    return { process: false, reason: "invalid_event" };
  }

  if (type === "checkout.session.completed") {
    if (obj.payment_status === "unpaid") {
      return { process: false, reason: "session_unpaid" };
    }
    const metadata = obj.metadata || {};
    const customer = obj.customer_details || {};
    // Stripe 2025-03-31+ (basil) nests shipping under collected_information.shipping_details.
    const shipping = obj.shipping_details || obj.collected_information?.shipping_details || {};
    const resolvedPlan =
      resolvePlan(metadata.plan) ||
      getPlanBySku(metadata.sku) ||
      RITUAL_PLANS.glow_trio_sub;
    const plan = resolvedPlan.id;
    const sku = resolvedPlan.sku;
    const amountTotal = typeof obj.amount_total === "number" ? obj.amount_total / 100 : 0;

    return {
      process: true,
      orderKind: "initial_order",
      stripeEventId: event.id,
      stripeEventType: type,
      stripeObjectId: obj.id,
      eventId: metadata.event_id || obj.client_reference_id || obj.id,
      eventTime: Number.isInteger(obj.created) ? obj.created : Math.floor(Date.now() / 1000),
      createdAtIso: new Date(
        (Number.isInteger(obj.created) ? obj.created : Math.floor(Date.now() / 1000)) * 1000
      ).toISOString(),
      plan,
      ritual: resolvedPlan.ritual,
      sku,
      productName: resolvedPlan.productName,
      amountDollars: Math.round(amountTotal * 100) / 100,
      currency: String(obj.currency || "usd").toUpperCase(),
      email: customer.email || obj.customer_email || "",
      phone: customer.phone || "",
      customerName: customer.name || shipping.name || "",
      shippingName: shipping.name || customer.name || "",
      shippingAddress: shipping.address || customer.address || {},
      metadata,
    };
  }

  if (type === "invoice.paid") {
    // Guard against double-firing on the first subscription invoice (handled by checkout.session.completed).
    if (obj.billing_reason !== "subscription_cycle") {
      return { process: false, reason: "billing_reason_not_cycle" };
    }

    const metadata =
      obj.parent?.subscription_details?.metadata ||
      obj.subscription_details?.metadata ||
      obj.lines?.data?.[0]?.metadata ||
      obj.metadata ||
      {};
    const shipping = obj.customer_shipping || {};
    const amountPaid = typeof obj.amount_paid === "number" ? obj.amount_paid / 100 : 0;

    const resolvedPlan =
      resolvePlan(metadata.plan) ||
      getPlanBySku(metadata.sku) ||
      RITUAL_PLANS.glow_trio_sub;

    return {
      process: true,
      orderKind: "subscription_renewal",
      stripeEventId: event.id,
      stripeEventType: type,
      stripeObjectId: obj.id,
      eventId: obj.id, // Unique per 60-day renewal invoice for Meta CAPI dedup.
      eventTime: Number.isInteger(obj.created) ? obj.created : Math.floor(Date.now() / 1000),
      createdAtIso: new Date(
        (Number.isInteger(obj.created) ? obj.created : Math.floor(Date.now() / 1000)) * 1000
      ).toISOString(),
      plan: resolvedPlan.id,
      ritual: resolvedPlan.ritual,
      sku: resolvedPlan.sku,
      productName: resolvedPlan.productName,
      amountDollars: Math.round(amountPaid * 100) / 100,
      currency: String(obj.currency || "usd").toUpperCase(),
      email: obj.customer_email || "",
      phone: obj.customer_phone || shipping.phone || "",
      customerName: obj.customer_name || shipping.name || "",
      shippingName: shipping.name || obj.customer_name || "",
      shippingAddress: shipping.address || obj.customer_address || {},
      metadata,
    };
  }

  return { process: false, reason: "unhandled_event_type" };
}

async function readRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === "string") return Buffer.from(req.body, "utf8");
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || "").trim();
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_NOT_CONFIGURED: STRIPE_WEBHOOK_SECRET is not set.");
    return res.status(503).json({ error: "Webhook secret not configured" });
  }

  const rawBody = await readRawBody(req);
  const signatureHeader = req.headers?.["stripe-signature"];
  const sigCheck = verifyStripeSignature(rawBody, signatureHeader, webhookSecret);

  if (!sigCheck.valid) {
    console.error("STRIPE_WEBHOOK_SIG_INVALID:", sigCheck.reason);
    return res.status(400).json({ error: "Invalid Stripe signature" });
  }

  let event;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({ error: "Invalid JSON payload" });
  }

  const extracted = extractOrderFromStripeEvent(event);
  if (!extracted.process) {
    return res.status(200).json({ received: true, ignored: true, reason: extracted.reason });
  }

  const mcfPayload = buildMcfOrderPayload(extracted);
  const mcfResult = await dispatchMcfOrder(mcfPayload, process.env);

  // Safety lock: never auto-call Amazon SP-API live without explicit opt-in & credentials.
  if (mcfResult.locked) {
    console.error(
      "MCF_LIVE_LOCKED:",
      JSON.stringify({
        mode: mcfResult.mode,
        sellerFulfillmentOrderId: mcfPayload.sellerFulfillmentOrderId,
        stripeObjectId: extracted.stripeObjectId,
        message: mcfResult.error,
      })
    );
    return res.status(503).json({
      error: mcfResult.error || "MCF dispatch is locked",
      mode: mcfResult.mode,
      order_id: mcfPayload.sellerFulfillmentOrderId,
    });
  }

  if (!mcfResult.ok) {
    console.error(
      "MCF_DISPATCH_FAILED:",
      JSON.stringify({
        mode: mcfResult.mode,
        status: mcfResult.status || null,
        sellerFulfillmentOrderId: mcfPayload.sellerFulfillmentOrderId,
        message: mcfResult.error,
      })
    );
    return res.status(502).json({
      error: mcfResult.error || "MCF dispatch failed",
      mode: mcfResult.mode,
      order_id: mcfPayload.sellerFulfillmentOrderId,
    });
  }

  // Hygiene log (no raw email/street address/TSV dumped to stdout).
  console.log(
    mcfResult.mode === "dry_run" ? "MCF_ORDER_DRY_RUN:" : "MCF_ORDER_DISPATCH:",
    JSON.stringify({
      mode: mcfResult.mode,
      dispatched: mcfResult.dispatched,
      alreadyExists: Boolean(mcfResult.already_exists),
      orderKind: extracted.orderKind,
      sellerFulfillmentOrderId: mcfPayload.sellerFulfillmentOrderId,
      stripeEventId: extracted.stripeEventId,
      stripeObjectId: extracted.stripeObjectId,
      plan: extracted.plan,
      ritual: extracted.ritual,
      sku: extracted.sku,
      amountDollars: extracted.amountDollars,
      currency: extracted.currency,
      city: mcfPayload.destinationAddress.city,
      state: mcfPayload.destinationAddress.stateOrRegion,
      postalCode: mcfPayload.destinationAddress.postalCode,
      items: mcfPayload.items,
      featureConstraints: mcfPayload.featureConstraints,
      utm_source: extracted.metadata.utm_source || "",
      utm_campaign: extracted.metadata.utm_campaign || "",
      utm_content: extracted.metadata.utm_content || "",
    })
  );

  // Fire server-side Meta CAPI conversion with SHA-256 hashed PII + event_id dedup.
  const configuredEvent = (process.env.META_CAPI_PURCHASE_EVENT || "Purchase").trim();
  const purchaseEventName = ALLOWED_PURCHASE_EVENTS.has(configuredEvent)
    ? configuredEvent
    : "Purchase";
  const { firstName, lastName } = splitFullName(
    extracted.shippingName || extracted.customerName
  );
  const resolvedPlan = resolvePlan(extracted.plan) || RITUAL_PLANS.glow_trio_sub;

  const capiResult = await sendMetaCapiEvent(
    {
      event_name: purchaseEventName,
      event_id: extracted.eventId,
      event_time: extracted.eventTime,
      action_source: "website",
      event_source_url:
        extracted.metadata.source_url || `https://gopureprana.com/${resolvedPlan.pageSlug}/`,
      user_data: {
        email: extracted.email,
        phone: extracted.phone,
        first_name: firstName,
        last_name: lastName,
        city: mcfPayload.destinationAddress.city,
        state: mcfPayload.destinationAddress.stateOrRegion,
        zip: mcfPayload.destinationAddress.postalCode,
        country: mcfPayload.destinationAddress.countryCode,
        fbp: extracted.metadata.fbp,
        fbc: extracted.metadata.fbc,
        external_id: extracted.email || mcfPayload.sellerFulfillmentOrderId,
      },
      custom_data: {
        value: extracted.amountDollars,
        currency: extracted.currency,
        content_ids: [extracted.sku],
        content_type: "product",
        content_name: extracted.productName,
        content_category: "Daily Botanicals",
        num_items: 1,
        order_id: mcfPayload.sellerFulfillmentOrderId,
      },
    },
    { allowServerEvents: true }
  );

  // Forward full MCF-ready order payload to optional Sheet/Slack webhook for manual Seller Central entry.
  const orderWebhookUrl = (process.env.ORDER_WEBHOOK_URL || "").trim();
  let orderWebhookStatus = "skipped";
  if (orderWebhookUrl) {
    try {
      const forwardResp = await fetch(orderWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "mcf_order",
          mode: mcfResult.mode,
          mcf_dispatched: mcfResult.dispatched,
          mcf_already_exists: Boolean(mcfResult.already_exists),
          order_kind: extracted.orderKind,
          stripe_event_id: extracted.stripeEventId,
          stripe_object_id: extracted.stripeObjectId,
          seller_fulfillment_order_id: mcfPayload.sellerFulfillmentOrderId,
          plan: extracted.plan,
          ritual: extracted.ritual,
          sku: extracted.sku,
          amount_usd: extracted.amountDollars,
          currency: extracted.currency,
          email: extracted.email,
          phone: extracted.phone,
          shipping_address: mcfPayload.destinationAddress,
          attribution: {
            utm_source: extracted.metadata.utm_source || "",
            utm_medium: extracted.metadata.utm_medium || "",
            utm_campaign: extracted.metadata.utm_campaign || "",
            utm_content: extracted.metadata.utm_content || "",
            utm_term: extracted.metadata.utm_term || "",
            fbp: extracted.metadata.fbp || "",
            fbc: extracted.metadata.fbc || "",
          },
          mcf_payload: mcfPayload,
          seller_central_tsv: mcfResult.seller_central_tsv,
          meta_capi: {
            event_name: purchaseEventName,
            event_id: extracted.eventId,
            ok: capiResult.ok,
            skipped: capiResult.skipped,
          },
          timestamp: new Date().toISOString(),
        }),
      });
      if (!forwardResp.ok) {
        console.error(
          "ORDER_WEBHOOK_FAILED:",
          forwardResp.status,
          mcfPayload.sellerFulfillmentOrderId
        );
        orderWebhookStatus = "failed";
        return res.status(502).json({
          received: true,
          order_id: mcfPayload.sellerFulfillmentOrderId,
          order_webhook: "failed",
          meta_capi: capiResult,
        });
      }
      orderWebhookStatus = "sent";
    } catch (err) {
      console.error(
        "ORDER_WEBHOOK_ERROR:",
        mcfPayload.sellerFulfillmentOrderId,
        err?.message || err
      );
      return res.status(502).json({
        received: true,
        order_id: mcfPayload.sellerFulfillmentOrderId,
        order_webhook: "failed",
        meta_capi: capiResult,
      });
    }
  }

  return res.status(200).json({
    received: true,
    mode: mcfResult.mode,
    mcf_dispatched: mcfResult.dispatched,
    mcf_already_exists: Boolean(mcfResult.already_exists),
    order_kind: extracted.orderKind,
    order_id: mcfPayload.sellerFulfillmentOrderId,
    order_webhook: orderWebhookStatus,
    seller_central_tsv: mcfResult.seller_central_tsv,
    meta_capi: {
      event_name: purchaseEventName,
      ok: capiResult.ok,
      skipped: capiResult.skipped,
    },
  });
}
