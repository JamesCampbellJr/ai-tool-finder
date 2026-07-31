// Structured-data / SEO helpers (JSON-LD for rich results + GEO).
// See WEBSITE_PLAN.md §5.1, §9.

import { PUBLIC } from "./env.mjs";

export function siteUrl() {
  return PUBLIC.siteUrl.replace(/\/$/, "");
}

/**
 * Serialize a schema object for embedding inside <script type="application/ld+json">.
 * Escapes '<' so a malicious/odd value cannot break out of the script element.
 */
export function jsonLd(schema) {
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "AI Tool Finder",
    url: siteUrl(),
    description: "Find the right AI tool fast — honest comparisons, not hype.",
  };
}

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AI Tool Finder",
    url: siteUrl(),
  };
}

/** Product + Review schema for a tool profile (drives review rich results). */
export function toolReviewSchema(tool, affiliateUrl) {
  return {
    "@context": "https://schema.org",
    "@type": ["Product", "Review"],
    name: tool.name,
    url: `${siteUrl()}/tools/${tool.slug}`,
    description: tool.tagline,
    review: {
      "@type": "Review",
      reviewRating: {
        "@type": "Rating",
        ratingValue: String(tool.rating),
        bestRating: "5",
      },
      author: { "@type": "Organization", name: "AI Tool Finder" },
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      url: affiliateUrl,
    },
  };
}
