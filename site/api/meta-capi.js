// Vercel serverless function + shared server-side helper for Meta Conversions API (CAPI).
// Enforces neutral event names, parameter scrubbing, and SHA-256 PII hashing
// so health/symptom/disease terms never leak into Meta payloads or URLs.

import crypto from "node:crypto";
import { ALLOWED_CONTENT_IDS, DEFAULT_CONTENT_ID } from "./_ritual-plans.js";

const DEFAULT_SOURCE_URL = "https://gopureprana.com/";
const DEFAULT_CONTENT_NAME = "Daily Botanical Ritual Box";
const DEFAULT_CONTENT_CATEGORY = "Daily Botanicals";
const DEFAULT_API_VERSION = "v21.0";

const BROWSER_ALLOWED_EVENTS = new Set([
  "ViewContent",
  "Ritual_Viewed",
  "InitiateCheckout",
  "Ritual_Selected",
  "Ritual_Checkout_Intent",
]);

// Purchase / Ritual_Confirmed are strictly server-only (triggered from verified Stripe webhooks).
const SERVER_ALLOWED_EVENTS = new Set([
  ...BROWSER_ALLOWED_EVENTS,
  "Purchase",
  "Ritual_Confirmed",
]);

const SAFE_QUERY_KEYS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "plan",
]);

const FLAGGED_HEALTH_TERM_RE =
  /(?:^|[^a-z])(hormon(?:e|al|es)|pcos|perimenopaus(?:e|al)|menopaus(?:e|al)|pms|endometriosis|thyroid|cortisol|estrogen|progesterone|anxiety|depression|depressed|stress|acne|eczema|psoriasis|arthritis|blood[-_ ]?pressure|hypertension|diabetes|diabetic|disease|cure|cured|treat(?:ment|s|ing)?|diagnos(?:e|ed|is|tic)|covid|flu|cold|insomnia|inflammation|inflammatory|fertility|infertility|weight[-_ ]?loss|collagen[-_ ]?deficiency|deficiency|symptom(?:s)?|medical|clinic(?:al)?|therapy|prescription|rx)(?:$|[^a-z])/i;

const VERCEL_PREVIEW_HOST_RE = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.vercel\.app$/i;
const CLOUD_RUN_HOST_RE = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:cloud\.run|run\.app)$/i;

const ALLOWED_STATIC_ORIGINS = new Set([
  "https://gopureprana.com",
  "https://www.gopureprana.com",
]);

export function getAllowedOrigin(origin) {
  if (!origin) return null;
  if (ALLOWED_STATIC_ORIGINS.has(origin)) return origin;
  if (process.env.SITE_URL && origin === process.env.SITE_URL.replace(/\/$/, "")) {
    return origin;
  }
  if (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`) {
    return origin;
  }
  try {
    const parsed = new URL(origin);
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return origin;
    }
    if (
      Boolean(process.env.K_SERVICE) &&
      parsed.protocol === "https:" &&
      CLOUD_RUN_HOST_RE.test(parsed.hostname)
    ) {
      return origin;
    }
  } catch {
    return null;
  }
  return null;
}

function safeDecodeURIComponent(value) {
  if (typeof value !== "string") return "";
  let current = value;
  for (let i = 0; i < 3; i += 1) {
    let next;
    try {
      next = decodeURIComponent(current);
    } catch {
      next = current.replace(/(?:%[0-9a-fA-F]{2})+/g, (seq) => {
        try {
          return decodeURIComponent(seq);
        } catch {
          return seq;
        }
      });
    }
    if (next === current) break;
    current = next;
  }
  return current;
}

function isAllowedSourceUrlOrigin(parsed) {
  if (!parsed) return false;
  if (getAllowedOrigin(parsed.origin)) return true;
  if (parsed.protocol === "https:" && VERCEL_PREVIEW_HOST_RE.test(parsed.hostname)) {
    return true;
  }
  if (parsed.protocol === "https:" && CLOUD_RUN_HOST_RE.test(parsed.hostname)) {
    return true;
  }
  return false;
}

export function sanitizeEventId(rawEventId, maxLen = 128) {
  if (typeof rawEventId !== "string") return "";
  return rawEventId
    .trim()
    .replace(/[^A-Za-z0-9._:-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLen)
    .replace(/-+$/g, "");
}

export function containsFlaggedHealthTerm(value) {
  if (typeof value !== "string") return false;
  if (FLAGGED_HEALTH_TERM_RE.test(value)) return true;
  const decoded = safeDecodeURIComponent(value);
  return decoded !== value && FLAGGED_HEALTH_TERM_RE.test(decoded);
}

export function sanitizeNeutralText(value, fallback = "", maxLen = 120) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim().slice(0, maxLen);
  if (!trimmed || containsFlaggedHealthTerm(trimmed)) return fallback;
  return trimmed;
}

export function hashSha256(value) {
  if (value === null || value === undefined) return undefined;
  const normalized = String(value).trim().toLowerCase();
  if (!normalized) return undefined;
  return crypto.createHash("sha256").update(normalized, "utf8").digest("hex");
}

export function normalizePhoneForMeta(rawPhone) {
  if (!rawPhone || typeof rawPhone !== "string") return undefined;
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return undefined;
  // Default 10-digit North American numbers to country code 1.
  const e164Digits = digits.length === 10 ? `1${digits}` : digits;
  return hashSha256(e164Digits);
}

export function scrubEventSourceUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return DEFAULT_SOURCE_URL;
  let parsed;
  try {
    parsed = new URL(rawUrl, DEFAULT_SOURCE_URL);
  } catch {
    return DEFAULT_SOURCE_URL;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return DEFAULT_SOURCE_URL;
  }

  if (!isAllowedSourceUrlOrigin(parsed)) {
    return DEFAULT_SOURCE_URL;
  }

  const decodedPath = safeDecodeURIComponent(parsed.pathname);
  const cleanPath =
    containsFlaggedHealthTerm(parsed.pathname) ||
    containsFlaggedHealthTerm(decodedPath)
      ? "/daily-glow-ritual/"
      : parsed.pathname || "/";

  const cleanParams = new URLSearchParams();
  for (const [key, val] of parsed.searchParams.entries()) {
    const lowerKey = key.toLowerCase();
    if (!SAFE_QUERY_KEYS.has(lowerKey)) continue;
    const cleanVal = sanitizeNeutralText(val, "", 100);
    if (cleanVal) cleanParams.set(lowerKey, cleanVal);
  }

  const qs = cleanParams.toString();
  return `${parsed.origin}${cleanPath}${qs ? `?${qs}` : ""}`;
}

export function scrubCustomData(rawData = {}) {
  const input = rawData && typeof rawData === "object" ? rawData : {};
  const out = {};

  if (input.value !== undefined && input.value !== null && input.value !== "") {
    const num = Number(input.value);
    if (Number.isFinite(num) && num >= 0) {
      out.value = Math.round(num * 100) / 100;
    }
  }

  const currency =
    typeof input.currency === "string" && /^[a-zA-Z]{3}$/.test(input.currency.trim())
      ? input.currency.trim().toUpperCase()
      : "USD";
  out.currency = currency;

  const rawIds = Array.isArray(input.content_ids) ? input.content_ids : [];
  const safeIds = rawIds
    .map((id) => sanitizeNeutralText(String(id), "", 64))
    .filter((id) => id && ALLOWED_CONTENT_IDS.has(id));
  out.content_ids = safeIds.length > 0 ? safeIds.slice(0, 10) : [DEFAULT_CONTENT_ID];

  out.content_type =
    input.content_type === "product_group" ? "product_group" : "product";

  out.content_name = sanitizeNeutralText(
    input.content_name,
    DEFAULT_CONTENT_NAME,
    100
  );
  out.content_category = sanitizeNeutralText(
    input.content_category,
    DEFAULT_CONTENT_CATEGORY,
    60
  );

  if (input.num_items !== undefined) {
    const count = Number(input.num_items);
    if (Number.isInteger(count) && count > 0 && count <= 100) {
      out.num_items = count;
    }
  }

  if (typeof input.order_id === "string") {
    const cleanOrderId = sanitizeNeutralText(input.order_id, "", 64);
    if (cleanOrderId && /^[a-zA-Z0-9._-]+$/.test(cleanOrderId)) {
      out.order_id = cleanOrderId;
    }
  }

  return out;
}

export function buildUserData(rawUser = {}) {
  const user = rawUser && typeof rawUser === "object" ? rawUser : {};
  const userData = {};

  if (user.email) {
    const h = hashSha256(user.email);
    if (h) userData.em = [h];
  }
  if (user.phone) {
    const h = normalizePhoneForMeta(user.phone);
    if (h) userData.ph = [h];
  }
  if (user.first_name) {
    const h = hashSha256(user.first_name);
    if (h) userData.fn = [h];
  }
  if (user.last_name) {
    const h = hashSha256(user.last_name);
    if (h) userData.ln = [h];
  }
  if (user.city) {
    const h = hashSha256(String(user.city).replace(/\s+/g, ""));
    if (h) userData.ct = [h];
  }
  if (user.state) {
    const h = hashSha256(String(user.state).replace(/\s+/g, ""));
    if (h) userData.st = [h];
  }
  if (user.zip) {
    const normalizedZip = String(user.zip).trim().toLowerCase().replace(/[^a-z0-9]/g, "");
    const h = hashSha256(normalizedZip);
    if (h) userData.zp = [h];
  }
  if (user.country) {
    const h = hashSha256(String(user.country).slice(0, 2));
    if (h) userData.country = [h];
  }
  if (user.external_id) {
    const h = hashSha256(user.external_id);
    if (h) userData.external_id = [h];
  }

  // Unhashed Meta browser/request identifiers.
  if (typeof user.fbp === "string" && /^fb\.\d+\.\d+\..+/.test(user.fbp.trim())) {
    userData.fbp = user.fbp.trim().slice(0, 255);
  }
  if (typeof user.fbc === "string" && /^fb\.\d+\.\d+\..+/.test(user.fbc.trim())) {
    userData.fbc = user.fbc.trim().slice(0, 255);
  }
  if (typeof user.client_ip_address === "string" && user.client_ip_address.trim()) {
    userData.client_ip_address = user.client_ip_address.trim().slice(0, 64);
  }
  if (typeof user.client_user_agent === "string" && user.client_user_agent.trim()) {
    userData.client_user_agent = user.client_user_agent.trim().slice(0, 512);
  }

  return userData;
}

export async function sendMetaCapiEvent(params, options = {}) {
  const {
    event_name,
    event_id,
    event_time,
    action_source = "website",
    event_source_url,
    user_data = {},
    custom_data = {},
  } = params || {};

  const allowServerEvents = options.allowServerEvents !== false;
  const allowedSet = allowServerEvents ? SERVER_ALLOWED_EVENTS : BROWSER_ALLOWED_EVENTS;

  if (!event_name || !allowedSet.has(event_name)) {
    return { ok: false, skipped: true, reason: "EVENT_NOT_ALLOWED" };
  }

  const pixelId = process.env.META_PIXEL_ID;
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN;

  if (!pixelId || !accessToken) {
    return { ok: false, skipped: true, reason: "META_CAPI_NOT_CONFIGURED" };
  }

  const apiVersion = process.env.META_CAPI_API_VERSION || DEFAULT_API_VERSION;
  const testEventCode = process.env.META_CAPI_TEST_EVENT_CODE;

  const eventPayload = {
    event_name,
    event_time:
      Number.isInteger(event_time) && event_time > 0
        ? event_time
        : Math.floor(Date.now() / 1000),
    action_source,
    event_source_url: scrubEventSourceUrl(event_source_url),
    user_data: buildUserData(user_data),
    custom_data: scrubCustomData(custom_data),
  };

  const cleanEventId = sanitizeEventId(event_id);
  if (cleanEventId) {
    eventPayload.event_id = cleanEventId;
  }

  const requestBody = {
    data: [eventPayload],
    access_token: accessToken,
  };
  if (testEventCode && testEventCode.trim()) {
    requestBody.test_event_code = testEventCode.trim();
  }

  const endpoint = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(
    pixelId
  )}/events`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error(
      "META_CAPI_FAILED:",
      response.status,
      JSON.stringify({ event_name, event_id: eventPayload.event_id, error: data?.error?.message || "unknown" })
    );
    return {
      ok: false,
      skipped: false,
      status: response.status,
      error: data?.error?.message || "Meta CAPI request failed",
    };
  }

  return {
    ok: true,
    skipped: false,
    events_received: data?.events_received ?? 1,
    fbtrace_id: data?.fbtrace_id || null,
  };
}

function getClientIp(req) {
  const fwd = req.headers?.["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  const realIp = req.headers?.["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  return req.socket?.remoteAddress || undefined;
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

  const eventName = body?.event_name;
  if (!eventName || !BROWSER_ALLOWED_EVENTS.has(eventName)) {
    return res.status(400).json({
      error: "Invalid or disallowed event_name",
      allowed: Array.from(BROWSER_ALLOWED_EVENTS),
    });
  }

  try {
    const result = await sendMetaCapiEvent(
      {
        event_name: eventName,
        event_id: body?.event_id,
        event_source_url: body?.source_url || body?.event_source_url,
        action_source: "website",
        user_data: {
          fbp: body?.fbp,
          fbc: body?.fbc,
          client_ip_address: getClientIp(req),
          client_user_agent: req.headers?.["user-agent"],
        },
        custom_data: body?.custom_data || {},
      },
      { allowServerEvents: false }
    );

    if (result.skipped) {
      return res.status(200).json({ ok: false, skipped: true, reason: result.reason });
    }

    if (!result.ok) {
      return res.status(502).json({ ok: false, error: result.error });
    }

    return res.status(200).json({
      ok: true,
      events_received: result.events_received,
      fbtrace_id: result.fbtrace_id,
    });
  } catch (err) {
    console.error("META_CAPI_HANDLER_ERROR:", err?.message || err);
    return res.status(500).json({ ok: false, error: "Server error" });
  }
}
