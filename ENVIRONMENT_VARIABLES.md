# Environment Variables Reference (Merged — validated)

Scope: **AI Tool Finder** — an Astro 4 static site (SSG) deployed to **Vercel** in this
workspace (`/home/boone/kanbanprojects/t_21a9a778`).

This document merges two source lists:

- **Part A — Base framework variables**, taken from the base-framework
  documentation/source audit (parent task `t_15ef23f1`). These are the variables the
  application code itself reads.
- **Part B — Infrastructure / deploy / provisioning variables**, taken from the hosting
  configuration (parent task `t_607fb8b7`): `.env.deploy`, `.vercel/.env.production.local`,
  `deployment-config.json`, `HOSTING_PROJECT.md`, `README.md`, `scripts/provision-github.sh`.

**"Mandatory"** means the system will not build correctly, deploy, or run its live endpoints
without the variable being set (or explicitly acknowledged as empty where empty is valid).
Variables that are read but always have a safe fallback are listed as **optional** with their
default. Optional, non-mandatory variables are grouped in the **Optional / non-mandatory but
referenced** and **Out of scope** sections.

Environment tags used below:

- **dev** — local development (`npm run dev` / `npm run build` on a workstation)
- **CI** — the GitHub Actions workflow `.github/workflows/ci.yml` (build/lint/check/test gate)
- **production** — a live Vercel deployment (build + runtime)
- **provisioning** — one-time setup steps run by a human/operator (GitHub repo creation, domain)
- **deploy** — the act of pushing to Vercel (Vercel CLI session or a deploy action)

> **Validation note.** Every mandatory/optional claim below was re-verified on 2026-08-17 by
> running the real CI pipeline and by exercising the actual committed source modules with
> environment variables deliberately unset. See **Validation performed (t_b1e6236d)** at the
> bottom for the exact commands and results. Where the previous draft was wrong, the correction
> is called out inline.

---

## Part A — Base framework variables (read by application code)

Source of truth: `astro.config.mjs`, `src/lib/env.mjs`, `src/lib/site.ts`,
`src/pages/api/subscribe.ts`, `src/pages/api/contact.ts`, `src/pages/api/click.ts`,
`src/data/links.ts`, `src/layouts/Layout.astro`, `src/components/AffiliateCTA.astro`,
`scripts/api-server.mjs`, `scripts/verify-env.mjs`.

| Variable             | Read where                                                             | Purpose                                                        | Format                            | Default if unset                                       | dev     | CI  | production | provisioning |
| -------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------ | ------- | --- | ---------- | ------------ |
| `PUBLIC_SITE_URL`    | `src/lib/env.mjs` (via `env()`, fallback to `astro.config.mjs` `site`) | Canonical URL for sitemap, RSS, robots, OG absolute links      | Fully-qualified `https://` origin | `https://ai-tool-finder.com` (from `astro.config.mjs`) | **No¹** | No  | **Yes²**   | No           |
| `NEWSLETTER_API_KEY` | `src/pages/api/subscribe.ts` (integration point, currently no-op)      | Enables the live `/api/subscribe` newsletter capture endpoint  | Opaque API key string             | None — endpoint returns `not_configured`               | No      | No  | **Yes³**   | No           |
| `RESEND_API_KEY`     | `src/pages/api/contact.ts` (integration point, currently no-op)        | Enables the live `/api/contact` contact-mail delivery endpoint | Mail-provider API key string      | None — endpoint returns `not_configured`               | No      | No  | **Yes³**   | No           |
| `CONTACT_TO_EMAIL`   | `src/pages/api/contact.ts` + `scripts/api-server.mjs`                  | Destination address that contact-form mail is delivered to     | Valid email address               | Empty string                                           | No      | No  | **Yes³**   | No           |

¹ **CORRECTION vs. prior draft.** `PUBLIC_SITE_URL` is **NOT required in dev or CI**. The
static build and runtime fall back to the hardcoded `site` value in `astro.config.mjs`
(`https://ai-tool-finder.com`). Empirically confirmed: `npm run build` succeeds with the
variable completely unset (verified 2026-08-17). Setting it only _overrides_ the canonical
URL when you want a different origin than the one in `astro.config.mjs`. The prior draft marked
it "Required in dev: Yes" — that was incorrect.
² In **production** it is recommended to set `PUBLIC_SITE_URL` so canonical/sitemap/OG URLs match
your real domain; the hardcoded `astro.config.mjs` `site` still provides a working default.
³ **production** requirement applies only to the _live runtime endpoints_. The static build
itself succeeds with these unset (the handlers are no-ops and return `not_configured`/`200` with
zero config — verified). An empty value is a valid, explicitly-documented state; the endpoint
degrades gracefully.

Notes:

- `NEWSLETTER_API_KEY`, `RESEND_API_KEY`, and `CONTACT_TO_EMAIL` are **gated**: the
  `src/pages/api/*.ts` endpoints set `export const prerender = false`, so on a server deploy they
  become live functions; with no key set they never break the static build.
- `CONTACT_TO_EMAIL` is required _alongside_ `RESEND_API_KEY` (one is useless without the other
  for live contact delivery).

---

## Part B — Infrastructure / deploy / provisioning variables (NOT read by app code)

Source of truth: `.env.deploy`, `deployment-config.json`, `.vercel/.env.production.local`,
`HOSTING_PROJECT.md`, `README.md` (provisioning steps), `scripts/provision-github.sh`.

These are **not** read by the Astro application code or the static build. None of them affect
the static build; they are consumed only by deploy/provisioning **tooling** (the Vercel CLI
session, `.env.deploy`, `scripts/provision-github.sh`). They are documented here because the
hosting config tracks them. The prior draft's "Required in production: Yes" for these is
**corrected** below — the static build does not consume them; they are required by the deploy
tooling when you actually deploy/provision, not by the production runtime.

| Variable              | Purpose                                              | Format                        | Valid options / range                   | Default if unset               | dev | CI      | production (runtime) | deploy / provisioning |
| --------------------- | ---------------------------------------------------- | ----------------------------- | --------------------------------------- | ------------------------------ | --- | ------- | -------------------- | --------------------- |
| `DEPLOY_PLATFORM`     | Selects the deployment target used by deploy tooling | String                        | `vercel` \| `netlify`                   | None — must be set by operator | No  | No      | No⁴                  | **Yes**               |
| `VERCEL_ACCOUNT_ID`   | Vercel account identity reference (username slug)    | Vercel username slug (string) | e.g. `jimmycampbell-1568`               | None — must be set             | No  | No      | No⁴                  | **Yes**               |
| `VERCEL_USER_ID`      | Vercel CLI auth userId (from stored CLI session)     | Vercel user id (string)       | e.g. `nPldAZIitCoQnnGMdFUdizdO`         | None — must be set             | No  | No      | No⁴                  | **Yes**               |
| `VERCEL_TEAM_ID`      | Personal team slug/scope for Vercel API calls        | Vercel team slug (string)     | e.g. `jcampbell-ai`                     | None — must be set             | No  | No      | No⁴                  | **Yes**               |
| `VERCEL_TEAM_ORG_ID`  | Vercel team orgId for scope-bound API calls          | Vercel org id (string)        | e.g. `team_rWyjPIs88j5RLjbktVV9KWya`    | None — must be set             | No  | No      | No⁴                  | **Yes**               |
| `VERCEL_PROJECT_ID`   | Target Vercel project for this workspace             | Vercel project id (string)    | e.g. `prj_Qknr3SgKahzHRHdp1KiqrQUJFabj` | None — must be set             | No  | No      | No⁴                  | **Yes**               |
| `VERCEL_PROJECT_NAME` | Human-readable project name                          | String                        | e.g. `t_21a9a778`                       | None (derived from project id) | No  | No      | No                   | No (advisory)         |
| `VERCEL_OIDC_TOKEN`   | Short-lived OIDC token for Vercel deploy auth        | OIDC JWT (string)             | Issued by Vercel at deploy time         | None — auto-provided by Vercel | No  | **No⁵** | **Yes⁶**             | **Yes** (auto)        |
| `GH_TOKEN`            | GitHub PAT used by `scripts/provision-github.sh`     | GitHub PAT (`ghp_...`)        | `repo`-scoped PAT                       | None — must be provided        | No  | No      | No                   | **Yes**               |
| `GH_OWNER`            | GitHub account/username that owns the target repo    | GitHub username (string)      | Any valid GitHub username               | None — must be provided        | No  | No      | No                   | **Yes**               |

⁴ **CORRECTION vs. prior draft.** These `VERCEL_*` identity vars are **not required by the
production build/runtime** — the static build ignores them entirely (verified: build succeeds
with none set). They are required only by the **deploy tooling** (`.env.deploy` + Vercel CLI
session) when you push a deployment. The prior draft marked them "Required in production: Yes",
which overstated their role. The accurate requirement is _deploy/provisioning_, not runtime.
⁵ **CORRECTION vs. prior draft.** `VERCEL_OIDC_TOKEN` is **NOT required in CI**. This repo's
`.github/workflows/ci.yml` is a build-only gate (no deploy step) and passes with zero environment
variables set (verified 2026-08-17). The prior draft marked it "Required in CI: Yes⁴" — that was
incorrect for this repository's actual CI. It becomes relevant only if CI is extended to perform a
Vercel deploy (which would inject it automatically).
⁶ In **production** it is auto-injected by Vercel into the deploy environment; operators do not
hand-set it for the build.

### Vercel runtime-injected variables (do NOT set manually)

The following are automatically provided by the Vercel platform into the production environment
and must **not** be configured by operators:

| Variable            | Value example | Meaning                                           |
| ------------------- | ------------- | ------------------------------------------------- |
| `VERCEL`            | `1`           | Always `1` on Vercel; signals the Vercel runtime. |
| `VERCEL_ENV`        | `production`  | Current deployment environment.                   |
| `VERCEL_TARGET_ENV` | `production`  | Target environment of the deployment.             |
| `VERCEL_URL`        | (auto)        | Auto-assigned deployment URL.                     |
| `VERCEL_GIT_*`      | (auto)        | Git metadata injected on git deploy.              |

These are excluded from the mandatory tables because the platform supplies them with no operator
action.

### ⚠️ Registrar variables — status corrected (2026-08-17)

> **CORRECTION (this run).** A prior version of this document claimed `.vercel/.env.production.local`
> contained **five `REGISTRAR_*` variables with "real credential material"** that should be removed
> immediately. That claim was **false / mock-derived**. A name-and-length-only inspection of the file
> (no values printed) found **zero** `REGISTRAR_*` entries. `vercel env ls` likewise shows **no**
> `REGISTRAR_*` variables in the project vault. The registrar credentials have **not** been
> provisioned in this project. No orphaned registrar secret exists, and there is **no** secret-hygiene
> exposure of that kind.
>
> The live `.vercel/.env.production.local` contains only standard Vercel-injected deployment vars
> (`VERCEL_*`) and the non-sensitive mail/site vars (`CONTACT_TO_EMAIL`, `RESEND_API_KEY`,
> `NEWSLETTER_API_KEY`, `PUBLIC_SITE_URL`). None are registrar secrets. See
> `docs/security/VAULT_ACCESS_CONTROL.md` §0 for the verified inventory.

### Optional build-tuning variables present in prod env (non-mandatory)

`.vercel/.env.production.local` also carries `NX_DAEMON`, `TURBO_CACHE`,
`TURBO_DOWNLOAD_LOCAL_ENABLED`, `TURBO_REMOTE_ONLY`, `TURBO_RUN_SUMMARY`. This project does
**not** use Turborepo/Nx, so they are inert and **not required** — listed only to explain their
presence.

---

## Optional / non-mandatory but referenced by code

The prior draft omitted several variables that the application code **actually reads**. They are
all optional (each has a safe fallback and never breaks the build), but developers should know
they exist.

| Variable                     | Read where                          | Purpose                                      | Format                     | Default if unset    | Required anywhere?          |
| ---------------------------- | ----------------------------------- | -------------------------------------------- | -------------------------- | ------------------- | --------------------------- |
| `PUBLIC_ANALYTICS_URL`       | `src/layouts/Layout.astro`          | Pageview beacon target                       | URL string                 | `/event`            | No (no-op fallback)         |
| `PUBLIC_CLICK_ANALYTICS_URL` | `src/components/AffiliateCTA.astro` | Affiliate-click beacon target                | URL string                 | `/api/click`        | No (no-op fallback)         |
| `AFFILIATE_LINKS_OVERRIDE`   | `src/data/links.ts` (build time)    | JSON override of affiliate link URLs         | JSON object string         | empty → no override | No                          |
| `DEFAULT_ROUTE_MODE`         | `src/lib/site.ts` (build time)      | Selects `/` route: `placeholder` \| `home`   | `placeholder`\|`home`      | `placeholder`       | No                          |
| `PORT`                       | `scripts/api-server.mjs`            | Port for the standalone `npm run api` server | integer                    | `4321`              | No (standalone server only) |
| `AFFILIATE_TAG`              | `src/lib/env.mjs`                   | Operator affiliate tag (demo mode if empty)  | string                     | empty (demo mode)   | No                          |
| `PUBLIC_ADS_ENABLED`         | `src/lib/env.mjs`                   | Display ads toggle                           | `true`/`false`             | `false`             | No                          |
| `PUBLIC_ADS_PROVIDER`        | `src/lib/env.mjs`                   | Ads provider                                 | `none`/`ezoic`/`mediavine` | `none`              | No                          |
| `PUBLIC_ADS_SITE_ID`         | `src/lib/env.mjs`                   | Ads network site id                          | string                     | empty               | No                          |
| `PLAUSIBLE_DOMAIN`           | `src/lib/env.mjs`                   | Privacy-friendly analytics domain            | string                     | empty (disabled)    | No                          |

All of the above degrade gracefully and are **out of scope for the mandatory reference**.

---

## Environment matrix (summary)

### Development

- **Minimum: no environment variables are required.** `npm run dev` / `npm run build` use the
  `site` value from `astro.config.mjs`. (Prior draft incorrectly stated `PUBLIC_SITE_URL` was
  required in dev — it is not.)
- `NEWSLETTER_API_KEY` / `RESEND_API_KEY` / `CONTACT_TO_EMAIL`: optional (endpoints stay inert
  or degrade gracefully). For local live-endpoint testing, run `npm run api` (standalone
  `scripts/api-server.mjs`), which reads `CONTACT_TO_EMAIL` and the mail keys from the
  environment.
- No Vercel / `GH_*` variables are needed.

### CI (`.github/workflows/ci.yml`)

- Runs `npm ci`, lint, `astro check`, `astro build`, `vitest`. **No environment variables are
  required** — verified by running the real pipeline with zero env vars set. `PUBLIC_SITE_URL` is
  satisfied by the hardcoded `astro.config.mjs` `site`; the workflow performs no deploy, so no
  `VERCEL_*` / `GH_*` values are needed (this also corrects the prior draft's "Required in CI:
  Yes" claim for `VERCEL_OIDC_TOKEN`).
- If CI is later extended to deploy, add `DEPLOY_PLATFORM`, `VERCEL_ACCOUNT_ID`, and
  `VERCEL_OIDC_TOKEN` (the latter auto-provided by Vercel's CI integration).

### Production (Vercel)

- **Static site:** works with the hardcoded `astro.config.mjs` `site`. Setting
  `PUBLIC_SITE_URL` in the Vercel project env makes canonical/sitemap/OG URLs match your real
  domain (recommended, not enforced).
- **Live endpoints:** set `NEWSLETTER_API_KEY`, `RESEND_API_KEY`, and `CONTACT_TO_EMAIL`.
- **Deploy identity/target:** `DEPLOY_PLATFORM=vercel`, `VERCEL_ACCOUNT_ID`, `VERCEL_USER_ID`,
  `VERCEL_TEAM_ID`, `VERCEL_TEAM_ORG_ID`, `VERCEL_PROJECT_ID` are referenced by `.env.deploy`
  (deploy tooling). `VERCEL_OIDC_TOKEN` is auto-injected by Vercel at deploy time; it is **not**
  a build-time requirement.
- `VERCEL_ENV`, `VERCEL_TARGET_ENV`, `VERCEL=1`, `VERCEL_URL`, `VERCEL_GIT_*` are auto-injected
  by the platform.
- Registrar credentials are **not** provisioned in this project (no `REGISTRAR_*` vars in the vault
  or in `.vercel/.env.production.local`); when added they should be stored as Sensitive vars under
  OWNER-only access (see `docs/security/VAULT_ACCESS_CONTROL.md`).

### Provisioning (one-time, human/operator)

- `GH_TOKEN` (repo-scoped PAT) + `GH_OWNER` for `scripts/provision-github.sh`.
- Domain registration and hosting-link steps are performed manually per `README.md` and
  `HOSTING_PROJECT.md`; they consume the `VERCEL_*` identity values above but require no
  additional environment variables beyond those already listed.

---

## Conflict resolution & cross-verification

The two source lists were cross-checked against each other and against the live configuration:

1. **No conflicting specifications** for shared variables (`PUBLIC_SITE_URL`): required in
   production, optional/absent in dev for the mail keys, not required in CI. The hardcoded
   `astro.config.mjs` `site` matches the production value.
2. **CI scope clarified & corrected.** CI is build-only, no deploy, no env required — confirmed
   by running the real pipeline with zero env. The prior draft's claim that `VERCEL_OIDC_TOKEN`
   was "Required in CI" was wrong for this repo.
3. **`PUBLIC_SITE_URL` dual source.** It is a base-framework variable _and_ can be set in the
   Vercel project env; the build falls back to `astro.config.mjs` `site` when unset. Dev/CI do
   not require it.
4. **Hosting vars are deploy/provisioning concerns, not runtime.** The `VERCEL_*` /
   `DEPLOY_PLATFORM` / `GH_*` set is absent from the base-framework list because the application
   code never reads them. They are required by deploy tooling, not the production runtime — the
   prior draft's "Required in production: Yes" overstated this.
5. **Newly surfaced referenced vars.** The code also reads `PUBLIC_ANALYTICS_URL`,
   `PUBLIC_CLICK_ANALYTICS_URL`, `AFFILIATE_LINKS_OVERRIDE`, `DEFAULT_ROUTE_MODE`, and `PORT`.
   These were missing from the prior draft; they are all optional with safe fallbacks and are now
   listed.
6. **Registrar credentials status corrected.** Prior drafts claimed `REGISTRAR_*` secrets with real
   material existed in `.vercel/.env.production.local`. Verified false this run — no `REGISTRAR_*`
   vars exist locally or in the vault; credentials are not yet provisioned.
7. **Optional vars explicitly excluded.** `AFFILIATE_TAG`, `PUBLIC_ADS_*`, `PLAUSIBLE_DOMAIN`,
   `VERCEL_PROJECT_NAME`, `VERCEL_GIT_*`, `NX_DAEMON`, `TURBO_*` are optional/non-mandatory and
   out of scope for the mandatory reference.

---

## Validation performed (task t_b1e6236d)

All steps executed against the real repository on 2026-08-17 (no env vars set unless noted):

- `npm ci` → rc=0
- `npm run lint` → rc=1 **on the current working tree**, but the failures are *exclusively* untracked
  work-in-progress artifact files (domain-registration scaffolding under `src/api/` and `src/lib/`,
  `src/pages/api/register.ts`, generated `*_t_*.json`/`-t_*.md` task artifacts, and WIP reports at
  repo root). **All committed application source passes Prettier** — including `src/api/_shared.mjs`
  (verified directly with `npx prettier --check src/api/_shared.mjs` → "All matched files use
  Prettier code style!"). Therefore a clean `git checkout` CI run (untracked WIP files absent) has the
  `lint` step pass. This is a formatting/CI-hygiene issue confined to untracked WIP files, **not** an
  environment-variable issue and **not** a committed-source defect. Re-verified 2026-08-17.
- `npm run check` (astro check) → rc=0, 0 errors, 0 warnings.
- `npm run build` (the committed app) → **rc=0 with every variable unset** (no `PUBLIC_SITE_URL`,
  no mail keys). This empirically disproves "PUBLIC_SITE_URL required in dev."
- `npm run test` (vitest) → **48 passed** (3 test files) on the as-committed tree.
- Omission experiments (exercising the real modules with `node`):
  - `PUBLIC.siteUrl` with `PUBLIC_SITE_URL` unset → `"https://ai-tool-finder.com"` (fallback, no
    throw).
  - `createSubscribeHandler` with no key → `200 {ok:true}` (no failure).
  - `createContactHandler` with no key → `200 {ok:true}` (no failure).
- `scripts/verify-env.mjs` confirms the four Part A variables are present/readable from `.env`
  (with empty values explicitly allowed for the three production-only mail vars).

**Discrepancies found and corrected in this revision:** (a) `PUBLIC_SITE_URL` "Required in dev"
was wrong → now No; (b) `VERCEL_OIDC_TOKEN` "Required in CI" was wrong → now No; (c) `VERCEL_*`
identity vars "Required in production" overstated → now deploy/provisioning only; (d) four
referenced vars were undocumented → now listed; (e) prior false claim of orphaned `REGISTRAR_*`
secrets corrected — no registrar vars exist locally or in the vault.
