---
name: implement-scoped
description: "Implement an issue following the repository workflow."
disable-model-invocation: true
---

Implement the issue the user provides, end to end.

1. Fetch the issue and state its title. Read its Story points field to get the PR file limit.
2. Run `pnpm run branch-name -- <type> <issue>` to create the branch from the latest remote default branch. Resume the existing branch when continuing the same issue.
3. Call the Skill tool with "tdd" where possible, at pre-agreed seams.
4. Run `pnpm run check:quiet` before opening the PR and again after any substantive review fixes.
5. Run `pnpm run commit -- "<message>"` to validate and commit with Conventional Commits.
6. Call the Skill tool with "code-review". Classify findings as blocking or non-blocking. Ask the user which findings to fix and wait for the response. Fix the selected findings, commit, record remaining non-blocking feedback in the PR, and rerun the independent review.
7. Push and open a PR with the template filled in.
8. Stop there. Do not merge. If the user asked for follow-up, call the Skill tool with "pr-followup".

The [engineering workflow](../../../docs/engineering/workflow.md) is the source of truth for every rule above. Read it when a step is unclear or contested.
