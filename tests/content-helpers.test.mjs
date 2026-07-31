// tests/content-helpers.test.mjs
// Unit tests for the spec §4.3 derived helpers + affiliate registry. These are
// pure functions; the collection-backed content API (getAllTools etc.) is
// exercised by `astro check` + the sample build, not here.

import { describe, it, expect } from "vitest";
import {
  overallRating,
  breadcrumbFor,
  internalLinksFor,
} from "../src/lib/data-utils.ts";
import { getAffiliateLink, affiliateLinks } from "../src/data/links.ts";

describe("overallRating (spec §4.3)", () => {
  it("averages ease/power/value to 1 decimal", () => {
    expect(overallRating({ ease: 4.5, power: 4.8, value: 4.2 })).toBe(4.5);
  });
  it("rounds correctly", () => {
    expect(overallRating({ ease: 4, power: 4, value: 4.1 })).toBe(4.0);
  });
});

describe("getAffiliateLink (spec §3.2)", () => {
  it('returns the registered link and falls back to "#" placeholder when url empty', () => {
    const l = getAffiliateLink("jasper");
    expect(l.key).toBe("jasper");
    expect(l.program).toBe("recurring");
    expect(l.url).toBe("#"); // placeholder mode: empty url -> '#'
    expect(l.label).toBe("Try Jasper Free");
    // raw registry keeps the empty url (swap point)
    expect(affiliateLinks.jasper.url).toBe("");
  });
  it("falls back gracefully for unknown keys", () => {
    const l = getAffiliateLink("does-not-exist");
    expect(l.url).toBe("#");
    expect(l.label).toBe("Visit site");
  });
  it("registry includes all seeded tools", () => {
    for (const k of ["jasper", "copy-ai", "midjourney", "writesonic", "rytr"]) {
      expect(affiliateLinks[k]).toBeDefined();
    }
  });
});

describe("breadcrumbFor (spec §4.3)", () => {
  it("builds Home + section + current from a route string", () => {
    const c = breadcrumbFor("/tools/jasper");
    expect(c).toEqual([
      { label: "Home", href: "/" },
      { label: "Tools", href: "/tools" },
      { label: "Jasper", href: "/tools/jasper" },
    ]);
  });
});

describe("internalLinksFor (spec §4.3, DESIGN §4.4)", () => {
  it("links category + comparisons + similar tools", () => {
    const tool = {
      slug: "jasper",
      category: "ai-writing-tools",
      similarTools: ["copy-ai", "rytr"],
    };
    const comparisons = [
      {
        title: "Jasper vs Copy.ai",
        slug: "jasper-vs-copy-ai",
        toolA: "jasper",
        toolB: "copy-ai",
      },
    ];
    const toolBySlug = (s) =>
      s === "copy-ai" || s === "rytr"
        ? { title: s, slug: s, category: "ai-writing-tools", similarTools: [] }
        : undefined;
    const links = internalLinksFor(tool, comparisons, toolBySlug);
    const hrefs = links.map((l) => l.href);
    expect(hrefs).toContain("/categories/ai-writing-tools");
    expect(hrefs).toContain("/compare/jasper-vs-copy-ai");
    expect(hrefs).toContain("/tools/copy-ai");
    expect(hrefs).toContain("/tools/rytr");
  });
});
