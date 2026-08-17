// Site-wide constants. Keeping SITE in one place means canonical/OG/RSS URLs stay consistent.
export const SITE = "https://ai-tool-finder.com";
export const SITE_NAME = "AI Tool Finder";

/**
 * Default route mode — which page is served at the site root ("/").
 *
 * "placeholder": serves the minimal "Coming soon" placeholder page
 *               (the provisioning/deploy default for this project).
 * "home":       serves the full content-engine homepage once launched.
 *
 * Override at build time via the DEFAULT_ROUTE_MODE env var (e.g. when the
 * content engine ships). The default is "placeholder" so a fresh deploy shows
 * the placeholder, exactly satisfying the provisioning spec.
 */
export type DefaultRouteMode = "placeholder" | "home";

export const DEFAULT_ROUTE_MODE: DefaultRouteMode =
  (process.env.DEFAULT_ROUTE_MODE as DefaultRouteMode) || "placeholder";
