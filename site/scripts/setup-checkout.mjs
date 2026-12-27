#!/usr/bin/env node
// Zero-dependency Node ESM CLI wizard for configuring Pure Prana D2C Stripe Checkout,
// Customer Portal, Amazon MCF dry-run safety, and Meta CAPI environment variables.
//
// Usage:
//   node scripts/setup-checkout.mjs --check     (non-interactive validation)
//   node scripts/setup-checkout.mjs --dry-run   (alias for --check)
//   node scripts/setup-checkout.mjs             (interactive .env setup wizard)

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SITE_ROOT = path.resolve(__dirname, "..");

const PLAN_IDS = [
  "glow_trio_sub",
  "glow_trio_once",
  "glow_duo_sub",
  "glow_duo_once",
  "plant_trio_sub",
  "plant_trio_once",
  "plant_duo_sub",
  "plant_duo_once",
  "longevity_trio_sub",
  "longevity_trio_once",
  "longevity_duo_sub",
  "longevity_duo_once",
];

export function parseEnvContent(raw) {
  const vars = {};
  if (typeof raw !== "string") return vars;
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    vars[key] = val;
  }
  return vars;
}

function classifyStripeKey(rawKey) {
  const key = String(rawKey || "").trim();
  if (!key || key === "sk_test_replace_me" || key.includes("replace_me")) {
    return { mode: "placeholder_or_unset", validPrefix: true, isLive: false };
  }
  if (key.startsWith("sk_test_")) {
    return { mode: "test", validPrefix: true, isLive: false };
  }
  if (key.startsWith("sk_live_")) {
    return { mode: "live", validPrefix: true, isLive: true };
  }
  return { mode: "invalid_prefix", validPrefix: false, isLive: false };
}

function checkGitignoreExcludesEnv(siteRoot = SITE_ROOT) {
  const candidates = [
    path.join(siteRoot, ".gitignore"),
    path.join(siteRoot, "..", ".gitignore"),
  ];
  for (const p of candidates) {
    if (!fs.existsSync(p)) continue;
    const lines = fs
      .readFileSync(p, "utf8")
      .split(/\r?\n/)
      .map((l) => l.trim());
    if (lines.includes(".env")) {
      return { ok: true, path: p };
    }
  }
  return { ok: false, path: path.join(siteRoot, ".gitignore") };
}

export function evaluateEnvSafety(vars, options = {}) {
  const issues = [];
  const warnings = [];
  const siteRoot = options.siteRoot || SITE_ROOT;

  const stripeKey = String(vars.STRIPE_SECRET_KEY || "").trim();
  const keyInfo = classifyStripeKey(stripeKey);
  if (!keyInfo.validPrefix) {
    issues.push(
      "STRIPE_SECRET_KEY has an unrecognized prefix (expected sk_test_... or sk_live_...)."
    );
  }
  if (keyInfo.mode === "placeholder_or_unset") {
    warnings.push(
      "STRIPE_SECRET_KEY is unset/placeholder — checkout API returns 503 (or Payment Link fallback / localhost preview simulator)."
    );
  }

  const webhookSecret = String(vars.STRIPE_WEBHOOK_SECRET || "").trim();
  if (
    webhookSecret &&
    webhookSecret !== "whsec_replace_me" &&
    !webhookSecret.startsWith("whsec_")
  ) {
    issues.push(
      "STRIPE_WEBHOOK_SECRET should start with whsec_ (or leave as whsec_replace_me before setup)."
    );
  }

  const dryRunFlag = String(vars.CHECKOUT_DRY_RUN || "false")
    .trim()
    .toLowerCase();
  const vercelEnv = String(vars.VERCEL_ENV || process.env.VERCEL_ENV || "")
    .trim()
    .toLowerCase();

  if (keyInfo.isLive && dryRunFlag === "true") {
    issues.push(
      "SAFETY VIOLATION: STRIPE_SECRET_KEY starts with sk_live_ while CHECKOUT_DRY_RUN=true."
    );
  }
  if (vercelEnv === "production" && dryRunFlag === "true") {
    issues.push(
      "SAFETY VIOLATION: VERCEL_ENV=production cannot be paired with CHECKOUT_DRY_RUN=true."
    );
  }

  const mcfMode = String(vars.MCF_DISPATCH_MODE || "dry_run")
    .trim()
    .toLowerCase();
  const spApiLive = String(vars.SP_API_LIVE_ENABLED || "false")
    .trim()
    .toLowerCase();

  if (mcfMode !== "dry_run") {
    issues.push(
      `SAFETY VIOLATION: MCF_DISPATCH_MODE is "${mcfMode}" (must remain "dry_run").`
    );
  }
  if (spApiLive !== "false") {
    issues.push(
      `SAFETY VIOLATION: SP_API_LIVE_ENABLED is "${spApiLive}" (must remain "false").`
    );
  }

  const purchaseEvent = String(vars.META_CAPI_PURCHASE_EVENT || "Purchase").trim();
  if (purchaseEvent !== "Purchase" && purchaseEvent !== "Ritual_Confirmed") {
    warnings.push(
      `META_CAPI_PURCHASE_EVENT="${purchaseEvent}" is non-standard (handler falls back to Purchase).`
    );
  }

  const portalLoginUrl = String(vars.PUBLIC_STRIPE_PORTAL_LOGIN_URL || "").trim();
  if (portalLoginUrl && !portalLoginUrl.startsWith("https://")) {
    issues.push(
      "PUBLIC_STRIPE_PORTAL_LOGIN_URL must start with https:// when set."
    );
  }

  const gitignoreCheck = checkGitignoreExcludesEnv(siteRoot);
  if (!gitignoreCheck.ok) {
    issues.push(".gitignore does not explicitly exclude .env.");
  }

  return {
    ok: issues.length === 0,
    issues,
    warnings,
    summary: {
      stripeKeyMode: keyInfo.mode,
      webhookConfigured: Boolean(
        webhookSecret && !webhookSecret.includes("replace_me")
      ),
      checkoutDryRun: dryRunFlag,
      automaticTax: String(vars.STRIPE_AUTOMATIC_TAX || "false").trim(),
      mcfDispatchMode: mcfMode,
      spApiLiveEnabled: spApiLive,
      portalLoginConfigured: Boolean(portalLoginUrl),
      orderWebhookConfigured: Boolean(String(vars.ORDER_WEBHOOK_URL || "").trim()),
      metaCapiConfigured: Boolean(
        String(vars.META_PIXEL_ID || "").trim() &&
          String(vars.META_CAPI_ACCESS_TOKEN || "").trim()
      ),
      metaPurchaseEvent: purchaseEvent,
      gitignoreExcludesEnv: gitignoreCheck.ok,
    },
  };
}

function formatStatusTable(sourceLabel, result) {
  const s = result.summary;
  const rows = [
    ["Env source", sourceLabel],
    ["STRIPE_SECRET_KEY", s.stripeKeyMode],
    ["STRIPE_WEBHOOK_SECRET", s.webhookConfigured ? "configured (whsec_...)" : "unset / placeholder"],
    ["CHECKOUT_DRY_RUN", s.checkoutDryRun],
    ["STRIPE_AUTOMATIC_TAX", s.automaticTax],
    ["MCF_DISPATCH_MODE", s.mcfDispatchMode],
    ["SP_API_LIVE_ENABLED", s.spApiLiveEnabled],
    ["PUBLIC_STRIPE_PORTAL_LOGIN_URL", s.portalLoginConfigured ? "configured (https)" : "unset (using session portal + email)"],
    ["ORDER_WEBHOOK_URL", s.orderWebhookConfigured ? "configured" : "unset"],
    ["Meta CAPI (Pixel + Token)", s.metaCapiConfigured ? "configured" : "unset"],
    ["META_CAPI_PURCHASE_EVENT", s.metaPurchaseEvent],
    [".gitignore excludes .env", s.gitignoreExcludesEnv ? "yes" : "NO"],
  ];

  const width = Math.max(...rows.map(([k]) => k.length)) + 2;
  const lines = [
    "=== Pure Prana Checkout & Safety Check ===",
    ...rows.map(([k, v]) => `  ${k.padEnd(width, " ")} ${v}`),
  ];
  if (result.warnings.length > 0) {
    lines.push("", "Warnings:");
    for (const w of result.warnings) lines.push(`  - ${w}`);
  }
  if (result.issues.length > 0) {
    lines.push("", "Safety Issues:");
    for (const issue of result.issues) lines.push(`  [FAIL] ${issue}`);
  } else {
    lines.push("", "Status: PASS (safe local/test configuration)");
  }
  return lines.join("\n");
}

function ensureGitignoreHasEnv(siteRoot = SITE_ROOT) {
  const gitignorePath = path.join(siteRoot, ".gitignore");
  if (!fs.existsSync(gitignorePath)) {
    fs.writeFileSync(gitignorePath, ".env\n.env.production\n", "utf8");
    return;
  }
  const content = fs.readFileSync(gitignorePath, "utf8");
  const lines = content.split(/\r?\n/).map((l) => l.trim());
  if (!lines.includes(".env")) {
    const suffix = content.endsWith("\n") ? "" : "\n";
    fs.writeFileSync(gitignorePath, `${content}${suffix}.env\n`, "utf8");
  }
}

function renderEnvFile(vars) {
  const lines = [
    "# Pure Prana D2C Local Environment (generated by scripts/setup-checkout.mjs)",
    "# NEVER commit this file.",
    "",
    `PUBLIC_GA4_MEASUREMENT_ID=${vars.PUBLIC_GA4_MEASUREMENT_ID || "G-XXXXXXXXXX"}`,
    `SITE_URL=${vars.SITE_URL || "https://gopureprana.com"}`,
    `GOOGLE_SHEETS_WEBHOOK_URL=${vars.GOOGLE_SHEETS_WEBHOOK_URL || ""}`,
    "",
    "# Stripe Checkout, Portal & Webhooks",
    `STRIPE_SECRET_KEY=${vars.STRIPE_SECRET_KEY || "sk_test_replace_me"}`,
    `STRIPE_WEBHOOK_SECRET=${vars.STRIPE_WEBHOOK_SECRET || "whsec_replace_me"}`,
    `CHECKOUT_DRY_RUN=${vars.CHECKOUT_DRY_RUN || "false"}`,
    `STRIPE_AUTOMATIC_TAX=${vars.STRIPE_AUTOMATIC_TAX || "false"}`,
    `PUBLIC_STRIPE_PORTAL_LOGIN_URL=${vars.PUBLIC_STRIPE_PORTAL_LOGIN_URL || ""}`,
    "",
    "# Optional Stripe Price IDs & Payment Link Fallbacks",
  ];

  for (const planId of PLAN_IDS) {
    const priceKey = `STRIPE_PRICE_RITUAL_${planId.toUpperCase()}`;
    lines.push(`${priceKey}=${vars[priceKey] || ""}`);
  }
  for (const planId of PLAN_IDS) {
    const linkKey = `STRIPE_PAYMENT_LINK_${planId.toUpperCase()}`;
    lines.push(`${linkKey}=${vars[linkKey] || ""}`);
  }

  lines.push(
    "",
    "# Amazon MCF Safety Lock (kept in dry_run)",
    `MCF_DISPATCH_MODE=${vars.MCF_DISPATCH_MODE || "dry_run"}`,
    `SP_API_LIVE_ENABLED=${vars.SP_API_LIVE_ENABLED || "false"}`,
    `ORDER_WEBHOOK_URL=${vars.ORDER_WEBHOOK_URL || ""}`,
    "",
    "# Meta Conversions API (CAPI)",
    `META_PIXEL_ID=${vars.META_PIXEL_ID || ""}`,
    `META_CAPI_ACCESS_TOKEN=${vars.META_CAPI_ACCESS_TOKEN || ""}`,
    `META_CAPI_TEST_EVENT_CODE=${vars.META_CAPI_TEST_EVENT_CODE || ""}`,
    `META_CAPI_PURCHASE_EVENT=${vars.META_CAPI_PURCHASE_EVENT || "Purchase"}`,
    `META_CAPI_API_VERSION=${vars.META_CAPI_API_VERSION || "v21.0"}`,
    ""
  );
  return lines.join("\n");
}

const CHECK_ENV_OVERRIDE_KEYS = [
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "CHECKOUT_DRY_RUN",
  "VERCEL_ENV",
  "STRIPE_AUTOMATIC_TAX",
  "MCF_DISPATCH_MODE",
  "SP_API_LIVE_ENABLED",
  "PUBLIC_STRIPE_PORTAL_LOGIN_URL",
  "ORDER_WEBHOOK_URL",
  "META_PIXEL_ID",
  "META_CAPI_ACCESS_TOKEN",
  "META_CAPI_PURCHASE_EVENT",
];

function hasExplicitEnvFileArg(args) {
  const idx = args.indexOf("--env-file");
  return idx !== -1 && Boolean(args[idx + 1]);
}

function resolveCheckEnvPath(args) {
  const idx = args.indexOf("--env-file");
  if (idx !== -1 && args[idx + 1]) {
    return path.resolve(process.cwd(), args[idx + 1]);
  }
  const cwdDotEnv = path.join(process.cwd(), ".env");
  if (fs.existsSync(cwdDotEnv)) return cwdDotEnv;
  const dotEnv = path.join(SITE_ROOT, ".env");
  if (fs.existsSync(dotEnv)) return dotEnv;
  return path.join(SITE_ROOT, ".env.example");
}

async function runInteractiveWizard() {
  const envPath = path.join(SITE_ROOT, ".env");
  const examplePath = path.join(SITE_ROOT, ".env.example");
  const seedRaw = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, "utf8")
    : fs.existsSync(examplePath)
      ? fs.readFileSync(examplePath, "utf8")
      : "";
  const vars = parseEnvContent(seedRaw);

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log("Pure Prana D2C Checkout Setup Wizard");
    console.log("------------------------------------");
    console.log("Default & recommended: Stripe Test Mode (sk_test_...) + MCF dry_run.\n");

    const promptVal = async (label, currentVal = "") => {
      const hint = currentVal ? ` [${currentVal}]` : "";
      const ans = (await rl.question(`${label}${hint}: `)).trim();
      return ans || currentVal;
    };

    const modeChoice = (
      await rl.question("Stripe mode — (1) Test Mode [default] or (2) Live Mode: ")
    ).trim();

    let stripeKey = vars.STRIPE_SECRET_KEY || "sk_test_replace_me";
    if (modeChoice === "2") {
      console.log(
        "\n[SAFETY GUARDRAIL] Live Stripe keys process real customer cards."
      );
      const confirmLive = (
        await rl.question('Type "ENABLE LIVE STRIPE" to continue with sk_live_: ')
      ).trim();
      if (confirmLive !== "ENABLE LIVE STRIPE") {
        console.log("Live mode aborted. Falling back to Test Mode.");
        stripeKey = await promptVal("STRIPE_SECRET_KEY (sk_test_...)", stripeKey);
      } else {
        stripeKey = await promptVal("STRIPE_SECRET_KEY (sk_live_...)", "");
        if (!stripeKey.startsWith("sk_live_")) {
          throw new Error("Expected a key starting with sk_live_.");
        }
        vars.CHECKOUT_DRY_RUN = "false";
      }
    } else {
      stripeKey = await promptVal("STRIPE_SECRET_KEY (sk_test_...)", stripeKey);
      const dryRunAns = await promptVal(
        "CHECKOUT_DRY_RUN for local testing (true/false)",
        vars.CHECKOUT_DRY_RUN || "false"
      );
      vars.CHECKOUT_DRY_RUN = dryRunAns.toLowerCase() === "true" ? "true" : "false";
    }
    vars.STRIPE_SECRET_KEY = stripeKey;

    vars.STRIPE_WEBHOOK_SECRET = await promptVal(
      "STRIPE_WEBHOOK_SECRET (whsec_...)",
      vars.STRIPE_WEBHOOK_SECRET || "whsec_replace_me"
    );
    vars.STRIPE_AUTOMATIC_TAX = await promptVal(
      "STRIPE_AUTOMATIC_TAX (false in initial Test Mode, true once Stripe Tax is ready)",
      vars.STRIPE_AUTOMATIC_TAX || "false"
    );
    vars.PUBLIC_STRIPE_PORTAL_LOGIN_URL = await promptVal(
      "PUBLIC_STRIPE_PORTAL_LOGIN_URL (optional https://billing.stripe.com/p/login/...)",
      vars.PUBLIC_STRIPE_PORTAL_LOGIN_URL || ""
    );
    vars.ORDER_WEBHOOK_URL = await promptVal(
      "ORDER_WEBHOOK_URL (optional Sheets/Slack webhook for manual MCF entry)",
      vars.ORDER_WEBHOOK_URL || ""
    );
    vars.META_PIXEL_ID = await promptVal(
      "META_PIXEL_ID (optional)",
      vars.META_PIXEL_ID || ""
    );
    vars.META_CAPI_ACCESS_TOKEN = await promptVal(
      "META_CAPI_ACCESS_TOKEN (optional)",
      vars.META_CAPI_ACCESS_TOKEN || ""
    );
    vars.META_CAPI_TEST_EVENT_CODE = await promptVal(
      "META_CAPI_TEST_EVENT_CODE (optional, remove before live ads)",
      vars.META_CAPI_TEST_EVENT_CODE || ""
    );
    vars.META_CAPI_PURCHASE_EVENT = await promptVal(
      "META_CAPI_PURCHASE_EVENT (Purchase or Ritual_Confirmed)",
      vars.META_CAPI_PURCHASE_EVENT || "Purchase"
    );

    const configureOverrides = (
      await rl.question(
        "Configure optional Stripe Price IDs or Payment Links per plan? (y/N): "
      )
    )
      .trim()
      .toLowerCase();

    if (configureOverrides === "y" || configureOverrides === "yes") {
      for (const planId of PLAN_IDS) {
        const priceKey = `STRIPE_PRICE_RITUAL_${planId.toUpperCase()}`;
        const linkKey = `STRIPE_PAYMENT_LINK_${planId.toUpperCase()}`;
        vars[priceKey] = await promptVal(`${priceKey} (optional)`, vars[priceKey] || "");
        vars[linkKey] = await promptVal(`${linkKey} (optional)`, vars[linkKey] || "");
      }
    }

    // Lock MCF safety defaults regardless of prior file contents.
    vars.MCF_DISPATCH_MODE = "dry_run";
    vars.SP_API_LIVE_ENABLED = "false";

    ensureGitignoreHasEnv(SITE_ROOT);
    const safety = evaluateEnvSafety(vars, { siteRoot: SITE_ROOT });
    if (!safety.ok) {
      console.error("\nRefusing to write unsafe configuration:");
      for (const issue of safety.issues) console.error(`  - ${issue}`);
      process.exitCode = 1;
      return;
    }

    fs.writeFileSync(envPath, renderEnvFile(vars), { encoding: "utf8", mode: 0o600 });
    console.log(`\nWrote ${envPath} safely (mode 0600, excluded by .gitignore).`);
    console.log("\nNext local & Vercel CLI commands (run manually when ready):");
    console.log("  1) Local webhook forwarding:");
    console.log("     stripe listen --forward-to http://localhost:3000/api/stripe-webhook");
    console.log("  2) Trigger sample webhook events:");
    console.log("     stripe trigger checkout.session.completed");
    console.log("     stripe trigger invoice.paid");
    console.log("  3) Sync env vars to Vercel Preview (NEVER prod without explicit approval):");
    console.log("     vercel env add STRIPE_SECRET_KEY preview");
    console.log("     vercel env add STRIPE_WEBHOOK_SECRET preview");
    console.log("     vercel env add PUBLIC_STRIPE_PORTAL_LOGIN_URL preview");
  } finally {
    rl.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const isCheck = args.includes("--check") || args.includes("--dry-run");

  if (isCheck) {
    const targetPath = resolveCheckEnvPath(args);
    if (!fs.existsSync(targetPath)) {
      console.error(`Env file not found: ${targetPath}`);
      process.exitCode = 1;
      return;
    }
    const vars = parseEnvContent(fs.readFileSync(targetPath, "utf8"));
    if (!hasExplicitEnvFileArg(args)) {
      for (const key of CHECK_ENV_OVERRIDE_KEYS) {
        if (process.env[key] !== undefined) {
          vars[key] = process.env[key];
        }
      }
    }
    const result = evaluateEnvSafety(vars, { siteRoot: SITE_ROOT });
    const relPath = path.relative(SITE_ROOT, targetPath) || targetPath;
    console.log(formatStatusTable(relPath, result));
    process.exitCode = result.ok ? 0 : 1;
    return;
  }

  await runInteractiveWizard();
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMainModule) {
  main().catch((err) => {
    console.error("Setup wizard error:", err?.message || err);
    process.exitCode = 1;
  });
}
