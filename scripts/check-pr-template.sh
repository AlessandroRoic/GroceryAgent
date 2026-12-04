#!/usr/bin/env bash
set -euo pipefail

repo_root=$(git rev-parse --show-toplevel)
template="$repo_root/.github/pull_request_template.md"
body_file=$(mktemp)
trap 'rm -f "$body_file" "${body_file}.clean"' EXIT

jq -r '.pull_request.body // "" | gsub("\r"; "")' "$GITHUB_EVENT_PATH" >"$body_file"
# Strip HTML comments, including multi-line and inline ones, before parsing
awk '
  {
    line = $0; out = ""
    while (length(line) > 0) {
      if (in_comment) {
        if (match(line, /-->/)) { line = substr(line, RSTART + RLENGTH); in_comment = 0 }
        else { line = "" }
      } else if (match(line, /<!--/)) {
        out = out substr(line, 1, RSTART - 1)
        line = substr(line, RSTART + RLENGTH)
        in_comment = 1
      } else {
        out = out line; line = ""
      }
    }
    gsub(/^[ \t]+|[ \t]+$/, "", out)
    print out
  }
' "$body_file" > "${body_file}.clean"
mv "${body_file}.clean" "$body_file"
section() {
  awk -v heading="## $1" '
    $0 == heading { in_section = 1; next }
    /^## / { in_section = 0 }
    in_section
  ' "${2:-$body_file}" | grep -v '^[[:space:]]*$' || true
}
for title in "Summary" "What changed and why"; do
  if [[ -z "$(section "$title")" ]]; then
    echo "::error::Fill the '$title' section of the PR template."
    exit 1
  fi
done
# The primary issue is required, and every closing reference in the body
# must point at it so GitHub cannot close a different issue on merge.
# Body regexes run through jq, the same regex tool as read-issue-estimate.sh.
primary_issue=$(section "Primary issue" | jq -Rnr '[inputs] | map(select(test("^#[1-9][0-9]*$"))) | .[0] // empty')
if [[ -z "$primary_issue" ]]; then
  echo "::error::Enter #number under Primary issue in the PR template."
  exit 1
fi
closes_issues=$(jq -Rnr '[inputs | scan("(?i)(?:^|[^[:alnum:]_])(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)[[:space:]]+#[1-9][0-9]*") | scan("#[1-9][0-9]*")] | unique | .[]' "$body_file")
for closing_ref in $closes_issues; do
  if [[ "$closing_ref" != "$primary_issue" ]]; then
    echo "::error::The closing reference $closing_ref must match the primary issue $primary_issue."
    exit 1
  fi
done
# Scope checkbox counts to Verification section only
verification=$(section "Verification")
required=$(section "Verification" "$template" | grep -c '^- \[ \]' || true)
checked=$(echo "$verification" | grep -ci '^- \[x\]' || true)
unchecked=$(echo "$verification" | grep -c '^- \[ \]' || true)
if [[ "$unchecked" != 0 || "$checked" -lt "$required" ]]; then
  echo "::error::Tick all $required Verification boxes in the PR template. Checked: $checked, unticked: $unchecked."
  exit 1
fi
