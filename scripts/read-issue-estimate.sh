#!/usr/bin/env bash
set -euo pipefail

issue=$(jq -er '.pull_request.body | gsub("\r"; "") | capture("(?m)^## Primary issue[ \\t]*\\n(?:\\s*(?i:close[sd]?|fix(?:e[sd])?|resolve[sd]?)[ \\t]+#[1-9][0-9]*[ \\t]*)*\\s*#(?<id>[1-9][0-9]*)[ \\t]*$").id' "$GITHUB_EVENT_PATH") || { echo "::error::Enter #number under Primary issue in the PR template."; exit 1; }
fields=$(gh api "repos/$GITHUB_REPOSITORY/issues/$issue/issue-field-values" --paginate --slurp) || { echo "::error::Could not read fields for issue #$issue."; exit 1; }
points=$(echo "$fields" | jq -er 'flatten | map(select(.issue_field_name == "Story points" and .data_type == "single_select")) | if length == 1 then .[0].single_select_option.name else empty end | select(. == "1" or . == "2" or . == "3" or . == "5")') || { echo "::error::Set the Story points field on issue #$issue to 1, 2, 3, or 5."; exit 1; }
echo "STORY_POINTS=$points" >> "$GITHUB_ENV"
