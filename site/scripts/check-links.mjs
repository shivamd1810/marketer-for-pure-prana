#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(__dirname, "..");
const distDir = path.join(siteDir, "dist");

if (!fs.existsSync(distDir)) {
  console.error(`ERROR: dist/ not found at ${distDir}. Run "npm run build" first.`);
  process.exit(1);
}

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtml(full, out);
    } else if (entry.name.endsWith(".html")) {
      out.push(full);
    }
  }
  return out;
}

function resolveDistTarget(rawTarget) {
  const clean = rawTarget.split("#")[0].split("?")[0];
  if (!clean || !clean.startsWith("/")) return null;
  if (clean.startsWith("/api/")) return { skipped: true };

  const rel = clean.slice(1);
  const candidates = [];

  if (clean.endsWith("/")) {
    candidates.push(path.join(distDir, rel, "index.html"));
  } else {
    candidates.push(path.join(distDir, rel));
    candidates.push(path.join(distDir, rel, "index.html"));
    candidates.push(path.join(distDir, `${rel}.html`));
  }

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return { found: candidate, size: fs.statSync(candidate).size };
    }
  }

  return { missing: clean };
}

const errors = [];
const htmlFiles = walkHtml(distDir);
let checkedHrefs = 0;
let checkedImgs = 0;

for (const filePath of htmlFiles) {
  const rel = path.relative(distDir, filePath);
  const html = fs.readFileSync(filePath, "utf8");

  // Check internal href="/..."
  for (const m of html.matchAll(/\bhref=["'](\/[^"']*)["']/gi)) {
    const rawHref = m[1];
    if (rawHref.startsWith("//")) continue; // protocol-relative external
    const res = resolveDistTarget(rawHref);
    if (!res || res.skipped) continue;
    checkedHrefs++;
    if (res.missing) {
      errors.push(`[${rel}] Broken internal href="${rawHref}" (not found in dist/).`);
    }
  }

  // Check internal <img src="/...">
  for (const m of html.matchAll(/<img\b[^>]*\bsrc=["'](\/[^"']*)["'][^>]*>/gi)) {
    const rawSrc = m[1];
    if (rawSrc.startsWith("//")) continue;
    const res = resolveDistTarget(rawSrc);
    if (!res || res.skipped) continue;
    checkedImgs++;
    if (res.missing) {
      errors.push(`[${rel}] Missing image src="${rawSrc}" (not found in dist/).`);
    } else if (res.size === 0) {
      errors.push(`[${rel}] Zero-byte image src="${rawSrc}".`);
    }
  }
}

if (errors.length > 0) {
  console.error(`Internal link & image check FAILED (${errors.length} issue(s)):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `Internal link & image check PASSED (${checkedHrefs} internal links and ${checkedImgs} image references across ${htmlFiles.length} HTML files).`
);
