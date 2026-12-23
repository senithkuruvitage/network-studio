#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
gh auth status >/dev/null
owner=$(gh api user --jq .login)
test "$owner" = senithkuruvitage || { echo 'Expected senithkuruvitage. Check your active account.'; exit 1; }
test "$(git branch --show-current)" = main
if git remote get-url origin >/dev/null 2>&1; then echo 'Remote origin already exists. Inspect it before proceeding.'; exit 1; fi
gh repo create "$owner/network-studio" --private --source=. --remote=origin --push
git push origin refs/tags/v1.3.0
