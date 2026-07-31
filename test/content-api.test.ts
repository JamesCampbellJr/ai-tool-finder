// Unit tests for the §4 content-API pure logic and §3.2 affiliate helpers.
// These import only framework-agnostic modules (no astro:content), so they run
// under vitest without a build.
import { describe, it, expect } from "vitest";
import {
  getAllTools,
  getTool,
  getToolsByCategory,
  getFeaturedTools,
  getRelatedTools,
  getComparisonsForTool,
  getToolsByIcp,
  getToolsByTier,
  getAllCategories,
  getCategory,
  getCategoryTools,
  getCategoryGuides,
  getAllGuides,
  getGuidesByIcp,
  getAllComparisons,
  getComparison,
  getAllPosts,
  getLatestPosts,
  overallRating,
  breadcrumbFor,
  internalLinksFor,
  updatedBadge,
} from "../src/lib/data-utils";
import { getAffiliateLink, affiliateLinks } from "../src/data/links";
import { homeConfig } from "../src/data/home";
import type {
  ToolProfile,
  Comparison,
  CategoryHub,
  Guide,
  BlogPost,
} from "../src/lib/types";
import type { RatingBreakdown } from "../src/data/taxonomy";

const jasper: ToolProfile = {
  title: "Jasper",
  slug: "jasper",
  description: "Jasper review 2026.",
  category: "ai-writing-tools",
  tags: ["solo-consultant", "small-agency"],
  tagline: "AI copywriting assistant.",
  rating: 4.6,
  ratingBreakdown: { ease: 4.5, power: 4.8, value: 4.2 },
  pricingFrom: 39,
  pricingTier: "paid",
  plans: [],
  hasFreeTrial: true,
  affiliateProgram: "recurring",
  affiliateKey: "jasper",
  featured: true,
  ratingBand: "editor-pick",
  updated: "2026-07-28",
  pros: ["a"],
  cons: ["b"],
  similarTools: ["copy-ai", "writesonic"],
  faq: [],
};

const copyAi: ToolProfile = {
  ...jasper,
  title: "Copy.ai",
  slug: "copy-ai",
  ratingBreakdown: { ease: 4.6, power: 4.3, value: 4.4 },
  pricingFrom: 36,
  similarTools: ["jasper"],
  featured: true,
};

const writesonic: ToolProfile = {
  ...jasper,
  title: "Writesonic",
  slug: "writesonic",
  pricingFrom: 0,
  pricingTier: "freemium",
  featured: false,
  ratingBand: "budget",
};

const tools = [jasper, copyAi, writesonic];

const categories: CategoryHub[] = [
  {
    title: "Best AI Writing Tools (2026)",
    slug: "ai-writing-tools",
    description: "desc",
    label: "AI Writing Tools",
    intro: "intro",
    updated: "2026-07-28",
    editorRanking: ["jasper", "copy-ai", "writesonic"],
    faq: [],
  },
];

const comparisons: Comparison[] = [
  {
    title: "Jasper vs Copy.ai",
    slug: "jasper-vs-copy-ai",
    description: "desc",
    toolA: "jasper",
    toolB: "copy-ai",
    verdict: "v",
    specTable: [],
    updated: "2026-07-28",
    faq: [],
  },
];

const guides: Guide[] = [
  {
    title: "Best AI Tools for Solo Consultants",
    slug: "best-ai-tools-for-solo-consultants",
    description: "desc",
    icp: "solo-consultant",
    intro: "intro",
    tldr: [],
    tools: ["jasper", "copy-ai"],
    updated: "2026-07-28",
    faq: [],
  },
];

const posts: BlogPost[] = [
  {
    title: "How We Test",
    slug: "how-we-test",
    description: "desc",
    category: "ai-writing-tools",
    author: "Editors",
    pubDate: "2026-07-20",
    tags: [],
    faq: [],
  },
  {
    title: "Newer Post",
    slug: "newer-post",
    description: "desc",
    author: "Editors",
    pubDate: "2026-07-25",
    tags: [],
    faq: [],
  },
];

describe("§4.1 Tools", () => {
  it("getAllTools returns every tool", () => {
    expect(getAllTools(tools)).toHaveLength(3);
  });
  it("getTool finds by slug", () => {
    expect(getTool(tools, "jasper")?.title).toBe("Jasper");
    expect(getTool(tools, "nope")).toBeUndefined();
  });
  it("getToolsByCategory filters", () => {
    expect(getToolsByCategory(tools, "ai-writing-tools")).toHaveLength(3);
  });
  it("getFeaturedTools respects flag and limit", () => {
    expect(getFeaturedTools(tools)).toHaveLength(2);
    expect(getFeaturedTools(tools, 1)).toHaveLength(1);
  });
  it("getRelatedTools follows similarTools + cap", () => {
    const rel = getRelatedTools(tools, "jasper", 1);
    expect(rel).toHaveLength(1);
    expect(rel[0].slug).toBe("copy-ai");
  });
  it("getComparisonsForTool matches both sides", () => {
    expect(getComparisonsForTool(comparisons, "jasper")[0].slug).toBe(
      "jasper-vs-copy-ai",
    );
    expect(getComparisonsForTool(comparisons, "copy-ai")).toHaveLength(1);
  });
  it("getToolsByIcp + getToolsByTier filter", () => {
    expect(getToolsByIcp(tools, "solo-consultant")).toHaveLength(3);
    expect(getToolsByTier(tools, "freemium")).toHaveLength(1);
    expect(getToolsByTier(tools, "free")).toHaveLength(0);
  });
});

describe("§4.2 Categories / Guides / Blog / Compare", () => {
  it("getAllCategories + getCategory", () => {
    expect(getAllCategories(categories)).toHaveLength(1);
    expect(getCategory(categories, "ai-writing-tools")?.label).toBe(
      "AI Writing Tools",
    );
  });
  it("getCategoryTools orders by editorRanking then rating", () => {
    const ordered = getCategoryTools(categories, tools, "ai-writing-tools").map(
      (t) => t.slug,
    );
    expect(ordered[0]).toBe("jasper");
    expect(ordered).toEqual(["jasper", "copy-ai", "writesonic"]);
  });
  it("getCategoryGuides matches tools in category", () => {
    expect(
      getCategoryGuides(categories, guides, tools, "ai-writing-tools")[0].slug,
    ).toBe("best-ai-tools-for-solo-consultants");
  });
  it("getAllGuides + getGuidesByIcp", () => {
    expect(getAllGuides(guides)).toHaveLength(1);
    expect(getGuidesByIcp(guides, "solo-consultant")).toHaveLength(1);
    expect(getGuidesByIcp(guides, "student")).toHaveLength(0);
  });
  it("getAllComparisons + getComparison", () => {
    expect(getAllComparisons(comparisons)).toHaveLength(1);
    expect(getComparison(comparisons, "jasper-vs-copy-ai")?.verdict).toBe("v");
  });
  it("getAllPosts + getLatestPosts sort by date desc", () => {
    const all = getAllPosts(posts);
    expect(all[0].slug).toBe("newer-post");
    expect(getLatestPosts(posts, 1)[0].slug).toBe("newer-post");
  });
});

describe("§4.3 Derived", () => {
  it("overallRating averages the breakdown to 1dp", () => {
    const bd: RatingBreakdown = { ease: 4.5, power: 4.8, value: 4.2 };
    expect(overallRating(bd)).toBe(4.5);
  });
  it("breadcrumbFor builds Home + segments", () => {
    const crumbs = breadcrumbFor("/tools/jasper");
    expect(crumbs[0]).toEqual({ label: "Home", href: "/" });
    expect(crumbs[crumbs.length - 1]).toEqual({
      label: "Jasper",
      href: "/tools/jasper",
    });
  });
  it("internalLinksFor combines category + comparisons + similar", () => {
    const links = internalLinksFor(jasper, comparisons, (s) =>
      getTool(tools, s),
    );
    const hrefs = links.map((l) => l.href);
    expect(hrefs).toContain("/categories/ai-writing-tools");
    expect(hrefs).toContain("/compare/jasper-vs-copy-ai");
    expect(hrefs).toContain("/tools/copy-ai");
  });
  it("updatedBadge formats ISO date", () => {
    expect(updatedBadge("2026-07-28")).toBe("Updated 2026-07-28");
  });
});

describe("§3.2 Affiliate links", () => {
  it("returns real link for known key", () => {
    const link = getAffiliateLink("jasper");
    expect(link.label).toBe("Try Jasper Free");
  });
  it("falls back to safe placeholder for unknown key", () => {
    const link = getAffiliateLink("does-not-exist");
    expect(link.url).toBe("#");
    expect(link.label).toBe("Visit site");
  });
  it("empty url becomes placeholder so build never breaks", () => {
    // jasper.url is '' in fixtures → safe '#'
    expect(getAffiliateLink("jasper").url).toBe("#");
    expect(affiliateLinks.jasper.url).toBe("");
  });
  it("home config editorPicks are valid tool slugs", () => {
    for (const slug of homeConfig.editorPicks) {
      expect(
        tools.some((t) => t.slug === slug) || affiliateLinks[slug],
      ).toBeTruthy();
    }
  });
});
