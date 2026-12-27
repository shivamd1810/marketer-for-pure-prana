#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(__dirname, "..");
const distDir = path.join(siteDir, "dist");
const astroConfigPath = path.join(siteDir, "astro.config.mjs");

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

function extractNoindexPaths() {
  const src = fs.readFileSync(astroConfigPath, "utf8");
  const match = src.match(/const\s+NOINDEX_PATHS\s*=\s*\[([\s\S]*?)\]/);
  if (!match) return [];
  return [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
}

const errors = [];
const htmlFiles = walkHtml(distDir);
let totalBlocks = 0;

function validateEntity(entity, fileRel) {
  if (!entity || typeof entity !== "object") {
    errors.push(`[${fileRel}] JSON-LD entity is not an object.`);
    return;
  }

  const types = Array.isArray(entity["@type"])
    ? entity["@type"]
    : entity["@type"]
      ? [entity["@type"]]
      : [];

  if (types.length === 0) {
    errors.push(`[${fileRel}] JSON-LD entity missing "@type".`);
    return;
  }

  if (types.includes("Organization")) {
    if (!entity.name || !entity.url) {
      errors.push(`[${fileRel}] Organization schema missing name or url.`);
    }
  }

  if (types.includes("WebSite")) {
    if (!entity.name || !entity.url) {
      errors.push(`[${fileRel}] WebSite schema missing name or url.`);
    }
  }

  if (types.includes("Product") || types.includes("DietarySupplement")) {
    if (!entity.name || !entity.description || !entity.url) {
      errors.push(`[${fileRel}] Product/DietarySupplement schema missing name, description, or url.`);
    }
    if ("aggregateRating" in entity || "review" in entity) {
      errors.push(`[${fileRel}] Product schema must NOT include aggregateRating or review (Amazon ratings cannot be marked up cross-domain).`);
    }
  }

  if (types.includes("Article")) {
    if (!entity.headline || !entity.datePublished || !entity.author || !entity.publisher) {
      errors.push(`[${fileRel}] Article schema missing headline, datePublished, author, or publisher.`);
    }
  }

  if (types.includes("BreadcrumbList")) {
    if (!Array.isArray(entity.itemListElement) || entity.itemListElement.length === 0) {
      errors.push(`[${fileRel}] BreadcrumbList schema missing non-empty itemListElement.`);
    } else {
      for (const item of entity.itemListElement) {
        if (!item.position || !item.name || !item.item) {
          errors.push(`[${fileRel}] BreadcrumbList ListItem missing position, name, or item.`);
        }
      }
    }
  }

  if (types.includes("FAQPage")) {
    if (!Array.isArray(entity.mainEntity) || entity.mainEntity.length === 0) {
      errors.push(`[${fileRel}] FAQPage schema missing non-empty mainEntity.`);
    } else {
      for (const q of entity.mainEntity) {
        if (!q.name || !q.acceptedAnswer?.text) {
          errors.push(`[${fileRel}] FAQPage Question missing name or acceptedAnswer.text.`);
        }
      }
    }
  }
}

for (const filePath of htmlFiles) {
  const rel = path.relative(distDir, filePath);
  const html = fs.readFileSync(filePath, "utf8");
  const scriptMatches = [
    ...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi),
  ];

  if (scriptMatches.length === 0) {
    errors.push(`[${rel}] Expected at least one <script type="application/ld+json"> block.`);
    continue;
  }

  for (const m of scriptMatches) {
    totalBlocks++;
    let parsed;
    try {
      parsed = JSON.parse(m[1].trim());
    } catch (err) {
      errors.push(`[${rel}] Invalid JSON-LD syntax: ${err.message}`);
      continue;
    }

    if (parsed["@context"] !== "https://schema.org") {
      errors.push(`[${rel}] JSON-LD missing "@context": "https://schema.org" (got ${JSON.stringify(parsed["@context"])}).`);
    }

    if (Array.isArray(parsed["@graph"])) {
      if (parsed["@graph"].length === 0) {
        errors.push(`[${rel}] JSON-LD @graph array is empty.`);
      }
      for (const node of parsed["@graph"]) {
        validateEntity(node, rel);
      }
    } else {
      validateEntity(parsed, rel);
    }
  }
}

// Check NOINDEX_PATHS from astro.config.mjs plus paid campaign landing pages (/r/)
const EXTRA_EXPECTED_NOINDEX_PREFIXES = ["/r/"];
const configNoindexPaths = extractNoindexPaths();
const noindexPaths = [...new Set([...configNoindexPaths, ...EXTRA_EXPECTED_NOINDEX_PREFIXES])];
const sitemapPath = path.join(distDir, "sitemap-0.xml");
const sitemapXml = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : "";
const sitemapLocs = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/gi)].map((m) => m[1]);

for (const np of noindexPaths) {
  // Check sitemap exclusion
  for (const loc of sitemapLocs) {
    const pathname = new URL(loc).pathname;
    if (pathname.startsWith(np)) {
      errors.push(`NOINDEX path "${np}" leaked into sitemap-0.xml: ${loc}`);
    }
  }

  // Check built HTML files matching this noindex prefix carry meta robots noindex
  const matchingFiles = htmlFiles.filter((f) => {
    const rel = "/" + path.relative(distDir, f).replace(/\\/g, "/");
    const cleanRel = rel.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
    return cleanRel.startsWith(np) || rel.startsWith(np);
  });

  if (matchingFiles.length === 0 && configNoindexPaths.includes(np)) {
    errors.push(`Configured NOINDEX path "${np}" produced 0 HTML files in dist/.`);
  }

  for (const f of matchingFiles) {
    const rel = path.relative(distDir, f);
    const html = fs.readFileSync(f, "utf8");
    if (!/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) {
      errors.push(`[${rel}] Under NOINDEX_PATHS ("${np}") but missing <meta name="robots" content="noindex...">`);
    }
  }
}

if (errors.length > 0) {
  console.error(`JSON-LD & NOINDEX check FAILED (${errors.length} issue(s)):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `JSON-LD & NOINDEX check PASSED (${totalBlocks} JSON-LD blocks across ${htmlFiles.length} HTML files, ${noindexPaths.length} noindex prefixes verified).`
);
