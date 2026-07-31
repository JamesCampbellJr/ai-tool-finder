# AI Tool Finder — Backend & Data Layer

This document covers the backend/data implementation for the AI Tool Finder
static site (Astro 4, `output: 'static'`). It implements the contract in
`API_AND_DATA_SPEC.md`.

## Architecture

The product is a **static Astro SSG** with a **Git-based CMS** — there is no
runtime database. Therefore:

- **"Database" = the content layer**: Astro content collections
  (`src/content/*`) plus typed config modules (`src/data/*`). These are
  version-controlled, typed (Zod), and validated at build time.
- **"API" = a typed build-time content-access layer**: the §4 functions in
  `src/lib/content.ts` (and the pure logic in `src/lib/data-utils.ts`). The
  frontend calls these inside `.astro` pages/components.
- **Genuinely dynamic operations** (newsletter, contact, click tracking) are
  **opt-in serverless endpoints** (§5), gated behind env vars so the static
  build never breaks.

## Data models (content collections)

Defined in `src/content/config.ts` with Zod schemas:

- `tools` (`src/content/tools/*.mdx`) — ToolProfile
- `categories` (`src/content/categories/*.mdx`) — CategoryHub
- `compare` (`src/content/compare/*.mdx`) — Comparison
- `guides` (`src/content/guides/*.mdx`) — Guide
- `blog` (`src/content/blog/*.mdx`) — BlogPost

> Note: Astro reserves the frontmatter `slug` field for URL generation, so it
> is intentionally **omitted from the Zod schemas**. The content binding
> (`src/lib/content.ts`) re-attaches `entry.slug` onto every resolved record,
> so downstream code reads `.slug` uniformly. ISO date fields (`pubDate`,
> `updated`) are quoted in frontmatter so they stay strings (not `Date`).

## Config modules (`src/data/*`)

- `taxonomy.ts` — category / ICP / pricing enums + `CATEGORY_META` label map.
- `home.ts` — `HomepageConfig` (hero, picks, quick links).
- `links.ts` — `affiliateLinks` registry + `getAffiliateLink(key)`. The single
  swap point for affiliate IDs; returns a safe `#` placeholder when unconfigured.

## Content API (§4 contract)

Pure, framework-agnostic functions live in `src/lib/data-utils.ts` and are
unit-tested in `test/content-api.test.ts`. The Astro wrapper `src/lib/content.ts`
loads collections once (cached) and exposes the async flat API used by pages:

`getAllTools`, `getTool`, `getToolsByCategory`, `getFeaturedTools`,
`getRelatedTools`, `getComparisonsForTool`, `getToolsByIcp`, `getToolsByTier`,
`getAllCategories`, `getCategory`, `getCategoryTools`, `getCategoryGuides`,
`getAllGuides`, `getGuide`, `getAllComparisons`, `getComparison`,
`getAllPosts`, `getPost`, `getLatestPosts`, plus derived helpers
`overallRating`, `breadcrumbFor`, `internalLinksFor`, `updatedBadge`.

## Runtime endpoints (§5, DEFERRED — opt-in serverless)

Pure, transport-agnostic handlers in `src/api/*.mjs` (shared by both the Astro
endpoint wrappers in `src/pages/api/*.ts` and the standalone Node server):

| Method & path         | Purpose             | Success | Errors                                  |
| --------------------- | ------------------- | ------- | --------------------------------------- |
| `POST /api/subscribe` | Newsletter capture  | `200`   | `400` invalid_email, `429` rate_limited |
| `POST /api/contact`   | Contact form        | `200`   | `400` missing/ invalid fields           |
| `POST /api/click`     | Affiliate analytics | `204`   | always 204                              |
| `GET  /api/health`    | Liveness (server)   | `200`   | —                                       |

- **Static build**: the `src/pages/api/*.ts` endpoints set `export const prerender = false`, so on a server deploy they become live functions; on a pure static host they are simply absent and the pages fall back (mailto / Formspark).
- **Standalone server** (no deploy needed to exercise the API):
  ```bash
  node scripts/api-server.mjs            # listens on :4321
  PORT=8080 node scripts/api-server.mjs  # custom port
  ```
  Endpoints use an in-memory store; swap in a real provider (Buttondown /
  Resend) via `NEWSLETTER_API_KEY` / `CONTACT_TO_EMAIL`.

Validation rules: email required + format-checked; subscribe rate-limited at
1 req / 5s / IP; contact message ≤ 2000 chars.

## Auto-generated outputs (§7)

- `/sitemap-index.xml` (+ `sitemap-0.xml`) via `@astrojs/sitemap`.
- `/rss.xml` via `@astrojs/rss` (blog + guides, newest first).
- `/robots.txt` (allows all, points to sitemap).
- Client-side search via `@astrojs/pagefind` on `/search`.

## Tests

```bash
npm test        # vitest run -> test/content-api.test.ts + test/api-endpoints.test.ts
npm run check   # astro check (typed collections + data modules)
npm run build   # astro build (static site -> dist/)
```

- `test/content-api.test.ts` — §4 query logic + §3.2 affiliate helpers (21 tests).
- `test/api-endpoints.test.ts` — §5 runtime handlers (13 tests).
- Supplementary `tests/*.mjs` (parallel suite) cover the same handlers.

## Acceptance status

- [x] 5 content collections defined with Zod schemas (§2).
- [x] `src/data/{home,taxonomy,links}.ts` implemented (§3).
- [x] §4 content-API implemented over collections.
- [x] Jasper sample + supporting fixtures committed.
- [x] §5 serverless stubs present, env-gated, do not break the static build.
- [x] `astro check` passes; build renders home, tool, category, compare, guide, blog.
- [x] Passing automated tests (34 total).
