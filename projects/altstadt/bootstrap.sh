#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ $(gh api user --jq .id) == 30468743 ]] || { echo "Sign in to GitHub CLI as LeoMaglanoc first."; exit 1; }
org=LeoMaglanoc-Labs
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
create_project() {
  local name=$1 source=$2
  if gh repo view "$org/$name" >/dev/null 2>&1; then
    echo "$name already exists. Skipping it without modifying it."
    return
  fi
  mkdir "$tmp/$name"
  cp -R "$source/." "$tmp/$name/"
  ( cd "$tmp/$name"
    git init -q -b main
    git add .
    git commit -qm "Initial reproducible checkpoint"
    gh repo create "$org/$name" --private --source=. --remote=origin --push )
}
mkdir "$tmp/src"
cp Dockerfile index.html main.js city.js munich.json extract.py package*.json test.mjs THREE-LICENSE.txt README.md "$tmp/src/"
create_project altstadt "$tmp/src"
create_project agent-infra infra
echo "Review the workflow in $org/agent-infra, then follow its README to add REPO_CREATE_TOKEN in GitHub Settings."
