#!/usr/bin/env node
// Zero-dependency local full-stack preview server for Pure Prana D2C.
// Serves static Astro output from website/site/dist/ alongside real Vercel-style
// /api/* handlers (including raw-body HMAC verification on /api/stripe-webhook).
//
// Usage:
//   npm run preview:checkout
//   HOST=127.0.0.1 PORT=4321 node scripts/local-checkout-server.mjs

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import createCheckoutSessionHandler, {
  isStripeKeyConfigured,
} from "../api/create-checkout-session.js";
import checkoutSessionHandler from "../api/checkout-session.js";
import createPortalSessionHandler from "../api/create-portal-session.js";
import stripeWebhookHandler from "../api/stripe-webhook.js";
import metaCapiHandler from "../api/meta-capi.js";
import subscribeHandler from "../api/subscribe.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SITE_ROOT = path.resolve(__dirname, "..");
const DEFAULT_DIST_DIR = path.join(SITE_ROOT, "dist");
const DEFAULT_ENV_PATH = path.join(SITE_ROOT, ".env");
const MAX_JSON_BODY_BYTES = 1024 * 1024; // 1 MB

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const API_ROUTES = new Map([
  ["/api/create-checkout-session", { handler: createCheckoutSessionHandler, rawBody: false }],
  ["/api/checkout-session", { handler: checkoutSessionHandler, rawBody: false }],
  ["/api/create-portal-session", { handler: createPortalSessionHandler, rawBody: false }],
  ["/api/stripe-webhook", { handler: stripeWebhookHandler, rawBody: true }],
  ["/api/meta-capi", { handler: metaCapiHandler, rawBody: false }],
  ["/api/subscribe", { handler: subscribeHandler, rawBody: false }],
]);

export function parseEnvContent(raw) {
  const vars = {};
  if (typeof raw !== "string") return vars;
  for (const line of raw.split(/\r?\n/)) {
    let trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (trimmed.startsWith("export ")) {
      trimmed = trimmed.slice(7).trim();
    }
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let val = trimmed.slice(eqIdx + 1).trim();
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

export function loadEnvFile(envPath = DEFAULT_ENV_PATH) {
  if (!fs.existsSync(envPath)) return {};
  try {
    return parseEnvContent(fs.readFileSync(envPath, "utf8"));
  } catch {
    return {};
  }
}

function resolveStripeMode(env) {
  const stripeKey = String(env.STRIPE_SECRET_KEY || "").trim();
  const dryRunFlag =
    String(env.CHECKOUT_DRY_RUN || "").trim().toLowerCase() === "true";

  if (stripeKey.startsWith("sk_live_") && dryRunFlag) {
    throw new Error(
      "Refusing to start: STRIPE_SECRET_KEY uses sk_live_ while CHECKOUT_DRY_RUN=true."
    );
  }

  if (stripeKey.startsWith("sk_live_")) {
    return "stripe_live";
  }
  if (isStripeKeyConfigured(stripeKey) && stripeKey.startsWith("sk_test_") && !dryRunFlag) {
    return "stripe_test";
  }
  if (dryRunFlag) {
    return "dry_run";
  }
  if (!isStripeKeyConfigured(stripeKey)) {
    return "unconfigured";
  }
  return "stripe_test";
}

function applyScopedEnv(envOverrides = {}) {
  const saved = new Map();
  const setKey = (key, value) => {
    if (!saved.has(key)) {
      saved.set(key, Object.prototype.hasOwnProperty.call(process.env, key)
        ? process.env[key]
        : undefined);
    }
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = String(value);
    }
  };

  for (const [key, value] of Object.entries(envOverrides)) {
    setKey(key, value);
  }

  const stripeKey = String(process.env.STRIPE_SECRET_KEY || "").trim();
  const vercelEnv = String(process.env.VERCEL_ENV || "").trim().toLowerCase();
  const rawDryRun = process.env.CHECKOUT_DRY_RUN;

  if (stripeKey.startsWith("sk_live_") && String(rawDryRun || "").trim().toLowerCase() === "true") {
    // Restore immediately before throwing
    for (const [key, prev] of saved.entries()) {
      if (prev === undefined) delete process.env[key];
      else process.env[key] = prev;
    }
    throw new Error(
      "Refusing to start: STRIPE_SECRET_KEY uses sk_live_ while CHECKOUT_DRY_RUN=true."
    );
  }

  // Default to safe local dry-run out-of-the-box when no real Stripe key is configured.
  if (
    !isStripeKeyConfigured(stripeKey) &&
    vercelEnv !== "production" &&
    (rawDryRun === undefined || String(rawDryRun).trim() === "")
  ) {
    setKey("CHECKOUT_DRY_RUN", "true");
  }

  return () => {
    for (const [key, prev] of saved.entries()) {
      if (prev === undefined) delete process.env[key];
      else process.env[key] = prev;
    }
  };
}

function decorateResponse(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    if (!res.headersSent) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    res.end(JSON.stringify(payload));
    return res;
  };
  return res;
}

function parseQueryObject(searchParams) {
  const query = {};
  for (const [key, value] of searchParams.entries()) {
    if (Object.prototype.hasOwnProperty.call(query, key)) {
      if (Array.isArray(query[key])) {
        query[key].push(value);
      } else {
        query[key] = [query[key], value];
      }
    } else {
      query[key] = value;
    }
  }
  return query;
}

async function readRequestBodyString(req, maxBytes = MAX_JSON_BODY_BYTES) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      const err = new Error("Payload too large");
      err.code = "PAYLOAD_TOO_LARGE";
      throw err;
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function serveStaticFile(req, res, filePath, statusCode = 200) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  let stats;
  try {
    stats = fs.statSync(filePath);
  } catch {
    res.status(404);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Not Found");
    return;
  }

  res.statusCode = statusCode;
  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Length", String(stats.size));
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (ext === ".html") {
    res.setHeader("Cache-Control", "no-cache");
  }

  if (req.method === "HEAD") {
    res.end();
    return;
  }

  const stream = fs.createReadStream(filePath);
  stream.on("error", () => {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
    }
    if (!res.writableEnded) res.end("Internal Server Error");
  });
  stream.pipe(res);
}

function resolveStaticCandidate(distDir, rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return { error: 400 };
  }
  if (decoded.includes("\0")) {
    return { error: 400 };
  }

  const normalizedRel = decoded.replace(/^\/+/, "");
  const resolvedDist = path.resolve(distDir);
  const candidate = path.resolve(resolvedDist, normalizedRel);

  if (candidate !== resolvedDist && !candidate.startsWith(resolvedDist + path.sep)) {
    return { error: 403 };
  }

  if (fs.existsSync(candidate)) {
    const stat = fs.statSync(candidate);
    if (stat.isDirectory()) {
      const indexFile = path.join(candidate, "index.html");
      if (fs.existsSync(indexFile) && fs.statSync(indexFile).isFile()) {
        return { filePath: indexFile, status: 200 };
      }
    } else if (stat.isFile()) {
      return { filePath: candidate, status: 200 };
    }
  } else if (!path.extname(candidate)) {
    const indexFile = path.join(candidate, "index.html");
    if (fs.existsSync(indexFile) && fs.statSync(indexFile).isFile()) {
      return { filePath: indexFile, status: 200 };
    }
  }

  const notFoundPage = path.join(resolvedDist, "404.html");
  if (fs.existsSync(notFoundPage) && fs.statSync(notFoundPage).isFile()) {
    return { filePath: notFoundPage, status: 404 };
  }
  return { error: 404 };
}

export async function createLocalCheckoutServer(options = {}) {
  const distDir = path.resolve(options.distDir || DEFAULT_DIST_DIR);
  const host = options.host || "127.0.0.1";
  const port = options.port ?? 4321;
  const envOverrides = options.env && typeof options.env === "object" ? options.env : {};

  // Validate before touching process.env or opening a socket.
  const preflightEnv = { ...process.env, ...envOverrides };
  const initialKey = String(preflightEnv.STRIPE_SECRET_KEY || "").trim();
  const initialDryRun =
    String(preflightEnv.CHECKOUT_DRY_RUN || "").trim().toLowerCase() === "true";
  if (initialKey.startsWith("sk_live_") && initialDryRun) {
    throw new Error(
      "Refusing to start: STRIPE_SECRET_KEY uses sk_live_ while CHECKOUT_DRY_RUN=true."
    );
  }

  const restoreEnv = applyScopedEnv(envOverrides);
  const mode = resolveStripeMode(process.env);

  const server = http.createServer(async (req, res) => {
    decorateResponse(res);
    res.setHeader("X-Content-Type-Options", "nosniff");

    const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || `${host}:${port}`}`);
    const pathname = parsedUrl.pathname;

    if (pathname === "/healthz" && (req.method === "GET" || req.method === "HEAD")) {
      const payload = {
        ok: true,
        service: "pure-prana-d2c",
        mode,
        has_dist: fs.existsSync(distDir),
      };
      if (req.method === "HEAD") {
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end();
        return;
      }
      return res.status(200).json(payload);
    }

    const apiPath = pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

    if (apiPath.startsWith("/api/")) {
      const route = API_ROUTES.get(apiPath);
      if (!route) {
        return res.status(404).json({ error: "API route not found" });
      }

      req.query = parseQueryObject(parsedUrl.searchParams);

      if (!route.rawBody && ["POST", "PUT", "PATCH"].includes(req.method || "")) {
        try {
          const rawStr = await readRequestBodyString(req);
          const contentType = String(req.headers["content-type"] || "").toLowerCase();
          if (!rawStr.trim()) {
            req.body = {};
          } else if (
            contentType.includes("application/json") ||
            rawStr.trimStart().startsWith("{") ||
            rawStr.trimStart().startsWith("[")
          ) {
            try {
              req.body = JSON.parse(rawStr);
            } catch {
              if (apiPath === "/api/subscribe") {
                return res.status(400).json({ error: "Invalid JSON body" });
              }
              req.body = rawStr;
            }
          } else {
            req.body = rawStr;
          }
        } catch (err) {
          if (err?.code === "PAYLOAD_TOO_LARGE") {
            return res.status(413).json({ error: "Payload too large" });
          }
          return res.status(400).json({ error: "Failed to read request body" });
        }
      }

      try {
        await route.handler(req, res);
        if (!res.writableEnded) {
          res.end();
        }
      } catch (err) {
        console.error(`LOCAL_API_ERROR [${apiPath}]:`, err?.message || err);
        if (!res.headersSent) {
          res.status(500).json({ error: "Internal server error" });
        } else if (!res.writableEnded) {
          res.end();
        }
      }
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      res.setHeader("Allow", "GET, HEAD");
      res.statusCode = 405;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.end("Method Not Allowed");
      return;
    }

    const result = resolveStaticCandidate(distDir, pathname);
    if (result.error) {
      res.statusCode = result.error;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.end(
        result.error === 404
          ? "Not Found"
          : result.error === 403
            ? "Forbidden"
            : "Bad Request"
      );
      return;
    }
    serveStaticFile(req, res, result.filePath, result.status);
  });

  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, host, () => {
        server.removeListener("error", reject);
        resolve();
      });
    });
  } catch (err) {
    restoreEnv();
    throw err;
  }

  const address = server.address();
  const actualPort = typeof address === "object" && address ? address.port : port;
  const url = `http://${host}:${actualPort}`;
  let closed = false;

  const close = () =>
    new Promise((resolve, reject) => {
      if (closed) {
        resolve();
        return;
      }
      closed = true;
      server.close((err) => {
        restoreEnv();
        if (err) reject(err);
        else resolve();
      });
      server.closeAllConnections?.();
    });

  return { server, host, port: actualPort, url, mode, close };
}

async function runCli() {
  const fileVars = loadEnvFile(DEFAULT_ENV_PATH);
  for (const [key, val] of Object.entries(fileVars)) {
    if (!Object.prototype.hasOwnProperty.call(process.env, key)) {
      process.env[key] = val;
    }
  }

  const isCloudRun = Boolean(process.env.K_SERVICE);
  const host = process.env.HOST || (isCloudRun ? "0.0.0.0" : "127.0.0.1");
  const defaultPort = isCloudRun ? 8080 : 4321;
  const parsedPort = Number(process.env.PORT || defaultPort);
  const port = Number.isInteger(parsedPort) && parsedPort >= 0 ? parsedPort : defaultPort;

  if (!fs.existsSync(DEFAULT_DIST_DIR)) {
    console.error(
      `Missing dist directory at ${DEFAULT_DIST_DIR}. Run "npm run build" first.`
    );
    process.exit(1);
  }

  const instance = await createLocalCheckoutServer({
    distDir: DEFAULT_DIST_DIR,
    host,
    port,
  });

  console.log(
    `Pure Prana server running at ${instance.url} (mode: ${instance.mode}, cloud_run: ${isCloudRun})`
  );

  const shutdown = async () => {
    await instance.close();
    process.exit(0);
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isMain) {
  runCli().catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
}
