#!/usr/bin/env node
// Zero-dependency Launch Readiness Scorecard for Pure Prana D2C (gopureprana.com).
// NEVER prints any secret values — only presence/mode indicators.
//
// Usage:
//   npm run readiness
//   node scripts/launch-readiness.mjs

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = path.resolve(__dirname, "..");

function parseEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    let trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (trimmed.startsWith("export ")) trimmed = trimmed.slice(7).trim();
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
      (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
    ) {
      val = val.slice(1, -1);
    }
    vars[key] = val;
  }
  return vars;
}

function isSet(val) {
  const s = String(val || "").trim();
  if (!s) return false;
  if (s.includes("replace_me") || s === "G-XXXXXXXXXX") return false;
  return true;
}

function runDig(args) {
  try {
    const res = spawnSync("dig", ["+time=2", "+tries=1", "+short", ...args], {
      encoding: "utf8",
      timeout: 4000,
    });
    if (res.error || res.status !== 0) return { ok: false, lines: [], reason: res.error?.code || "dig_failed" };
    const lines = String(res.stdout || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    return { ok: true, lines };
  } catch {
    return { ok: false, lines: [], reason: "unavailable" };
  }
}

function main() {
  const envPath = path.join(SITE_ROOT, ".env");
  const hasDotEnv = fs.existsSync(envPath);
  const fileVars = hasDotEnv ? parseEnvFile(envPath) : {};
  const env = { ...fileVars, ...process.env };

  const rows = [];
  const add = (status, area, check, detail) => rows.push({ status, area, check, detail });

  // 1. Environment & Safety
  add(hasDotEnv ? "GREEN" : "YELLOW", "ENV", ".env file", hasDotEnv ? "present (values masked)" : "missing (using .env.example / dry-run defaults)");

  const stripeKey = String(env.STRIPE_SECRET_KEY || "").trim();
  const isLiveKey = stripeKey.startsWith("sk_live_");
  const isTestKey = stripeKey.startsWith("sk_test_") && isSet(stripeKey);
  const dryRun = String(env.CHECKOUT_DRY_RUN || "").trim().toLowerCase() === "true";

  if (isLiveKey && dryRun) {
    add("RED", "SAFETY", "Stripe live + dry_run lock", "FORBIDDEN: sk_live_ with CHECKOUT_DRY_RUN=true");
  } else {
    add("GREEN", "SAFETY", "Stripe live + dry_run lock", "safe");
  }

  add(
    isLiveKey ? "GREEN" : isTestKey ? "YELLOW" : "YELLOW",
    "STRIPE",
    "STRIPE_SECRET_KEY",
    isLiveKey ? "live key set" : isTestKey ? "test key set (sk_test_)" : "unset / placeholder (local dry-run)"
  );
  add(
    isSet(env.STRIPE_WEBHOOK_SECRET) ? "GREEN" : "YELLOW",
    "STRIPE",
    "STRIPE_WEBHOOK_SECRET",
    isSet(env.STRIPE_WEBHOOK_SECRET) ? "set" : "unset / placeholder"
  );
  add(
    isSet(env.PUBLIC_STRIPE_PORTAL_LOGIN_URL) ? "GREEN" : "YELLOW",
    "STRIPE",
    "PUBLIC_STRIPE_PORTAL_LOGIN_URL",
    isSet(env.PUBLIC_STRIPE_PORTAL_LOGIN_URL) ? "set" : "unset (session portal + email fallback)"
  );

  // 2. Amazon MCF / SP-API
  const mcfMode = String(env.MCF_DISPATCH_MODE || "dry_run").trim().toLowerCase();
  const spLiveEnabled = String(env.SP_API_LIVE_ENABLED || "false").trim().toLowerCase() === "true";
  const lwaCount = ["SP_API_LWA_CLIENT_ID", "SP_API_LWA_CLIENT_SECRET", "SP_API_REFRESH_TOKEN"].filter((k) =>
    isSet(env[k])
  ).length;
  add(
    mcfMode === "live" && !spLiveEnabled ? "RED" : "GREEN",
    "MCF",
    "MCF_DISPATCH_MODE",
    `${mcfMode} (SP_API_LIVE_ENABLED=${spLiveEnabled})`
  );
  add(
    lwaCount === 3 ? "GREEN" : "YELLOW",
    "MCF",
    "SP-API LWA credentials",
    `${lwaCount}/3 set (${mcfMode === "dry_run" ? "optional in dry_run" : "required"})`
  );
  add(
    isSet(env.ORDER_WEBHOOK_URL) ? "GREEN" : "YELLOW",
    "MCF",
    "ORDER_WEBHOOK_URL",
    isSet(env.ORDER_WEBHOOK_URL) ? "set" : "unset (manual TSV printed/returned)"
  );

  // 3. Tracking & Analytics
  const pubPixel = isSet(env.PUBLIC_META_PIXEL_ID);
  const srvPixel = isSet(env.META_PIXEL_ID);
  const capiToken = isSet(env.META_CAPI_ACCESS_TOKEN);
  add(pubPixel ? "GREEN" : "YELLOW", "TRACKING", "PUBLIC_META_PIXEL_ID", pubPixel ? "set" : "unset");
  add(srvPixel && capiToken ? "GREEN" : "YELLOW", "TRACKING", "META_PIXEL_ID + CAPI Token", `${srvPixel ? 1 : 0}/1 pixel, ${capiToken ? 1 : 0}/1 token`);
  if (isSet(env.META_CAPI_TEST_EVENT_CODE)) {
    add("YELLOW", "TRACKING", "META_CAPI_TEST_EVENT_CODE", "set (remove in Vercel Production before live spend!)");
  }
  add(
    isSet(env.PUBLIC_GA4_MEASUREMENT_ID) ? "GREEN" : "YELLOW",
    "TRACKING",
    "PUBLIC_GA4_MEASUREMENT_ID",
    isSet(env.PUBLIC_GA4_MEASUREMENT_ID) ? "set" : "unset / placeholder"
  );
  add(
    isSet(env.GOOGLE_SHEETS_WEBHOOK_URL) ? "GREEN" : "YELLOW",
    "LEADS",
    "GOOGLE_SHEETS_WEBHOOK_URL",
    isSet(env.GOOGLE_SHEETS_WEBHOOK_URL) ? "set" : "unset (/api/subscribe returns 500)"
  );

  // 4. Amazon Attribution placeholders
  const attrPath = path.join(SITE_ROOT, "src", "data", "attribution.ts");
  if (fs.existsSync(attrPath)) {
    const attrSrc = fs.readFileSync(attrPath, "utf8");
    const placeholders = (attrSrc.match(/"maas=ATTRIBUTION_TAG_[A-Z0-9_]+"/g) || []).length;
    add(
      placeholders === 0 ? "GREEN" : "YELLOW",
      "AMAZON",
      "src/data/attribution.ts",
      placeholders === 0 ? "0 placeholders left" : `${placeholders} placeholder tag(s) remaining`
    );
  } else {
    add("YELLOW", "AMAZON", "src/data/attribution.ts", "file not found");
  }

  // 5. Live DNS checks (safe timeout/fallback)
  const wwwDns = runDig(["www.gopureprana.com"]);
  if (!wwwDns.ok) {
    add("YELLOW", "DNS", "www.gopureprana.com", `lookup unavailable (${wwwDns.reason})`);
  } else if (wwwDns.lines.length > 0) {
    add("GREEN", "DNS", "www.gopureprana.com", `resolves (${wwwDns.lines[0]})`);
  } else {
    add("YELLOW", "DNS", "www.gopureprana.com", "no record (NXDOMAIN — add CNAME in Vercel/DNS)");
  }

  const spfDns = runDig(["TXT", "gopureprana.com"]);
  if (!spfDns.ok) {
    add("YELLOW", "DNS", "SPF (gopureprana.com)", `lookup unavailable (${spfDns.reason})`);
  } else {
    const spfCount = spfDns.lines.filter((l) => /v=spf1/i.test(l)).length;
    add(
      spfCount === 1 ? "GREEN" : spfCount > 1 ? "RED" : "YELLOW",
      "DNS",
      "SPF (gopureprana.com)",
      spfCount === 1 ? "1 valid v=spf1 record" : spfCount > 1 ? `${spfCount} v=spf1 records (must be exactly 1!)` : "no v=spf1 TXT record found"
    );
  }

  const dmarcDns = runDig(["TXT", "_dmarc.gopureprana.com"]);
  if (!dmarcDns.ok) {
    add("YELLOW", "DNS", "DMARC (_dmarc.gopureprana.com)", `lookup unavailable (${dmarcDns.reason})`);
  } else {
    const hasDmarc = dmarcDns.lines.some((l) => /v=DMARC1/i.test(l));
    add(
      hasDmarc ? "GREEN" : "YELLOW",
      "DNS",
      "DMARC (_dmarc.gopureprana.com)",
      hasDmarc ? "v=DMARC1 record present" : "no v=DMARC1 TXT record found"
    );
  }

  const counts = { GREEN: 0, YELLOW: 0, RED: 0 };
  console.log("=== Pure Prana Launch Readiness Scorecard ===");
  for (const r of rows) {
    counts[r.status] += 1;
    const tag = r.status.padEnd(6, " ");
    console.log(`  [${tag}] ${r.area.padEnd(8, " ")} ${r.check.padEnd(32, " ")} ${r.detail}`);
  }
  console.log("-------------------------------------------------------------------------------");
  console.log(`Summary: ${counts.GREEN} GREEN | ${counts.YELLOW} YELLOW | ${counts.RED} RED`);

  if (counts.RED > 0) {
    console.error("Hard safety issue detected (RED). Resolve before running live traffic.");
    process.exit(1);
  }
}

main();
