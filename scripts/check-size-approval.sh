#!/usr/bin/env bash
set -euo pipefail

approval=$(gh api "repos/$GITHUB_REPOSITORY/issues/$PR_NUMBER/comments?per_page=100" --paginate --slurp |
  jq -r --arg owner "$GITHUB_REPOSITORY_OWNER" --arg command "/approve-pr-size $PR_HEAD_SHA" '
    flatten | map(select(.user.login == $owner and .body == $command)) | last | .html_url // empty')
echo "SIZE_APPROVAL_URL=$approval" >> "$GITHUB_ENV"
