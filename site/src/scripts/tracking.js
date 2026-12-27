/**
 * Unified first-party attribution, Meta Pixel + CAPI + GA4 tracking,
 * Amazon outbound link tracking, and on-demand ?debug_tracking=1 debugger.
 * Loaded in Base.astro — runs on every page.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "pp_attribution_v1";
  var TTL_MS = 30 * 24 * 60 * 60 * 1000;
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  var STANDARD_PIXEL_EVENTS = {
    PageView: true,
    ViewContent: true,
    AddToCart: true,
    InitiateCheckout: true,
    Purchase: true,
    Lead: true,
    CompleteRegistration: true,
    Search: true,
  };
  var GA4_EVENT_MAP = {
    ViewContent: "view_item",
    InitiateCheckout: "begin_checkout",
    Purchase: "purchase",
    Lead: "generate_lead",
  };

  var eventLog = [];
  var debugPanelEl = null;
  var debugBodyEl = null;
  var debugEnabled = false;

  try {
    debugEnabled = new URLSearchParams(window.location.search).get("debug_tracking") === "1";
  } catch (e) {
    debugEnabled = false;
  }

  function makeEventId() {
    try {
      if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return "pp_" + crypto.randomUUID();
      }
    } catch (e) {
      // Fallback below
    }
    return "pp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
  }

  function readCookie(name) {
    try {
      var prefix = name + "=";
      var parts = (document.cookie || "").split("; ");
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].indexOf(prefix) === 0) {
          return decodeURIComponent(parts[i].slice(prefix.length));
        }
      }
    } catch (e) {
      // ignore cookie read failures
    }
    return "";
  }

  function writeCookie(name, value, maxAgeSeconds) {
    try {
      document.cookie =
        name +
        "=" +
        encodeURIComponent(value) +
        "; Max-Age=" +
        String(maxAgeSeconds) +
        "; SameSite=Lax; Path=/";
    } catch (e) {
      // ignore cookie write failures
    }
  }

  function safeReadStorage(store) {
    try {
      var raw = store.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      if (typeof parsed.ts === "number" && Date.now() - parsed.ts > TTL_MS) {
        store.removeItem(STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function safeWriteStorage(store, data) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // ignore quota / privacy mode errors
    }
  }

  function detectCampaignVariant() {
    try {
      var path = window.location.pathname || "";
      var match = path.match(/^\/r\/([a-z0-9-]+)\/?$/i);
      if (match && match[1]) return match[1].toLowerCase();
      var attrEl = document.querySelector("[data-campaign-variant]");
      var attrVal = attrEl ? (attrEl.getAttribute("data-campaign-variant") || "").trim() : "";
      return attrVal;
    } catch (e) {
      return "";
    }
  }

  function captureAndPersistAttribution() {
    var existing =
      safeReadStorage(window.sessionStorage) ||
      safeReadStorage(window.localStorage) || {
        utm: {},
        fbclid: "",
        gclid: "",
        fbc: "",
        landing_page: "",
        campaign_variant: "",
        ts: Date.now(),
      };

    var params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch (e) {
      params = new URLSearchParams("");
    }

    var incomingUtm = {};
    var hasIncomingUtm = false;
    for (var i = 0; i < UTM_KEYS.length; i++) {
      var k = UTM_KEYS[i];
      var v = (params.get(k) || "").trim().slice(0, 120);
      if (v) {
        incomingUtm[k] = v;
        hasIncomingUtm = true;
      }
    }

    var incomingFbclid = (params.get("fbclid") || "").trim().slice(0, 200);
    var incomingGclid = (params.get("gclid") || "").trim().slice(0, 200);
    var variant = detectCampaignVariant();

    var next = {
      utm: hasIncomingUtm ? incomingUtm : existing.utm || {},
      fbclid: incomingFbclid || existing.fbclid || "",
      gclid: incomingGclid || existing.gclid || "",
      fbc: existing.fbc || "",
      landing_page: existing.landing_page || window.location.pathname || "/",
      campaign_variant: variant || existing.campaign_variant || "",
      ts: existing.ts || Date.now(),
    };

    if (hasIncomingUtm || incomingFbclid || incomingGclid || variant) {
      next.ts = Date.now();
    }

    var cookieFbc = readCookie("_fbc");
    if (incomingFbclid) {
      if (!cookieFbc || cookieFbc.indexOf(incomingFbclid) === -1) {
        cookieFbc = "fb.1." + Date.now() + "." + incomingFbclid;
        writeCookie("_fbc", cookieFbc, 7776000);
      }
      next.fbc = cookieFbc;
    } else if (cookieFbc) {
      next.fbc = cookieFbc;
    }

    safeWriteStorage(window.localStorage, next);
    safeWriteStorage(window.sessionStorage, next);
    return next;
  }

  var persisted = captureAndPersistAttribution();

  function getAttribution() {
    var fresh =
      safeReadStorage(window.sessionStorage) ||
      safeReadStorage(window.localStorage) ||
      persisted;
    var fbp = readCookie("_fbp") || "";
    var fbc = readCookie("_fbc") || fresh.fbc || "";
    var canceled = false;
    try {
      canceled = new URLSearchParams(window.location.search).get("canceled") === "1";
    } catch (e) {
      canceled = false;
    }
    return {
      utm: fresh.utm || {},
      fbclid: fresh.fbclid || "",
      gclid: fresh.gclid || "",
      fbp: fbp,
      fbc: fbc,
      landing_page: fresh.landing_page || window.location.pathname || "/",
      campaign_variant: detectCampaignVariant() || fresh.campaign_variant || "",
      canceled: canceled,
    };
  }

  function sendGa4(eventName, params) {
    if (typeof window.gtag !== "function") return false;
    try {
      window.gtag("event", eventName, params);
      return true;
    } catch (e) {
      return false;
    }
  }

  function sendMetaPixel(eventName, params, eventId) {
    if (typeof window.fbq !== "function") return false;
    try {
      var method = STANDARD_PIXEL_EVENTS[eventName] ? "track" : "trackCustom";
      window.fbq(method, eventName, params, { eventID: eventId });
      return true;
    } catch (e) {
      return false;
    }
  }

  function sendCapi(eventName, eventId, customData, attr) {
    try {
      void fetch("/api/meta-capi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_name: eventName,
          event_id: eventId,
          fbp: attr.fbp || undefined,
          fbc: attr.fbc || undefined,
          source_url: window.location.href,
          custom_data: customData,
        }),
        keepalive: true,
      }).catch(function () {});
      return true;
    } catch (e) {
      return false;
    }
  }

  function track(eventName, options) {
    var opts = options && typeof options === "object" ? options : {};
    var eventId =
      typeof opts.event_id === "string" && opts.event_id.trim()
        ? opts.event_id.trim()
        : makeEventId();
    var attr = getAttribution();

    var customData = {};
    if (typeof opts.value === "number") customData.value = opts.value;
    if (opts.currency) customData.currency = opts.currency;
    if (Array.isArray(opts.content_ids) && opts.content_ids.length) {
      customData.content_ids = opts.content_ids;
    }
    if (opts.content_type) customData.content_type = opts.content_type;
    if (opts.content_name) customData.content_name = opts.content_name;
    if (opts.content_category) customData.content_category = opts.content_category;
    if (attr.campaign_variant) customData.campaign_variant = attr.campaign_variant;

    var gaEventName = GA4_EVENT_MAP[eventName] || eventName;
    var gaParams = Object.assign({}, customData, { event_id: eventId });
    if (opts.transaction_id) gaParams.transaction_id = opts.transaction_id;
    if (Array.isArray(opts.items)) gaParams.items = opts.items;

    var firedGa4 = sendGa4(gaEventName, gaParams);
    var firedPixel = sendMetaPixel(eventName, customData, eventId);
    var firedCapi =
      opts.sendCapi === false ? false : sendCapi(eventName, eventId, customData, attr);

    var entry = {
      ts: new Date().toISOString().slice(11, 19),
      event_name: eventName,
      event_id: eventId,
      value: typeof opts.value === "number" ? opts.value : null,
      currency: opts.currency || "USD",
      channels: {
        ga4: firedGa4,
        pixel: firedPixel,
        capi: firedCapi,
      },
    };
    eventLog.push(entry);
    if (debugEnabled) renderDebugPanel();
    return eventId;
  }

  function renderDebugPanel() {
    if (!debugEnabled || !document.body) return;
    if (!debugPanelEl) {
      debugPanelEl = document.createElement("aside");
      debugPanelEl.id = "pp-tracking-debugger";
      debugPanelEl.setAttribute("aria-label", "Pure Prana Tracking Debugger");
      debugPanelEl.style.cssText =
        "position:fixed;top:112px;left:14px;z-index:250;width:min(340px,calc(100vw - 28px));max-height:48vh;overflow-y:auto;background:#081e19;color:#f4efe6;border:1.5px solid #c59b5f;border-radius:12px;padding:10px 12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:1.45;box-shadow:0 16px 40px rgba(0,0,0,0.35);";

      var header = document.createElement("div");
      header.style.cssText =
        "display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:6px;margin-bottom:6px;border-bottom:1px solid rgba(197,155,95,0.35);";
      var title = document.createElement("strong");
      title.style.cssText = "color:#e7cfa8;font-size:11px;letter-spacing:0.04em;text-transform:uppercase;";
      title.textContent = "PP Tracking Debugger";
      var closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "×";
      closeBtn.setAttribute("aria-label", "Close tracking debugger");
      closeBtn.style.cssText =
        "background:transparent;border:1px solid rgba(197,155,95,0.45);color:#e7cfa8;border-radius:6px;width:22px;height:22px;cursor:pointer;line-height:1;";
      closeBtn.addEventListener("click", function () {
        if (debugPanelEl) debugPanelEl.style.display = "none";
      });
      header.appendChild(title);
      header.appendChild(closeBtn);

      debugBodyEl = document.createElement("div");
      debugPanelEl.appendChild(header);
      debugPanelEl.appendChild(debugBodyEl);
      document.body.appendChild(debugPanelEl);
    }

    if (!debugBodyEl) return;
    var attr = getAttribution();
    debugBodyEl.innerHTML = "";

    function addLine(label, value) {
      var row = document.createElement("div");
      var k = document.createElement("span");
      k.style.color = "#e7cfa8";
      k.textContent = label + ": ";
      var v = document.createElement("span");
      v.style.wordBreak = "break-all";
      v.textContent = value || "(empty)";
      row.appendChild(k);
      row.appendChild(v);
      debugBodyEl.appendChild(row);
    }

    addLine("campaign_variant", attr.campaign_variant);
    addLine("landing_page", attr.landing_page);
    addLine("utm_source", attr.utm.utm_source || "");
    addLine("utm_campaign", attr.utm.utm_campaign || "");
    addLine("utm_content", attr.utm.utm_content || "");
    addLine("_fbp", attr.fbp);
    addLine("_fbc", attr.fbc);
    addLine("pixel_id", window.__PP_META_PIXEL_ID || "(unset)");

    var sep = document.createElement("div");
    sep.style.cssText =
      "margin:7px 0 4px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.14);color:#e7cfa8;font-weight:700;";
    sep.textContent = "Events (" + eventLog.length + ")";
    debugBodyEl.appendChild(sep);

    for (var i = eventLog.length - 1; i >= 0; i--) {
      var ev = eventLog[i];
      var item = document.createElement("div");
      item.style.cssText =
        "margin-bottom:5px;padding:5px 6px;background:rgba(255,255,255,0.06);border-radius:6px;";
      var top = document.createElement("div");
      top.textContent =
        ev.ts + " " + ev.event_name + (ev.value !== null ? " ($" + ev.value + ")" : "");
      var meta = document.createElement("div");
      meta.style.cssText = "color:#b7d3c7;font-size:10px;word-break:break-all;";
      meta.textContent =
        "id=" +
        ev.event_id +
        " | ga4:" +
        (ev.channels.ga4 ? "Y" : "N") +
        " px:" +
        (ev.channels.pixel ? "Y" : "N") +
        " capi:" +
        (ev.channels.capi ? "Y" : "N");
      item.appendChild(top);
      item.appendChild(meta);
      debugBodyEl.appendChild(item);
    }
  }

  /**
   * Decorate an Amazon link with UTM parameters for on-site (GA4) tracking.
   * Skips review links and never touches the Amazon Attribution query.
   */
  function decorateAmazonLink(anchor) {
    try {
      var href = anchor.getAttribute("href");
      if (!href || href.indexOf("amazon.com") === -1) return;
      if (href.indexOf("/review/") !== -1) return;

      var url = new URL(href);
      var pagePath = window.location.pathname;
      var linkText = (anchor.textContent || "").trim();
      var isProductPage = pagePath.startsWith("/products/");
      var slug = isProductPage
        ? pagePath.split("/products/")[1].replace(/\//g, "")
        : "homepage";

      if (!url.searchParams.has("utm_source")) {
        url.searchParams.set("utm_source", "gopureprana");
        url.searchParams.set("utm_medium", "website");
        url.searchParams.set(
          "utm_campaign",
          isProductPage ? "product_page" : "homepage"
        );
        url.searchParams.set("utm_content", slug + "_" + slugify(linkText));
      }

      anchor.setAttribute("href", url.toString());
    } catch (e) {
      // Don't break the page if URL parsing fails
    }
  }

  function slugify(text) {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
  }

  function handleAmazonClick(event) {
    var anchor = event.currentTarget;
    var href = anchor.getAttribute("href") || "";
    var linkText = (anchor.textContent || "").trim();
    var pagePath = window.location.pathname;

    var asinMatch = href.match(/\/dp\/([A-Z0-9]+)/);
    var asin = asinMatch ? asinMatch[1] : "unknown";

    sendGa4("amazon_click", {
      event_category: "outbound",
      event_label: linkText,
      link_url: href,
      product_asin: asin,
      page_path: pagePath,
      transport_type: "beacon",
    });

    sendGa4("click", {
      event_category: "outbound",
      link_url: href,
      outbound: true,
    });
  }

  window.__ppTrack = {
    makeEventId: makeEventId,
    getAttribution: getAttribution,
    track: track,
    getLog: function () {
      return eventLog.slice();
    },
    isDebugEnabled: function () {
      return debugEnabled;
    },
  };

  function init() {
    var links = document.querySelectorAll('a[href*="amazon.com"]');
    for (var i = 0; i < links.length; i++) {
      decorateAmazonLink(links[i]);
      links[i].addEventListener("click", handleAmazonClick);
    }

    if (window.__PP_PAGEVIEW_EVENT_ID) {
      eventLog.push({
        ts: new Date().toISOString().slice(11, 19),
        event_name: "PageView",
        event_id: window.__PP_PAGEVIEW_EVENT_ID,
        value: null,
        currency: "USD",
        channels: {
          ga4: typeof window.gtag === "function",
          pixel: typeof window.fbq === "function",
          capi: false,
        },
      });
    }

    if (debugEnabled) renderDebugPanel();
    try {
      window.dispatchEvent(new CustomEvent("pp:track-ready"));
    } catch (e) {
      // ignore
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
