// Display-ads core (secondary revenue stream, per WEBSITE_PLAN.md §3).
//
// Ads are intentionally OFF by default and only enabled via env once the site
// reaches the traffic threshold (~10k sessions/mo) where an ad network pays.
// The site must render correctly with ads disabled (placeholder boxes) and with
// ads enabled (managed provider script).

import { PUBLIC } from "./env.mjs";

/** True only when explicitly enabled AND a managed provider is named. */
export function adsEnabled() {
  return (
    PUBLIC.adsEnabled &&
    PUBLIC.adsProvider !== "none" &&
    PUBLIC.adsProvider !== ""
  );
}

export function adProvider() {
  return PUBLIC.adsProvider;
}

export function adSiteId() {
  return PUBLIC.adsSiteId;
}

// Named slots the template supports. Real providers fill these containers.
export const AD_SLOTS = {
  inContent: { id: "atf-in-content", label: "Sponsored" },
  sidebar: { id: "atf-sidebar", label: "Sponsored" },
  footer: { id: "atf-footer", label: "Sponsored" },
};

/**
 * Provider script src, or null when using the local placeholder.
 * (Exact provider integration differs per network; swap the URL here.)
 */
export function adScriptSrc() {
  if (!adsEnabled()) return null;
  if (PUBLIC.adsProvider === "ezoic") {
    return `https://cmp.ezoic.com/cmp.js?domain=${encodeURIComponent(PUBLIC.adsSiteId)}`;
  }
  if (PUBLIC.adsProvider === "mediavine") {
    return `https://scripts.mediavine.com/${encodeURIComponent(PUBLIC.adsSiteId)}.js`;
  }
  return null;
}
