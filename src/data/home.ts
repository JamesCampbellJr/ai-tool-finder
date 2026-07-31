// Homepage configuration (spec §3.1). Typed "table" consumed by the landing page.
// Merged from the frontend (t_f3dd2191): richer editor-picks/quick-links, with
// `getHomeConfig()` preserved so the backend engine (src/lib/content.ts) keeps
// compiling against the same module.
import type { CategorySlug } from "../lib/types";

export interface HomepageConfig {
  heroHeadline: string;
  heroSubline: string;
  searchPlaceholder: string;
  topCategories: CategorySlug[];
  editorPicks: string[]; // tool slugs → Top Picks row (featured)
  icpQuickLinks: { label: string; href: string }[];
  latestComparisons: string[]; // compare slugs
  latestGuides: string[]; // guide slugs
  newsletterCopy: string;
}

export const homeConfig: HomepageConfig = {
  heroHeadline: "Find the right AI tool fast — honest comparisons, not hype.",
  heroSubline: "200+ tools reviewed · updated weekly",
  searchPlaceholder: "What do you need AI to do?",
  topCategories: [
    "ai-writing-tools",
    "ai-image-generators",
    "ai-video-tools",
    "ai-coding-assistants",
    "ai-voice-tools",
    "ai-productivity",
    "ai-marketing",
    "ai-research",
  ],
  editorPicks: [
    "jasper",
    "copy-ai",
    "writesonic",
    "rytr",
    "midjourney",
    "github-copilot",
    "elevenlabs",
    "cursor",
    "runway",
    "notion",
    "murf",
    "mem",
    "perplexity",
    "stable-diffusion",
  ],
  icpQuickLinks: [
    {
      label: "Best for Solo Consultants",
      href: "/guides/best-ai-tools-solo-consultants",
    },
    {
      label: "Best for Freelance Writers",
      href: "/guides/best-ai-tools-freelance-writers",
    },
    {
      label: "Best for Indie Hackers",
      href: "/guides/best-ai-tools-indie-hackers",
    },
    {
      label: "Best for Small Agencies",
      href: "/guides/best-ai-tools-small-agencies",
    },
  ],
  latestComparisons: ["jasper-vs-copy-ai", "midjourney-vs-stable-diffusion"],
  latestGuides: [
    "best-ai-tools-solo-consultants",
    "best-ai-tools-freelance-writers",
    "best-ai-tools-indie-hackers",
    "best-ai-tools-small-agencies",
  ],
  newsletterCopy:
    "Get our weekly roundup of the best new AI tools — no fluff, just what works.",
};

export function getHomeConfig(): HomepageConfig {
  return homeConfig;
}
