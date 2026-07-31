// Astro-facing content API. Loads the Git-CMS collections once and exposes the
// §4 contract functions the frontend (.astro pages/components) calls. Every
// query delegates to the pure, unit-tested logic in ./data-utils.
//
// `data-utils` is intentionally framework-agnostic so the same query behavior
// is covered by vitest without an Astro build. This file is the thin binding.
//
// Naming: the pure helpers imported from ./data-utils have the consumer-facing
// names (getAllTools, getTool, ...). The async collection-backed wrappers here
// use a private `_q` prefix, and we re-export the consumer-facing names so the
// .astro pages can import a single, flat, async API.
import { getCollection, type CollectionEntry } from "astro:content";
import {
  getAllTools as _getAllTools,
  getTool as _getTool,
  getToolsByCategory as _getToolsByCategory,
  getFeaturedTools as _getFeaturedTools,
  getRelatedTools as _getRelatedTools,
  getComparisonsForTool as _getComparisonsForTool,
  getToolsByIcp as _getToolsByIcp,
  getToolsByTier as _getToolsByTier,
  getAllCategories as _getAllCategories,
  getCategory as _getCategory,
  getCategoryTools as _getCategoryTools,
  getCategoryGuides as _getCategoryGuides,
  getAllGuides as _getAllGuides,
  getGuidesByIcp as _getGuidesByIcp,
  getAllComparisons as _getAllComparisons,
  getComparison as _getComparison,
  getAllPosts as _getAllPosts,
  getLatestPosts as _getLatestPosts,
  overallRating,
  breadcrumbFor,
  internalLinksFor,
  updatedBadge,
} from "./data-utils";
import type {
  ToolProfile,
  CategoryHub,
  Comparison,
  Guide,
  BlogPost,
} from "./types";
import { getHomeConfig } from "../data/home";
import type { CategorySlug, IcpTag, PricingTier } from "../data/taxonomy";

// Resolve a collection entry to its frontmatter-derived shape (drop the body),
// and re-attach the `slug` (Astro stores it on the entry, not in `data`, because
// the frontmatter `slug` field is reserved for URL generation).
function toolData(e: CollectionEntry<"tools">): ToolProfile {
  return { ...(e.data as ToolProfile), slug: e.slug };
}
function catData(e: CollectionEntry<"categories">): CategoryHub {
  return { ...(e.data as CategoryHub), slug: e.slug as CategorySlug };
}
function cmpData(e: CollectionEntry<"compare">): Comparison {
  return { ...(e.data as Comparison), slug: e.slug };
}
function guideData(e: CollectionEntry<"guides">): Guide {
  return { ...(e.data as Guide), slug: e.slug };
}
function blogData(e: CollectionEntry<"blog">): BlogPost {
  return { ...(e.data as BlogPost), slug: e.slug };
}

// ── cached loads ──
let _tools: ToolProfile[] | null = null;
let _cats: CategoryHub[] | null = null;
let _cmps: Comparison[] | null = null;
let _guides: Guide[] | null = null;
let _posts: BlogPost[] | null = null;

async function tools(): Promise<ToolProfile[]> {
  if (!_tools) _tools = (await getCollection("tools")).map(toolData);
  return _tools;
}
async function cats(): Promise<CategoryHub[]> {
  if (!_cats) _cats = (await getCollection("categories")).map(catData);
  return _cats;
}
async function cmps(): Promise<Comparison[]> {
  if (!_cmps) _cmps = (await getCollection("compare")).map(cmpData);
  return _cmps;
}
async function guides(): Promise<Guide[]> {
  if (!_guides) _guides = (await getCollection("guides")).map(guideData);
  return _guides;
}
async function posts(): Promise<BlogPost[]> {
  if (!_posts) _posts = (await getCollection("blog")).map(blogData);
  return _posts;
}

// ── 4.1 Tools ──
export async function _qGetAllTools() {
  return _getAllTools(await tools());
}
export async function _qGetTool(slug: string) {
  return _getTool(await tools(), slug);
}
export async function _qGetToolsByCategory(cat: CategorySlug) {
  return _getToolsByCategory(await tools(), cat);
}
export async function _qGetFeaturedTools(limit?: number) {
  return _getFeaturedTools(await tools(), limit);
}
export async function _qGetRelatedTools(slug: string, n = 3) {
  return _getRelatedTools(await tools(), slug, n);
}
export async function _qGetComparisonsForTool(slug: string) {
  return _getComparisonsForTool(await cmps(), slug);
}
export async function _qGetToolsByIcp(tag: IcpTag) {
  return _getToolsByIcp(await tools(), tag);
}
export async function _qGetToolsByTier(tier: PricingTier) {
  return _getToolsByTier(await tools(), tier);
}

// ── 4.2 ──
export async function _qGetAllCategories() {
  return _getAllCategories(await cats());
}
export async function _qGetCategory(slug: CategorySlug) {
  return _getCategory(await cats(), slug);
}
export async function _qGetCategoryTools(slug: CategorySlug) {
  return _getCategoryTools(await cats(), await tools(), slug);
}
export async function _qGetCategoryGuides(slug: CategorySlug) {
  return _getCategoryGuides(await cats(), await guides(), await tools(), slug);
}
export async function _qGetAllGuides() {
  return _getAllGuides(await guides());
}
export async function _qGetComparison(slug: string) {
  return _getComparison(await cmps(), slug);
}
export async function _qGetAllComparisons() {
  return _getAllComparisons(await cmps());
}
export async function _qGetAllPosts() {
  return _getAllPosts(await posts());
}
export async function _qGetLatestPosts(n: number) {
  return _getLatestPosts(await posts(), n);
}

// ── 4.3 derived (re-exported so pages import from one module) ──
export { overallRating, breadcrumbFor, internalLinksFor, updatedBadge };

// ── homepage config ──
export async function getHome() {
  return getHomeConfig();
}

// ── Flat async aliases consumed by the .astro pages ──
export const getAllTools = _qGetAllTools;
export const getTool = _qGetTool;
export const getToolsByCategory = _qGetToolsByCategory;
export const getFeaturedTools = _qGetFeaturedTools;
export const getRelatedTools = _qGetRelatedTools;
export const getComparisonsForTool = _qGetComparisonsForTool;
export const getToolsByIcp = _qGetToolsByIcp;
export const getToolsByTier = _qGetToolsByTier;
export const getAllCategories = _qGetAllCategories;
export const getCategory = _qGetCategory;
export const getCategoryTools = _qGetCategoryTools;
export const getCategoryGuides = _qGetCategoryGuides;
export const getAllGuides = _qGetAllGuides;
export const getGuide = async (slug: string) =>
  (await guides()).find((g) => g.slug === slug);
export const getGuidesByIcp = async (tag: IcpTag) =>
  _getGuidesByIcp(await guides(), tag);
export const getAllComparisons = _qGetAllComparisons;
export const getComparison = _qGetComparison;
export const getAllPosts = _qGetAllPosts;
export const getPost = async (slug: string) =>
  (await posts()).find((p) => p.slug === slug);
export const getLatestPosts = _qGetLatestPosts;
