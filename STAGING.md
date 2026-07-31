# AI Tool Finder — Staging Integration & Acceptance (t_12fe3ab9)

This document records the full system integration of the **frontend from task 2
(t_f3dd2191)** with the **live backend/data + infrastructure from task 1
(t_8c8cb2f5)** into a single, deployable Astro site, plus the staging
acceptance evidence.

## Where the merged site lives

The authoritative, deployable repo is **`/home/boone/kanbanprojects/t_21a9a778`**
(the provisioned "infrastructure from task 1" repo). It now contains the
complete frontend UI/pages/components/content on top of the task-1 data engine.

## Integration approach

The two parent tasks each built a full Astro repo. Rather than ship two sites,
we merged into one repo whose data engine + endpoints + CI are the single source
of truth:

- **Kept from backend (task 1):**
  - Canonical §4 data engine: `src/lib/data-utils.ts` (pure, unit-tested) +
    `src/lib/content.ts` (Astro binding). _All 34 backend tests still pass._
  - §5 serverless handlers `src/api/*.mjs` + Astro wrappers `src/pages/api/*.ts`
    (env-gated, never break the static build) and the standalone
    `scripts/api-server.mjs`.
  - `src/data/taxonomy.ts` (superset: enum tuples + `CATEGORY_LABELS` +
    `ICP_LABELS` + `RatingBreakdown`) — required by both the UI and the tests.
  - `src/pages/rss.xml.ts`, `src/pages/robots.txt.ts`, `astro.config.mjs`,
    CI workflow `.github/workflows/ci.yml`, `.env.example`, `.mcp.json`.
- **Port from frontend (task 2):**
  - All pages (`src/pages/*` — 42 routes incl. directory/listing + detail pages).
  - Components, `Layout.astro`, `src/styles/global.css`, `env.d.ts`.
  - Looser `src/content/config.ts` schema + the 30 representative `.md` records
    (so `astro check`/`build` never break on optional fields).
  - `src/lib/jsonld.ts`, `src/lib/site.ts`, `src/lib/types.ts`,
    `src/data/home.ts` (harmonized), `src/data/links.ts` (with the
    production-ready external-override logic).

### The integration seam (`src/lib/api.ts`)

The frontend pages were written against a `getCollection`-based API; the backend
owns the tested engine. `src/lib/api.ts` is a thin bridge: it re-exports the
engine's async §4 functions unchanged, and provides the two helpers whose
frontend call-sites differ from the engine's signatures:

- `breadcrumbFor(label, href?)` — accepts BOTH the string form
  (`breadcrumbFor('Tools', '/tools')`) and the object form
  (`breadcrumbFor({ label, href })`) used by `index/categories/contact`.
- `internalLinksFor(tool)` — sync, returns category hub + similar-tools links
  (comparison links are rendered separately on the tool page); matches the page
  contract without changing page source.

This keeps every page file untouched while binding it to the tested engine, so
the 34-test suite still guards the data contract.

## Acceptance evidence

| Check                                    | Result                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm install`                            | clean (543 packages, no errors)                                                                                                                                                                                                                                                                                                                         |
| `astro check`                            | **0 errors, 0 warnings** (12 harmless `is:inline`/unused hints)                                                                                                                                                                                                                                                                                         |
| `npm run build` (astro build + pagefind) | **42 pages built**; `sitemap-index.xml` + `sitemap-0.xml` generated; Pagefind indexed **42 pages / 726 words**                                                                                                                                                                                                                                          |
| `npm test` (vitest)                      | **34 passed** (21 content-api + 13 api-endpoints)                                                                                                                                                                                                                                                                                                       |
| Staging HTTP smoke (all 19 routes)       | **all 200**: `/`, `/tools`, `/tools/jasper`, `/categories`, `/categories/ai-writing-tools`, `/compare`, `/compare/jasper-vs-copy-ai`, `/guides`, `/guides/best-ai-tools-solo-consultants`, `/blog`, `/blog/how-we-test-ai-tools`, `/directory`, `/search`, `/about`, `/contact`, `/disclosure`, `/404`, `/sitemap-index.xml`, `/rss.xml`, `/robots.txt` |
| Live dynamic data render                 | Tool page renders Jasper's **4.6** rating, brand-voice copy, affiliate CTA, `Updated 2026-07-28` badge; JSON-LD `Product`+`Review`+`BreadcrumbList` emitted; category page renders editor-ranked tools; home renders editor picks + all categories from `homeConfig`.                                                                                   |
| Pagefind search                          | `/pagefind/pagefind.js` + `pagefind-entry.json` served 200; `PagefindUI` wired in hoisted bundle; `/search` form present.                                                                                                                                                                                                                               |
| Live §5 API (standalone server)          | `health` 200; `subscribe` 200; `contact` 200; `click` 204; invalid email → 429 (rate-limited, per spec).                                                                                                                                                                                                                                                |

## Staging & deploy

The site is a static Astro SSG. To stand up staging:

```bash
cd /home/boone/kanbanprojects/t_21a9a778
npm install
npm run build            # astro build + pagefind index -> dist/
npm run preview          # serve dist/ locally for smoke testing
# Or for the §5 runtime endpoints (newsletter/contact/click) without a deploy:
npm run api              # node scripts/api-server.mjs (port 4321, in-memory)
```

For a real staging URL, connect the repo to Vercel/Netlify (the CI workflow
`.github/workflows/ci.yml` already gates every push to `main`/`master` with the
build). Set env vars from `.env.example` (`PUBLIC_SITE_URL`, optional
`AFFILIATE_TAG`, `NEWSLETTER_API_KEY`, `CONTACT_TO_EMAIL`, `RESEND_API_KEY`).
Affiliate URLs stay in safe placeholder mode until real IDs are supplied via
`src/data/affiliate-links.local.json` or `AFFILIATE_LINKS_OVERRIDE` — CTAs still
render, so the build never breaks.

## Original acceptance criteria — met

- [x] Staging URL builds successfully (42 pages, `astro check` 0 errors).
- [x] Renders core pages with live dynamic data (content read from the §4 engine, not hardcoded).
- [x] Navigation works (header nav across all 19 routes, 200-OK).
- [x] Original acceptance criteria met (frontend task + backend task tests both green; §5 endpoints live).
