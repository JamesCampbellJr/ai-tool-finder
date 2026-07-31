// src/data/taxonomy.ts
// Shared enums + taxonomy maps for the AI Tool Finder content layer.
// Spec §2.1 (API_AND_DATA_SPEC.md). These are the single source of truth for
// category / ICP / pricing facets used by collections, the directory filter,
// breadcrumbs, and nav.
//
// The string-list tuples are declared `as const` and the union *types* are
// derived from them, so we can hand them straight to Zod's `z.enum()` in
// src/content/config.ts without unsafe casts.

export const CATEGORY_SLUGS = [
  "ai-writing-tools",
  "ai-image-generators",
  "ai-video-tools",
  "ai-coding-assistants",
  "ai-voice-tools",
  "ai-productivity",
  "ai-marketing",
  "ai-research",
] as const;
export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const ICP_TAGS = [
  "solo-consultant",
  "freelancer-writer",
  "indie-hacker",
  "small-agency",
  "youtuber",
  "student",
] as const;
export type IcpTag = (typeof ICP_TAGS)[number];

export const PRICING_TIERS = [
  "free",
  "freemium",
  "paid",
  "enterprise",
] as const;
export type PricingTier = (typeof PRICING_TIERS)[number];

export const AFFILIATE_PROGRAMS = ["recurring", "one-time", "cpa"] as const;
export type AffiliateProgram = (typeof AFFILIATE_PROGRAMS)[number];

export const RATING_BANDS = [
  "editor-pick",
  "best-value",
  "budget",
  "premium",
] as const;
export type RatingBand = (typeof RATING_BANDS)[number];

// Rating bands referenced by the content schema (tools[].ratingBand).
export interface AffiliateLink {
  key: string; // matches tools[].affiliateKey, e.g. "jasper"
  program: AffiliateProgram;
  url: string; // full affiliate URL w/ ID; "" = placeholder mode
  label: string; // CTA text, e.g. "Try Jasper Free"
}

// 0–5, one decimal. Drives star UI + JSON-LD Review.ratingValue.
export type Rating = number;

export interface RatingBreakdown {
  ease: Rating; // usability
  power: Rating; // capability/depth
  value: Rating; // price vs. benefit
}

export interface PricePlan {
  name: string; // "Creator", "Team", "Free"
  monthly: number; // USD/mo; 0 = free
  yearly?: number; // USD/yr if billed annually (optional)
  bestFor: string; // one-line fit note
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface CategoryMeta {
  label: string;
  blurb: string;
}

export const CATEGORY_META: Record<CategorySlug, CategoryMeta> = {
  "ai-writing-tools": {
    label: "AI Writing Tools",
    blurb: "Draft, edit, and brand-voice your copy from brief to publish.",
  },
  "ai-image-generators": {
    label: "AI Image Generators",
    blurb: "Generate, upscale, and edit visuals for posts, ads, and products.",
  },
  "ai-video-tools": {
    label: "AI Video Tools",
    blurb: "Script, generate, and edit video without a production crew.",
  },
  "ai-coding-assistants": {
    label: "AI Coding Assistants",
    blurb: "Ship faster with pair-programming, reviews, and agents.",
  },
  "ai-voice-tools": {
    label: "AI Voice Tools",
    blurb: "Clone, synthesize, and translate voice for media and support.",
  },
  "ai-productivity": {
    label: "AI Productivity",
    blurb: "Automate busywork across docs, tasks, and meetings.",
  },
  "ai-marketing": {
    label: "AI Marketing",
    blurb: "Plan campaigns, write ads, and score leads on autopilot.",
  },
  "ai-research": {
    label: "AI Research",
    blurb: "Surface, summarize, and synthesize sources at scale.",
  },
};

export const ICP_LABELS: Record<IcpTag, string> = {
  "solo-consultant": "Solo Consultant",
  "freelancer-writer": "Freelancer / Writer",
  "indie-hacker": "Indie Hacker",
  "small-agency": "Small Agency",
  youtuber: "YouTuber",
  student: "Student",
};

// Breadcrumb / human label helpers re-used across the site.
export function categoryLabel(slug: CategorySlug): string {
  return CATEGORY_META[slug]?.label ?? slug;
}

export function icpLabel(tag: IcpTag): string {
  return ICP_LABELS[tag] ?? tag;
}

export interface HomepageConfig {
  heroHeadline: string;
  heroSubline: string;
  searchPlaceholder: string;
  topCategories: CategorySlug[];
  editorPicks: string[];
  icpQuickLinks: { label: string; href: string }[];
  latestComparisons: string[];
  latestGuides: string[];
  newsletterCopy: string;
}

// Alias used by src/lib/data-utils.ts (breadcrumbFor / internalLinksFor).
// Same shape as CATEGORY_META — kept as a stable named export to avoid churn.
export const CATEGORY_LABELS: Record<CategorySlug, CategoryMeta> =
  CATEGORY_META;
