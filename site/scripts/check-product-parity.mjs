#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { products } from "../src/data/products.ts";
import { rituals } from "../src/data/rituals.ts";
import { MCF_CATALOG, RITUAL_PLANS } from "../api/_ritual-plans.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(__dirname, "..");
const distDir = path.join(siteDir, "dist");
const referenceCsvPath = path.resolve(
  siteDir,
  "../../../pure-prana/reference/products.csv"
);

if (!fs.existsSync(distDir)) {
  console.error(`ERROR: dist/ not found at ${distDir}. Run "npm run build" first.`);
  process.exit(1);
}

const errors = [];

// 1. Verify all 12 Ritual Box plans in rituals.ts match api/_ritual-plans.js 1:1
const ritualPlanEntries = rituals.flatMap((r) =>
  Object.values(r.plans).map((plan) => ({ ritual: r, plan }))
);

if (ritualPlanEntries.length !== 12 || Object.keys(RITUAL_PLANS).length !== 12) {
  errors.push(
    `Expected 12 ritual plans in both rituals.ts (${ritualPlanEntries.length}) and _ritual-plans.js (${Object.keys(RITUAL_PLANS).length}).`
  );
}

for (const { ritual, plan } of ritualPlanEntries) {
  const apiPlan = RITUAL_PLANS[plan.id];
  if (!apiPlan) {
    errors.push(`Missing plan "${plan.id}" in api/_ritual-plans.js.`);
    continue;
  }
  if (apiPlan.sku !== plan.sku) {
    errors.push(`[${plan.id}] SKU mismatch: rituals.ts="${plan.sku}" vs _ritual-plans.js="${apiPlan.sku}".`);
  }
  if (apiPlan.unitAmount !== Math.round(plan.price * 100)) {
    errors.push(`[${plan.id}] Price mismatch: rituals.ts=${plan.price * 100} vs _ritual-plans.js=${apiPlan.unitAmount}.`);
  }
  if (apiPlan.capsules !== plan.capsules) {
    errors.push(`[${plan.id}] Capsule count mismatch: ${plan.capsules} vs ${apiPlan.capsules}.`);
  }
  if (apiPlan.mcfItems.length !== plan.bottles) {
    errors.push(`[${plan.id}] Bottle count mismatch: rituals.ts=${plan.bottles} vs mcfItems=${apiPlan.mcfItems.length}.`);
  }
  if (apiPlan.pageSlug !== ritual.slug) {
    errors.push(`[${plan.id}] pageSlug mismatch: "${ritual.slug}" vs "${apiPlan.pageSlug}".`);
  }
  const expectedSlugs =
    plan.box === "trio" ? ritual.trioProductSlugs : ritual.duoProductSlugs;
  const expectedAsins = expectedSlugs.map((slug) => {
    const p = products.find((item) => item.slug === slug);
    return p?.amazonAsin;
  });
  const mcfAsins = apiPlan.mcfItems.map((m) => m.asin);
  if (JSON.stringify(expectedAsins) !== JSON.stringify(mcfAsins)) {
    errors.push(
      `[${plan.id}] MCF ASIN mismatch: expected ${JSON.stringify(expectedAsins)} vs ${JSON.stringify(mcfAsins)}.`
    );
  }
}

// 2. Verify rendered product pages and llms.txt match products.ts
const llmsPath = path.join(distDir, "llms.txt");
if (!fs.existsSync(llmsPath)) {
  errors.push("Missing built dist/llms.txt.");
}
const llmsText = fs.existsSync(llmsPath)
  ? fs.readFileSync(llmsPath, "utf8").replace(/\s+/g, " ")
  : "";

for (const product of products) {
  const pdpPath = path.join(distDir, "products", product.slug, "index.html");
  if (!fs.existsSync(pdpPath)) {
    errors.push(`Missing built PDP: products/${product.slug}/index.html`);
    continue;
  }
  const html = fs.readFileSync(pdpPath, "utf8").replace(/\s+/g, " ");

  if (!html.includes(product.amazonAsin)) {
    errors.push(`[${product.slug}] Missing ASIN ${product.amazonAsin} in rendered PDP.`);
  }
  if (!html.includes(product.servingSize)) {
    errors.push(`[${product.slug}] Missing serving size "${product.servingSize}" in rendered PDP.`);
  }
  if (!html.includes(product.costPerCapsule)) {
    errors.push(`[${product.slug}] Missing per-capsule rate "${product.costPerCapsule}" in rendered PDP.`);
  }
  for (const ing of product.ingredients) {
    if (!html.includes(ing.amount)) {
      errors.push(`[${product.slug}] Missing ingredient amount "${ing.amount}" (${ing.name}) in rendered PDP.`);
    }
    if (llmsText && !llmsText.includes(ing.amount)) {
      errors.push(`[llms.txt] Missing ingredient amount "${ing.amount}" for ${product.slug}.`);
    }
  }
  if (llmsText && !llmsText.includes(product.amazonAsin)) {
    errors.push(`[llms.txt] Missing ASIN ${product.amazonAsin} for ${product.slug}.`);
  }
}

// 3. Strict SKU label truth assertions
function getProductBySlug(slug) {
  const found = products.find((p) => p.slug === slug);
  if (!found) throw new Error(`Missing product: ${slug}`);
  return found;
}

const hormone = getProductBySlug("hormone-balance");
if (
  hormone.ingredients.length !== 2 ||
  !hormone.ingredients[0].name.includes("Shatavari") ||
  hormone.ingredients[0].amount !== "300 mg" ||
  !hormone.ingredients[1].name.includes("Ashwagandha") ||
  hormone.ingredients[1].amount !== "150 mg"
) {
  errors.push("B0DZ23LJGJ (hormone-balance) must strictly list Shatavari 300 mg + Ashwagandha 150 mg only.");
}
const hormoneHtml = fs
  .readFileSync(path.join(distDir, "products/hormone-balance/index.html"), "utf8")
  .replace(/\s+/g, " ");
for (const forbidden of ["Tribulus", "Ashoka", "Lodhra", "Guduchi"]) {
  if (new RegExp(`\\b${forbidden}\\b`, "i").test(hormoneHtml)) {
    errors.push(`B0DZ23LJGJ PDP must NOT contain "${forbidden}".`);
  }
}

const collagen = getProductBySlug("skin-hair-nails");
for (const [label, amt] of [
  ["L-Glutathione", "500 mg"],
  ["Biotin", "2,500 mcg"],
  ["Gotu Kola", "200 mg"],
  ["Hyaluronic Acid", "120 mg"],
  ["Vitamin C", "180 mg"],
]) {
  const match = collagen.ingredients.find((i) => i.amount === amt);
  if (!match) {
    errors.push(`B0G3KDYKY4 (skin-hair-nails) missing ${label} ${amt}.`);
  }
}

const brain = getProductBySlug("brain-supplement");
if (!brain.ingredients.some((i) => i.name.includes("Brahmi") && i.amount === "250 mg")) {
  errors.push("B0G3P9BXHK (brain-supplement) missing Brahmi 250 mg.");
}
if (brain.ingredients.some((i) => /gotu\s*kola|centella/i.test(i.name))) {
  errors.push("B0G3P9BXHK (brain-supplement) must NOT list gotu kola in ingredients.");
}

const heart = getProductBySlug("heart-health");
if (!heart.ingredients.some((i) => i.name.includes("Arjuna") && i.amount === "400 mg")) {
  errors.push("B0G3KFMQ42 (heart-health) missing Arjuna 400 mg.");
}
if (heart.ingredients.some((i) => /coq10|omega-3/i.test(i.name))) {
  errors.push("B0G3KFMQ42 (heart-health) must NOT list CoQ10 or omega-3.");
}

const immunity = getProductBySlug("immunity-booster");
if (immunity.ingredients.length !== 9) {
  errors.push(`B0G3KPT191 (immunity-booster) must list 9 botanicals (found ${immunity.ingredients.length}).`);
}

// 4. Verify Ritual Box rendered HTML carries matching prices & per-capsule numbers
for (const ritual of rituals) {
  const htmlPath = path.join(distDir, ritual.slug, "index.html");
  if (!fs.existsSync(htmlPath)) {
    errors.push(`Missing built ritual page: ${ritual.slug}/index.html`);
    continue;
  }
  const html = fs.readFileSync(htmlPath, "utf8").replace(/\s+/g, " ");
  for (const plan of Object.values(ritual.plans)) {
    if (!html.includes(plan.priceFormatted)) {
      errors.push(`[${ritual.slug}] Missing plan price ${plan.priceFormatted} for ${plan.id}.`);
    }
    if (!html.includes(plan.perCap)) {
      errors.push(`[${ritual.slug}] Missing per-capsule text "${plan.perCap}" for ${plan.id}.`);
    }
  }
}

// 5. Optional cross-check against reference/products.csv when present on disk
let csvChecked = false;
if (fs.existsSync(referenceCsvPath)) {
  csvChecked = true;
  const csvLines = fs
    .readFileSync(referenceCsvPath, "utf8")
    .trim()
    .split(/\r?\n/)
    .slice(1);
  for (const line of csvLines) {
    if (!line.trim()) continue;
    const parts = line.split(",");
    const asin = parts[1]?.trim();
    const sku = parts[2]?.trim();
    const priceUsd = Number.parseFloat(parts[3]?.trim() || "");
    const prod = products.find((p) => p.amazonAsin === asin);
    if (prod && Number.isFinite(priceUsd) && Math.abs(prod.price - priceUsd) > 0.001) {
      errors.push(`CSV price mismatch for ${asin}: CSV=${priceUsd} vs products.ts=${prod.price}.`);
    }
    if (sku && MCF_CATALOG[sku] && MCF_CATALOG[sku].asin !== asin) {
      errors.push(`CSV ASIN/SKU mismatch for ${sku}: CSV=${asin} vs MCF_CATALOG=${MCF_CATALOG[sku].asin}.`);
    }
  }
}

if (errors.length > 0) {
  console.error(`Product parity check FAILED (${errors.length} issue(s)):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `Product parity check PASSED (12 ritual plans, 6 PDPs, llms.txt${csvChecked ? ", reference/products.csv" : ", reference/products.csv skipped (not in repo)"}).`
);
