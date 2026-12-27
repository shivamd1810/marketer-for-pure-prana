// Shared server-side source of truth for all 12 Direct Ritual Box plans.
// Underscore prefix ensures Vercel ignores this file as a standalone endpoint
// while allowing api/create-checkout-session.js, api/stripe-webhook.js, and
// api/meta-capi.js to import one canonical definition with zero drift.
//
// Compliance: all product names, SKUs, and metadata stay strictly neutral
// (zero hormone, symptom, or disease terminology).

export const MCF_CATALOG = Object.freeze({
  "0P-20F7-2VCK": Object.freeze({
    sellerSku: "0P-20F7-2VCK",
    asin: "B0DZ23LJGJ",
    itemSuffix: "HB-1",
    quantity: 1,
  }),
  "R1-KPGB-IGHZ": Object.freeze({
    sellerSku: "R1-KPGB-IGHZ",
    asin: "B0G3KDYKY4",
    itemSuffix: "VC-1",
    quantity: 1,
  }),
  "Pure Prana - Brain - 001.": Object.freeze({
    sellerSku: "Pure Prana - Brain - 001.",
    asin: "B0G3P9BXHK",
    itemSuffix: "BR-1",
    quantity: 1,
  }),
  "RT-X4TF-1OB4": Object.freeze({
    sellerSku: "RT-X4TF-1OB4",
    asin: "B0G3KPT191",
    itemSuffix: "IM-1",
    quantity: 1,
  }),
  "LX-90D4-R5SW": Object.freeze({
    sellerSku: "LX-90D4-R5SW",
    asin: "B0G3KFMQ42",
    itemSuffix: "HT-1",
    quantity: 1,
  }),
});

function buildMcfItems(skus) {
  return Object.freeze(skus.map((sku) => MCF_CATALOG[sku]));
}

function makeBundleCapUnits(skus) {
  return skus.map((sku) => `1x_${sku}`).join(",");
}

const GLOW_TRIO_SKUS = Object.freeze([
  "0P-20F7-2VCK",
  "R1-KPGB-IGHZ",
  "Pure Prana - Brain - 001.",
]);
const GLOW_DUO_SKUS = Object.freeze(["0P-20F7-2VCK", "R1-KPGB-IGHZ"]);

const PLANT_TRIO_SKUS = Object.freeze([
  "R1-KPGB-IGHZ",
  "Pure Prana - Brain - 001.",
  "RT-X4TF-1OB4",
]);
const PLANT_DUO_SKUS = Object.freeze(["R1-KPGB-IGHZ", "RT-X4TF-1OB4"]);

const LONGEVITY_TRIO_SKUS = Object.freeze([
  "Pure Prana - Brain - 001.",
  "LX-90D4-R5SW",
  "RT-X4TF-1OB4",
]);
const LONGEVITY_DUO_SKUS = Object.freeze([
  "Pure Prana - Brain - 001.",
  "LX-90D4-R5SW",
]);

const GLOW_TRIO_NAME = "Balance & Glow Ritual Box (3 Bottles · 180 Capsules)";
const GLOW_DUO_NAME = "Balance & Glow Essentials Duo (2 Bottles · 120 Capsules)";
const PLANT_TRIO_NAME = "Plant Beauty & Defense Ritual Box (3 Bottles · 180 Capsules)";
const PLANT_DUO_NAME = "Plant Beauty & Defense Duo (2 Bottles · 120 Capsules)";
const LONGEVITY_TRIO_NAME = "Calm Focus & Longevity Ritual Box (3 Bottles · 180 Capsules)";
const LONGEVITY_DUO_NAME = "Calm Focus & Longevity Duo (2 Bottles · 120 Capsules)";

export const RITUAL_PLANS = Object.freeze({
  // --- Use Case 1: Balance, Glow & Calm (daily-glow-ritual) ---
  glow_trio_sub: Object.freeze({
    id: "glow_trio_sub",
    ritual: "glow",
    pageSlug: "daily-glow-ritual",
    tier: "trio",
    mode: "subscription",
    sku: "pp-ritual-glow-trio-sub",
    productName: GLOW_TRIO_NAME,
    mcfSkus: GLOW_TRIO_SKUS,
    mcfItems: buildMcfItems(GLOW_TRIO_SKUS),
    bundleCapUnits: makeBundleCapUnits(GLOW_TRIO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_GLOW_TRIO_SUB",
    legacyEnvPriceKey: "STRIPE_PRICE_RITUAL_TRIO_SUB",
    unitAmount: 6900,
    currency: "usd",
    recurringInterval: "day",
    recurringIntervalCount: 60,
    capsules: 180,
    description:
      "3-bottle botanical ritual box (180 vegetable capsules). Crafted in India. Free standard US shipping.",
  }),
  glow_trio_once: Object.freeze({
    id: "glow_trio_once",
    ritual: "glow",
    pageSlug: "daily-glow-ritual",
    tier: "trio",
    mode: "payment",
    sku: "pp-ritual-glow-trio-once",
    productName: GLOW_TRIO_NAME,
    mcfSkus: GLOW_TRIO_SKUS,
    mcfItems: buildMcfItems(GLOW_TRIO_SKUS),
    bundleCapUnits: makeBundleCapUnits(GLOW_TRIO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_GLOW_TRIO_ONCE",
    legacyEnvPriceKey: "STRIPE_PRICE_RITUAL_TRIO_ONCE",
    unitAmount: 7900,
    currency: "usd",
    capsules: 180,
    description:
      "3-bottle botanical ritual box (180 vegetable capsules). One-time purchase with free standard US shipping.",
  }),
  glow_duo_sub: Object.freeze({
    id: "glow_duo_sub",
    ritual: "glow",
    pageSlug: "daily-glow-ritual",
    tier: "duo",
    mode: "subscription",
    sku: "pp-ritual-glow-duo-sub",
    productName: GLOW_DUO_NAME,
    mcfSkus: GLOW_DUO_SKUS,
    mcfItems: buildMcfItems(GLOW_DUO_SKUS),
    bundleCapUnits: makeBundleCapUnits(GLOW_DUO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_GLOW_DUO_SUB",
    legacyEnvPriceKey: "STRIPE_PRICE_RITUAL_DUO_SUB",
    unitAmount: 4900,
    currency: "usd",
    recurringInterval: "day",
    recurringIntervalCount: 60,
    capsules: 120,
    description:
      "2-bottle botanical duo (120 vegetable capsules). Crafted in India. Free standard US shipping.",
  }),
  glow_duo_once: Object.freeze({
    id: "glow_duo_once",
    ritual: "glow",
    pageSlug: "daily-glow-ritual",
    tier: "duo",
    mode: "payment",
    sku: "pp-ritual-glow-duo-once",
    productName: GLOW_DUO_NAME,
    mcfSkus: GLOW_DUO_SKUS,
    mcfItems: buildMcfItems(GLOW_DUO_SKUS),
    bundleCapUnits: makeBundleCapUnits(GLOW_DUO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_GLOW_DUO_ONCE",
    legacyEnvPriceKey: "STRIPE_PRICE_RITUAL_DUO_ONCE",
    unitAmount: 5500,
    currency: "usd",
    capsules: 120,
    description:
      "2-bottle botanical duo (120 vegetable capsules). One-time purchase with free standard US shipping.",
  }),

  // --- Use Case 2: Vegan Beauty & Daily Defense (plant-glow-ritual) ---
  plant_trio_sub: Object.freeze({
    id: "plant_trio_sub",
    ritual: "plant",
    pageSlug: "plant-glow-ritual",
    tier: "trio",
    mode: "subscription",
    sku: "pp-ritual-plant-trio-sub",
    productName: PLANT_TRIO_NAME,
    mcfSkus: PLANT_TRIO_SKUS,
    mcfItems: buildMcfItems(PLANT_TRIO_SKUS),
    bundleCapUnits: makeBundleCapUnits(PLANT_TRIO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_PLANT_TRIO_SUB",
    unitAmount: 6500,
    currency: "usd",
    recurringInterval: "day",
    recurringIntervalCount: 60,
    capsules: 180,
    description:
      "3-bottle plant-based beauty and defense box (180 vegetable capsules). Crafted in India. Free standard US shipping.",
  }),
  plant_trio_once: Object.freeze({
    id: "plant_trio_once",
    ritual: "plant",
    pageSlug: "plant-glow-ritual",
    tier: "trio",
    mode: "payment",
    sku: "pp-ritual-plant-trio-once",
    productName: PLANT_TRIO_NAME,
    mcfSkus: PLANT_TRIO_SKUS,
    mcfItems: buildMcfItems(PLANT_TRIO_SKUS),
    bundleCapUnits: makeBundleCapUnits(PLANT_TRIO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_PLANT_TRIO_ONCE",
    unitAmount: 7500,
    currency: "usd",
    capsules: 180,
    description:
      "3-bottle plant-based beauty and defense box (180 vegetable capsules). One-time purchase with free standard US shipping.",
  }),
  plant_duo_sub: Object.freeze({
    id: "plant_duo_sub",
    ritual: "plant",
    pageSlug: "plant-glow-ritual",
    tier: "duo",
    mode: "subscription",
    sku: "pp-ritual-plant-duo-sub",
    productName: PLANT_DUO_NAME,
    mcfSkus: PLANT_DUO_SKUS,
    mcfItems: buildMcfItems(PLANT_DUO_SKUS),
    bundleCapUnits: makeBundleCapUnits(PLANT_DUO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_PLANT_DUO_SUB",
    unitAmount: 4500,
    currency: "usd",
    recurringInterval: "day",
    recurringIntervalCount: 60,
    capsules: 120,
    description:
      "2-bottle plant-based beauty and defense duo (120 vegetable capsules). Crafted in India. Free standard US shipping.",
  }),
  plant_duo_once: Object.freeze({
    id: "plant_duo_once",
    ritual: "plant",
    pageSlug: "plant-glow-ritual",
    tier: "duo",
    mode: "payment",
    sku: "pp-ritual-plant-duo-once",
    productName: PLANT_DUO_NAME,
    mcfSkus: PLANT_DUO_SKUS,
    mcfItems: buildMcfItems(PLANT_DUO_SKUS),
    bundleCapUnits: makeBundleCapUnits(PLANT_DUO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_PLANT_DUO_ONCE",
    unitAmount: 5200,
    currency: "usd",
    capsules: 120,
    description:
      "2-bottle plant-based beauty and defense duo (120 vegetable capsules). One-time purchase with free standard US shipping.",
  }),

  // --- Use Case 3: Calm Focus & Daily Longevity (daily-longevity-ritual) ---
  longevity_trio_sub: Object.freeze({
    id: "longevity_trio_sub",
    ritual: "longevity",
    pageSlug: "daily-longevity-ritual",
    tier: "trio",
    mode: "subscription",
    sku: "pp-ritual-longevity-trio-sub",
    productName: LONGEVITY_TRIO_NAME,
    mcfSkus: LONGEVITY_TRIO_SKUS,
    mcfItems: buildMcfItems(LONGEVITY_TRIO_SKUS),
    bundleCapUnits: makeBundleCapUnits(LONGEVITY_TRIO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_LONGEVITY_TRIO_SUB",
    unitAmount: 6200,
    currency: "usd",
    recurringInterval: "day",
    recurringIntervalCount: 60,
    capsules: 180,
    description:
      "3-bottle calm focus and daily longevity box (180 vegetable capsules). Crafted in India. Free standard US shipping.",
  }),
  longevity_trio_once: Object.freeze({
    id: "longevity_trio_once",
    ritual: "longevity",
    pageSlug: "daily-longevity-ritual",
    tier: "trio",
    mode: "payment",
    sku: "pp-ritual-longevity-trio-once",
    productName: LONGEVITY_TRIO_NAME,
    mcfSkus: LONGEVITY_TRIO_SKUS,
    mcfItems: buildMcfItems(LONGEVITY_TRIO_SKUS),
    bundleCapUnits: makeBundleCapUnits(LONGEVITY_TRIO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_LONGEVITY_TRIO_ONCE",
    unitAmount: 7200,
    currency: "usd",
    capsules: 180,
    description:
      "3-bottle calm focus and daily longevity box (180 vegetable capsules). One-time purchase with free standard US shipping.",
  }),
  longevity_duo_sub: Object.freeze({
    id: "longevity_duo_sub",
    ritual: "longevity",
    pageSlug: "daily-longevity-ritual",
    tier: "duo",
    mode: "subscription",
    sku: "pp-ritual-longevity-duo-sub",
    productName: LONGEVITY_DUO_NAME,
    mcfSkus: LONGEVITY_DUO_SKUS,
    mcfItems: buildMcfItems(LONGEVITY_DUO_SKUS),
    bundleCapUnits: makeBundleCapUnits(LONGEVITY_DUO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_LONGEVITY_DUO_SUB",
    unitAmount: 4500,
    currency: "usd",
    recurringInterval: "day",
    recurringIntervalCount: 60,
    capsules: 120,
    description:
      "2-bottle calm focus and daily longevity duo (120 vegetable capsules). Crafted in India. Free standard US shipping.",
  }),
  longevity_duo_once: Object.freeze({
    id: "longevity_duo_once",
    ritual: "longevity",
    pageSlug: "daily-longevity-ritual",
    tier: "duo",
    mode: "payment",
    sku: "pp-ritual-longevity-duo-once",
    productName: LONGEVITY_DUO_NAME,
    mcfSkus: LONGEVITY_DUO_SKUS,
    mcfItems: buildMcfItems(LONGEVITY_DUO_SKUS),
    bundleCapUnits: makeBundleCapUnits(LONGEVITY_DUO_SKUS),
    envPriceKey: "STRIPE_PRICE_RITUAL_LONGEVITY_DUO_ONCE",
    unitAmount: 5200,
    currency: "usd",
    capsules: 120,
    description:
      "2-bottle calm focus and daily longevity duo (120 vegetable capsules). One-time purchase with free standard US shipping.",
  }),
});

export const LEGACY_PLAN_ALIASES = Object.freeze({
  trio_sub: "glow_trio_sub",
  trio_once: "glow_trio_once",
  duo_sub: "glow_duo_sub",
  duo_once: "glow_duo_once",
});

const LEGACY_SKU_TO_PLAN = Object.freeze({
  "pp-ritual-trio-sub": "glow_trio_sub",
  "pp-ritual-trio-once": "glow_trio_once",
  "pp-ritual-duo-sub": "glow_duo_sub",
  "pp-ritual-duo-once": "glow_duo_once",
});

export const DEFAULT_CONTENT_ID = RITUAL_PLANS.glow_trio_sub.sku;

export const ALLOWED_CONTENT_IDS = new Set([
  ...Object.values(RITUAL_PLANS).map((plan) => plan.sku),
  ...Object.keys(LEGACY_SKU_TO_PLAN),
]);

const SKU_INDEX = Object.freeze(
  Object.values(RITUAL_PLANS).reduce((acc, plan) => {
    acc[plan.sku] = plan;
    return acc;
  }, {})
);

export function resolvePlan(key) {
  if (typeof key !== "string") return null;
  const normalized = key.trim();
  if (!normalized) return null;
  if (Object.prototype.hasOwnProperty.call(RITUAL_PLANS, normalized)) {
    return RITUAL_PLANS[normalized];
  }
  if (Object.prototype.hasOwnProperty.call(LEGACY_PLAN_ALIASES, normalized)) {
    return RITUAL_PLANS[LEGACY_PLAN_ALIASES[normalized]];
  }
  return null;
}

export function getPlanBySku(sku) {
  if (typeof sku !== "string") return null;
  const normalized = sku.trim();
  if (!normalized) return null;
  if (Object.prototype.hasOwnProperty.call(SKU_INDEX, normalized)) {
    return SKU_INDEX[normalized];
  }
  if (Object.prototype.hasOwnProperty.call(LEGACY_SKU_TO_PLAN, normalized)) {
    return RITUAL_PLANS[LEGACY_SKU_TO_PLAN[normalized]];
  }
  return null;
}
