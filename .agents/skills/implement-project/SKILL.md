---
name: implement-project
description: "Implement a GroceryAgent issue following the repository workflow."
disable-model-invocation: true
---

Implement the GroceryAgent issue the user provides, end to end.

1. Fetch the issue and state its title. Read its Story points field to get the PR file limit.
2. Create the branch `<type>/<issue-number>-<short-kebab-case-slug>` from the latest remote default branch. Resume the existing branch when continuing the same issue.
3. Call the Skill tool with "tdd" where possible, at pre-agreed seams.
4. Run `pnpm run check` (formatting, linting, TypeScript strict, build, all tests) before opening the PR and again after any substantive review fixes.
5. Commit with Conventional Commits.
6. Call the Skill tool with "code-review". Classify findings as blocking or non-blocking. Ask the user which findings to fix, fix them, commit, record remaining non-blocking feedback in the PR, and rerun the independent review.
7. Push and open a PR with the template filled in: Primary issue, Summary, What changed and why, and every Verification box ticked. Add `Fixes #NN` in the Merge outcome section only when the PR completes the issue.
8. Stop there. Do not merge. If the user asked for follow-up, call the Skill tool with "pr-followup".

The [engineering workflow](../../../docs/engineering/workflow.md) is the source of truth for every rule above. Read it when a step is unclear or contested.
