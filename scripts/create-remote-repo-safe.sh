#!/usr/bin/env bash
# Safe, one-shot creation of the EMPTY remote GitHub repo for the AI Tool Finder project.
#
# Derived from onboarding spec (task 0 = t_c17b4953/WEBSITE_PLAN.md) + scripts/provision-github.sh:
#   Provider : GitHub
#   Name     : ai-tool-finder
#   Visibility: PUBLIC (per plan §5.1 / provision-github.sh "private":false)
#
# SAFETY: This script ONLY creates the empty remote repo via the API.
#   - It does NOT push any local history.
#   - It does NOT auto-init a README/.gitignore (required by task: clean subsequent clone).
#
# !! SECURITY NOTE (verified 2026-08-17) !!
# - git HISTORY was purged of secret files in commit 78918dd and contains NO secret
#   blobs (verified via `git rev-list --all --objects`). Pushing the committed tree
#   (`main`) is SAFE.
# - The project's live secrets (.env, .env.deploy, VAULT.md, REGISTRAR_*.json,
#   account-*.json, registrar-api-response-*.json, kanban.db) exist ONLY as UNTRACKED
#   files in the working directory and are gitignored. They are NEVER included by
#   `git push origin main`, which pushes only the committed tree.
# - DANGER: do NOT run `git add -A` / `git add .` and then push — that would stage the
#   untracked secret files. Always push the existing committed `main` branch only.
# See scripts/publish-to-github.sh for the guarded, turnkey push.
#
# Prerequisites (project owner supplies — the agent cannot create the GitHub account):
#   export GH_TOKEN=ghp_xxx        # classic PAT with `repo` scope
#   export GH_OWNER=your-username  # GitHub username or org that will own the repo
#
# Usage:
#   export GH_TOKEN=*** GH_OWNER=your-username
#   ./scripts/create-remote-repo-safe.sh
set -euo pipefail

REPO_NAME="ai-tool-finder"
VISIBILITY_PRIVATE=false   # spec says PUBLIC

if [[ -z "${GH_TOKEN:-}" || -z "${GH_OWNER:-}" ]]; then
  echo "ERROR: set GH_TOKEN and GH_OWNER first." >&2
  echo "  export GH_TOKEN=***" >&2
  echo "  export GH_OWNER=your-username" >&2
  exit 1
fi

echo "==> Checking whether ${GH_OWNER}/${REPO_NAME} already exists ..."
HTTP_CODE=$(curl -s -o /dev/null -w '%{http_code}' \
  -H "Authorization: Bearer ***" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/${GH_OWNER}/${REPO_NAME}")

if [[ "$HTTP_CODE" == "200" ]]; then
  echo "    Repo already exists — nothing to create."
else
  echo "    Creating PUBLIC empty repo '${REPO_NAME}' under ${GH_OWNER} ..."
  RESP=$(curl -s -X POST \
    -H "Authorization: Bearer ***" \
    -H "Accept: application/vnd.github+json" \
    -d "{\"name\":\"${REPO_NAME}\",\"description\":\"AI Tool Finder — affiliate content site (Astro + Tailwind)\",\"private\":${VISIBILITY_PRIVATE},\"auto_init\":false}" \
    "https://api.github.com/user/repos")
  if echo "$RESP" | grep -q '"full_name"'; then
    echo "    Created: https://github.com/${GH_OWNER}/${REPO_NAME}"
  else
    echo "    ERROR: repo creation did not confirm success. Response:" >&2
    echo "$RESP" >&2
    exit 1
  fi
fi

echo ""
echo "==> Remote clone URL (for the next task):"
echo "    https://github.com/${GH_OWNER}/${REPO_NAME}.git"
echo ""
echo "!! DO NOT PUSH until secrets are purged from local git history (see header)."
