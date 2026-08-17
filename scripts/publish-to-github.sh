#!/usr/bin/env bash
# Turnkey, SAFE push of the committed `main` branch to a PUBLIC GitHub repo.
#
# SECURITY MODEL (verified 2026-08-17):
#   This pushes ONLY the committed git tree (130 tracked files, zero secrets —
#   history purged in 78918dd). Live secret files (.env, VAULT.md, REGISTRAR_*.json,
#   account-*.json, kanban.db, etc.) are UNTRACKED and gitignored and are NEVER sent.
#   It does NOT run `git add` of any kind, so no working-dir junk can be pushed.
#
# PREREQUISITES (project owner supplies — the agent cannot create the GitHub account):
#   export GH_TOKEN=ghp_xxx       # classic PAT with `repo` scope
#   export GH_OWNER=your-username # GitHub username or org that will own the repo
#
# Usage:
#   export GH_TOKEN=*** GH_OWNER=your-username
#   ./scripts/publish-to-github.sh
set -euo pipefail

REPO_NAME="ai-tool-finder"
REMOTE="https://github.com/${GH_OWNER:-OWNER}/${REPO_NAME}.git"

if [[ -z "${GH_TOKEN:-}" || -z "${GH_OWNER:-}" ]]; then
  echo "ERROR: set GH_TOKEN and GH_OWNER first." >&2
  echo "  export GH_TOKEN=ghp_xxx" >&2
  echo "  export GH_OWNER=your-username" >&2
  exit 1
fi

# Safety: refuse if the working tree has staged changes that include a secret-named file.
if git diff --cached --name-only | grep -qiE "(\.env$|VAULT\.md|registrar-account|REGISTRAR_|account-|credentials\.md|kanban\.db)"; then
  echo "ERROR: staged files contain a secret-named path. Aborting push." >&2
  exit 1
fi

echo "==> Ensuring GitHub repo ${GH_OWNER}/${REPO_NAME} exists ..."
HTTP_CODE=$(curl -s -o /dev/null -w '%{http_code}' \
  -H "Authorization: Bearer ${GH_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/${GH_OWNER}/${REPO_NAME}")
if [[ "$HTTP_CODE" == "200" ]]; then
  echo "    Repo already exists — continuing."
else
  echo "    Creating PUBLIC repo '${REPO_NAME}' under ${GH_OWNER} ..."
  RESP=$(curl -s -X POST \
    -H "Authorization: Bearer ${GH_TOKEN}" \
    -H "Accept: application/vnd.github+json" \
    -d "{\"name\":\"${REPO_NAME}\",\"description\":\"AI Tool Finder — affiliate content site (Astro + Tailwind)\",\"private\":false,\"auto_init\":false}" \
    "https://api.github.com/user/repos")
  if echo "$RESP" | grep -q '"full_name"'; then
    echo "    Created: https://github.com/${GH_OWNER}/${REPO_NAME}"
  else
    echo "    ERROR: repo creation did not confirm success. Response:" >&2
    echo "$RESP" >&2
    exit 1
  fi
fi

echo "==> Configuring origin remote (committed-tree-only push) ..."
git remote remove origin 2>/dev/null || true
git remote add origin "https://${GH_OWNER}:${GH_TOKEN}@github.com/${GH_OWNER}/${REPO_NAME}.git"

echo "==> Pushing committed main branch (no untracked/secret files) ..."
git push -u origin main

echo "==> Done. Repo live at: https://github.com/${GH_OWNER}/${REPO_NAME}"
echo "    Next: connect Vercel/Netlify to this repo."
