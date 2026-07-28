#!/usr/bin/env bash
# Turnkey push of this local repo to a NEW public GitHub repository.
#
# Prerequisites (the project owner supplies these — the agent cannot create
# a GitHub account or pay for one):
#   - A GitHub personal access token with `repo` scope:
#       https://github.com/settings/tokens  (classic token, full "repo")
#   - Your GitHub username (or the org that will own the repo).
#
# Usage:
#   export GH_TOKEN=ghp_xxx
#   export GH_OWNER=your-username
#   ./scripts/provision-github.sh
#
# What it does:
#   1. Creates the public repo `ai-tool-finder` under GH_OWNER (idempotent —
#      if it already exists, it just continues).
#   2. Adds the `origin` remote and pushes the `main` branch.
#
# After this runs, connect hosting (Vercel/Netlify) to the new repo — see
# README §Provisioning checklist, steps 3–5.
set -euo pipefail

REPO_NAME="ai-tool-finder"

if [[ -z "${GH_TOKEN:-}" || -z "${GH_OWNER:-}" ]]; then
  echo "ERROR: set GH_TOKEN and GH_OWNER first." >&2
  echo "  export GH_TOKEN=ghp_xxx" >&2
  echo "  export GH_OWNER=your-username" >&2
  exit 1
fi

REMOTE_URL="https://${GH_OWNER}:${GH_TOKEN}@github.com/${GH_OWNER}/${REPO_NAME}.git"

echo "==> Ensuring GitHub repo ${GH_OWNER}/${REPO_NAME} exists ..."
if curl -s -o /dev/null -w '%{http_code}' \
     -H "Authorization: Bearer ${GH_TOKEN}" \
     "https://api.github.com/repos/${GH_OWNER}/${REPO_NAME}" | grep -q 200; then
  echo "    Repo already exists — continuing."
else
  echo "    Creating repo via API ..."
  curl -s -X POST \
    -H "Authorization: Bearer ${GH_TOKEN}" \
    -H "Accept: application/vnd.github+json" \
    -d "{\"name\":\"${REPO_NAME}\",\"description\":\"AI Tool Finder — affiliate content site (Astro + Tailwind)\",\"private\":false,\"auto_init\":false}" \
    "https://api.github.com/user/repos" | grep -q '"full_name"' \
    && echo "    Created." \
    || echo "    WARNING: repo creation API call did not confirm success (may already exist)."
fi

echo "==> Configuring git remote ..."
git remote remove origin 2>/dev/null || true
git remote add origin "${REMOTE_URL}"

echo "==> Pushing main ..."
git push -u origin main

echo "==> Done. Repo live at: https://github.com/${GH_OWNER}/${REPO_NAME}"
echo "    Next: connect Vercel/Netlify to this repo (README §Provisioning, steps 3-5)."
