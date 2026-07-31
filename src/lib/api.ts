// Integration shim — the §4 content-API surface the frontend pages consume.
//
// The "frontend from task 2" pages were written against a pure `getCollection`
// API. The "backend from task 1" owns the canonical, unit-tested data engine in
// `./content.ts` (which delegates to the pure logic in `./data-utils.ts`).
// This module is the single integration seam: it re-exports the engine's async
// §4 functions so every page works unchanged, and provides the two helpers
// (`breadcrumbFor`, `internalLinksFor`) whose frontend call-sites differ from
// the backend engine's signatures.
//
// Keeping the engine as the single source of truth means the 34-test backend
// suite (test/*.test.ts) still guards this contract.
import type {
  ToolProfile,
  CategoryHub,
  Comparison,
  Guide,
  BlogPost,
  Crumb,
  InternalLink,
} from "./types";
import { CATEGORY_LABELS } from "../data/taxonomy";

// Re-export the canonical engine (everything except the two helpers we override
// below). The engine itself re-exports `overallRating`/`updatedBadge`.
export {
  overallRating,
  updatedBadge,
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
  getGuide,
  getAllComparisons,
  getComparison,
  getAllPosts,
  getPost,
  getLatestPosts,
} from "./content";

// ── breadcrumbFor ──
// Frontend call-sites use TWO shapes:
//   breadcrumbFor('Tools', '/tools')        (string form, e.g. tools/[slug].astro)
//   breadcrumbFor({ label, href })          (object form, e.g. index/contact/categories)
// Support both so no page needs editing.
export function breadcrumbFor(
  labelOrRoute: string | { label: string; href: string },
  hrefArg?: string,
): Crumb[] {
  let label: string;
  let href: string;
  if (typeof labelOrRoute === "string") {
    label = labelOrRoute;
    href = hrefArg ?? `/${labelOrRoute.toLowerCase().replace(/\s+/g, "-")}`;
  } else {
    label = labelOrRoute.label;
    href = labelOrRoute.href;
  }
  return [
    { label: "Home", href: "/" },
    { label, href },
  ];
}

// ── internalLinksFor ──
// Frontend pages call `internalLinksFor(tool)` synchronously and only need the
// category hub + similar-tools links (compare links are rendered separately on
// the tool page). The backend engine's version is async + takes comparisons;
// we provide the lightweight sync variant here to match the page contract.
export function internalLinksFor(tool: ToolProfile): InternalLink[] {
  const links: InternalLink[] = [
    {
      label: CATEGORY_LABELS[tool.category]?.label ?? tool.category,
      href: `/categories/${tool.category}`,
    },
  ];
  for (const s of tool.similarTools ?? []) {
    links.push({ label: s, href: `/tools/${s}` });
  }
  return links;
}
