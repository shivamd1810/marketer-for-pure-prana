// Zero-dependency Amazon SP-API Multi-Channel Fulfillment (MCF) client
// for Pure Prana D2C orders (fulfillmentOutbound/2020-07-01).
//
// Safety defaults:
//   - MCF_DISPATCH_MODE defaults strictly to "dry_run" (never calls SP-API).
//   - "live" requires BOTH MCF_DISPATCH_MODE="live" AND SP_API_LIVE_ENABLED="true"
//     AND all 3 LWA OAuth2 environment variables.

import crypto from "node:crypto";

const LWA_TOKEN_URL = "https://api.amazon.com/auth/o2/token";
const SP_API_SANDBOX_BASE = "https://sandbox.sellingpartnerapi-na.amazon.com";
const SP_API_LIVE_BASE = "https://sellingpartnerapi-na.amazon.com";
const TOKEN_EXPIRY_BUFFER_MS = 60_000; // 60s safety buffer
const DEFAULT_MARKETPLACE_ID = "ATVPDKIKX0DER";

const lwaTokenCache = new Map();

export function clearLwaTokenCache() {
  lwaTokenCache.clear();
}

function getLwaCredentials(env = process.env) {
  const clientId = String(env?.SP_API_LWA_CLIENT_ID || "").trim();
  const clientSecret = String(env?.SP_API_LWA_CLIENT_SECRET || "").trim();
  const refreshToken = String(env?.SP_API_REFRESH_TOKEN || "").trim();
  const missing = [];
  if (!clientId) missing.push("SP_API_LWA_CLIENT_ID");
  if (!clientSecret) missing.push("SP_API_LWA_CLIENT_SECRET");
  if (!refreshToken) missing.push("SP_API_REFRESH_TOKEN");
  return { clientId, clientSecret, refreshToken, complete: missing.length === 0, missing };
}

export function validateMcfPayload(payload) {
  const errors = [];
  if (!payload || typeof payload !== "object") {
    return { valid: false, errors: ["Payload must be an object."] };
  }

  const orderId = String(payload.sellerFulfillmentOrderId || "").trim();
  if (!orderId) {
    errors.push("sellerFulfillmentOrderId is required.");
  } else if (orderId.length > 40) {
    errors.push("sellerFulfillmentOrderId exceeds 40 characters.");
  } else if (!/^[A-Za-z0-9._-]+$/.test(orderId)) {
    errors.push("sellerFulfillmentOrderId contains invalid characters.");
  }

  const addr = payload.destinationAddress;
  if (!addr || typeof addr !== "object") {
    errors.push("destinationAddress is required.");
  } else {
    for (const field of ["name", "addressLine1", "city", "stateOrRegion", "postalCode", "countryCode"]) {
      if (!String(addr[field] || "").trim()) {
        errors.push(`destinationAddress.${field} is required.`);
      }
    }
    const country = String(addr.countryCode || "").trim().toUpperCase();
    if (country && country !== "US") {
      errors.push(`destinationAddress.countryCode must be "US" (got "${country}").`);
    }
  }

  const constraints = Array.isArray(payload.featureConstraints) ? payload.featureConstraints : [];
  const hasBlankBox = constraints.some(
    (c) =>
      c &&
      c.featureName === "BLANK_BOX" &&
      String(c.featureFulfillmentPolicy || "").toLowerCase() === "required"
  );
  if (!hasBlankBox) {
    errors.push('featureConstraints must include { featureName: "BLANK_BOX", featureFulfillmentPolicy: "Required" }.');
  }

  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) {
    errors.push("items must be a non-empty array.");
  } else {
    items.forEach((item, idx) => {
      if (!item || typeof item !== "object") {
        errors.push(`items[${idx}] must be an object.`);
        return;
      }
      if (!String(item.sellerSku || "").trim()) {
        errors.push(`items[${idx}].sellerSku is required.`);
      }
      if (!String(item.sellerFulfillmentOrderItemId || "").trim()) {
        errors.push(`items[${idx}].sellerFulfillmentOrderItemId is required.`);
      }
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        errors.push(`items[${idx}].quantity must be a positive integer.`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

function tsvCell(val) {
  return String(val ?? "").replace(/[\t\r\n]+/g, " ").trim();
}

export function formatSellerCentralMcfTsv(payload) {
  const headers = [
    "MerchantFulfillmentOrderID",
    "DisplayableOrderID",
    "DisplayableOrderDate",
    "MerchantSKU",
    "Quantity",
    "MerchantFulfillmentOrderItemID",
    "GiftMessage",
    "DisplayableOrderComment",
    "DeliverySLA",
    "AddressName",
    "AddressFieldOne",
    "AddressFieldTwo",
    "AddressCity",
    "AddressCountryCode",
    "AddressStateOrRegion",
    "AddressPostalCode",
    "AddressPhoneNumber",
    "FulfillmentAction",
    "FeatureConstraints",
  ];

  const addr = payload?.destinationAddress || {};
  const constraints = Array.isArray(payload?.featureConstraints)
    ? payload.featureConstraints
        .map((c) => `${c.featureName}:${c.featureFulfillmentPolicy}`)
        .join(";")
    : "BLANK_BOX:Required";
  const items = Array.isArray(payload?.items) && payload.items.length > 0 ? payload.items : [{}];

  const rows = items.map((item) =>
    [
      payload?.sellerFulfillmentOrderId || "",
      payload?.displayableOrderId || payload?.sellerFulfillmentOrderId || "",
      payload?.displayableOrderDate || "",
      item.sellerSku || "",
      item.quantity ?? 1,
      item.sellerFulfillmentOrderItemId || "",
      "",
      payload?.displayableOrderComment || "",
      payload?.shippingSpeedCategory || "Standard",
      addr.name || "",
      addr.addressLine1 || "",
      addr.addressLine2 || "",
      addr.city || "",
      addr.countryCode || "US",
      addr.stateOrRegion || "",
      addr.postalCode || "",
      addr.phone || "",
      payload?.fulfillmentAction || "Ship",
      constraints,
    ]
      .map(tsvCell)
      .join("\t")
  );

  return [headers.join("\t"), ...rows].join("\n");
}

function getCacheKey(clientId, refreshToken) {
  return crypto
    .createHash("sha256")
    .update(`${clientId}:${refreshToken}`, "utf8")
    .digest("hex");
}

export async function getLwaAccessToken(env = process.env, fetchImpl = globalThis.fetch) {
  const creds = getLwaCredentials(env);
  if (!creds.complete) {
    throw new Error(`Missing SP-API LWA credentials: ${creds.missing.join(", ")}`);
  }

  const cacheKey = getCacheKey(creds.clientId, creds.refreshToken);
  const now = Date.now();
  const cached = lwaTokenCache.get(cacheKey);
  if (cached && cached.expiresAtMs - TOKEN_EXPIRY_BUFFER_MS > now) {
    return cached.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: creds.refreshToken,
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
  });

  const resp = await fetchImpl(LWA_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: body.toString(),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.access_token) {
    const errCode = data?.error || `HTTP_${resp.status}`;
    throw new Error(`Amazon LWA token exchange failed (${errCode}).`);
  }

  const expiresInSec = Number(data.expires_in);
  const ttlMs = Number.isFinite(expiresInSec) && expiresInSec > 0 ? expiresInSec * 1000 : 3600_000;
  lwaTokenCache.set(cacheKey, {
    accessToken: data.access_token,
    expiresAtMs: now + ttlMs,
  });
  return data.access_token;
}

function isDuplicateFulfillmentError(status, data) {
  if (status === 409) return true;
  const errors = Array.isArray(data?.errors) ? data.errors : [];
  return errors.some(
    (err) =>
      String(err?.code || "").toLowerCase() === "invalidinput" &&
      /already\s+exists|duplicate/i.test(String(err?.message || ""))
  );
}

function extractSpApiErrorMessage(status, data) {
  const firstErr = Array.isArray(data?.errors) ? data.errors[0] : null;
  if (firstErr?.message) {
    return `${firstErr.code || status}: ${firstErr.message}`;
  }
  return `SP-API request failed (HTTP ${status})`;
}

export async function dispatchMcfOrder(payload, env = process.env, fetchImpl = globalThis.fetch) {
  const validation = validateMcfPayload(payload);
  const sellerFulfillmentOrderId = String(payload?.sellerFulfillmentOrderId || "").trim();
  const mode = String(env?.MCF_DISPATCH_MODE || "dry_run").trim().toLowerCase() || "dry_run";
  const sellerCentralTsv = formatSellerCentralMcfTsv(payload);

  if (!validation.valid) {
    return {
      ok: false,
      mode,
      dispatched: false,
      locked: false,
      sellerFulfillmentOrderId,
      seller_central_tsv: sellerCentralTsv,
      error: `Invalid MCF payload: ${validation.errors.join("; ")}`,
      validation_errors: validation.errors,
    };
  }

  if (mode === "dry_run") {
    return {
      ok: true,
      mode: "dry_run",
      dispatched: false,
      already_exists: false,
      locked: false,
      sellerFulfillmentOrderId,
      seller_central_tsv: sellerCentralTsv,
      payload,
    };
  }

  if (mode !== "sandbox" && mode !== "live") {
    return {
      ok: false,
      mode,
      dispatched: false,
      locked: true,
      sellerFulfillmentOrderId,
      seller_central_tsv: sellerCentralTsv,
      error: `Unsupported MCF_DISPATCH_MODE: ${mode} (expected dry_run, sandbox, or live).`,
    };
  }

  if (mode === "live" && String(env?.SP_API_LIVE_ENABLED || "").trim().toLowerCase() !== "true") {
    return {
      ok: false,
      mode: "live",
      dispatched: false,
      locked: true,
      sellerFulfillmentOrderId,
      seller_central_tsv: sellerCentralTsv,
      error: "Live MCF dispatch is locked: SP_API_LIVE_ENABLED must be set to \"true\".",
    };
  }

  const creds = getLwaCredentials(env);
  if (!creds.complete) {
    return {
      ok: false,
      mode,
      dispatched: false,
      locked: true,
      sellerFulfillmentOrderId,
      seller_central_tsv: sellerCentralTsv,
      error: `SP-API ${mode} dispatch locked: missing ${creds.missing.join(", ")}.`,
    };
  }

  let accessToken;
  try {
    accessToken = await getLwaAccessToken(env, fetchImpl);
  } catch (err) {
    return {
      ok: false,
      mode,
      dispatched: false,
      locked: false,
      sellerFulfillmentOrderId,
      seller_central_tsv: sellerCentralTsv,
      error: err?.message || "LWA authentication failed",
    };
  }

  const baseUrl = mode === "live" ? SP_API_LIVE_BASE : SP_API_SANDBOX_BASE;
  const marketplaceId = String(env?.SP_API_MARKETPLACE_ID || DEFAULT_MARKETPLACE_ID).trim();
  const outboundPayload = {
    marketplaceId,
    ...payload,
  };

  const resp = await fetchImpl(`${baseUrl}/fba/outbound/2020-07-01/fulfillmentOrders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-amz-access-token": accessToken,
    },
    body: JSON.stringify(outboundPayload),
  });

  const data = await resp.json().catch(() => ({}));

  if (resp.ok) {
    return {
      ok: true,
      mode,
      dispatched: true,
      already_exists: false,
      locked: false,
      status: resp.status,
      sellerFulfillmentOrderId,
      seller_central_tsv: sellerCentralTsv,
      response: data,
    };
  }

  if (isDuplicateFulfillmentError(resp.status, data)) {
    return {
      ok: true,
      mode,
      dispatched: false,
      already_exists: true,
      locked: false,
      status: resp.status,
      sellerFulfillmentOrderId,
      seller_central_tsv: sellerCentralTsv,
      response: data,
    };
  }

  return {
    ok: false,
    mode,
    dispatched: false,
    already_exists: false,
    locked: false,
    status: resp.status,
    sellerFulfillmentOrderId,
    seller_central_tsv: sellerCentralTsv,
    error: extractSpApiErrorMessage(resp.status, data),
  };
}

export async function getMcfFulfillmentOrder(
  sellerFulfillmentOrderId,
  env = process.env,
  fetchImpl = globalThis.fetch
) {
  const orderId = String(sellerFulfillmentOrderId || "").trim();
  if (!orderId) {
    return { ok: false, error: "sellerFulfillmentOrderId is required." };
  }

  const mode = String(env?.MCF_DISPATCH_MODE || "dry_run").trim().toLowerCase() || "dry_run";
  if (mode !== "sandbox" && mode !== "live") {
    return {
      ok: false,
      mode,
      locked: true,
      error: `getMcfFulfillmentOrder requires MCF_DISPATCH_MODE="sandbox" or "live" (current: "${mode}").`,
    };
  }

  if (mode === "live" && String(env?.SP_API_LIVE_ENABLED || "").trim().toLowerCase() !== "true") {
    return {
      ok: false,
      mode: "live",
      locked: true,
      error: "Live MCF order lookup is locked: SP_API_LIVE_ENABLED must be set to \"true\".",
    };
  }

  const creds = getLwaCredentials(env);
  if (!creds.complete) {
    return {
      ok: false,
      mode,
      locked: true,
      error: `Missing SP-API LWA credentials: ${creds.missing.join(", ")}`,
    };
  }

  const accessToken = await getLwaAccessToken(env, fetchImpl);
  const baseUrl = mode === "live" ? SP_API_LIVE_BASE : SP_API_SANDBOX_BASE;
  const resp = await fetchImpl(
    `${baseUrl}/fba/outbound/2020-07-01/fulfillmentOrders/${encodeURIComponent(orderId)}`,
    {
      method: "GET",
      headers: {
        "x-amz-access-token": accessToken,
      },
    }
  );

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    return {
      ok: false,
      mode,
      status: resp.status,
      sellerFulfillmentOrderId: orderId,
      error: extractSpApiErrorMessage(resp.status, data),
    };
  }

  return {
    ok: true,
    mode,
    status: resp.status,
    sellerFulfillmentOrderId: orderId,
    order: data?.payload ?? data,
  };
}
