import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

import {
  clearLwaTokenCache,
  validateMcfPayload,
  formatSellerCentralMcfTsv,
  getLwaAccessToken,
  dispatchMcfOrder,
  getMcfFulfillmentOrder,
} from "../api/_amazon-mcf.js";

function makeValidPayload(overrides = {}) {
  return {
    sellerFulfillmentOrderId: "PP-ABCDEF0123456789ABCDEF01",
    displayableOrderId: "PP-ABCDEF0123456789ABCDEF01",
    displayableOrderDate: "2026-12-26T10:00:00.000Z",
    displayableOrderComment: "Pure Prana Ritual Box — hello@gopureprana.com",
    shippingSpeedCategory: "Standard",
    fulfillmentAction: "Ship",
    featureConstraints: [
      { featureName: "BLANK_BOX", featureFulfillmentPolicy: "Required" },
    ],
    destinationAddress: {
      name: "Maya Buyer",
      addressLine1: "100 Main St",
      city: "Spokane",
      stateOrRegion: "WA",
      postalCode: "99201",
      countryCode: "US",
      phone: "+15095550100",
    },
    items: [
      { sellerSku: "0P-20F7-2VCK", sellerFulfillmentOrderItemId: "PP-ITEM-HB-1", quantity: 1 },
      { sellerSku: "R1-KPGB-IGHZ", sellerFulfillmentOrderItemId: "PP-ITEM-VC-1", quantity: 1 },
      { sellerSku: "Pure Prana - Brain - 001.", sellerFulfillmentOrderItemId: "PP-ITEM-BR-1", quantity: 1 },
    ],
    ...overrides,
  };
}

const TEST_LWA_ENV = {
  SP_API_LWA_CLIENT_ID: "amzn1.application-oa2-client.mock",
  SP_API_LWA_CLIENT_SECRET: "mock_client_secret",
  SP_API_REFRESH_TOKEN: "Atzr|mock_refresh_token",
  SP_API_MARKETPLACE_ID: "ATVPDKIKX0DER",
};

describe("api/_amazon-mcf.js", () => {
  beforeEach(() => {
    clearLwaTokenCache();
  });

  afterEach(() => {
    clearLwaTokenCache();
  });

  it("validates US shipping fields, order ID length, BLANK_BOX, and items", () => {
    assert.deepEqual(validateMcfPayload(makeValidPayload()), { valid: true, errors: [] });

    const missingBlankBox = validateMcfPayload(makeValidPayload({ featureConstraints: [] }));
    assert.equal(missingBlankBox.valid, false);
    assert.ok(missingBlankBox.errors.some((e) => e.includes("BLANK_BOX")));

    const tooLongId = validateMcfPayload(
      makeValidPayload({ sellerFulfillmentOrderId: "PP-" + "A".repeat(40) })
    );
    assert.equal(tooLongId.valid, false);

    const nonUs = validateMcfPayload(
      makeValidPayload({
        destinationAddress: {
          name: "Buyer",
          addressLine1: "1 St",
          city: "Toronto",
          stateOrRegion: "ON",
          postalCode: "M5V",
          countryCode: "CA",
        },
      })
    );
    assert.equal(nonUs.valid, false);

    const badItems = validateMcfPayload(
      makeValidPayload({
        items: [{ sellerSku: "SKU1", sellerFulfillmentOrderItemId: "I1", quantity: 0 }],
      })
    );
    assert.equal(badItems.valid, false);
  });

  it("formats Seller Central MCF TSV cleanly with header, rows, and sanitized tabs/newlines", () => {
    const payload = makeValidPayload({
      displayableOrderComment: "Line1\tLine2\nLine3",
    });
    const tsv = formatSellerCentralMcfTsv(payload);
    const lines = tsv.split("\n");
    assert.equal(lines.length, 4); // 1 header + 3 items
    assert.ok(lines[0].startsWith("MerchantFulfillmentOrderID\tDisplayableOrderID\t"));
    assert.ok(lines[1].includes("0P-20F7-2VCK"));
    assert.ok(lines[2].includes("R1-KPGB-IGHZ"));
    assert.ok(lines[3].includes("Pure Prana - Brain - 001."));
    assert.ok(lines[1].includes("BLANK_BOX:Required"));
    assert.equal(lines[1].includes("Line1\tLine2"), false);
  });

  it("exchanges and caches Amazon LWA OAuth2 token with 60s expiry buffer", async () => {
    let calls = 0;
    const mockFetch = async (url, init) => {
      calls += 1;
      assert.equal(url, "https://api.amazon.com/auth/o2/token");
      assert.equal(init.method, "POST");
      const params = new URLSearchParams(init.body);
      assert.equal(params.get("grant_type"), "refresh_token");
      assert.equal(params.get("client_id"), TEST_LWA_ENV.SP_API_LWA_CLIENT_ID);
      return new Response(
        JSON.stringify({ access_token: `tok_${calls}`, expires_in: 3600 }),
        { status: 200 }
      );
    };

    const t1 = await getLwaAccessToken(TEST_LWA_ENV, mockFetch);
    const t2 = await getLwaAccessToken(TEST_LWA_ENV, mockFetch);
    assert.equal(t1, "tok_1");
    assert.equal(t2, "tok_1");
    assert.equal(calls, 1);

    clearLwaTokenCache();
    const t3 = await getLwaAccessToken(TEST_LWA_ENV, mockFetch);
    assert.equal(t3, "tok_2");
    assert.equal(calls, 2);

    await assert.rejects(() => getLwaAccessToken({}, mockFetch), /Missing SP-API LWA credentials/);
  });

  it("returns dry_run result with TSV and zero network calls by default", async () => {
    let fetchCalls = 0;
    const res = await dispatchMcfOrder(
      makeValidPayload(),
      { MCF_DISPATCH_MODE: "dry_run" },
      async () => {
        fetchCalls += 1;
        throw new Error("must not call fetch");
      }
    );
    assert.equal(fetchCalls, 0);
    assert.equal(res.ok, true);
    assert.equal(res.mode, "dry_run");
    assert.equal(res.dispatched, false);
    assert.ok(res.seller_central_tsv.includes("BLANK_BOX:Required"));
  });

  it("dispatches to SP-API sandbox and treats 409 duplicate as idempotent", async () => {
    const requests = [];
    let orderStatus = 200;
    const mockFetch = async (url, init) => {
      requests.push({ url, init });
      if (url === "https://api.amazon.com/auth/o2/token") {
        return new Response(JSON.stringify({ access_token: "sbx_tok", expires_in: 3600 }), {
          status: 200,
        });
      }
      if (orderStatus === 409) {
        return new Response(JSON.stringify({ errors: [{ code: "Conflict", message: "Order exists" }] }), {
          status: 409,
        });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    };

    const env = { ...TEST_LWA_ENV, MCF_DISPATCH_MODE: "sandbox" };
    const okRes = await dispatchMcfOrder(makeValidPayload(), env, mockFetch);
    assert.equal(okRes.ok, true);
    assert.equal(okRes.mode, "sandbox");
    assert.equal(okRes.dispatched, true);
    assert.equal(okRes.already_exists, false);
    assert.equal(
      requests[1].url,
      "https://sandbox.sellingpartnerapi-na.amazon.com/fba/outbound/2020-07-01/fulfillmentOrders"
    );
    assert.equal(requests[1].init.headers["x-amz-access-token"], "sbx_tok");

    orderStatus = 409;
    const dupRes = await dispatchMcfOrder(makeValidPayload(), env, mockFetch);
    assert.equal(dupRes.ok, true);
    assert.equal(dupRes.already_exists, true);
    assert.equal(dupRes.dispatched, false);
  });

  it("enforces live double-lock and supports live dispatch + InvalidInput duplicate idempotency", async () => {
    let calls = 0;
    const lockedRes = await dispatchMcfOrder(
      makeValidPayload(),
      { ...TEST_LWA_ENV, MCF_DISPATCH_MODE: "live", SP_API_LIVE_ENABLED: "false" },
      async () => {
        calls += 1;
        throw new Error("must not call live SP-API when locked");
      }
    );
    assert.equal(calls, 0);
    assert.equal(lockedRes.ok, false);
    assert.equal(lockedRes.locked, true);

    const missingCredsRes = await dispatchMcfOrder(
      makeValidPayload(),
      { MCF_DISPATCH_MODE: "live", SP_API_LIVE_ENABLED: "true" },
      async () => {
        calls += 1;
        throw new Error("must not call live SP-API without creds");
      }
    );
    assert.equal(calls, 0);
    assert.equal(missingCredsRes.ok, false);
    assert.equal(missingCredsRes.locked, true);

    let replyDup = false;
    const seenUrls = [];
    const mockFetch = async (url, init) => {
      seenUrls.push(url);
      if (url === "https://api.amazon.com/auth/o2/token") {
        return new Response(JSON.stringify({ access_token: "live_tok", expires_in: 3600 }), {
          status: 200,
        });
      }
      assert.equal(init.headers["x-amz-access-token"], "live_tok");
      if (replyDup) {
        return new Response(
          JSON.stringify({
            errors: [{ code: "InvalidInput", message: "An order with this id already exists" }],
          }),
          { status: 400 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    };

    const liveEnv = { ...TEST_LWA_ENV, MCF_DISPATCH_MODE: "live", SP_API_LIVE_ENABLED: "true" };
    const liveOk = await dispatchMcfOrder(makeValidPayload(), liveEnv, mockFetch);
    assert.equal(liveOk.ok, true);
    assert.equal(liveOk.dispatched, true);
    assert.equal(
      seenUrls[1],
      "https://sellingpartnerapi-na.amazon.com/fba/outbound/2020-07-01/fulfillmentOrders"
    );

    replyDup = true;
    const liveDup = await dispatchMcfOrder(makeValidPayload(), liveEnv, mockFetch);
    assert.equal(liveDup.ok, true);
    assert.equal(liveDup.already_exists, true);
    assert.equal(liveDup.dispatched, false);
  });

  it("retrieves MCF fulfillment order status via getMcfFulfillmentOrder", async () => {
    const dryRefusal = await getMcfFulfillmentOrder("PP-123", { MCF_DISPATCH_MODE: "dry_run" });
    assert.equal(dryRefusal.ok, false);
    assert.equal(dryRefusal.locked, true);

    const mockFetch = async (url, init) => {
      if (url === "https://api.amazon.com/auth/o2/token") {
        return new Response(JSON.stringify({ access_token: "get_tok", expires_in: 3600 }), {
          status: 200,
        });
      }
      assert.equal(init.method, "GET");
      assert.equal(init.headers["x-amz-access-token"], "get_tok");
      assert.equal(
        url,
        "https://sandbox.sellingpartnerapi-na.amazon.com/fba/outbound/2020-07-01/fulfillmentOrders/PP-TEST-1"
      );
      return new Response(
        JSON.stringify({ payload: { fulfillmentOrder: { fulfillmentOrderStatus: "Planning" } } }),
        { status: 200 }
      );
    };

    const got = await getMcfFulfillmentOrder(
      "PP-TEST-1",
      { ...TEST_LWA_ENV, MCF_DISPATCH_MODE: "sandbox" },
      mockFetch
    );
    assert.equal(got.ok, true);
    assert.equal(got.order.fulfillmentOrder.fulfillmentOrderStatus, "Planning");
  });
});
