// Pure, framework-agnostic implementation of the §4 content API + derived
// helpers. These functions operate on plain arrays of resolved content items
// (the shapes in ./types), so they are unit-tested directly in vitest without
// needing Astro's build pipeline. The Astro wrapper (./content.ts) loads the
// collections and delegates every query here.
import type {
  ToolProfile,
  CategoryHub,
  Comparison,
  Guide,
  BlogPost,
  Crumb,
  InternalLink,
} from "./types";
import type {
  CategorySlug,
  IcpTag,
  PricingTier,
  RatingBreakdown,
  Rating,
} from "../data/taxonomy";
import { CATEGORY_LABELS } from "../data/taxonomy";

// ── 4.3 Derived / computed ──

/** overallRating = (ease+power+value)/3 rounded to 1 decimal. Single source. */
export function overallRating(breakdown: RatingBreakdown): Rating {
  const sum = breakdown.ease + breakdown.power + breakdown.value;
  return Math.round((sum / 3) * 10) / 10;
}

/** Derive the "Updated [date]" badge label from an ISO date string. */
export function updatedBadge(iso: string): string {
  return `Updated ${iso.slice(0, 10)}`;
}

/**
 * Breadcrumb trail for a route. Used by the header nav and BreadcrumbList JSON-LD.
 * `route` is a path like "/tools/jasper" or "/categories/ai-writing-tools".
 */
export function breadcrumbFor(route: string): Crumb[] {
  const parts = route.split("/").filter(Boolean);
  const crumbs: Crumb[] = [{ label: "Home", href: "/" }];
  let acc = "";
  for (const part of parts) {
    acc += `/${part}`;
    const label = humanizeCrumb(part);
    crumbs.push({ label, href: acc });
  }
  return crumbs;
}

function humanizeCrumb(part: string): string {
  if (part === "tools") return "Tools";
  if (part === "categories") return "Categories";
  if (part === "compare") return "Comparisons";
  if (part === "guides") return "Guides";
  if (part === "blog") return "Blog";
  // slug-ish: try a category label, else title-case
  const asCat = part as CategorySlug;
  if (CATEGORY_LABELS[asCat]) return CATEGORY_LABELS[asCat].label;
  return part
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Internal-link equity logic (DESIGN §4.4): for a tool page, return the
 * category hub + related comparisons + similar tools as a single ordered list.
 */
export function internalLinksFor(
  tool: ToolProfile,
  comparisonsForTool: Comparison[],
  getTool: (slug: string) => ToolProfile | undefined,
): InternalLink[] {
  const links: InternalLink[] = [];
  links.push({
    label: CATEGORY_LABELS[tool.category].label,
    href: `/categories/${tool.category}`,
  });
  for (const c of comparisonsForTool) {
    links.push({ label: c.title, href: `/compare/${c.slug}` });
  }
  for (const slug of tool.similarTools ?? []) {
    const t = getTool(slug);
    if (t) links.push({ label: t.title, href: `/tools/${t.slug}` });
  }
  return links;
}

// ── 4.1 Tools ──

export function getAllTools(tools: ToolProfile[]): ToolProfile[] {
  return tools;
}

export function getTool(
  tools: ToolProfile[],
  slug: string,
): ToolProfile | undefined {
  return tools.find((t) => t.slug === slug);
}

export function getToolsByCategory(
  tools: ToolProfile[],
  cat: CategorySlug,
): ToolProfile[] {
  return tools.filter((t) => t.category === cat);
}

export function getFeaturedTools(
  tools: ToolProfile[],
  limit?: number,
): ToolProfile[] {
  const featured = tools.filter((t) => t.featured);
  return typeof limit === "number" ? featured.slice(0, limit) : featured;
}

/** Related tools from `similarTools`, optionally capped (DESIGN §4.4 rule 2). */
export function getRelatedTools(
  tools: ToolProfile[],
  slug: string,
  n = 3,
): ToolProfile[] {
  const tool = getTool(tools, slug);
  if (!tool) return [];
  const related: ToolProfile[] = [];
  for (const s of tool.similarTools ?? []) {
    const t = getTool(tools, s);
    if (t) related.push(t);
    if (related.length >= n) break;
  }
  return related;
}

/** Comparisons where this tool is toolA or toolB. */
export function getComparisonsForTool(
  comparisons: Comparison[],
  slug: string,
): Comparison[] {
  return comparisons.filter((c) => c.toolA === slug || c.toolB === slug);
}

export function getToolsByIcp(
  tools: ToolProfile[],
  tag: IcpTag,
): ToolProfile[] {
  return tools.filter((t) => (t.tags ?? []).includes(tag));
}

export function getToolsByTier(
  tools: ToolProfile[],
  tier: PricingTier,
): ToolProfile[] {
  return tools.filter((t) => t.pricingTier === tier);
}

// ── 4.2 Categories / Guides / Blog / Compare ──

export function getAllCategories(categories: CategoryHub[]): CategoryHub[] {
  return categories;
}

export function getCategory(
  categories: CategoryHub[],
  slug: CategorySlug,
): CategoryHub | undefined {
  return categories.find((c) => c.slug === slug);
}

/** Tools for a category, ordered by editorRanking then the rest. */
export function getCategoryTools(
  categories: CategoryHub[],
  tools: ToolProfile[],
  slug: CategorySlug,
): ToolProfile[] {
  const cat = getCategory(categories, slug);
  if (!cat) return [];
  const ranked = cat.editorRanking
    .map((s) => getTool(tools, s))
    .filter((t): t is ToolProfile => Boolean(t));
  const rankedSlugs = new Set(cat.editorRanking);
  const rest = tools
    .filter((t) => t.category === slug && !rankedSlugs.has(t.slug))
    .sort((a, b) => b.rating - a.rating);
  return [...ranked, ...rest];
}

/** Guides whose `tools` include a tool from this category. */
export function getCategoryGuides(
  categories: CategoryHub[],
  guides: Guide[],
  tools: ToolProfile[],
  slug: CategorySlug,
): Guide[] {
  const catTools = new Set(getToolsByCategory(tools, slug).map((t) => t.slug));
  void categories;
  return guides.filter((g) => g.tools.some((s) => catTools.has(s)));
}

export function getAllGuides(guides: Guide[]): Guide[] {
  return guides;
}

export function getGuidesByIcp(guides: Guide[], tag: IcpTag): Guide[] {
  return guides.filter((g) => g.icp === tag);
}

export function getAllComparisons(comparisons: Comparison[]): Comparison[] {
  return comparisons;
}

export function getComparison(
  comparisons: Comparison[],
  slug: string,
): Comparison | undefined {
  return comparisons.find((c) => c.slug === slug);
}

/** Blog posts sorted by pubDate desc. */
export function getAllPosts(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => (a.pubDate < b.pubDate ? 1 : -1));
}

export function getLatestPosts(posts: BlogPost[], n: number): BlogPost[] {
  return getAllPosts(posts).slice(0, n);
}
