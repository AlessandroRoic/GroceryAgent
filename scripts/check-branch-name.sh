#!/usr/bin/env bash
set -euo pipefail

if [[ "$HEAD_REF" == dependabot/* || "$HEAD_REF" == "$BASE_REF" ]]; then
  echo "Branch name exempt: $HEAD_REF"
  exit 0
fi
if [[ ! "$HEAD_REF" =~ ^(feat|fix|docs|refactor|test|chore|ci|perf|build|style|revert)/[1-9][0-9]*-[a-z0-9]+(-[a-z0-9]+)*$ ]]; then
  echo "::error::Name the branch <type>/<issue-number>-<short-kebab-case-slug>, using types: feat, fix, docs, refactor, test, chore, ci, perf, build, style, revert. Got '$HEAD_REF'."
  exit 1
fi
