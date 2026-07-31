// Structured-data (JSON-LD) builders (spec §6). Fed from the same data models as
// the pages. Each returns a plain object that <JsonLd> serializes into <script type="application/ld+json">.
import { overallRating } from "./api";
import type {
  ToolProfile,
  CategoryHub,
  Comparison,
  Guide,
  BlogPost,
  Crumb,
} from "./types";
import { SITE } from "./site";

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "AI Tool Finder",
    url: SITE,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AI Tool Finder",
    url: SITE,
  };
}

export function productJsonLd(tool: ToolProfile) {
  const rating = tool.ratingBreakdown
    ? overallRating(tool.ratingBreakdown)
    : tool.rating;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: tool.title,
    description: tool.description,
    brand: { "@type": "Brand", name: tool.title },
    review: {
      "@type": "Review",
      reviewRating: {
        "@type": "Rating",
        ratingValue: rating,
        bestRating: 5,
      },
      author: { "@type": "Organization", name: "AI Tool Finder" },
    },
    offers: {
      "@type": "Offer",
      price: tool.pricingFrom,
      priceCurrency: "USD",
    },
  };
}

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: SITE + c.href,
    })),
  };
}

export function faqJsonLd(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function articleJsonLd(opts: {
  headline: string;
  description: string;
  datePublished?: string;
  dateModified?: string;
  author?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: opts.headline,
    description: opts.description,
    datePublished: opts.datePublished,
    dateModified: opts.dateModified ?? opts.datePublished,
    author: { "@type": "Organization", name: opts.author ?? "AI Tool Finder" },
    publisher: { "@type": "Organization", name: "AI Tool Finder" },
  };
}

export function collectionPageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "AI Tool Directory",
    url: SITE + "/directory",
  };
}

// Convenience combiners used by pages:
export function toolPageJsonLd(tool: ToolProfile, crumbs: Crumb[]) {
  const out: object[] = [productJsonLd(tool)];
  if (tool.faq?.length) out.push(faqJsonLd(tool.faq));
  out.push(breadcrumbJsonLd(crumbs));
  return out;
}

export function contentPageJsonLd(opts: {
  headline: string;
  description: string;
  datePublished?: string;
  dateModified?: string;
  author?: string;
  faq?: { q: string; a: string }[];
  crumbs: Crumb[];
}) {
  const out: object[] = [articleJsonLd(opts), breadcrumbJsonLd(opts.crumbs)];
  if (opts.faq?.length) out.push(faqJsonLd(opts.faq));
  return out;
}
