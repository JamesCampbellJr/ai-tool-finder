// Central environment resolution.
//
// Astro exposes `import.meta.env` at build time; our `node --test` suite has no
// Astro runtime, so we fall back to `process.env`. This dual lookup keeps the
// monetization modules usable both inside the Astro build and in unit tests.
//
// Convention:
//   - Variables prefixed with PUBLIC_ are safe to ship to the browser (Astro
//     exposes them automatically) and drive client-visible config.
//   - Non-public vars (AFFILIATE_TAG) are server-only secrets/IDs baked into
//     rendered HTML at build time.

/** Read a config key from Astro's import.meta.env first, then process.env. */
export function env(key, fallback = "") {
  const fromAstro =
    typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env[key];
  if (fromAstro !== undefined && fromAstro !== null && fromAstro !== "")
    return fromAstro;
  const fromProc =
    typeof process !== "undefined" && process.env && process.env[key];
  if (fromProc !== undefined && fromProc !== "") return fromProc;
  return fallback;
}

// Public, client-safe configuration surface.
export const PUBLIC = {
  get siteUrl() {
    return env("PUBLIC_SITE_URL", "https://ai-tool-finder.com");
  },
  get affiliateTag() {
    return env("AFFILIATE_TAG", "");
  },
  get adsEnabled() {
    return env("PUBLIC_ADS_ENABLED", "false") === "true";
  },
  get adsProvider() {
    return env("PUBLIC_ADS_PROVIDER", "none");
  },
  get adsSiteId() {
    return env("PUBLIC_ADS_SITE_ID", "");
  },
  get plausibleDomain() {
    return env("PLAUSIBLE_DOMAIN", "");
  },
};
