/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

// Build-time env vars used by the monetization layer (see MONETIZATION.md).
// AFFILIATE_LINKS_OVERRIDE is read from process.env at build time (links.ts).
// CLICK_ANALYTICS_URL is read from process.env in the /api/click serverless fn.
declare namespace NodeJS {
  interface ProcessEnv {
    AFFILIATE_LINKS_OVERRIDE?: string;
    CLICK_ANALYTICS_URL?: string;
  }
}
