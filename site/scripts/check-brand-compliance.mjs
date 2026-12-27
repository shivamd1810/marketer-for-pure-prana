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

function walkFiles(dir, exts, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

const FDA_DISCLAIMER_RE =
  /These statements have not been evaluated by the Food and Drug Administration\.\s+(?:This product is|These products are) not intended to diagnose, treat, cure, or prevent any disease\./gi;

const BANNED_RULES = [
  { name: 'word "medicine"', re: /\bmedicines?\b/i },
  { name: 'word "cure"', re: /\bcures?\b|\bcured\b|\bcuring\b/i },
  { name: '"Traditional Ayurveda"', re: /\btraditional\s+ayurveda\b/i },
  { name: '"Crafted in Ayurveda"', re: /\bcrafted\s+in\s+ayurveda\b/i },
  { name: '"birthplace of Ayurveda"', re: /\bbirthplace\s+of\s+ayurveda\b/i },
  { name: '"Pure Prana Ayurvedic"', re: /\bpure\s+prana\s+ayurvedic\b/i },
  { name: "prohibited term PCOS", re: /\bpcos\b/i },
  { name: "prohibited term PMDD", re: /\bpmdd\b/i },
  { name: "prohibited term perimenopause", re: /\bperimenopause\b/i },
  { name: "prohibited term menopause", re: /\bmenopause\b/i },
  { name: "prohibited term arthritis", re: /\barthritis\b/i },
  { name: "prohibited term anxiety", re: /\banxiety\b/i },
  { name: "prohibited term depression", re: /\bdepression\b/i },
  { name: "prohibited term blood pressure", re: /\bblood\s+pressure\b/i },
  { name: "prohibited term hypertension", re: /\bhypertension\b/i },
  { name: "prohibited term covid", re: /\bcovid\b/i },
  { name: "prohibited term flu", re: /\bflu\b/i },
  { name: "prohibited term diabetes", re: /\bdiabetes\b/i },
  { name: "prohibited term cancer", re: /\bcancer\b/i },
  { name: "prohibited term eczema", re: /\beczema\b/i },
  { name: "prohibited term psoriasis", re: /\bpsoriasis\b/i },
  { name: "prohibited term endometriosis", re: /\bendometriosis\b/i },
  { name: "prohibited term infertility", re: /\binfertility\b/i },
  { name: "prohibited term PMS", re: /\bpms\b/i },
  { name: "prohibited term inflammatory", re: /\binflammatory\b/i },
  { name: "prohibited term inflammation", re: /\binflammation\b/i },
  { name: "hosted COA PDF reference", re: /\/labs\/[^"'\s<>]*\.pdf|\bcoa[^"'\s<>]*\.pdf/i },
  { name: "expiry date leak (EXP MM/YYYY)", re: /\bEXP\s+\d{2}\/\d{4}\b/i },
  { name: "expiry date leak (expires YYYY-MM-DD)", re: /\bexpires?\s+\d{4}-\d{2}-\d{2}\b/i },
  { name: "fabricated social proof 50,000+", re: /50,000\+/ },
  { name: "fabricated social proof 4.8/5", re: /4\.8\s*\/\s*5/ },
  { name: "fabricated social proof 489 reviews", re: /\b489\s+reviews\b/i },
  { name: 'unverified "GMP-certified"', re: /\bgmp-certified\b/i },
  { name: 'unverified "Made in the USA"', re: /\bmade\s+in\s+the\s+usa\b/i },
  { name: 'unverified "California facility"', re: /\bcalifornia\s+facility\b/i },
  { name: 'false "hard gelatin capsule"', re: /\bhard\s+gelatin\s+capsule\b/i },
];

const errors = [];

// 1. Ensure zero hosted COA PDFs exist in dist/
const pdfFiles = walkFiles(distDir, [".pdf"]);
for (const pdfPath of pdfFiles) {
  const rel = path.relative(distDir, pdfPath);
  if (rel !== "wellness-guide.pdf") {
    errors.push(`Unexpected PDF in dist/: ${rel} (COAs must be email-only, never hosted)`);
  }
}

// 2. Scan every HTML, TXT, XML file in dist/
const targetFiles = walkFiles(distDir, [".html", ".txt", ".xml"]);
if (targetFiles.length === 0) {
  console.error("ERROR: No .html/.txt/.xml files found in dist/.");
  process.exit(1);
}

for (const filePath of targetFiles) {
  const rel = path.relative(distDir, filePath);
  const raw = fs.readFileSync(filePath, "utf8");
  const normalized = raw.replace(/\s+/g, " ");
  const stripped = normalized.replace(FDA_DISCLAIMER_RE, " ");

  for (const rule of BANNED_RULES) {
    const match = stripped.match(rule.re);
    if (match) {
      const idx = Math.max(0, (match.index ?? 0) - 40);
      const snippet = stripped.slice(idx, idx + 120);
      errors.push(`[${rel}] Matched ${rule.name}: "...${snippet}..."`);
    }
  }
}

// 3. Positive required checks on core pages
const requiredOriginAndEmail = [
  "index.html",
  "labs/index.html",
  "rituals/index.html",
  "daily-glow-ritual/index.html",
  "plant-glow-ritual/index.html",
  "daily-longevity-ritual/index.html",
];

for (const rel of requiredOriginAndEmail) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing required built page: ${rel}`);
    continue;
  }
  const content = fs.readFileSync(full, "utf8").replace(/\s+/g, " ");
  if (!/crafted\s+in\s+india/i.test(content)) {
    errors.push(`[${rel}] Missing required "CRAFTED IN INDIA" positioning.`);
  }
  if (!content.includes("hello@gopureprana.com")) {
    errors.push(`[${rel}] Missing required COA email hello@gopureprana.com.`);
  }
}

// 4. Per-capsule pricing & collector's box footnote on /rituals/ and all 3 Ritual Box pages
const ritualPages = [
  "rituals/index.html",
  "daily-glow-ritual/index.html",
  "plant-glow-ritual/index.html",
  "daily-longevity-ritual/index.html",
];

for (const rel of ritualPages) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) continue;
  const content = fs.readFileSync(full, "utf8").replace(/\s+/g, " ");
  if (!/\$\d+\.\d{2}\s*\/\s*capsule/i.test(content)) {
    errors.push(`[${rel}] Missing per-capsule pricing ($0.XX / capsule).`);
  }
  if (!/protective\s+unbranded/i.test(content)) {
    errors.push(`[${rel}] Missing collector's box protective-packaging footnote.`);
  }
}

// 5. Strict zero-hormone guardrail on Use Case 2 (/plant-glow-ritual/, /r/plant-*) & Use Case 3 (/daily-longevity-ritual/, /r/longevity-*)
const nonHormonePages = [
  "plant-glow-ritual/index.html",
  "daily-longevity-ritual/index.html",
];
const campaignDir = path.join(distDir, "r");
if (fs.existsSync(campaignDir)) {
  for (const entry of fs.readdirSync(campaignDir, { withFileTypes: true })) {
    if (entry.isDirectory() && /^(plant|longevity)-/i.test(entry.name)) {
      nonHormonePages.push(path.join("r", entry.name, "index.html"));
    }
  }
}

const HORMONE_TERMS = [
  { name: "hormone*", re: /\bhormon[a-z]*\b/i },
  { name: "shatavari", re: /\bshatavari\b/i },
  { name: "pms", re: /\bpms\b/i },
  { name: "cycle", re: /\bcycle\b/i },
];

for (const rel of nonHormonePages) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) continue;
  const raw = fs.readFileSync(full, "utf8");
  // Strip the global shared site footer navigation so we validate page-specific head + main content.
  const withoutGlobalFooter = raw
    .replace(/<footer\b[^>]*class="site-footer"[\s\S]*?<\/footer>/i, " ")
    .replace(/\s+/g, " ");
  for (const term of HORMONE_TERMS) {
    const match = withoutGlobalFooter.match(term.re);
    if (match) {
      const idx = Math.max(0, (match.index ?? 0) - 40);
      errors.push(
        `[${rel}] Non-hormone ritual page contains restricted word "${term.name}": "...${withoutGlobalFooter.slice(idx, idx + 120)}..."`
      );
    }
  }
}

if (errors.length > 0) {
  console.error(`Brand compliance check FAILED (${errors.length} issue(s)):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `Brand compliance check PASSED across ${targetFiles.length} built files in dist/.`
);
