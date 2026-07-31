// Shared domain types for the AI Tool Finder frontend.
// These mirror the Zod schemas in src/content/config.ts (spec §2) so the
// build-time content API (src/lib/api.ts) and components stay in sync.

export type CategorySlug =
  | "ai-writing-tools"
  | "ai-image-generators"
  | "ai-video-tools"
  | "ai-coding-assistants"
  | "ai-voice-tools"
  | "ai-productivity"
  | "ai-marketing"
  | "ai-research";

export type IcpTag =
  | "solo-consultant"
  | "freelancer-writer"
  | "indie-hacker"
  | "small-agency"
  | "youtuber"
  | "student";

export type PricingTier = "free" | "freemium" | "paid" | "enterprise";

export type AffiliateProgram = "recurring" | "one-time" | "cpa";

export type RatingBand = "editor-pick" | "best-value" | "budget" | "premium";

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

export interface ToolProfile {
  title: string;
  slug: string;
  description: string;
  category: CategorySlug;
  tags?: IcpTag[];
  logo?: string;
  tagline: string;
  rating: Rating;
  ratingBreakdown?: RatingBreakdown;
  pricingFrom: number;
  pricingTier: PricingTier;
  plans?: PricePlan[];
  hasFreeTrial: boolean;
  affiliateProgram: AffiliateProgram;
  affiliateKey: string;
  featured?: boolean;
  ratingBand?: RatingBand;
  updated: string;
  pros?: string[];
  cons?: string[];
  similarTools?: string[];
  faq?: FaqItem[];
  handsOnNote?: string;
  body?: string;
}

export interface CategoryHub {
  title: string;
  slug: CategorySlug;
  description: string;
  label: string;
  intro: string;
  updated: string;
  editorRanking: string[]; // tool slugs, ordered
  faq?: FaqItem[];
  body?: string;
}

export interface Comparison {
  title: string;
  slug: string;
  description: string;
  toolA: string;
  toolB: string;
  verdict: string;
  specTable: { feature: string; a: string; b: string }[];
  updated: string;
  faq?: FaqItem[];
  body?: string;
}

export interface Guide {
  title: string;
  slug: string;
  description: string;
  icp: IcpTag;
  intro: string;
  tldr: { tool: string; use: string; price: string; pick: boolean }[];
  tools: string[];
  updated: string;
  faq?: FaqItem[];
  body?: string;
}

export interface BlogPost {
  title: string;
  slug: string;
  description: string;
  category?: CategorySlug;
  author: string;
  pubDate: string;
  updated?: string;
  tags?: string[];
  faq?: FaqItem[];
  body?: string;
}

export interface Crumb {
  label: string;
  href: string;
}

export interface InternalLink {
  label: string;
  href: string;
}
