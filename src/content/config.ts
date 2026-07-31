// Content collection schemas for the AI Tool Finder (spec §2).
// Backed by Astro's Git-CMS: Markdown files in src/content/<collection>/.
// The frontend (t_f3dd2191) consumes these via the §4 API in src/lib/api.ts.
import { defineCollection, z } from "astro:content";

const ratingBreakdown = z.object({
  ease: z.number(),
  power: z.number(),
  value: z.number(),
});

const faq = z.array(z.object({ q: z.string(), a: z.string() }));

const pricePlan = z.object({
  name: z.string(),
  monthly: z.number(),
  yearly: z.number().optional(),
  bestFor: z.string(),
});

const tools = defineCollection({
  type: "content",
  // NOTE: `slug` is intentionally omitted — Astro reserves `slug` for slug
  // generation from the filename (e.g. jasper.md -> /tools/jasper). The §4 API
  // maps `slug` from the entry's generated slug so the rest of the spec's
  // ToolProfile shape is preserved.
  schema: z.object({
    title: z.string(),
    description: z.string().max(155),
    category: z.enum([
      "ai-writing-tools",
      "ai-image-generators",
      "ai-video-tools",
      "ai-coding-assistants",
      "ai-voice-tools",
      "ai-productivity",
      "ai-marketing",
      "ai-research",
    ]),
    tags: z
      .array(
        z.enum([
          "solo-consultant",
          "freelancer-writer",
          "indie-hacker",
          "small-agency",
          "youtuber",
          "student",
        ]),
      )
      .optional(),
    logo: z.string().optional(),
    tagline: z.string(),
    rating: z.number(),
    ratingBreakdown: ratingBreakdown.optional(),
    pricingFrom: z.number(),
    pricingTier: z.enum(["free", "freemium", "paid", "enterprise"]),
    plans: z.array(pricePlan).optional(),
    hasFreeTrial: z.boolean(),
    affiliateProgram: z.enum(["recurring", "one-time", "cpa"]),
    affiliateKey: z.string(),
    featured: z.boolean().optional(),
    ratingBand: z
      .enum(["editor-pick", "best-value", "budget", "premium"])
      .optional(),
    updated: z.string(),
    pros: z.array(z.string()).optional(),
    cons: z.array(z.string()).optional(),
    similarTools: z.array(z.string()).optional(),
    faq: faq.optional(),
    handsOnNote: z.string().optional(),
  }),
});

const categories = defineCollection({
  type: "content",
  // `slug` omitted (reserved). Filename == category slug (e.g. ai-writing-tools.md).
  schema: z.object({
    title: z.string(),
    description: z.string().max(155),
    label: z.string(),
    intro: z.string(),
    updated: z.string(),
    editorRanking: z.array(z.string()),
    faq: faq.optional(),
  }),
});

const compare = defineCollection({
  type: "content",
  // `slug` omitted (reserved). Filename == compare slug (e.g. jasper-vs-copy-ai.md).
  schema: z.object({
    title: z.string(),
    description: z.string().max(155),
    toolA: z.string(),
    toolB: z.string(),
    verdict: z.string(),
    specTable: z.array(
      z.object({ feature: z.string(), a: z.string(), b: z.string() }),
    ),
    updated: z.string(),
    faq: faq.optional(),
  }),
});

const guides = defineCollection({
  type: "content",
  // `slug` omitted (reserved). Filename == guide slug.
  schema: z.object({
    title: z.string(),
    description: z.string().max(155),
    icp: z.enum([
      "solo-consultant",
      "freelancer-writer",
      "indie-hacker",
      "small-agency",
      "youtuber",
      "student",
    ]),
    intro: z.string(),
    tldr: z.array(
      z.object({
        tool: z.string(),
        use: z.string(),
        price: z.string(),
        pick: z.boolean(),
      }),
    ),
    tools: z.array(z.string()),
    updated: z.string(),
    faq: faq.optional(),
  }),
});

const blog = defineCollection({
  type: "content",
  // `slug` omitted (reserved). Filename == post slug.
  schema: z.object({
    title: z.string(),
    description: z.string().max(155),
    category: z
      .enum([
        "ai-writing-tools",
        "ai-image-generators",
        "ai-video-tools",
        "ai-coding-assistants",
        "ai-voice-tools",
        "ai-productivity",
        "ai-marketing",
        "ai-research",
      ])
      .optional(),
    author: z.string(),
    pubDate: z.string(),
    updated: z.string().optional(),
    tags: z.array(z.string()).optional(),
    faq: faq.optional(),
  }),
});

export const collections = { tools, categories, compare, guides, blog };
