# AI Tool Finder

Placeholder site + codebase for the **AI Tool Finder** affiliate content project
(Astro + Tailwind SSG, deployed to Vercel/Netlify).

This repo was scaffolded by the **Provision** task (t_21a9a778). The placeholder
homepage builds and renders. The remaining live-infrastructure steps (domain
registration, hosting link, repo push) are performed by a human because they
require the project's own registrar / hosting / GitHub accounts and payment.

## Local development

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # outputs to dist/
npm run preview
```

## Provisioning checklist (human action required)

1. **Register the domain** — e.g. `ai-tool-finder.com` at Porkbun / Namecheap /
   Cloudflare Registrar (~$10–15/yr). Note the registrar's nameservers.
2. **Create the GitHub repo + push** — automated via `scripts/provision-github.sh`
   (one command, needs a `repo`-scoped PAT + your username):
   ```bash
   export GH_TOKEN=ghp_xxx GH_OWNER=your-username
   ./scripts/provision-github.sh
   ```
   The local repo is on the `main` branch (renamed from `master`) and CI
   triggers on both `main` and `master`, so the quality gate runs on push.
3. **Connect hosting** (pick one):
   - **Vercel:** Import the GitHub repo → Framework preset "Astro" → Deploy.
     Add a `DOMAIN` and point the registrar's DNS to Vercel's records.
   - **Netlify:** "Import from Git" → Astro preset → Deploy. Set the custom
     domain and update registrar DNS to Netlify's records.
4. **Set environment variables** in the hosting dashboard from `.env.example`
   (at minimum `PUBLIC_SITE_URL`).
5. **CI runs automatically** — `.github/workflows/ci.yml` builds the site on
   every push to `main` as a quality gate. (Vercel/Netlify git integration
   handles the actual deploy; the workflow just ensures the build stays green.)

## Project layout

```
src/
  layouts/Layout.astro     # site shell (header/footer)
  pages/index.astro        # placeholder homepage
  styles/global.css        # Tailwind entry
astro.config.mjs           # site URL + Tailwind integration
.github/workflows/ci.yml   # build CI gate
```

See `WEBSITE_PLAN.md` (parent task t_c17b4953) for the full product/SEO plan.
