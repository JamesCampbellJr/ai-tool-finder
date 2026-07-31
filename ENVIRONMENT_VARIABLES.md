# Base Framework Environment Variables Reference

Scope: **Astro 4 static site base framework** in this repository.
This reference covers mandatory base-framework environment variables only.
Application-specific values, third-party service credentials outside the framework,
and optional features are intentionally excluded.

---

## Complete mandatory list

| Variable             | Purpose                                           | Required in dev | Required in CI | Required in production | Expected format              | Default if unset                         | Notes                                                                                    |
| -------------------- | ------------------------------------------------- | --------------- | -------------- | ---------------------- | ---------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| `PUBLIC_SITE_URL`    | Canonical URLs, sitemap, RSS, and OG links        | Yes             | No             | **Yes**                | Fully qualified absolute URL | `https://ai-tool-finder.com`             | Astro `site` config is also hardcoded to the same value; set both when changing domains. |
| `NEWSLETTER_API_KEY` | Enables live `/api/subscribe` newsletter delivery | No              | No             | **Yes**                | Opaque API key string        | None / endpoint returns `not_configured` | Static build ignores this; only needed for live newsletter endpoint.                     |
| `RESEND_API_KEY`     | Enables live `/api/contact` contact mail delivery | No              | No             | **Yes**                | Mail provider API key        | None / endpoint returns `not_configured` | Produces a `/api/subscribe` stub when set.                                               |
| `CONTACT_TO_EMAIL`   | Sets destination address for contact form mail    | No              | No             | **Yes**                | Valid email address          | Empty string                             | Required alongside `RESEND_API_KEY` for live contact delivery.                           |

---

## Environment matrix

### Development

- Minimum requirement: set `PUBLIC_SITE_URL`.
- Newsletter/contact/provider keys are optional because static build and `astro dev`
  work without live endpoints enabled.

### CI

- CI runs `npm run build` with no special variables required.
- `PUBLIC_SITE_URL` is not required because `astro.config.mjs` hardcodes the
  production `site` value.
- Newsletter/contact/provider keys are not required unless the workflow
  intentionally exercises runtime endpoints.

### Production

- **Static deploy:** set `PUBLIC_SITE_URL` so canonical/sitemap/OG stay correct.
- **Live endpoints:** set all three `NEWSLETTER_API_KEY`, `RESEND_API_KEY`, and
  `CONTACT_TO_EMAIL` to enable `/api/subscribe` and `/api/contact`.

---

## Validation status

- `npm run check` passed: 0 errors, 0 env-related warnings.
- `npm test` passed: 34/34.
- Cross-checked source files:
  - `.env.example`
  - `astro.config.mjs`
  - `src/lib/env.mjs`
  - `src/pages/api/subscribe.ts`
  - `src/pages/api/contact.ts`
  - `README.md`
  - `STAGING.md`
  - `BACKEND_API.md`
  - `.github/workflows/ci.yml`

---
