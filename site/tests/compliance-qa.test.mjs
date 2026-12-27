import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(SITE_ROOT, "dist");

function runNodeScript(relPath, args = []) {
  const fullPath = path.join(SITE_ROOT, relPath);
  assert.ok(fs.existsSync(fullPath), `Expected script to exist: ${fullPath}`);
  const result = spawnSync(process.execPath, [fullPath, ...args], {
    cwd: SITE_ROOT,
    encoding: "utf8",
  });
  assert.equal(
    result.status,
    0,
    `${relPath} failed with exit ${result.status}:\nSTDOUT:\n${result.stdout}\nSTDERR:\n${result.stderr}`
  );
  return result;
}

describe("AEO/SEO Compliance & Built Site QA", () => {
  it("has a built dist/ output directory", () => {
    assert.ok(fs.existsSync(path.join(DIST_DIR, "index.html")), "dist/index.html must exist");
  });

  it("passes scripts/check-brand-compliance.mjs against dist/", () => {
    runNodeScript("scripts/check-brand-compliance.mjs");
  });

  it("passes scripts/check-product-parity.mjs against dist/", () => {
    runNodeScript("scripts/check-product-parity.mjs");
  });

  it("passes scripts/check-jsonld.mjs against dist/", () => {
    runNodeScript("scripts/check-jsonld.mjs");
  });

  it("passes scripts/check-links.mjs against dist/", () => {
    runNodeScript("scripts/check-links.mjs");
  });

  it("marks post-purchase thank-you and manage-subscription as noindex and excludes them from sitemap-0.xml", () => {
    const noindexPages = [
      path.join(DIST_DIR, "daily-glow-ritual/thank-you/index.html"),
      path.join(DIST_DIR, "manage-subscription/index.html"),
    ];

    for (const htmlPath of noindexPages) {
      assert.ok(fs.existsSync(htmlPath), `Missing built page: ${htmlPath}`);
      const html = fs.readFileSync(htmlPath, "utf8");
      assert.match(
        html,
        /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i,
        `${htmlPath} must include robots noindex`
      );
    }

    const sitemapPath = path.join(DIST_DIR, "sitemap-0.xml");
    assert.ok(fs.existsSync(sitemapPath), "dist/sitemap-0.xml must exist");
    const sitemapXml = fs.readFileSync(sitemapPath, "utf8");
    assert.equal(
      sitemapXml.includes("/daily-glow-ritual/thank-you"),
      false,
      "sitemap-0.xml must exclude /daily-glow-ritual/thank-you/"
    );
    assert.equal(
      sitemapXml.includes("/manage-subscription"),
      false,
      "sitemap-0.xml must exclude /manage-subscription/"
    );
  });

  it("verifies scripts/setup-checkout.mjs --check passes with exit 0", () => {
    runNodeScript("scripts/setup-checkout.mjs", ["--check"]);
  });
});
